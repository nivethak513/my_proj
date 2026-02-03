import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base


def get_database_url() -> str:
    """
    Build database URL for:
    1) Cloud Run + Cloud SQL (Unix socket)
    2) Local Docker Compose
    3) Explicit DATABASE_URL override
    """

    # 1️⃣ Explicit override (highest priority)
    database_url = os.getenv("DATABASE_URL")
    if database_url:
        return database_url

    # 2️⃣ Cloud Run + Cloud SQL connector (Unix socket)
    cloudsql = os.getenv("CLOUDSQL_CONNECTION_NAME")
    if cloudsql:
        return (
            f"postgresql+psycopg2://"
            f"{os.getenv('DB_USER')}:{os.getenv('DB_PASS')}"
            f"@/{os.getenv('DB_NAME')}?host=/cloudsql/{cloudsql}"
        )

    # 3️⃣ Local Docker Compose fallback
    return "postgresql+psycopg2://hocs_user:hocs_pass@db:5432/hocs_db"


DATABASE_URL = get_database_url()

engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True,
)

SessionLocal = sessionmaker(
    bind=engine,
    autocommit=False,
    autoflush=False,
)

Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
