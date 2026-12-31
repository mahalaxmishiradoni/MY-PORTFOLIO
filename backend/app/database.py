"""
Database connection utilities using mysql-connector-python.
Credentials are loaded from the .env file.
"""

import os
import mysql.connector
from mysql.connector import Error
from dotenv import load_dotenv
from contextlib import contextmanager
from pathlib import Path

# Load .env using its absolute path so it works regardless of where
# uvicorn is started from (cwd-independent).
_ENV_PATH = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(dotenv_path=_ENV_PATH, override=True)

# Read password and convert empty string to None.
# mysql-connector-python sends "using password: YES" when password=""
# and "using password: NO" when password=None — MySQL with no root
# password requires the latter.
_raw_password = os.getenv("DB_PASSWORD", "")
_db_password = _raw_password if _raw_password else None

DB_CONFIG = {
    "host":      os.getenv("DB_HOST", "localhost"),
    "port":      int(os.getenv("DB_PORT", 3306)),
    "user":      os.getenv("DB_USER", "root"),
    "password":  _db_password,
    "database":  os.getenv("DB_NAME", "portfolio_db"),
    "charset":   "utf8mb4",
    "collation": "utf8mb4_unicode_ci",
    "autocommit": False,
}


def get_db_connection():
    """Return a new MySQL connection with dictionary cursor support."""
    try:
        conn = mysql.connector.connect(**DB_CONFIG)
        return conn
    except Error as e:
        raise RuntimeError(f"Database connection failed: {e}")


@contextmanager
def get_cursor(dictionary=True, commit=False):
    """
    Context manager that yields a cursor and handles commit/rollback/close.
    Usage:
        with get_cursor(commit=True) as (conn, cursor):
            cursor.execute(...)
    """
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=dictionary)
    try:
        yield conn, cursor
        if commit:
            conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        cursor.close()
        conn.close()


def test_connection():
    """Test database connectivity on startup."""
    try:
        with get_cursor() as (conn, cursor):
            cursor.execute("SELECT 1")
            cursor.fetchone()   # must consume the result before cursor closes
        print("[OK]  Database connection successful.")
    except Exception as e:
        print(f"[FAIL]  Database connection FAILED: {e}")
        print("        Make sure MySQL is running and .env credentials are correct.")
