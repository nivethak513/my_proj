"""Auth routes: login, register, me, refresh."""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db
from app.auth.schemas import LoginRequest, TokenResponse, UserInfo, RefreshRequest, RegisterRequest
from app.auth.service import verify_password, hash_password, create_token_pair, decode_token
from app.auth.dependencies import get_current_user
from app.models.user import User, Profile

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/login", response_model=TokenResponse)
async def login(body: LoginRequest, db: AsyncSession = Depends(get_db)):
    """Authenticate user with email + password, return JWT pair."""
    result = await db.execute(select(User).where(User.email == body.email))
    user = result.scalar_one_or_none()

    if user is None or not user.password_hash:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    if not verify_password(body.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    if user.status != "Active":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is inactive",
        )

    # Update last login
    user.last_login = datetime.now(timezone.utc)
    await db.flush()

    tokens = create_token_pair(str(user.id), user.email, user.role or "")
    return TokenResponse(**tokens)


@router.post("/register", response_model=TokenResponse)
async def register(body: RegisterRequest, db: AsyncSession = Depends(get_db)):
    """Register a new user account."""
    # Check if email already exists
    existing = await db.execute(select(User).where(User.email == body.email))
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered",
        )

    user = User(
        email=body.email,
        name=body.name,
        role=body.role or "receptionist",
        status="Active",
        password_hash=hash_password(body.password),
        employee_id=body.employee_id,
    )
    db.add(user)
    await db.flush()

    # Create profile
    profile = Profile(
        user_id=user.id,
        display_name=body.name,
    )
    db.add(profile)
    await db.flush()

    tokens = create_token_pair(str(user.id), user.email, user.role or "")
    return TokenResponse(**tokens)


@router.get("/me", response_model=UserInfo)
async def get_me(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    """Return the current authenticated user's info."""
    # Fetch profile
    result = await db.execute(select(Profile).where(Profile.user_id == user.id))
    profile = result.scalar_one_or_none()

    return UserInfo(
        id=user.id,
        user_id=user.user_id,
        email=user.email,
        name=user.name,
        role=user.role,
        status=user.status,
        employee_id=user.employee_id,
        hospital_ids=user.hospital_ids,
        department_ids=user.department_ids,
        permissions=user.permissions,
        avatar_url=profile.avatar_url if profile else None,
        display_name=profile.display_name if profile else user.name,
    )


@router.post("/refresh", response_model=TokenResponse)
async def refresh_token(body: RefreshRequest, db: AsyncSession = Depends(get_db)):
    """Issue new token pair from a valid refresh token."""
    payload = decode_token(body.refresh_token)
    if payload is None or payload.get("type") != "refresh":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token",
        )

    user_id = payload.get("sub")
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()

    if user is None or user.status != "Active":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found or inactive",
        )

    tokens = create_token_pair(str(user.id), user.email, user.role or "")
    return TokenResponse(**tokens)


@router.post("/logout")
async def logout():
    """Logout (client-side token removal). Server-side blacklisting can be added."""
    return {"message": "Logged out successfully"}
