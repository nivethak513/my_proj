"""ApplicationSetting model."""

from typing import Optional

from sqlalchemy import String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class ApplicationSetting(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "application_settings"

    key: Mapped[str] = mapped_column(String, nullable=False, unique=True)
    value: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    category: Mapped[str] = mapped_column(String, nullable=False, server_default="general")
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
