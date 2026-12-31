"""
Contact form and messages management routes.
"""

import re
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, field_validator

from app.auth import get_current_admin
from app.database import get_cursor

router = APIRouter(prefix="/api/contact", tags=["contact"])

EMAIL_RE = re.compile(r"^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$")


class ContactMessage(BaseModel):
    name: str
    email: str
    subject: Optional[str] = ""
    message: str

    @field_validator("name")
    @classmethod
    def name_not_empty(cls, v):
        if not v.strip():
            raise ValueError("Name is required.")
        return v.strip()

    @field_validator("email")
    @classmethod
    def email_valid(cls, v):
        if not EMAIL_RE.match(v.strip()):
            raise ValueError("A valid email address is required.")
        return v.strip().lower()

    @field_validator("message")
    @classmethod
    def message_not_empty(cls, v):
        if not v.strip():
            raise ValueError("Message is required.")
        if len(v.strip()) < 10:
            raise ValueError("Message must be at least 10 characters.")
        return v.strip()


@router.post("/send", status_code=201)
def send_message(data: ContactMessage):
    """Public endpoint — save a contact form submission."""
    with get_cursor(commit=True) as (conn, cursor):
        cursor.execute(
            """INSERT INTO contact_messages (name, email, subject, message)
               VALUES (%s, %s, %s, %s)""",
            (data.name, data.email, data.subject or "", data.message),
        )
    return {"message": "Your message has been sent successfully. Thank you!"}


@router.get("/messages")
def get_messages(current_admin: dict = Depends(get_current_admin)):
    """Protected — list all contact messages."""
    with get_cursor() as (conn, cursor):
        cursor.execute(
            "SELECT * FROM contact_messages ORDER BY created_at DESC"
        )
        return cursor.fetchall()


@router.put("/messages/{msg_id}/read")
def mark_read(
    msg_id: int,
    current_admin: dict = Depends(get_current_admin),
):
    with get_cursor() as (conn, cursor):
        cursor.execute("SELECT id FROM contact_messages WHERE id = %s", (msg_id,))
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Message not found.")

    with get_cursor(commit=True) as (conn, cursor):
        cursor.execute(
            "UPDATE contact_messages SET is_read = 1 WHERE id = %s", (msg_id,)
        )
    return {"message": "Marked as read."}


@router.delete("/messages/{msg_id}")
def delete_message(
    msg_id: int,
    current_admin: dict = Depends(get_current_admin),
):
    with get_cursor() as (conn, cursor):
        cursor.execute("SELECT id FROM contact_messages WHERE id = %s", (msg_id,))
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Message not found.")

    with get_cursor(commit=True) as (conn, cursor):
        cursor.execute("DELETE FROM contact_messages WHERE id = %s", (msg_id,))

    return {"message": "Message deleted."}
