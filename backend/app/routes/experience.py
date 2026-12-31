"""
Internship / Experience management routes.
"""

import json
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.auth import get_current_admin
from app.database import get_cursor

router = APIRouter(prefix="/api/experience", tags=["experience"])


class ExperienceCreate(BaseModel):
    organisation: str
    position: str
    location: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    is_current: int = 0
    description: Optional[list] = None
    display_order: int = 0


class ExperienceUpdate(BaseModel):
    organisation: Optional[str] = None
    position: Optional[str] = None
    location: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    is_current: Optional[int] = None
    description: Optional[list] = None
    display_order: Optional[int] = None


def _enrich(row: dict) -> dict:
    if row:
        val = row.get("description")
        if isinstance(val, str):
            try:
                row["description"] = json.loads(val)
            except Exception:
                row["description"] = []
        elif val is None:
            row["description"] = []
    return row


@router.get("")
def get_experience():
    with get_cursor() as (conn, cursor):
        cursor.execute("SELECT * FROM experience ORDER BY display_order, start_date DESC")
        rows = cursor.fetchall()
    return [_enrich(r) for r in rows]


@router.post("", status_code=201)
def create_experience(
    data: ExperienceCreate,
    current_admin: dict = Depends(get_current_admin),
):
    desc_json = json.dumps(data.description or [])
    start = data.start_date if data.start_date and data.start_date.strip() else None
    end = data.end_date if data.end_date and data.end_date.strip() else None

    with get_cursor(commit=True) as (conn, cursor):
        cursor.execute(
            """INSERT INTO experience
               (organisation, position, location, start_date, end_date,
                is_current, description, display_order)
               VALUES (%s, %s, %s, %s, %s, %s, %s, %s)""",
            (
                data.organisation, data.position, data.location,
                start, end, data.is_current, desc_json, data.display_order,
            ),
        )
        new_id = cursor.lastrowid

    with get_cursor() as (conn, cursor):
        cursor.execute("SELECT * FROM experience WHERE id = %s", (new_id,))
        return _enrich(cursor.fetchone())


@router.put("/{exp_id}")
def update_experience(
    exp_id: int,
    data: ExperienceUpdate,
    current_admin: dict = Depends(get_current_admin),
):
    with get_cursor() as (conn, cursor):
        cursor.execute("SELECT id FROM experience WHERE id = %s", (exp_id,))
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Experience record not found.")

    raw = data.model_dump(exclude_none=True)
    fields = {}
    for k, v in raw.items():
        if k == "description":
            fields["description"] = json.dumps(v)
        elif k in ("start_date", "end_date") and v == "":
            fields[k] = None
        else:
            fields[k] = v

    if not fields:
        raise HTTPException(status_code=400, detail="No fields to update.")

    set_clause = ", ".join(f"{k} = %s" for k in fields)
    values = list(fields.values()) + [exp_id]

    with get_cursor(commit=True) as (conn, cursor):
        cursor.execute(
            f"UPDATE experience SET {set_clause}, updated_at = CURRENT_TIMESTAMP WHERE id = %s",
            values,
        )

    with get_cursor() as (conn, cursor):
        cursor.execute("SELECT * FROM experience WHERE id = %s", (exp_id,))
        return _enrich(cursor.fetchone())


@router.delete("/{exp_id}")
def delete_experience(
    exp_id: int,
    current_admin: dict = Depends(get_current_admin),
):
    with get_cursor() as (conn, cursor):
        cursor.execute("SELECT id FROM experience WHERE id = %s", (exp_id,))
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Experience record not found.")

    with get_cursor(commit=True) as (conn, cursor):
        cursor.execute("DELETE FROM experience WHERE id = %s", (exp_id,))

    return {"message": "Experience record deleted successfully."}
