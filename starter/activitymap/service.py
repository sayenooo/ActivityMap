from datetime import timedelta

from fastapi import HTTPException
from sqlalchemy import func, select, update

from activitymap.models import Activity, AttendanceAudit, Participation
from activitymap.schemas import ActivityOut, ParticipationOut


def fail(code, message, status=409):
    raise HTTPException(status_code=status, detail={"code": code, "message": message})


def activity_or_404(db, activity_id, *, lock=False):
    if lock:
        # A write acquires a row lock on PostgreSQL and a writer lock on SQLite.
        # Every event mutation uses this lock before reading membership/capacity.
        result = db.execute(
            update(Activity)
            .where(Activity.id == activity_id)
            .values(revision=Activity.revision + 1)
            .execution_options(synchronize_session=False)
        )
        if result.rowcount != 1:
            fail("activity_not_found", "Activity not found", 404)
    activity = db.get(Activity, activity_id, populate_existing=True)
    if activity is None:
        fail("activity_not_found", "Activity not found", 404)
    return activity


def require_organizer(activity, user):
    if activity.organizer_id != user.id:
        fail("organizer_required", "Only this activity's organizer can do this", 403)


def require_before_start(activity, now):
    if activity.status == "cancelled":
        fail("activity_cancelled", "Activity was cancelled")
    if now >= activity.starts_at:
        fail("activity_started", "Joining and leaving close at the start time")


def participation_for(db, activity_id, user_id):
    return db.scalar(
        select(Participation).where(
            Participation.activity_id == activity_id, Participation.user_id == user_id
        )
    )


def count_members(db, activity_id, *, checked_in=False):
    query = (
        select(func.count())
        .select_from(Participation)
        .where(Participation.activity_id == activity_id, Participation.membership == "joined")
    )
    if checked_in:
        query = query.where(Participation.checked_in_at.is_not(None))
    return db.scalar(query)


def activity_out(db, activity, user, now):
    status = activity.status
    if status != "cancelled":
        status = (
            "completed"
            if now >= activity.ends_at
            else ("ongoing" if now >= activity.starts_at else "upcoming")
        )
    fields = {column.name: getattr(activity, column.name) for column in Activity.__table__.columns}
    fields.pop("revision")
    fields.pop("created_at")
    fields.update(
        status=status,
        joined_count=count_members(db, activity.id),
        checked_in_count=count_members(db, activity.id, checked_in=True),
        my_participation=participation_for(db, activity.id, user.id),
    )
    return ActivityOut.model_validate(fields)


def create_activity(db, data, user, now):
    if not now < data.starts_at <= now + timedelta(days=14):
        fail("invalid_publication_time", "Start must be in the next 14 days", 422)
    fields = data.model_dump()
    if data.attendance_mode == "manual":
        fields["check_in_opens_at"] = data.check_in_opens_at or data.starts_at - timedelta(
            minutes=30
        )
        fields["check_in_closes_at"] = data.check_in_closes_at or data.ends_at
        if not fields["check_in_opens_at"] < fields["check_in_closes_at"] <= data.ends_at:
            fail(
                "invalid_check_in_window",
                "Window must have positive length and close by event end",
                422,
            )
    activity = Activity(**fields, organizer_id=user.id, created_at=now)
    db.add(activity)
    db.commit()
    return activity_out(db, activity, user, now)


def join_activity(db, activity_id, user, clock):
    activity = activity_or_404(db, activity_id, lock=True)
    now = clock()
    require_before_start(activity, now)
    member = participation_for(db, activity_id, user.id)
    if member and member.membership == "joined":
        fail("already_joined", "You have already joined this activity")
    if count_members(db, activity_id) >= activity.capacity:
        fail("activity_full", "No places left")
    if member is None:
        member = Participation(activity_id=activity_id, user_id=user.id)
        db.add(member)
    member.membership = "joined"
    member.joined_at = now
    member.updated_at = now
    db.commit()
    return ParticipationOut.model_validate(member)


def leave_activity(db, activity_id, user, clock):
    activity = activity_or_404(db, activity_id, lock=True)
    now = clock()
    require_before_start(activity, now)
    member = participation_for(db, activity_id, user.id)
    if member is None or member.membership != "joined":
        fail("not_joined", "You are not an active participant")
    if member.checked_in_at is not None:
        db.add(
            AttendanceAudit(
                participation_id=member.id,
                actor_id=user.id,
                action="leave_reset",
                reason="Participant left before start; active attendance confirmation reset",
                previous_checked_in_at=member.checked_in_at,
                created_at=now,
            )
        )
    member.membership = "left"
    member.checked_in_at = None
    member.check_in_method = None
    member.confirmed_by = None
    member.updated_at = now
    db.commit()
    return ParticipationOut.model_validate(member)


def manual_check_in(db, activity_id, user_id, organizer, reason, clock):
    activity = activity_or_404(db, activity_id, lock=True)
    now = clock()
    require_organizer(activity, organizer)
    if activity.status == "cancelled" or now >= activity.ends_at:
        fail("check_in_closed", "Cancelled or completed activities reject confirmations")
    if activity.attendance_mode == "none":
        fail("attendance_disabled", "Attendance confirmation is disabled")
    if not activity.check_in_opens_at <= now < activity.check_in_closes_at:
        fail("check_in_closed", "Check-in window is not open")
    member = participation_for(db, activity_id, user_id)
    if member is None or member.membership != "joined":
        fail("not_joined", "The user must join first")
    duplicate = member.checked_in_at is not None
    if not duplicate:
        member.checked_in_at = now
        member.check_in_method = "manual"
        member.confirmed_by = organizer.id
        member.updated_at = now
        db.add(
            AttendanceAudit(
                participation_id=member.id,
                actor_id=organizer.id,
                action="manual_confirm",
                reason=reason,
                previous_checked_in_at=None,
                created_at=now,
            )
        )
    db.commit()
    return {
        "participation": ParticipationOut.model_validate(member),
        "already_confirmed": duplicate,
    }
