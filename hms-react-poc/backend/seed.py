"""Seed script: create an initial admin user for testing."""

import asyncio
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import select
from app.database import async_session_factory
from app.models.user import User, Profile
from app.auth.service import hash_password


async def seed():
    async with async_session_factory() as db:
        # Check if admin exists
        result = await db.execute(select(User).where(User.email == "admin@hms.local"))
        if result.scalar_one_or_none():
            print("Admin user already exists.")
            return

        user = User(
            email="admin@hms.local",
            name="HMS Admin",
            role="super_admin",
            status="Active",
            password_hash=hash_password("admin123"),
            employee_id="EMP-001",
        )
        db.add(user)
        await db.flush()

        profile = Profile(
            user_id=user.id,
            display_name="HMS Administrator",
        )
        db.add(profile)
        await db.commit()

        print(f"Admin user created: admin@hms.local / admin123 (ID: {user.id})")


if __name__ == "__main__":
    asyncio.run(seed())
