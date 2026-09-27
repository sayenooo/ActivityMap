from datetime import datetime, timedelta, timezone

from sqlalchemy import select

from app.db.session import SessionLocal
from app.models import Activity, Chat, User


DEMO_EMAIL = "demo-organizer@activitymap.local"


def seed_demo() -> None:
    now = datetime.now(timezone.utc)

    with SessionLocal() as db:
        user = db.scalar(select(User).where(User.email == DEMO_EMAIL))
        if user is None:
            user = User(
                display_name="ActivityMap Demo Organizer",
                email=DEMO_EMAIL,
                password_hash="DEMO_ORGANIZER_NOT_FOR_LOGIN",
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
                    "A demo activity used to verify the ActivityMap "
                    "Flutter → FastAPI → PostgreSQL MVP slice."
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
        else:
            activity.start_at = now - timedelta(minutes=30)
            activity.end_at = now + timedelta(hours=2)
            activity.status = "ACTIVE"

        chat = db.scalar(select(Chat).where(Chat.activity_id == activity.id))
        if chat is None:
            chat = Chat(activity_id=activity.id, status="ACTIVE")
            db.add(chat)
        else:
            chat.status = "ACTIVE"
            chat.scheduled_close_at = None
            chat.closed_at = None

        db.commit()
        print("Demo data is ready.")


if __name__ == "__main__":
    seed_demo()
