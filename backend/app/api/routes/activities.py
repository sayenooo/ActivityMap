from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.repositories.activity_repository import ActivityRepository
from app.schemas.activity import ActivityRead
from app.services.activity_service import ActivityService


router = APIRouter()


def get_activity_service(db: Session = Depends(get_db)) -> ActivityService:
    return ActivityService(ActivityRepository(db))


@router.get("", response_model=list[ActivityRead])
def list_activities(
    service: ActivityService = Depends(get_activity_service),
) -> list[ActivityRead]:
    return [ActivityRead.model_validate(activity) for activity in service.list_discoverable()]


@router.get("/{activity_id}", response_model=ActivityRead)
def get_activity(
    activity_id: int,
    service: ActivityService = Depends(get_activity_service),
) -> ActivityRead:
    activity = service.get_by_id(activity_id)
    if activity is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Activity not found",
        )
    return ActivityRead.model_validate(activity)
