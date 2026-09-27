from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.repositories.activity_repository import ActivityRepository
from app.repositories.participation_repository import ParticipationRepository
from app.schemas.activity import ActivityRead
from app.schemas.participation import ChatAccessResponse, JoinResponse, LeaveResponse
from app.services.activity_service import ActivityService
from app.services.participation_service import ParticipationService


router = APIRouter()


def get_activity_service(db: Session = Depends(get_db)) -> ActivityService:
    return ActivityService(ActivityRepository(db))


def get_participation_service(
    db: Session = Depends(get_db),
) -> ParticipationService:
    return ParticipationService(ParticipationRepository(db))


def participation_error(exc: ValueError) -> HTTPException:
    code = str(exc)
    mapping = {
        "activity_not_found": (404, "Activity not found"),
        "activity_inactive": (409, "Activity is no longer joinable"),
        "already_joined": (409, "You already joined this activity"),
        "activity_full": (409, "Activity has reached capacity"),
        "not_joined": (403, "Join the activity before accessing its chat"),
        "chat_not_found": (404, "Activity chat was not found"),
        "chat_closed": (410, "This activity chat is closed"),
    }
    status_code, detail = mapping.get(code, (400, "Participation request failed"))
    return HTTPException(status_code=status_code, detail=detail)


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


@router.post(
    "/{activity_id}/join",
    response_model=JoinResponse,
    status_code=status.HTTP_201_CREATED,
)
def join_activity(
    activity_id: int,
    current_user: User = Depends(get_current_user),
    service: ParticipationService = Depends(get_participation_service),
) -> JoinResponse:
    try:
        participation, chat = service.join(
            user_id=current_user.id,
            activity_id=activity_id,
        )
    except ValueError as exc:
        raise participation_error(exc) from exc

    return JoinResponse(
        participation_id=participation.id,
        activity_id=activity_id,
        chat_id=chat.id,
        chat_status=chat.status,
    )


@router.delete("/{activity_id}/join", response_model=LeaveResponse)
def leave_activity(
    activity_id: int,
    current_user: User = Depends(get_current_user),
    service: ParticipationService = Depends(get_participation_service),
) -> LeaveResponse:
    try:
        service.leave(user_id=current_user.id, activity_id=activity_id)
    except ValueError as exc:
        raise participation_error(exc) from exc

    return LeaveResponse(activity_id=activity_id, status="LEFT")


@router.get("/{activity_id}/chat-access", response_model=ChatAccessResponse)
def chat_access(
    activity_id: int,
    current_user: User = Depends(get_current_user),
    service: ParticipationService = Depends(get_participation_service),
) -> ChatAccessResponse:
    try:
        chat = service.get_chat_access(
            user_id=current_user.id,
            activity_id=activity_id,
        )
    except ValueError as exc:
        raise participation_error(exc) from exc

    return ChatAccessResponse(
        activity_id=activity_id,
        chat_id=chat.id,
        chat_status=chat.status,
        can_chat=True,
        scheduled_close_at=chat.scheduled_close_at,
    )
