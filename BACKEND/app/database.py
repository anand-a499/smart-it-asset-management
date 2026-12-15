import pymysql
from pymysql.cursors import DictCursor

from .config import DB_HOST, DB_NAME, DB_PASSWORD, DB_PORT, DB_USER


class DB:
    """Thin wrapper so routers can write db.execute(sql, params).fetchone()."""

    def __init__(self, conn):
        self.conn = conn

    def execute(self, sql, params=None):
        cur = self.conn.cursor()
        cur.execute(sql, params)
        return cur

    def commit(self):
        self.conn.commit()


def get_db():
    """One DB connection per request. Rolls back if an error occurs."""
    conn = pymysql.connect(
        host=DB_HOST, port=DB_PORT, user=DB_USER, password=DB_PASSWORD, database=DB_NAME,
        charset="utf8mb4", cursorclass=DictCursor, autocommit=False,
        init_command="SET time_zone = '+05:30'",  # IST
    )
    try:
        yield DB(conn)
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def update_row(db, table: str, row_id: int, values: dict):
    """Generic PATCH helper. Column names come from our own Pydantic models, never raw user input.
    MySQL has no RETURNING, so we update and then re-select. updated_at is set by the database."""
    assignments = ", ".join(f"{col} = %s" for col in values)
    db.execute(f"UPDATE {table} SET {assignments} WHERE id = %s", [*values.values(), row_id])
    return db.execute(f"SELECT * FROM {table} WHERE id = %s", (row_id,)).fetchone()