"""
Education records management routes.
"""

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.auth import get_current_admin
from app.database import get_cursor

router = APIRouter(prefix="/api/education", tags=["education"])


class EducationCreate(BaseModel):
    degree: str
    institution: str
    location: Optional[str] = None
    grade_type: Optional[str] = "Percentage"
    grade_value: Optional[str] = None
    start_year: Optional[int] = None
    end_year: Optional[int] = None
    is_current: int = 0
    display_order: int = 0


class EducationUpdate(BaseModel):
    degree: Optional[str] = None
    institution: Optional[str] = None
    location: Optional[str] = None
    grade_type: Optional[str] = None
    grade_value: Optional[str] = None
    start_year: Optional[int] = None
    end_year: Optional[int] = None
    is_current: Optional[int] = None
    display_order: Optional[int] = None


@router.get("")
def get_education():
    with get_cursor() as (conn, cursor):
        cursor.execute("SELECT * FROM education ORDER BY display_order, end_year DESC")
        rows = cursor.fetchall()
    return rows


@router.post("", status_code=201)
def create_education(
    data: EducationCreate,
    current_admin: dict = Depends(get_current_admin),
):
    with get_cursor(commit=True) as (conn, cursor):
        cursor.execute(
            """INSERT INTO education
               (degree, institution, location, grade_type, grade_value,
                start_year, end_year, is_current, display_order)
               VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)""",
            (
                data.degree, data.institution, data.location, data.grade_type,
                data.grade_value, data.start_year, data.end_year,
                data.is_current, data.display_order,
            ),
        )
        new_id = cursor.lastrowid

    with get_cursor() as (conn, cursor):
        cursor.execute("SELECT * FROM education WHERE id = %s", (new_id,))
        return cursor.fetchone()


@router.put("/{edu_id}")
def update_education(
    edu_id: int,
    data: EducationUpdate,
    current_admin: dict = Depends(get_current_admin),
):
    with get_cursor() as (conn, cursor):
        cursor.execute("SELECT id FROM education WHERE id = %s", (edu_id,))
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Education record not found.")

    fields = data.model_dump(exclude_none=True)
    if not fields:
        raise HTTPException(status_code=400, detail="No fields to update.")

    set_clause = ", ".join(f"{k} = %s" for k in fields)
    values = list(fields.values()) + [edu_id]

    with get_cursor(commit=True) as (conn, cursor):
        cursor.execute(
            f"UPDATE education SET {set_clause}, updated_at = CURRENT_TIMESTAMP WHERE id = %s",
            values,
        )

    with get_cursor() as (conn, cursor):
        cursor.execute("SELECT * FROM education WHERE id = %s", (edu_id,))
        return cursor.fetchone()


@router.delete("/{edu_id}")
def delete_education(
    edu_id: int,
    current_admin: dict = Depends(get_current_admin),
):
    with get_cursor() as (conn, cursor):
        cursor.execute("SELECT id FROM education WHERE id = %s", (edu_id,))
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Education record not found.")

    with get_cursor(commit=True) as (conn, cursor):
        cursor.execute("DELETE FROM education WHERE id = %s", (edu_id,))

    return {"message": "Education record deleted successfully."}
