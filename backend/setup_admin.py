"""
One-time setup script: creates the admin user with a hashed password.

Run once after importing the database schema:
    cd backend
    python setup_admin.py
"""

import os
from dotenv import load_dotenv
from passlib.context import CryptContext
import mysql.connector

load_dotenv()

DB_CONFIG = {
    "host":     os.getenv("DB_HOST", "localhost"),
    "port":     int(os.getenv("DB_PORT", 3306)),
    "user":     os.getenv("DB_USER", "root"),
    "password": os.getenv("DB_PASSWORD", ""),
    "database": os.getenv("DB_NAME", "portfolio_db"),
}

pwd_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")


def main():
    print("=== Admin Account Setup ===")
    username = input("Enter admin username [admin]: ").strip() or "admin"
    email    = input("Enter admin email (optional): ").strip() or None

    import getpass
    password = getpass.getpass("Enter admin password: ")
    if len(password) < 6:
        print("Error: Password must be at least 6 characters.")
        return

    confirm = getpass.getpass("Confirm password: ")
    if password != confirm:
        print("Error: Passwords do not match.")
        return

    hashed = pwd_ctx.hash(password)

    conn = mysql.connector.connect(**DB_CONFIG)
    cursor = conn.cursor()

    try:
        cursor.execute(
            """INSERT INTO admin_users (username, password_hash, email)
               VALUES (%s, %s, %s)
               ON DUPLICATE KEY UPDATE password_hash = %s, email = %s""",
            (username, hashed, email, hashed, email),
        )
        conn.commit()
        print(f"\n✅ Admin account '{username}' created/updated successfully.")
        print("   You can now log in at: http://localhost:8000/../frontend/admin/login.html")
    except Exception as e:
        conn.rollback()
        print(f"Error: {e}")
    finally:
        cursor.close()
        conn.close()


if __name__ == "__main__":
    main()
