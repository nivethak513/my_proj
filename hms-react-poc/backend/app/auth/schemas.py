"""Auth Pydantic schemas."""

from pydantic import BaseModel, EmailStr
from typing import Optional
import uuid


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int


class RefreshRequest(BaseModel):
    refresh_token: str


class UserInfo(BaseModel):
    id: uuid.UUID
    user_id: Optional[uuid.UUID] = None
    email: str
    name: str
    role: Optional[str] = None
    status: str = "Active"
    employee_id: Optional[str] = None
    hospital_ids: Optional[list] = None
    department_ids: Optional[list] = None
    permissions: Optional[dict] = None
    avatar_url: Optional[str] = None
    display_name: Optional[str] = None

    model_config = {"from_attributes": True}


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: Optional[str] = "receptionist"
    employee_id: Optional[str] = None
