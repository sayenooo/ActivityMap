from datetime import datetime, timezone

from app.models.chat import Chat
from app.models.participation import Participation
from app.repositories.participation_repository import ParticipationRepository


class ParticipationService:
    def __init__(self, repository: ParticipationRepository) -> None:
        self.repository = repository

    def join(
        self,
        *,
        user_id: int,
        activity_id: int,
    ) -> tuple[Participation, Chat]:
        activity = self.repository.get_activity(activity_id)
        if activity is None:
            raise ValueError("activity_not_found")

        now = datetime.now(timezone.utc)
        if activity.status in {"COMPLETED", "CANCELLED"} or activity.end_at <= now:
            raise ValueError("activity_inactive")

        existing = self.repository.get_participation(
            user_id=user_id,
            activity_id=activity_id,
        )
        if existing is not None and existing.status == "ACTIVE":
            raise ValueError("already_joined")

        if activity.capacity is not None:
            if self.repository.count_active(activity_id) >= activity.capacity:
                raise ValueError("activity_full")

        participation = self.repository.join(
            user_id=user_id,
            activity_id=activity_id,
        )
        chat = self.repository.ensure_chat(activity_id)
        self.repository.commit()
        return participation, chat

    def leave(self, *, user_id: int, activity_id: int) -> None:
        participation = self.repository.get_participation(
            user_id=user_id,
            activity_id=activity_id,
        )
        if participation is None or participation.status != "ACTIVE":
            raise ValueError("not_joined")

        self.repository.leave(participation)
        self.repository.commit()

    def get_chat_access(self, *, user_id: int, activity_id: int) -> Chat:
        participation = self.repository.get_participation(
            user_id=user_id,
            activity_id=activity_id,
        )
        if participation is None or participation.status != "ACTIVE":
            raise ValueError("not_joined")

        chat = self.repository.get_chat(activity_id)
        if chat is None:
            raise ValueError("chat_not_found")

        self.repository.close_chat_if_due(chat)
        if chat.status != "ACTIVE":
            self.repository.commit()
            raise ValueError("chat_closed")

        self.repository.commit()
        return chat
