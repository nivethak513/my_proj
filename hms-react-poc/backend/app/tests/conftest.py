import os
import sys
import pytest_asyncio
from typing import AsyncGenerator
from sqlalchemy.ext.asyncio import (
    create_async_engine,
    AsyncSession,
    async_sessionmaker,
)

root = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
if root not in sys.path:
    sys.path.insert(0, root)

from app.main import app
from app.database import  get_db
from app.models.base import Base
from app.auth.dependencies import get_current_user

TEST_DATABASE_URL = os.environ.get(
    "TEST_DATABASE_URL",
    "postgresql+asyncpg://postgres:Nivetha17@localhost:5432/hms_db_test",
)

class FakeUser:
    id = "test-user"
    email = "test@example.com"
    is_active = True

async def override_get_current_user() -> FakeUser:
    return FakeUser()

# Override the dependency BEFORE any fixture runs
app.dependency_overrides[get_current_user] = override_get_current_user

# Try to import and override other auth dependencies if they exist
try:
    from app.auth.dependencies import get_current_active_user
    app.dependency_overrides[get_current_active_user] = override_get_current_user
except ImportError:
    pass

try:
    from app.auth.dependencies import get_superuser
    app.dependency_overrides[get_superuser] = override_get_current_user
except ImportError:
    pass

@pytest_asyncio.fixture(scope="function")
async def test_db() -> AsyncGenerator[AsyncSession, None]:
    engine = create_async_engine(TEST_DATABASE_URL, echo=False)
    
    # Import models so they register with Base
    import app.models
    
    # async with engine.begin() as conn:
    #     await conn.run_sync(Base.metadata.create_all)

    session_factory = async_sessionmaker(
        engine, class_=AsyncSession, expire_on_commit=False
    )

    async with session_factory() as session:
        yield session

    # async with engine.begin() as conn:
    #     await conn.run_sync(Base.metadata.drop_all)
    await engine.dispose()

@pytest_asyncio.fixture
async def client(test_db):
    async def override_get_db():
        yield test_db

    app.dependency_overrides[get_db] = override_get_db

    from httpx import AsyncClient, ASGITransport
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac