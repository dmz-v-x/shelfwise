"""Database access. The pool is created on first use, so the app (and the
tests) can start without MySQL; /ready reports whether MySQL is reachable."""
import threading

from mysql.connector import pooling

from . import config

_pool = None
_lock = threading.Lock()


def _get_pool():
    global _pool
    with _lock:
        if _pool is None:
            # time_zone UTC: timestamps come back in UTC no matter where MySQL runs.
            _pool = pooling.MySQLConnectionPool(pool_name="reviews", pool_size=10, time_zone="+00:00", **config.DB)
    return _pool


def query(sql, params=()):
    """Run a SELECT and return rows as dicts. %s placeholders are parameters
    (filled in safely by the driver, so no SQL injection)."""
    conn = _get_pool().get_connection()
    try:
        cur = conn.cursor(dictionary=True)
        cur.execute(sql, params)
        return cur.fetchall()
    finally:
        conn.close()  # returns the connection to the pool


def execute(sql, params=()):
    """Run an INSERT/UPDATE/DELETE and return the new row id."""
    conn = _get_pool().get_connection()
    try:
        cur = conn.cursor()
        cur.execute(sql, params)
        conn.commit()
        return cur.lastrowid
    finally:
        conn.close()


def ping():
    try:
        query("SELECT 1")
        return True
    except Exception:
        return False
