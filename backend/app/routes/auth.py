"""
Authentication routes: login, password change, current user.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from pydantic import BaseModel

from app.auth import (
    create_access_token,
    get_current_admin,
    hash_password,
    verify_password,
)
from app.database import get_cursor

router = APIRouter(prefix="/api/auth", tags=["auth"])


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str


@router.post("/login")
def login(form_data: OAuth2PasswordRequestForm = Depends()):
    """Authenticate admin and return a JWT access token."""
    with get_cursor() as (conn, cursor):
        cursor.execute(
            "SELECT id, username, password_hash FROM admin_users WHERE username = %s LIMIT 1",
            (form_data.username,),
        )
        user = cursor.fetchone()

    if not user or not verify_password(form_data.password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = create_access_token({"sub": user["username"], "id": user["id"]})
    return {"access_token": token, "token_type": "bearer", "username": user["username"]}


@router.post("/change-password")
def change_password(
    request: ChangePasswordRequest,
    current_admin: dict = Depends(get_current_admin),
):
    """Change the admin password. Requires the current password."""
    username = current_admin.get("sub")
    with get_cursor() as (conn, cursor):
        cursor.execute(
            "SELECT id, password_hash FROM admin_users WHERE username = %s LIMIT 1",
            (username,),
        )
        user = cursor.fetchone()

    if not user or not verify_password(request.current_password, user["password_hash"]):
        raise HTTPException(status_code=400, detail="Current password is incorrect.")

    if len(request.new_password) < 6:
        raise HTTPException(status_code=400, detail="New password must be at least 6 characters.")

    new_hash = hash_password(request.new_password)
    with get_cursor(commit=True) as (conn, cursor):
        cursor.execute(
            "UPDATE admin_users SET password_hash = %s WHERE username = %s",
            (new_hash, username),
        )

    return {"message": "Password updated successfully."}


@router.get("/me")
def me(current_admin: dict = Depends(get_current_admin)):
    """Return the current authenticated admin's username."""
    return {"username": current_admin.get("sub"), "id": current_admin.get("id")}
