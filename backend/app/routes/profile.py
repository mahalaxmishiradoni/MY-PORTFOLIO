"""
Profile management routes.
"""

from typing import Optional

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.responses import FileResponse
from pathlib import Path
from pydantic import BaseModel, EmailStr

from app.auth import get_current_admin
from app.database import get_cursor
from app.utils.file_handler import (
    ALLOWED_IMAGE_TYPES,
    ALLOWED_RESUME_TYPES,
    get_file_url,
    save_upload_file,
    BASE_UPLOAD_DIR,
)

router = APIRouter(prefix="/api/profile", tags=["profile"])


class ProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    professional_title: Optional[str] = None
    introduction: Optional[str] = None
    about_me: Optional[str] = None
    email: Optional[str] = None
    linkedin_url: Optional[str] = None
    github_url: Optional[str] = None


def _get_profile(cursor) -> dict:
    cursor.execute("SELECT * FROM profile LIMIT 1")
    row = cursor.fetchone()
    if row:
        row["profile_photo_url"] = get_file_url(row.get("profile_photo_path"))
        row["resume_url"] = get_file_url(row.get("resume_path"))
    return row


@router.get("")
def get_profile():
    """Return profile data for public display."""
    with get_cursor() as (conn, cursor):
        profile = _get_profile(cursor)
    if not profile:
        return {}
    return profile


@router.put("")
def update_profile(
    data: ProfileUpdate,
    current_admin: dict = Depends(get_current_admin),
):
    """Update profile text fields."""
    with get_cursor(commit=True) as (conn, cursor):
        cursor.execute("SELECT id FROM profile LIMIT 1")
        existing = cursor.fetchone()

        fields = data.model_dump(exclude_none=True)
        if not fields:
            raise HTTPException(status_code=400, detail="No fields provided to update.")

        if existing:
            set_clause = ", ".join(f"{k} = %s" for k in fields)
            values = list(fields.values()) + [existing["id"]]
            cursor.execute(
                f"UPDATE profile SET {set_clause}, updated_at = CURRENT_TIMESTAMP WHERE id = %s",
                values,
            )
        else:
            cols = ", ".join(fields.keys())
            placeholders = ", ".join(["%s"] * len(fields))
            cursor.execute(
                f"INSERT INTO profile ({cols}) VALUES ({placeholders})",
                list(fields.values()),
            )

    with get_cursor() as (conn, cursor):
        profile = _get_profile(cursor)
    return profile


@router.post("/photo")
async def upload_photo(
    file: UploadFile = File(...),
    current_admin: dict = Depends(get_current_admin),
):
    """Upload or replace the profile photograph."""
    with get_cursor() as (conn, cursor):
        cursor.execute("SELECT id, profile_photo_path FROM profile LIMIT 1")
        existing = cursor.fetchone()

    old_path = existing["profile_photo_path"] if existing else None
    new_path = await save_upload_file(file, "profile", ALLOWED_IMAGE_TYPES, old_path)

    with get_cursor(commit=True) as (conn, cursor):
        if existing:
            cursor.execute(
                "UPDATE profile SET profile_photo_path = %s, updated_at = CURRENT_TIMESTAMP WHERE id = %s",
                (new_path, existing["id"]),
            )
        else:
            cursor.execute(
                "INSERT INTO profile (profile_photo_path) VALUES (%s)",
                (new_path,),
            )

    return {"profile_photo_url": get_file_url(new_path), "path": new_path}


@router.post("/resume")
async def upload_resume(
    file: UploadFile = File(...),
    current_admin: dict = Depends(get_current_admin),
):
    """Upload or replace the resume PDF."""
    with get_cursor() as (conn, cursor):
        cursor.execute("SELECT id, resume_path FROM profile LIMIT 1")
        existing = cursor.fetchone()

    old_path = existing["resume_path"] if existing else None
    new_path = await save_upload_file(file, "resume", ALLOWED_RESUME_TYPES, old_path)

    with get_cursor(commit=True) as (conn, cursor):
        if existing:
            cursor.execute(
                "UPDATE profile SET resume_path = %s, updated_at = CURRENT_TIMESTAMP WHERE id = %s",
                (new_path, existing["id"]),
            )
        else:
            cursor.execute(
                "INSERT INTO profile (resume_path) VALUES (%s)",
                (new_path,),
            )

    return {"resume_url": get_file_url(new_path), "path": new_path}


@router.get("/resume/download")
def download_resume():
    """Serve the resume file for direct download."""
    with get_cursor() as (conn, cursor):
        cursor.execute("SELECT resume_path FROM profile LIMIT 1")
        row = cursor.fetchone()

    if not row or not row.get("resume_path"):
        raise HTTPException(status_code=404, detail="Resume not uploaded yet.")

    file_path = BASE_UPLOAD_DIR.parent / row["resume_path"]
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Resume file not found on server.")

    return FileResponse(
        path=str(file_path),
        media_type="application/pdf",
        filename="Mahalaxmi_Raju_Shiradoni_Resume.pdf",
    )
