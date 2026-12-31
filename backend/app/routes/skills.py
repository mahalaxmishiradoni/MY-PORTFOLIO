"""
Skills management routes.
"""

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.auth import get_current_admin
from app.database import get_cursor

router = APIRouter(prefix="/api/skills", tags=["skills"])


class SkillCreate(BaseModel):
    name: str
    category: str
    display_order: int = 0


class SkillUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    display_order: Optional[int] = None


@router.get("")
def get_skills():
    """Return all skills grouped by category."""
    with get_cursor() as (conn, cursor):
        cursor.execute("SELECT * FROM skills ORDER BY category, display_order, name")
        rows = cursor.fetchall()

    # Group by category
    grouped: dict = {}
    for row in rows:
        cat = row["category"]
        if cat not in grouped:
            grouped[cat] = []
        grouped[cat].append(row)

    return {"skills": rows, "grouped": grouped}


@router.post("", status_code=201)
def create_skill(
    data: SkillCreate,
    current_admin: dict = Depends(get_current_admin),
):
    with get_cursor(commit=True) as (conn, cursor):
        cursor.execute(
            "INSERT INTO skills (name, category, display_order) VALUES (%s, %s, %s)",
            (data.name.strip(), data.category.strip(), data.display_order),
        )
        new_id = cursor.lastrowid

    with get_cursor() as (conn, cursor):
        cursor.execute("SELECT * FROM skills WHERE id = %s", (new_id,))
        skill = cursor.fetchone()
    return skill


@router.put("/{skill_id}")
def update_skill(
    skill_id: int,
    data: SkillUpdate,
    current_admin: dict = Depends(get_current_admin),
):
    with get_cursor() as (conn, cursor):
        cursor.execute("SELECT id FROM skills WHERE id = %s", (skill_id,))
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Skill not found.")

    fields = data.model_dump(exclude_none=True)
    if not fields:
        raise HTTPException(status_code=400, detail="No fields to update.")

    set_clause = ", ".join(f"{k} = %s" for k in fields)
    values = list(fields.values()) + [skill_id]

    with get_cursor(commit=True) as (conn, cursor):
        cursor.execute(
            f"UPDATE skills SET {set_clause}, updated_at = CURRENT_TIMESTAMP WHERE id = %s",
            values,
        )

    with get_cursor() as (conn, cursor):
        cursor.execute("SELECT * FROM skills WHERE id = %s", (skill_id,))
        return cursor.fetchone()


@router.delete("/{skill_id}")
def delete_skill(
    skill_id: int,
    current_admin: dict = Depends(get_current_admin),
):
    with get_cursor() as (conn, cursor):
        cursor.execute("SELECT id FROM skills WHERE id = %s", (skill_id,))
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Skill not found.")

    with get_cursor(commit=True) as (conn, cursor):
        cursor.execute("DELETE FROM skills WHERE id = %s", (skill_id,))

    return {"message": "Skill deleted successfully."}
