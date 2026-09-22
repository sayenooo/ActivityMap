from datetime import datetime

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    String,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class Participation(Base):
    __tablename__ = "participations"
    __table_args__ = (
        UniqueConstraint("user_id", "activity_id", name="uq_participation_user_activity"),
        CheckConstraint(
            "(status = 'ACTIVE' AND left_at IS NULL) OR "
            "(status = 'LEFT' AND left_at IS NOT NULL)",
            name="ck_participation_status_left_at",
        ),
        Index("idx_participations_activity_status", "activity_id", "status"),
        Index("idx_participations_user_status", "user_id", "status"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("users.id"), nullable=False)
    activity_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("activities.id"), nullable=False
    )
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="ACTIVE")
    joined_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    left_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    user = relationship("User", back_populates="participations")
    activity = relationship("Activity", back_populates="participations")
