from datetime import datetime

from pydantic import BaseModel


class JoinResponse(BaseModel):
    participation_id: int
    activity_id: int
    chat_id: int
    chat_status: str


class ChatAccessResponse(BaseModel):
    activity_id: int
    chat_id: int
    chat_status: str
    can_chat: bool
    scheduled_close_at: datetime | None


class LeaveResponse(BaseModel):
    activity_id: int
    status: str
