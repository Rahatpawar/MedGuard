import sqlite3, json
from pathlib import Path
BASE = Path(__file__).parent
DB = BASE / "data" / "app.db"
STORE = BASE / "storage"

def _c():
    c = sqlite3.connect(DB); c.row_factory = sqlite3.Row; return c

def init():
    DB.parent.mkdir(exist_ok=True); STORE.mkdir(exist_ok=True)
    x("""CREATE TABLE IF NOT EXISTS analyses(id INTEGER PRIMARY KEY AUTOINCREMENT, filename TEXT,
         created_at TEXT, mode TEXT, screening_score REAL, risk_level TEXT, method TEXT,
         processing_ms REAL, status TEXT, result_json TEXT)""")
    x("""CREATE TABLE IF NOT EXISTS robustness_runs(id INTEGER PRIMARY KEY AUTOINCREMENT,
         created_at TEXT, n_images INTEGER, result_json TEXT)""")

def x(sql, args=()):
    c = _c()
    try:
        cur = c.execute(sql, args); c.commit(); return cur.lastrowid
    finally:
        c.close()

def rows(sql, args=()):
    c = _c()
    try:
        return [dict(r) for r in c.execute(sql, args).fetchall()]
    finally:
        c.close()

def one(sql, args=()):
    r = rows(sql, args); return r[0] if r else None
