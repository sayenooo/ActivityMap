from datetime import UTC, datetime
from uuid import uuid4

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    MetaData,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column
from sqlalchemy.types import TypeDecorator


def new_id():
    return str(uuid4())


class UTCDateTime(TypeDecorator):
    """Round-trip aware UTC values in SQLite and PostgreSQL."""

    impl = DateTime(timezone=True)
    cache_ok = True

    def process_bind_param(self, value, dialect):
        if value is None:
            return None
        if value.tzinfo is None:
            raise ValueError("Datetime must contain a timezone")
        value = value.astimezone(UTC)
        return value.replace(tzinfo=None) if dialect.name == "sqlite" else value

    def process_result_value(self, value, _dialect):
        if value is None:
            return None
        return value.replace(tzinfo=UTC) if value.tzinfo is None else value.astimezone(UTC)


class Base(DeclarativeBase):
    metadata = MetaData(schema="activitymap")


class User(Base):
    __tablename__ = "users"
    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    display_name: Mapped[str] = mapped_column(String(80))
    created_at: Mapped[datetime] = mapped_column(UTCDateTime())


class Activity(Base):
    __tablename__ = "activities"
    __table_args__ = (
        CheckConstraint("capacity BETWEEN 1 AND 10000", name="valid_capacity"),
        CheckConstraint("ends_at > starts_at", name="valid_activity_times"),
        CheckConstraint("latitude BETWEEN -90 AND 90", name="valid_latitude"),
        CheckConstraint("longitude BETWEEN -180 AND 180", name="valid_longitude"),
        CheckConstraint("attendance_mode IN ('none', 'manual')", name="valid_attendance_mode"),
        CheckConstraint("status IN ('published', 'cancelled')", name="valid_status"),
        CheckConstraint(
            "(check_in_opens_at IS NULL AND check_in_closes_at IS NULL "
            "AND attendance_mode = 'none') OR "
            "(check_in_opens_at IS NOT NULL AND check_in_closes_at IS NOT NULL "
            "AND attendance_mode = 'manual' AND check_in_opens_at < check_in_closes_at "
            "AND check_in_closes_at <= ends_at)",
            name="valid_check_in_window",
        ),
        Index("ix_activities_discovery", "status", "starts_at"),
    )
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    organizer_id: Mapped[str] = mapped_column(ForeignKey("users.id"), index=True)
    title: Mapped[str] = mapped_column(String(120))
    description: Mapped[str] = mapped_column(Text)
    category: Mapped[str] = mapped_column(String(40), index=True)
    location_name: Mapped[str] = mapped_column(String(200))
    latitude: Mapped[float]
    longitude: Mapped[float]
    starts_at: Mapped[datetime] = mapped_column(UTCDateTime())
    ends_at: Mapped[datetime] = mapped_column(UTCDateTime())
    capacity: Mapped[int]
    attendance_mode: Mapped[str] = mapped_column(String(16))
    check_in_opens_at: Mapped[datetime | None] = mapped_column(UTCDateTime())
    check_in_closes_at: Mapped[datetime | None] = mapped_column(UTCDateTime())
    status: Mapped[str] = mapped_column(String(16), default="published")
    revision: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime())


class Participation(Base):
    __tablename__ = "participations"
    __table_args__ = (
        UniqueConstraint("activity_id", "user_id", name="one_participation_per_user"),
        CheckConstraint("membership IN ('joined', 'left')", name="valid_membership"),
        CheckConstraint(
            "(checked_in_at IS NULL AND check_in_method IS NULL AND confirmed_by IS NULL) OR "
            "(checked_in_at IS NOT NULL AND check_in_method IS NOT NULL "
            "AND check_in_method = 'manual' "
            "AND confirmed_by IS NOT NULL AND membership = 'joined')",
            name="consistent_confirmation",
        ),
    )
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    activity_id: Mapped[str] = mapped_column(ForeignKey("activities.id"), index=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), index=True)
    membership: Mapped[str] = mapped_column(String(16), default="joined")
    joined_at: Mapped[datetime] = mapped_column(UTCDateTime())
    updated_at: Mapped[datetime] = mapped_column(UTCDateTime())
    checked_in_at: Mapped[datetime | None] = mapped_column(UTCDateTime())
    check_in_method: Mapped[str | None] = mapped_column(String(16))
    confirmed_by: Mapped[str | None] = mapped_column(ForeignKey("users.id"))


class AttendanceAudit(Base):
    __tablename__ = "attendance_audit"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    participation_id: Mapped[str] = mapped_column(ForeignKey("participations.id"), index=True)
    actor_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    action: Mapped[str] = mapped_column(String(40))
    reason: Mapped[str] = mapped_column(String(500))
    previous_checked_in_at: Mapped[datetime | None] = mapped_column(UTCDateTime())
    created_at: Mapped[datetime] = mapped_column(UTCDateTime())
