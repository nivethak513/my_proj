"""Alembic env.py — async migration runner."""

import asyncio
from logging.config import fileConfig

from sqlalchemy import pool
from sqlalchemy.engine import Connection
from sqlalchemy.ext.asyncio import async_engine_from_config
from alembic import context

# Import all models so Alembic detects them
from app.models.base import Base
from app.models.user import User, UserRole, RBACPermission, Profile
from app.models.patient import Patient
from app.models.visit import Visit
from app.models.clinical import ClinicalNote, VitalSign, Allergy
from app.models.medication import MedicationOrder, MedicationAdministration, MedicationList
from app.models.laboratory import LabOrder, LabResult, LabSample, TestNameList
from app.models.radiology import RadiologyOrder, RadiologyReport, ProcedureList
from app.models.billing import Invoice, Payment, InsuranceClaim
from app.models.queue import QueueToken
from app.models.appointment import Appointment
from app.models.infrastructure import Hospital, Department, Ward, Bed
from app.models.printer import Printer, LabelTemplate, PrintJob
from app.models.audit import AuditLog
from app.models.settings import ApplicationSetting

from app.config import settings as app_settings

config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

target_metadata = Base.metadata

# Override sqlalchemy.url with our DATABASE_URL
config.set_main_option("sqlalchemy.url", app_settings.DATABASE_URL.replace("%", "%%"))


def run_migrations_offline() -> None:
    url = config.get_main_option("sqlalchemy.url")
    context.configure(url=url, target_metadata=target_metadata, literal_binds=True)
    with context.begin_transaction():
        context.run_migrations()


def do_run_migrations(connection: Connection) -> None:
    context.configure(connection=connection, target_metadata=target_metadata)
    with context.begin_transaction():
        context.run_migrations()


async def run_async_migrations() -> None:
    connectable = async_engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )
    async with connectable.connect() as connection:
        await connection.run_sync(do_run_migrations)
    await connectable.dispose()


def run_migrations_online() -> None:
    asyncio.run(run_async_migrations())


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
