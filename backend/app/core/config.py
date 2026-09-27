from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "ActivityMap API"
    database_url: str = "postgresql+psycopg://activitymap:activitymap@localhost:5432/activitymap"
    jwt_secret_key: str = "dev-only-change-me"
    access_token_expire_minutes: int = 1440

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
