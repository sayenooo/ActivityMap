from fastapi import FastAPI

from app.api.routes.health import router as health_router
from app.core.config import settings


app = FastAPI(
    title=settings.app_name,
    version="0.1.0",
)


@app.get("/")
def root() -> dict[str, str]:
    return {
        "message": "ActivityMap API is running",
        "docs": "/docs",
        "health": "/health",
    }


app.include_router(health_router)
