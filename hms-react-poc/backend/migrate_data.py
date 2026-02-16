"""Migrate all data from old Supabase project to new one via REST API + asyncpg.
   Handles schema mismatches by filtering to only columns that exist in the new DB.
   Converts date/datetime strings to proper Python types for asyncpg."""

import asyncio
import json
import re
import urllib.request
from datetime import date, datetime, timezone
from typing import List, Dict, Any, Set, Tuple

from sqlalchemy import text
from app.database import async_session_factory

OLD_URL = "https://santvtiirempansmkgev.supabase.co/rest/v1"
OLD_KEY = "sb_publishable_lyZOLoHQc2L7IUzJbMpwlA_6nTcC8g5"

# Tables in dependency order (parents before children)
TABLES_ORDERED = [
    "hospitals",
    "departments",
    "wards",
    "beds",
    "application_settings",
    "printers",
    "label_templates",
    "medication_list",
    "test_name_list",
    "procedure_list",
    "users",
    "profiles",
    "user_roles",
    "rbac_permissions",
    "patients",
    "visits",
    "appointments",
    "queue_tokens",
    "clinical_notes",
    "vital_signs",
    "allergies",
    "medication_orders",
    "medication_administrations",
    "lab_orders",
    "lab_results",
    "lab_samples",
    "radiology_orders",
    "radiology_reports",
    "invoices",
    "payments",
    "insurance_claims",
    "print_jobs",
    "audit_logs",
]


async def get_table_columns(table: str) -> Dict[str, str]:
    """Get column names and their data types from the new database."""
    async with async_session_factory() as db:
        result = await db.execute(text(
            "SELECT column_name, data_type FROM information_schema.columns "
            "WHERE table_schema = 'public' AND table_name = :table"
        ), {"table": table})
        return {row[0]: row[1] for row in result.fetchall()}


def fetch_all_rows(table: str) -> List[Dict[str, Any]]:
    """Fetch all rows from old Supabase project via REST API (handles pagination)."""
    all_rows = []
    offset = 0
    limit = 500

    while True:
        url = f"{OLD_URL}/{table}?offset={offset}&limit={limit}"
        req = urllib.request.Request(url)
        req.add_header("apikey", OLD_KEY)
        req.add_header("Authorization", f"Bearer {OLD_KEY}")
        req.add_header("Prefer", "count=exact")

        try:
            with urllib.request.urlopen(req) as resp:
                data = json.loads(resp.read().decode())
                if not data:
                    break
                all_rows.extend(data)
                if len(data) < limit:
                    break
                offset += limit
        except Exception as e:
            print(f"  Warning: Could not fetch {table}: {e}")
            break

    return all_rows


ISO_DT_RE = re.compile(r"^\d{4}-\d{2}-\d{2}T")
ISO_DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
TIME_RE = re.compile(r"^\d{2}:\d{2}(:\d{2})?$")

from datetime import time as time_type


def convert_value(value: Any, col_type: str) -> Any:
    """Convert a value from the REST API to the proper Python type for asyncpg."""
    if value is None:
        return None
    # ARRAY columns — keep as Python lists
    if col_type == "ARRAY":
        if isinstance(value, list):
            return value
        if isinstance(value, str):
            try:
                parsed = json.loads(value)
                if isinstance(parsed, list):
                    return parsed
            except (json.JSONDecodeError, ValueError):
                pass
        return value
    # Dict/JSON columns
    if isinstance(value, dict):
        return json.dumps(value)
    if isinstance(value, list):
        return json.dumps(value)
    if isinstance(value, str):
        # Date columns
        if col_type == "date" and ISO_DATE_RE.match(value):
            return date.fromisoformat(value)
        # Time columns
        if col_type in ("time without time zone", "time with time zone") and TIME_RE.match(value):
            parts = value.split(":")
            return time_type(int(parts[0]), int(parts[1]), int(parts[2]) if len(parts) > 2 else 0)
        # Timestamp columns
        if "timestamp" in col_type and ISO_DT_RE.match(value):
            v = value.replace("Z", "+00:00")
            try:
                return datetime.fromisoformat(v)
            except ValueError:
                v = re.sub(r"\.\d+", "", v)
                return datetime.fromisoformat(v)
        # Boolean
        if col_type == "boolean":
            return value.lower() in ("true", "1", "t")
        # Numeric
        if col_type in ("integer", "bigint", "smallint"):
            try:
                return int(value)
            except ValueError:
                return value
        if col_type in ("numeric", "double precision", "real"):
            try:
                return float(value)
            except ValueError:
                return value
    return value


