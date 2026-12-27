"""
ATLAS — Database Layer
Supports SQLite (local development) and PostgreSQL (production via Supabase/Neon).
"""
import aiosqlite
import os

DB_PATH = os.getenv("ATLAS_DB_PATH", os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "atlas.db"))

class DatabaseWrapper:
    def __init__(self, conn, is_postgres=False):
        self.conn = conn
        self.is_postgres = is_postgres
        self.cursor = None
        self.rows = None
        self._row_idx = 0

    async def execute(self, query, params=None):
        if params is None:
            params = ()
        params = list(params)

        # Translate ? placeholders to $1, $2 for PostgreSQL
        if self.is_postgres:
            parts = query.split('?')
            new_query = ""
            for i, part in enumerate(parts[:-1]):
                new_query += part + f"${i+1}"
            new_query += parts[-1]
            
            # Executing via asyncpg
            self.rows = await self.conn.fetch(new_query, *params)
            self._row_idx = 0
            return self
        else:
            # Executing via aiosqlite
            self.cursor = await self.conn.execute(query, params)
            return self

    async def fetchone(self):
        if self.is_postgres:
            if self.rows and self._row_idx < len(self.rows):
                row = self.rows[self._row_idx]
                self._row_idx += 1
                return dict(row) # Convert Record to dict so dict(user) works
            return None
        else:
            row = await self.cursor.fetchone()
            return row # aiosqlite Row supports dict(row)

    async def commit(self):
        if not self.is_postgres:
            await self.conn.commit()
        # asyncpg connection fetch/execute does not require manual commit for DML queries.

    async def close(self):
        await self.conn.close()

def database_url():
    url = os.getenv("DATABASE_URL", "").strip()
    if not url and os.getenv("ATLAS_PRODUCTION"):
        raise RuntimeError("DATABASE_URL is required in production")
    return url


async def init_db():
    """Initialize the database tables if they don't exist."""
    db_url = database_url()
    if db_url:
        import asyncpg
        if db_url.startswith("postgres://"):
            db_url = db_url.replace("postgres://", "postgresql://", 1)
        conn = await asyncpg.connect(db_url, timeout=5, command_timeout=8, statement_cache_size=0)
        try:
            await conn.execute("""
                CREATE TABLE IF NOT EXISTS users (
                    id TEXT PRIMARY KEY,
                    username TEXT NOT NULL,
                    email TEXT UNIQUE NOT NULL,
                    password_hash TEXT NOT NULL,
                    avatar_url TEXT DEFAULT '',
                    liked_movie_ids TEXT DEFAULT '[]',
                    preferences TEXT DEFAULT '{}',
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            """)
            print("PostgreSQL database initialized successfully.")
        finally:
            await conn.close()
    else:
        async with aiosqlite.connect(DB_PATH) as db:
            await db.execute("""
                CREATE TABLE IF NOT EXISTS users (
                    id TEXT PRIMARY KEY,
                    username TEXT NOT NULL,
                    email TEXT UNIQUE NOT NULL,
                    password_hash TEXT NOT NULL,
                    avatar_url TEXT DEFAULT '',
                    liked_movie_ids TEXT DEFAULT '[]',
                    preferences TEXT DEFAULT '{}',
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            """)
            await db.commit()
        print(f"SQLite database initialized at {DB_PATH}")

async def get_db():
    """Get an async database connection wrapper."""
    db_url = database_url()
    if db_url:
        import asyncpg
        if db_url.startswith("postgres://"):
            db_url = db_url.replace("postgres://", "postgresql://", 1)
        conn = await asyncpg.connect(db_url, timeout=5, command_timeout=8, statement_cache_size=0)
        return DatabaseWrapper(conn, is_postgres=True)
    else:
        db = await aiosqlite.connect(DB_PATH)
        db.row_factory = aiosqlite.Row
        return DatabaseWrapper(db, is_postgres=False)
