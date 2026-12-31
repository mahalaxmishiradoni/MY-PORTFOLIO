"""
File upload and management utilities.
Handles validation, storage, and cleanup of uploaded files.
"""

import os
import uuid
from pathlib import Path
from typing import Optional

from fastapi import HTTPException, UploadFile, status

# ---------------------------------------------------------------------------
# Allowed MIME types per upload category
# ---------------------------------------------------------------------------
ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/jpg", "image/png", "image/webp"}
ALLOWED_CERT_TYPES = {"image/jpeg", "image/jpg", "image/png", "image/webp", "application/pdf"}
ALLOWED_RESUME_TYPES = {"application/pdf"}

MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB

# Base upload directory (relative to main.py location)
BASE_UPLOAD_DIR = Path(__file__).resolve().parent.parent.parent / "uploads"


def _get_subfolder_path(subfolder: str) -> Path:
    """Return the absolute Path for a given upload subfolder, creating it if needed."""
    path = BASE_UPLOAD_DIR / subfolder
    path.mkdir(parents=True, exist_ok=True)
    return path


def _validate_file(upload_file: UploadFile, allowed_types: set, max_size: int = MAX_FILE_SIZE):
    """Raise HTTP 400 if file type or size is invalid."""
    content_type = upload_file.content_type or ""
    # Normalise jpeg
    if content_type == "image/jpeg":
        content_type = "image/jpeg"
    if content_type not in allowed_types:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File type '{content_type}' is not allowed. Allowed: {', '.join(allowed_types)}",
        )


async def save_upload_file(
    upload_file: UploadFile,
    subfolder: str,
    allowed_types: set = ALLOWED_IMAGE_TYPES,
    old_path: Optional[str] = None,
) -> str:
    """
    Validate, read, and save an uploaded file.

    Parameters
    ----------
    upload_file : UploadFile
        The incoming file from FastAPI.
    subfolder : str
        Subfolder inside uploads/ — e.g. "profile", "certificates".
    allowed_types : set
        Set of permitted MIME type strings.
    old_path : str, optional
        Relative path of the existing file to delete after a successful save.

    Returns
    -------
    str
        Relative path like "uploads/profile/abc123_photo.jpg"
    """
    _validate_file(upload_file, allowed_types)

    # Read file content
    content = await upload_file.read()

    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File size exceeds the {MAX_FILE_SIZE // (1024 * 1024)} MB limit.",
        )

    # Build a unique filename to avoid collisions
    ext = Path(upload_file.filename or "file").suffix.lower() or ".bin"
    unique_name = f"{uuid.uuid4().hex}{ext}"
    dest_folder = _get_subfolder_path(subfolder)
    dest_path = dest_folder / unique_name

    # Write file
    with open(dest_path, "wb") as f:
        f.write(content)

    # Delete old file only after successful write
    if old_path:
        delete_file(old_path)

    # Return relative path
    return f"uploads/{subfolder}/{unique_name}"


def delete_file(file_path: Optional[str]):
    """Safely delete a file given its relative path (e.g. 'uploads/profile/x.jpg')."""
    if not file_path:
        return
    abs_path = BASE_UPLOAD_DIR.parent / file_path
    try:
        if abs_path.exists():
            abs_path.unlink()
    except Exception:
        pass  # Non-fatal — log in production


def get_file_url(file_path: Optional[str]) -> Optional[str]:
    """Convert a relative storage path to a URL path served by /static."""
    if not file_path:
        return None
    return f"/static/{file_path}"
