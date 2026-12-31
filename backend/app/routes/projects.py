"""
Projects management routes.
"""

import json
from typing import Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from pydantic import BaseModel

from app.auth import get_current_admin
from app.database import get_cursor
from app.utils.file_handler import (
    ALLOWED_IMAGE_TYPES,
    delete_file,
    get_file_url,
    save_upload_file,
)

router = APIRouter(prefix="/api/projects", tags=["projects"])


def _enrich_project(row: dict) -> dict:
    """Parse JSON fields and add screenshot URL."""
    if row:
        row["screenshot_url"] = get_file_url(row.get("screenshot_path"))
        # Parse JSON arrays stored in DB
        for field in ("highlights", "technologies_used"):
            val = row.get(field)
            if isinstance(val, str):
                try:
                    row[field] = json.loads(val)
                except Exception:
                    row[field] = []
            elif val is None:
                row[field] = []
    return row


@router.get("")
def get_projects():
    """Return all projects ordered by display_order."""
    with get_cursor() as (conn, cursor):
        cursor.execute("SELECT * FROM projects ORDER BY display_order, created_at DESC")
        rows = cursor.fetchall()
    return [_enrich_project(r) for r in rows]


@router.get("/{project_id}")
def get_project(project_id: int):
    with get_cursor() as (conn, cursor):
        cursor.execute("SELECT * FROM projects WHERE id = %s", (project_id,))
        row = cursor.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Project not found.")
    return _enrich_project(row)


@router.post("", status_code=201)
async def create_project(
    name: str = Form(...),
    description: str = Form(""),
    highlights: str = Form("[]"),
    technologies_used: str = Form("[]"),
    github_url: str = Form(""),
    live_demo_url: str = Form(""),
    is_featured: int = Form(0),
    display_order: int = Form(0),
    screenshot: Optional[UploadFile] = File(None),
    current_admin: dict = Depends(get_current_admin),
):
    # Validate JSON strings
    try:
        highlights_list = json.loads(highlights)
        tech_list = json.loads(technologies_used)
    except json.JSONDecodeError:
        raise HTTPException(status_code=400, detail="highlights and technologies_used must be valid JSON arrays.")

    screenshot_path = None
    if screenshot and screenshot.filename:
        screenshot_path = await save_upload_file(screenshot, "projects", ALLOWED_IMAGE_TYPES)

    with get_cursor(commit=True) as (conn, cursor):
        cursor.execute(
            """INSERT INTO projects
               (name, description, highlights, technologies_used, github_url, live_demo_url,
                screenshot_path, is_featured, display_order)
               VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)""",
            (
                name.strip(),
                description,
                json.dumps(highlights_list),
                json.dumps(tech_list),
                github_url.strip(),
                live_demo_url.strip(),
                screenshot_path,
                is_featured,
                display_order,
            ),
        )
        new_id = cursor.lastrowid

    with get_cursor() as (conn, cursor):
        cursor.execute("SELECT * FROM projects WHERE id = %s", (new_id,))
        row = cursor.fetchone()
    return _enrich_project(row)


@router.put("/{project_id}")
async def update_project(
    project_id: int,
    name: Optional[str] = Form(None),
    description: Optional[str] = Form(None),
    highlights: Optional[str] = Form(None),
    technologies_used: Optional[str] = Form(None),
    github_url: Optional[str] = Form(None),
    live_demo_url: Optional[str] = Form(None),
    is_featured: Optional[int] = Form(None),
    display_order: Optional[int] = Form(None),
    screenshot: Optional[UploadFile] = File(None),
    current_admin: dict = Depends(get_current_admin),
):
    with get_cursor() as (conn, cursor):
        cursor.execute("SELECT * FROM projects WHERE id = %s", (project_id,))
        existing = cursor.fetchone()
    if not existing:
        raise HTTPException(status_code=404, detail="Project not found.")

    fields = {}
    if name is not None:
        fields["name"] = name.strip()
    if description is not None:
        fields["description"] = description
    if highlights is not None:
        try:
            fields["highlights"] = json.dumps(json.loads(highlights))
        except Exception:
            raise HTTPException(status_code=400, detail="Invalid JSON for highlights.")
    if technologies_used is not None:
        try:
            fields["technologies_used"] = json.dumps(json.loads(technologies_used))
        except Exception:
            raise HTTPException(status_code=400, detail="Invalid JSON for technologies_used.")
    if github_url is not None:
        fields["github_url"] = github_url.strip()
    if live_demo_url is not None:
        fields["live_demo_url"] = live_demo_url.strip()
    if is_featured is not None:
        fields["is_featured"] = is_featured
    if display_order is not None:
        fields["display_order"] = display_order

    # Handle screenshot replacement
    if screenshot and screenshot.filename:
        new_path = await save_upload_file(
            screenshot, "projects", ALLOWED_IMAGE_TYPES, existing.get("screenshot_path")
        )
        fields["screenshot_path"] = new_path

    if not fields:
        raise HTTPException(status_code=400, detail="No fields to update.")

    set_clause = ", ".join(f"{k} = %s" for k in fields)
    values = list(fields.values()) + [project_id]

    with get_cursor(commit=True) as (conn, cursor):
        cursor.execute(
            f"UPDATE projects SET {set_clause}, updated_at = CURRENT_TIMESTAMP WHERE id = %s",
            values,
        )

    with get_cursor() as (conn, cursor):
        cursor.execute("SELECT * FROM projects WHERE id = %s", (project_id,))
        row = cursor.fetchone()
    return _enrich_project(row)


@router.delete("/{project_id}")
def delete_project(
    project_id: int,
    current_admin: dict = Depends(get_current_admin),
):
    with get_cursor() as (conn, cursor):
        cursor.execute("SELECT screenshot_path FROM projects WHERE id = %s", (project_id,))
        row = cursor.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Project not found.")

    with get_cursor(commit=True) as (conn, cursor):
        cursor.execute("DELETE FROM projects WHERE id = %s", (project_id,))

    delete_file(row.get("screenshot_path"))
    return {"message": "Project deleted successfully."}
