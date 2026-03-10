"""Billing models: Invoice, Payment, InsuranceClaim."""

import uuid
from typing import Optional
from datetime import date, datetime
from decimal import Decimal

from app.models.patient import Patient
from app.models.visit import Visit

from sqlalchemy import String, Date, Numeric, ForeignKey, CheckConstraint, DateTime
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column,relationship

from app.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class Invoice(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "invoices"
    __table_args__ = (
        CheckConstraint("status IN ('draft','finalized','sent','partial','paid','overdue','cancelled')", name="ck_inv_status"),
    )

    invoice_number: Mapped[str] = mapped_column(String, nullable=False, unique=True)
    patient_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("patients.id", ondelete="CASCADE"), nullable=True)
    visit_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("visits.id", ondelete="CASCADE"), nullable=True)
    patient_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    mrn: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    visit_number: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    invoice_date: Mapped[date] = mapped_column(Date, nullable=False)
    total_amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False, server_default="0")
    amount_paid: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False, server_default="0")
    balance_due: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False, server_default="0")
    status: Mapped[str] = mapped_column(String, nullable=False, server_default="draft")
    payment_type: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    patient: Mapped["Patient"] = relationship(
        back_populates="invoices"
    )
 
    visit: Mapped["Visit"] = relationship(
        back_populates="invoices"
    )
 
    payments: Mapped[list["Payment"]] = relationship(
        back_populates="invoice",
        cascade="all, delete-orphan"
    )
 
    insurance_claims: Mapped[list["InsuranceClaim"]] = relationship(
        back_populates="invoice",
        cascade="all, delete-orphan"
    )


class Payment(Base, UUIDPrimaryKeyMixin):
    __tablename__ = "payments"

    receipt_number: Mapped[str] = mapped_column(String, nullable=False, unique=True)
    invoice_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("invoices.id", ondelete="CASCADE"), nullable=True)
    patient_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    payment_method: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    payment_date: Mapped[date] = mapped_column(Date, nullable=False)
    status: Mapped[str] = mapped_column(String, nullable=False, server_default="completed")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    invoice: Mapped["Invoice"] = relationship(
        back_populates="payments"
    )


class InsuranceClaim(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "insurance_claims"
    __table_args__ = (
        CheckConstraint("status IN ('pending','partial','paid','denied')", name="ck_ic_status"),
    )

    claim_number: Mapped[str] = mapped_column(String, nullable=False, unique=True)
    invoice_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("invoices.id", ondelete="CASCADE"), nullable=True)
    patient_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    billed_amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False, server_default="0")
    allowed_amount: Mapped[Optional[Decimal]] = mapped_column(Numeric(12, 2), nullable=True, server_default="0")
    paid_amount: Mapped[Optional[Decimal]] = mapped_column(Numeric(12, 2), nullable=True, server_default="0")
    status: Mapped[str] = mapped_column(String, nullable=False, server_default="pending")

    invoice: Mapped["Invoice"] = relationship(
        back_populates="insurance_claims"
    )
