"""RLS middleware: SET LOCAL for transaction-scoped user context."""

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession


async def set_rls_context(db: AsyncSession, user_id: str, user_role: str) -> None:
    """
    Set the current user ID and role for RLS policies.
    Uses SET LOCAL so it auto-reverts on transaction end.
    """
    await db.execute(text(f"SET LOCAL app.current_user_id = '{user_id}'"))
    await db.execute(text(f"SET LOCAL app.current_user_role = '{user_role}'"))
