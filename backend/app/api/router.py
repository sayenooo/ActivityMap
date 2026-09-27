from fastapi import APIRouter

from app.api.routes.activities import router as activities_router
from app.api.routes.auth import router as auth_router


api_router = APIRouter()
api_router.include_router(
    auth_router,
    prefix="/auth",
    tags=["auth"],
)
api_router.include_router(
    activities_router,
    prefix="/activities",
    tags=["activities"],
)
