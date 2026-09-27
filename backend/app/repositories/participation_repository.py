from datetime import datetime, timezone

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.activity import Activity
from app.models.chat import Chat
from app.models.participation import Participation


class ParticipationRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get_activity(self, activity_id: int) -> Activity | None:
        return self.db.get(Activity, activity_id)

    def get_participation(
        self,
        *,
        user_id: int,
        activity_id: int,
    ) -> Participation | None:
        statement = select(Participation).where(
            Participation.user_id == user_id,
            Participation.activity_id == activity_id,
        )
        return self.db.scalar(statement)

    def count_active(self, activity_id: int) -> int:
        statement = select(func.count(Participation.id)).where(
            Participation.activity_id == activity_id,
            Participation.status == "ACTIVE",
        )
        return int(self.db.scalar(statement) or 0)

    def get_chat(self, activity_id: int) -> Chat | None:
        statement = select(Chat).where(Chat.activity_id == activity_id)
        return self.db.scalar(statement)

    def ensure_chat(self, activity_id: int) -> Chat:
        chat = self.get_chat(activity_id)
        if chat is None:
            chat = Chat(activity_id=activity_id, status="ACTIVE")
            self.db.add(chat)
            self.db.flush()
        return chat

    def join(self, *, user_id: int, activity_id: int) -> Participation:
        now = datetime.now(timezone.utc)
        participation = self.get_participation(
            user_id=user_id,
            activity_id=activity_id,
        )
        if participation is None:
            participation = Participation(
                user_id=user_id,
                activity_id=activity_id,
                status="ACTIVE",
            )
            self.db.add(participation)
            self.db.flush()
            return participation

        participation.status = "ACTIVE"
        participation.joined_at = now
        participation.left_at = None
        self.db.flush()
        return participation

    def leave(self, participation: Participation) -> None:
        participation.status = "LEFT"
        participation.left_at = datetime.now(timezone.utc)
        self.db.flush()

    def close_chat_if_due(self, chat: Chat) -> None:
        now = datetime.now(timezone.utc)
        if (
            chat.status == "ACTIVE"
            and chat.scheduled_close_at is not None
            and chat.scheduled_close_at <= now
        ):
            chat.status = "CLOSED"
            chat.closed_at = now
            self.db.flush()

    def commit(self) -> None:
        self.db.commit()
