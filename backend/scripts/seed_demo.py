from datetime import datetime, timedelta, timezone

from sqlalchemy import select

from app.db.session import SessionLocal
from app.models import Activity, Chat, User


DEMO_EMAIL = "demo@activitymap.local"


def seed_demo() -> None:
    now = datetime.now(timezone.utc)

    with SessionLocal() as db:
        user = db.scalar(select(User).where(User.email == DEMO_EMAIL))
        if user is None:
            user = User(
                display_name="ActivityMap Demo",
                email=DEMO_EMAIL,
                password_hash="DEMO_ACCOUNT_NOT_FOR_LOGIN",
                role="USER",
            )
            db.add(user)
            db.flush()

        activity = db.scalar(
            select(Activity).where(
                Activity.organizer_id == user.id,
                Activity.title == "Campus Coding Meetup",
            )
        )

        if activity is None:
            activity = Activity(
                organizer_id=user.id,
                title="Campus Coding Meetup",
                description=(
                    "A small demo activity used to verify the ActivityMap "
                    "Flutter → FastAPI → PostgreSQL vertical slice."
                ),
                category="Study",
                latitude=37.5503,
                longitude=127.0730,
                location_name="Sejong University, Seoul",
                start_at=now - timedelta(minutes=30),
                end_at=now + timedelta(hours=2),
                capacity=20,
                status="ACTIVE",
            )
            db.add(activity)
            db.flush()
            db.add(Chat(activity_id=activity.id, status="ACTIVE"))

        db.commit()
        print("Demo data is ready.")


if __name__ == "__main__":
    seed_demo()
