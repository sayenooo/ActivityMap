from collections.abc import Callable
from contextlib import asynccontextmanager
from datetime import UTC, datetime
from typing import Annotated
from uuid import UUID

from fastapi import Depends, FastAPI, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from activitymap import service
from activitymap.auth import bearer, ensure_user, make_jwks_client, resolve_identity
from activitymap.config import Settings
from activitymap.database import make_database
from activitymap.models import Activity, AttendanceAudit, Base, Participation, User
from activitymap.schemas import (
    ActivityCreate,
    ActivityOut,
    AuditOut,
    ConfirmationOut,
    ManualConfirmation,
    ParticipationOut,
    UserOut,
)


def database_session(request: Request):
    with request.app.state.session_factory() as db:
        try:
            yield db
        except Exception:
            db.rollback()
            raise


def current_time(request: Request):
    return request.app.state.clock()


def current_clock(request: Request):
    return request.app.state.clock


Db = Annotated[Session, Depends(database_session)]
Now = Annotated[datetime, Depends(current_time)]
Clock = Annotated[Callable[[], datetime], Depends(current_clock)]


def current_user(
    request: Request,
    db: Db,
    now: Now,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
):
    user_id, name = resolve_identity(request, credentials)
    return ensure_user(db, user_id, name, now)


CurrentUser = Annotated[User, Depends(current_user)]


def create_app(settings: Settings | None = None):
    settings = settings or Settings.from_env()
    settings.validate()
    engine, session_factory = make_database(settings.database_url)

    @asynccontextmanager
    async def lifespan(_app):
        if settings.auth_mode == "demo":
            Base.metadata.create_all(engine)
        yield
        engine.dispose()

    app = FastAPI(
        title="ActivityMap API",
        version="0.1.0",
        lifespan=lifespan,
        description="First vertical slice: activities, membership and manual attendance.",
    )
    app.state.settings = settings
    app.state.session_factory = session_factory
    app.state.engine = engine
    app.state.clock = lambda: datetime.now(UTC)
    if settings.auth_mode == "supabase":
        app.state.jwt_keys = make_jwks_client(settings.supabase_url)
    if settings.cors_origins:
        app.add_middleware(
            CORSMiddleware,
            allow_origins=list(settings.cors_origins),
            allow_methods=["GET", "POST"],
            allow_headers=["Authorization", "Content-Type"],
        )

    @app.get("/health", tags=["system"])
    def health():
        return {"status": "ok", "auth_mode": settings.auth_mode, "version": "0.1.0"}

    @app.get("/me", response_model=UserOut, tags=["users"])
    def me(user: CurrentUser):
        return user

    @app.post("/activities", response_model=ActivityOut, status_code=201, tags=["activities"])
    def create_activity(data: ActivityCreate, db: Db, user: CurrentUser, now: Now):
        return service.create_activity(db, data, user, now)

    @app.get("/activities", response_model=list[ActivityOut], tags=["activities"])
    def list_activities(
        db: Db,
        user: CurrentUser,
        now: Now,
        category: Annotated[str | None, Query(max_length=40)] = None,
        limit: Annotated[int, Query(ge=1, le=100)] = 50,
        offset: Annotated[int, Query(ge=0)] = 0,
    ):
        query = select(Activity).where(Activity.status == "published", Activity.starts_at > now)
        if category is not None:
            query = query.where(Activity.category == category)
        activities = db.scalars(
            query.order_by(Activity.starts_at, Activity.id).limit(limit).offset(offset)
        )
        return [service.activity_out(db, item, user, now) for item in activities]

    @app.get("/me/activities", response_model=list[ActivityOut], tags=["users"])
    def my_activities(
        db: Db,
        user: CurrentUser,
        now: Now,
        limit: Annotated[int, Query(ge=1, le=100)] = 50,
        offset: Annotated[int, Query(ge=0)] = 0,
    ):
        membership_ids = select(Participation.activity_id).where(
            Participation.user_id == user.id, Participation.membership == "joined"
        )
        query = (
            select(Activity)
            .where(or_(Activity.organizer_id == user.id, Activity.id.in_(membership_ids)))
            .order_by(Activity.starts_at.desc(), Activity.id)
            .limit(limit)
            .offset(offset)
        )
        return [service.activity_out(db, item, user, now) for item in db.scalars(query)]

    @app.get("/activities/{activity_id}", response_model=ActivityOut, tags=["activities"])
    def get_activity(activity_id: UUID, db: Db, user: CurrentUser, now: Now):
        return service.activity_out(db, service.activity_or_404(db, str(activity_id)), user, now)

    @app.post(
        "/activities/{activity_id}/join", response_model=ParticipationOut, tags=["participation"]
    )
    def join(activity_id: UUID, db: Db, user: CurrentUser, clock: Clock):
        return service.join_activity(db, str(activity_id), user, clock)

    @app.post(
        "/activities/{activity_id}/leave", response_model=ParticipationOut, tags=["participation"]
    )
    def leave(activity_id: UUID, db: Db, user: CurrentUser, clock: Clock):
        return service.leave_activity(db, str(activity_id), user, clock)

    @app.post("/activities/{activity_id}/cancel", response_model=ActivityOut, tags=["organizer"])
    def cancel(activity_id: UUID, db: Db, user: CurrentUser, clock: Clock):
        item = service.activity_or_404(db, str(activity_id), lock=True)
        service.require_organizer(item, user)
        now = clock()
        if now >= item.ends_at:
            service.fail("activity_completed", "A completed activity cannot be cancelled")
        item.status = "cancelled"
        db.commit()
        return service.activity_out(db, item, user, now)

    @app.get(
        "/activities/{activity_id}/participants",
        response_model=list[ParticipationOut],
        tags=["organizer"],
    )
    def participants(
        activity_id: UUID,
        db: Db,
        user: CurrentUser,
        limit: Annotated[int, Query(ge=1, le=100)] = 50,
        offset: Annotated[int, Query(ge=0)] = 0,
    ):
        item = service.activity_or_404(db, str(activity_id))
        service.require_organizer(item, user)
        return db.scalars(
            select(Participation)
            .where(Participation.activity_id == item.id, Participation.membership == "joined")
            .order_by(Participation.joined_at, Participation.id)
            .limit(limit)
            .offset(offset)
        ).all()

    @app.post(
        "/activities/{activity_id}/attendance/{user_id}/confirm",
        response_model=ConfirmationOut,
        tags=["organizer"],
    )
    def confirm(
        activity_id: UUID,
        user_id: UUID,
        data: ManualConfirmation,
        db: Db,
        user: CurrentUser,
        clock: Clock,
    ):
        return service.manual_check_in(db, str(activity_id), str(user_id), user, data.reason, clock)

    @app.get(
        "/activities/{activity_id}/attendance-audit",
        response_model=list[AuditOut],
        tags=["organizer"],
    )
    def audit(
        activity_id: UUID,
        db: Db,
        user: CurrentUser,
        limit: Annotated[int, Query(ge=1, le=100)] = 50,
        offset: Annotated[int, Query(ge=0)] = 0,
    ):
        item = service.activity_or_404(db, str(activity_id))
        service.require_organizer(item, user)
        return db.scalars(
            select(AttendanceAudit)
            .join(Participation, AttendanceAudit.participation_id == Participation.id)
            .where(Participation.activity_id == item.id)
            .order_by(AttendanceAudit.created_at, AttendanceAudit.id)
            .limit(limit)
            .offset(offset)
        ).all()

    return app