# Special column mappings for tables where old/new schemas differ
TABLE_ROW_TRANSFORMS = {
    "patients": lambda row: {
        **row,
        "name": row.get("full_name") or f"{row.get('first_name', '')} {row.get('last_name', '')}".strip() or "Unknown",
    },
}


def filter_row(row: Dict[str, Any], col_types: Dict[str, str], table: str = "") -> Dict[str, Any]:
    """Filter a row to only include columns that exist in the new schema, with type conversion."""
    # Apply table-specific transforms first
    if table in TABLE_ROW_TRANSFORMS:
        row = TABLE_ROW_TRANSFORMS[table](row)

    filtered = {}
    for k, v in row.items():
        if k in col_types:
            filtered[k] = convert_value(v, col_types[k])
    return filtered


async def insert_rows(table: str, rows: List[Dict[str, Any]], col_types: Dict[str, str]) -> int:
    """Insert rows into the new database one at a time."""
    if not rows:
        return 0

    inserted = 0
    first_error = None
    for row in rows:
        filtered = filter_row(row, col_types, table)
        if not filtered:
            continue

        cols = list(filtered.keys())
        col_str = ", ".join(f'"{c}"' for c in cols)
        val_str = ", ".join(f":{c}" for c in cols)
        sql = f'INSERT INTO "{table}" ({col_str}) VALUES ({val_str}) ON CONFLICT (id) DO NOTHING'

        async with async_session_factory() as db:
            try:
                await db.execute(text(sql), filtered)
                await db.commit()
                inserted += 1
            except Exception as e:
                await db.rollback()
                if first_error is None:
                    first_error = str(e)[:200]

    if first_error and inserted < len(rows):
        print(f"  Error sample: {first_error}")

    return inserted


async def migrate_table(table: str):
    """Fetch from old project, filter columns, insert into new."""
    print(f"\n>> Migrating: {table}")

    col_types = await get_table_columns(table)
    if not col_types:
        print(f"  Table not found in new DB, skipping")
        return

    rows = fetch_all_rows(table)
    print(f"  Fetched {len(rows)} rows from old project")

    if not rows:
        print(f"  Skipping (no data)")
        return

    # Show which columns will be dropped
    old_cols = set()
    for r in rows:
        old_cols.update(r.keys())
    dropped = old_cols - set(col_types.keys())
    if dropped:
        print(f"  Dropping extra columns: {dropped}")

    count = await insert_rows(table, rows, col_types)
    print(f"  Inserted {count}/{len(rows)} rows")


async def main():
    print("=" * 60)
    print("Starting data migration from old -> new Supabase project")
    print("=" * 60)

    # Disable FK checks temporarily
    async with async_session_factory() as db:
        await db.execute(text("SET session_replication_role = 'replica'"))
        await db.commit()

    # Clear existing data (except the raju user we seeded)
    async with async_session_factory() as db:
        for table in reversed(TABLES_ORDERED):
            if table == "users":
                await db.execute(text(f"DELETE FROM \"{table}\" WHERE email != 'raju@geakminds.com'"))
            elif table == "profiles":
                # Keep the profile for raju
                await db.execute(text(
                    f"DELETE FROM \"{table}\" WHERE user_id NOT IN "
                    f"(SELECT id FROM users WHERE email = 'raju@geakminds.com')"
                ))
            else:
                await db.execute(text(f'DELETE FROM "{table}"'))
        await db.commit()
    print("\nCleared existing data (kept raju@geakminds.com)")

    for table in TABLES_ORDERED:
        await migrate_table(table)

    # Re-enable FK checks
    async with async_session_factory() as db:
        await db.execute(text("SET session_replication_role = 'origin'"))
        await db.commit()

    # Print summary
    print("\n" + "=" * 60)
    print("SUMMARY")
    print("=" * 60)
    async with async_session_factory() as db:
        for table in TABLES_ORDERED:
            r = await db.execute(text(f'SELECT count(*) FROM "{table}"'))
            c = r.scalar()
            if c > 0:
                print(f"  {table}: {c} rows")

    print("\nMigration complete!")


if __name__ == "__main__":
    asyncio.run(main())
