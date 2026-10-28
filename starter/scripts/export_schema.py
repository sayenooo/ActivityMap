"""Generate the initial migration. Do not rerun an applied initial migration."""

import sys
from pathlib import Path

from sqlalchemy.dialects import postgresql
from sqlalchemy.schema import CreateIndex, CreateTable

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from activitymap.models import Base  # noqa: E402


def main():
    dialect = postgresql.dialect()
    statements = [
        "-- ActivityMap milestone 1. Run as the database owner in a new Supabase project.",
        "-- Apply once. Future schema changes need numbered incremental migrations.",
        "BEGIN;",
        "CREATE SCHEMA activitymap;",
        "SET LOCAL search_path TO activitymap;",
        "REVOKE ALL ON SCHEMA activitymap FROM PUBLIC, anon, authenticated;",
    ]
    for table in Base.metadata.sorted_tables:
        statements.append(str(CreateTable(table).compile(dialect=dialect)).strip() + ";")
        for index in sorted(table.indexes, key=lambda item: item.name):
            statements.append(str(CreateIndex(index).compile(dialect=dialect)).strip() + ";")
        statements.append(f"ALTER TABLE activitymap.{table.name} ENABLE ROW LEVEL SECURITY;")
    statements.extend(
        [
            "REVOKE ALL ON ALL TABLES IN SCHEMA activitymap FROM PUBLIC, anon, authenticated;",
            "-- No Data API policies in this stage: all data access goes through FastAPI.",
            "-- The server-only SQL connection checks the authenticated user's rights.",
            "COMMIT;",
        ]
    )
    destination = Path(__file__).resolve().parents[1] / "supabase/migrations/001_initial.sql"
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_text("\n\n".join(statements) + "\n")
    print(destination)


if __name__ == "__main__":
    main()
