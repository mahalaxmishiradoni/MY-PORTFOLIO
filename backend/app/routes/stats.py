"""
Dashboard statistics route.
"""

from fastapi import APIRouter, Depends
from app.auth import get_current_admin
from app.database import get_cursor

router = APIRouter(prefix="/api/stats", tags=["stats"])


@router.get("")
def get_stats(current_admin: dict = Depends(get_current_admin)):
    """Return counts of key entities for the admin dashboard overview."""
    with get_cursor() as (conn, cursor):
        counts = {}
        tables = {
            "total_projects": "projects",
            "total_certificates": "certificates",
            "total_skills": "skills",
            "total_achievements": "achievements",
            "total_experience": "experience",
        }
        for key, table in tables.items():
            cursor.execute(f"SELECT COUNT(*) AS cnt FROM {table}")
            counts[key] = cursor.fetchone()["cnt"]

        cursor.execute(
            "SELECT COUNT(*) AS cnt FROM contact_messages WHERE is_read = 0"
        )
        counts["unread_messages"] = cursor.fetchone()["cnt"]

    return counts
