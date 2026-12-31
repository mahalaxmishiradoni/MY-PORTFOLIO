"""
Achievements management routes.
"""

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.auth import get_current_admin
from app.database import get_cursor

router = APIRouter(prefix="/api/achievements", tags=["achievements"])


class AchievementCreate(BaseModel):
    title: str
    description: Optional[str] = None
    display_order: int = 0


class AchievementUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    display_order: Optional[int] = None


@router.get("")
def get_achievements():
    with get_cursor() as (conn, cursor):
        cursor.execute("SELECT * FROM achievements ORDER BY display_order, created_at")
        return cursor.fetchall()


@router.post("", status_code=201)
def create_achievement(
    data: AchievementCreate,
    current_admin: dict = Depends(get_current_admin),
):
    with get_cursor(commit=True) as (conn, cursor):
        cursor.execute(
            "INSERT INTO achievements (title, description, display_order) VALUES (%s, %s, %s)",
            (data.title.strip(), data.description, data.display_order),
        )
        new_id = cursor.lastrowid

    with get_cursor() as (conn, cursor):
        cursor.execute("SELECT * FROM achievements WHERE id = %s", (new_id,))
        return cursor.fetchone()


@router.put("/{ach_id}")
def update_achievement(
    ach_id: int,
    data: AchievementUpdate,
    current_admin: dict = Depends(get_current_admin),
):
    with get_cursor() as (conn, cursor):
        cursor.execute("SELECT id FROM achievements WHERE id = %s", (ach_id,))
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Achievement not found.")

    fields = data.model_dump(exclude_none=True)
    if not fields:
        raise HTTPException(status_code=400, detail="No fields to update.")

    set_clause = ", ".join(f"{k} = %s" for k in fields)
    values = list(fields.values()) + [ach_id]

    with get_cursor(commit=True) as (conn, cursor):
        cursor.execute(
            f"UPDATE achievements SET {set_clause}, updated_at = CURRENT_TIMESTAMP WHERE id = %s",
            values,
        )

    with get_cursor() as (conn, cursor):
        cursor.execute("SELECT * FROM achievements WHERE id = %s", (ach_id,))
        return cursor.fetchone()


@router.delete("/{ach_id}")
def delete_achievement(
    ach_id: int,
    current_admin: dict = Depends(get_current_admin),
):
    with get_cursor() as (conn, cursor):
        cursor.execute("SELECT id FROM achievements WHERE id = %s", (ach_id,))
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Achievement not found.")

    with get_cursor(commit=True) as (conn, cursor):
        cursor.execute("DELETE FROM achievements WHERE id = %s", (ach_id,))

    return {"message": "Achievement deleted successfully."}
