"""
Certificates management routes.
"""

from typing import Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile

from app.auth import get_current_admin
from app.database import get_cursor
from app.utils.file_handler import (
    ALLOWED_CERT_TYPES,
    delete_file,
    get_file_url,
    save_upload_file,
)

router = APIRouter(prefix="/api/certificates", tags=["certificates"])


def _enrich(row: dict) -> dict:
    if row:
        row["file_url"] = get_file_url(row.get("file_path"))
    return row


@router.get("")
def get_certificates():
    with get_cursor() as (conn, cursor):
        cursor.execute("SELECT * FROM certificates ORDER BY created_at DESC")
        rows = cursor.fetchall()
    return [_enrich(r) for r in rows]


@router.post("", status_code=201)
async def create_certificate(
    title: str = Form(...),
    issuing_organisation: str = Form(""),
    completion_date: Optional[str] = Form(None),
    file: UploadFile = File(...),
    current_admin: dict = Depends(get_current_admin),
):
    file_path = await save_upload_file(file, "certificates", ALLOWED_CERT_TYPES)

    # Determine file type from content type
    ct = file.content_type or ""
    file_type = "pdf" if "pdf" in ct else "image"

    # Parse completion_date — treat empty string as NULL
    date_val = completion_date if completion_date and completion_date.strip() else None

    with get_cursor(commit=True) as (conn, cursor):
        cursor.execute(
            """INSERT INTO certificates (title, issuing_organisation, completion_date, file_path, file_type)
               VALUES (%s, %s, %s, %s, %s)""",
            (title.strip(), issuing_organisation.strip(), date_val, file_path, file_type),
        )
        new_id = cursor.lastrowid

    with get_cursor() as (conn, cursor):
        cursor.execute("SELECT * FROM certificates WHERE id = %s", (new_id,))
        row = cursor.fetchone()
    return _enrich(row)


@router.put("/{cert_id}")
async def update_certificate(
    cert_id: int,
    title: Optional[str] = Form(None),
    issuing_organisation: Optional[str] = Form(None),
    completion_date: Optional[str] = Form(None),
    file: Optional[UploadFile] = File(None),
    current_admin: dict = Depends(get_current_admin),
):
    with get_cursor() as (conn, cursor):
        cursor.execute("SELECT * FROM certificates WHERE id = %s", (cert_id,))
        existing = cursor.fetchone()
    if not existing:
        raise HTTPException(status_code=404, detail="Certificate not found.")

    fields = {}
    if title is not None:
        fields["title"] = title.strip()
    if issuing_organisation is not None:
        fields["issuing_organisation"] = issuing_organisation.strip()
    if completion_date is not None:
        fields["completion_date"] = completion_date if completion_date.strip() else None

    if file and file.filename:
        new_path = await save_upload_file(
            file, "certificates", ALLOWED_CERT_TYPES, existing.get("file_path")
        )
        fields["file_path"] = new_path
        ct = file.content_type or ""
        fields["file_type"] = "pdf" if "pdf" in ct else "image"

    if not fields:
        raise HTTPException(status_code=400, detail="No fields to update.")

    set_clause = ", ".join(f"{k} = %s" for k in fields)
    values = list(fields.values()) + [cert_id]

    with get_cursor(commit=True) as (conn, cursor):
        cursor.execute(
            f"UPDATE certificates SET {set_clause}, updated_at = CURRENT_TIMESTAMP WHERE id = %s",
            values,
        )

    with get_cursor() as (conn, cursor):
        cursor.execute("SELECT * FROM certificates WHERE id = %s", (cert_id,))
        row = cursor.fetchone()
    return _enrich(row)


@router.delete("/{cert_id}")
def delete_certificate(
    cert_id: int,
    current_admin: dict = Depends(get_current_admin),
):
    with get_cursor() as (conn, cursor):
        cursor.execute("SELECT file_path FROM certificates WHERE id = %s", (cert_id,))
        row = cursor.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Certificate not found.")

    with get_cursor(commit=True) as (conn, cursor):
        cursor.execute("DELETE FROM certificates WHERE id = %s", (cert_id,))

    delete_file(row.get("file_path"))
    return {"message": "Certificate deleted successfully."}
