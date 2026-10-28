import os
from dataclasses import dataclass


@dataclass(frozen=True)
class Settings:
    auth_mode: str = "supabase"
    environment: str = "development"
    database_url: str = "sqlite:///./activitymap.db"
    supabase_url: str = ""
    cors_origins: tuple[str, ...] = ()

    @classmethod
    def from_env(cls):
        return cls(
            auth_mode=os.getenv("AUTH_MODE", "supabase"),
            environment=os.getenv("APP_ENV", "development"),
            database_url=os.getenv("DATABASE_URL", "sqlite:///./activitymap.db"),
            supabase_url=os.getenv("SUPABASE_URL", "").rstrip("/"),
            cors_origins=tuple(
                x.strip() for x in os.getenv("CORS_ORIGINS", "").split(",") if x.strip()
            ),
        )

    def validate(self):
        if self.auth_mode not in {"demo", "supabase"}:
            raise ValueError("AUTH_MODE must be demo or supabase")
        if self.auth_mode == "demo" and self.environment != "development":
            raise ValueError("Demo authentication is permitted only in APP_ENV=development")
        if self.auth_mode == "supabase" and not self.supabase_url.startswith("https://"):
            raise ValueError("Set SUPABASE_URL, or explicitly use AUTH_MODE=demo for local work")
        if self.environment != "development" and not self.database_url.startswith("postgresql+"):
            raise ValueError(
                "Production requires PostgreSQL and an explicitly configured DATABASE_URL"
            )
