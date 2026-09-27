from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.activity import Activity


class ActivityRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def list_discoverable(self, now: datetime | None = None) -> list[Activity]:
        current_time = now or datetime.now(timezone.utc)
        statement = (
            select(Activity)
            .where(
                Activity.status.in_(("UPCOMING", "ACTIVE")),
                Activity.end_at > current_time,
            )
            .order_by(Activity.start_at.asc())
        )
        return list(self.db.scalars(statement).all())

    def get_by_id(self, activity_id: int) -> Activity | None:
        return self.db.get(Activity, activity_id)
