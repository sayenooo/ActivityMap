"""Validated request models for the campus pilot."""
from datetime import datetime, timedelta
import unicodedata
import re
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator


class Request(BaseModel):
    model_config = ConfigDict(extra='forbid')


class AttendanceCorrectionV302(Request):
    expected_revision: int = Field(ge=0, le=9007199254740991, strict=True)
    new_status: Literal['JOINED', 'CHECKED_IN']
    reason: str = Field(min_length=1, max_length=500)

    @field_validator('reason')
    @classmethod
    def clean_reason(cls, value: str) -> str:
        reason = value.strip()
        if not reason or any(unicodedata.category(ch).startswith('C') for ch in reason):
            raise ValueError('A valid correction reason is required')
        return reason


class Register(Request):
    display_name: str = Field(min_length=1, max_length=80)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    # Optional for old API callers; the new mobile registration requires it.
    username: str | None = None

    @field_validator('username')
    @classmethod
    def valid_username(cls, value: str | None) -> str | None:
        if value is None:
            return None
        name = value.strip().lower().removeprefix('@')
        if not re.fullmatch(r'[a-z][a-z0-9_]{2,29}', name):
            raise ValueError('Username must start with a letter and contain 3–30 letters, numbers or underscores')
        return name


class Login(Request):
    # Legacy email payloads still work. New clients use identifier, which can
    # be an email, a username or @username.
    email: EmailStr | None = None
    identifier: str | None = Field(default=None, min_length=3, max_length=254)
    password: str

    @model_validator(mode='after')
    def exactly_one_identifier(self):
        if (self.email is None) == (self.identifier is None):
            raise ValueError('Provide email or username')
        if self.identifier is not None:
            self.identifier = self.identifier.strip()
            if not self.identifier:
                raise ValueError('Email or username is required')
        return self


class UsernameUpdate(Request):
    username: str = Field(min_length=3, max_length=31)

    @field_validator('username')
    @classmethod
    def valid_username(cls, value: str) -> str:
        name = value.strip().lower().removeprefix('@')
        if not re.fullmatch(r'[a-z][a-z0-9_]{2,29}', name):
            raise ValueError('Username must start with a letter and contain 3–30 letters, numbers or underscores')
        return name


class Refresh(Request):
    refresh_token: str = Field(min_length=1, max_length=8192, pattern=r'^\S+$')


class ForgotPassword(Request):
    email: EmailStr


class CompletePasswordReset(Request):
    access_token: str = Field(min_length=20, max_length=8192)
    password: str = Field(min_length=8, max_length=128)


class Identity(BaseModel):
    id: str
    token: str
    display_name: str | None = None


class ProfileUpdate(Request):
    display_name: str = Field(min_length=1, max_length=80)

    @field_validator('display_name')
    @classmethod
    def validate_display_name(cls, value: str) -> str:
        trimmed = value.strip()
        if not trimmed or len(trimmed) > 80:
            raise ValueError('Enter a display name between 1 and 80 characters')
        if any(unicodedata.category(char).startswith('C') for char in trimmed):
            raise ValueError('Display name cannot include control characters')
        return trimmed


class SocialProfileUpdate(Request):
    # The bio and avatar consent flags are independent; old callers can omit
    # avatar_is_shared without changing their existing avatar privacy.
    bio: str = Field(max_length=160)
    is_shared: bool
    avatar_is_shared: bool | None = None

    @field_validator('bio')
    @classmethod
    def clean_bio(cls, value: str) -> str:
        text = value.strip()
        if any(unicodedata.category(ch).startswith('C') for ch in text):
            raise ValueError('Bio cannot contain control characters')
        return text


class SavedGroupInput(Request):
    activity_id: UUID
    message_id: UUID


class SavedDirectInput(Request):
    peer_id: UUID
    message_id: UUID


class DirectMessageInput(Request):
    content: str = Field(min_length=1, max_length=2000)
    reply_to_id: UUID | None = None

    @field_validator('content')
    @classmethod
    def validate_content(cls, value: str) -> str:
        content = value.strip()
        if not content or any(ch == '\x00' for ch in content):
            raise ValueError('Enter a message between 1 and 2000 characters')
        return content


class BlockAction(Request):
    target_id: UUID
    action: Literal['block', 'unblock']
    activity_id: UUID | None = None


class MemberReport(Request):
    target_id: UUID
    activity_id: UUID
    reason: Literal['harassment', 'spam', 'unsafe', 'other']
    details: str = Field(default='', max_length=500)

    @field_validator('details')
    @classmethod
    def validate_details(cls, value: str) -> str:
        trimmed = value.strip()
        if any(unicodedata.category(char).startswith('C') for char in trimmed):
            raise ValueError('Report details cannot contain control characters')
        return trimmed


class FriendAction(Request):
    target_id: UUID
    action: Literal['send', 'accept', 'decline', 'cancel', 'remove']
    activity_id: UUID | None = None


class AvatarUpload(Request):
    # Base64 JPEG from Expo image picker. Server always decodes and re-encodes.
    base64: str = Field(min_length=32, max_length=3000000)


class ActivityInput(Request):
    title: str = Field(min_length=1, max_length=120)
    description: str = Field(default='', max_length=3000)
    category: str = Field(min_length=1, max_length=60)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    location_name: str = Field(min_length=1, max_length=200)
    start_at: datetime
    end_at: datetime
    capacity: int | None = Field(default=None, gt=0)
    registration_open: bool = True
    attendance_enabled: bool = False
    check_in_opens_at: datetime | None = None
    check_in_closes_at: datetime | None = None

    @field_validator('start_at', 'end_at', 'check_in_opens_at', 'check_in_closes_at')
    @classmethod
    def timezone_required(cls, value):
        if value is not None and value.tzinfo is None:
            raise ValueError('Include a timezone offset')
        return value

    @model_validator(mode='after')
    def valid_times(self):
        if self.end_at <= self.start_at:
            raise ValueError('End must follow start')
        if self.attendance_enabled:
            if not self.check_in_opens_at or not self.check_in_closes_at:
                raise ValueError('Set a check-in window for attendance-enabled events')
            if not self.check_in_opens_at < self.check_in_closes_at <= self.end_at:
                raise ValueError('Check-in window must close no later than the event end')
            if (self.check_in_opens_at < self.start_at - timedelta(minutes=15) or
                    self.check_in_closes_at > self.start_at + timedelta(minutes=30)):
                raise ValueError('Check-in must be within 15 minutes before to 30 minutes after the event starts')
        elif self.check_in_opens_at or self.check_in_closes_at:
            raise ValueError('Enable attendance before setting a check-in window')
        return self


class ActivityState(Request):
    status: Literal['COMPLETED', 'CANCELLED']


class MessageInput(Request):
    content: str = Field(min_length=1, max_length=3000)
    reply_to_id: UUID | None = None


class MessageEditInput(Request):
    content: str = Field(min_length=1,max_length=2000)

    @field_validator('content')
    @classmethod
    def clean_text(cls, value: str) -> str:
        trimmed = value.strip()
        if not trimmed:
            raise ValueError('Message cannot be empty')
        return trimmed


class GroupMemberAdminUpdate(Request):
    admin: bool


class ChatPinUpdate(Request):
    message_id: UUID | None = None


class GroupSettingsUpdate(Request):
    allow_photos: bool
    allow_videos: bool
    review_media: bool


class ReactionInput(Request):
    message_id: UUID
    emoji: Literal['❤️', '😂', '👍', '🔥', '😮', '😢']


class QuickHeartInput(Request):
    message_id: UUID


class CardInput(Request):
    card_uid: str

    @field_validator('card_uid')
    @classmethod
    def normalize_uid(cls, value):
        value = value.upper()
        if len(value) not in (8, 14, 20) or any(c not in '0123456789ABCDEF' for c in value):
            raise ValueError('Use the 4, 7 or 10 byte UID as hexadecimal without separators')
        return value


class HardwareCheckIn(CardInput):
    activity_id: UUID


class CardEnrollment(CardInput):
    user_id: UUID


class StationAssignment(Request):
    activity_id: UUID
)


class ForgotPassword(Request):
    email: EmailStr


class CompletePasswordReset(Request):
    access_token: str = Field(min_length=20, max_length=8192)
    password: str = Field(min_length=8, max_length=128)


class Identity(BaseModel):
    id: str
    token: str
    display_name: str | None = None


class ProfileUpdate(Request):
    display_name: str = Field(min_length=1, max_length=80)

    @field_validator('display_name')
    @classmethod
    def validate_display_name(cls, value: str) -> str:
        trimmed = value.strip()
        if not trimmed or len(trimmed) > 80:
            raise ValueError('Enter a display name between 1 and 80 characters')
        if any(unicodedata.category(char).startswith('C') for char in trimmed):
            raise ValueError('Display name cannot include control characters')
        return trimmed


class SocialProfileUpdate(Request):
    # The bio and avatar consent flags are independent; old callers can omit
    # avatar_is_shared without changing their existing avatar privacy.
    bio: str = Field(max_length=160)
    is_shared: bool
    avatar_is_shared: bool | None = None

    @field_validator('bio')
    @classmethod
    def clean_bio(cls, value: str) -> str:
        text = value.strip()
        if any(unicodedata.category(ch).startswith('C') for ch in text):
            raise ValueError('Bio cannot contain control characters')
        return text


class SavedGroupInput(Request):
    activity_id: UUID
    message_id: UUID


class SavedDirectInput(Request):
    peer_id: UUID
    message_id: UUID


class DirectMessageInput(Request):
    content: str = Field(min_length=1, max_length=2000)
    reply_to_id: UUID | None = None

    @field_validator('content')
    @classmethod
    def validate_content(cls, value: str) -> str:
        content = value.strip()
        if not content or any(ch == '\x00' for ch in content):
            raise ValueError('Enter a message between 1 and 2000 characters')
        return content


class BlockAction(Request):
    target_id: UUID
    action: Literal['block', 'unblock']
    activity_id: UUID | None = None


class MemberReport(Request):
    target_id: UUID
    activity_id: UUID
    reason: Literal['harassment', 'spam', 'unsafe', 'other']
    details: str = Field(default='', max_length=500)

    @field_validator('details')
    @classmethod
    def validate_details(cls, value: str) -> str:
        trimmed = value.strip()
        if any(unicodedata.category(char).startswith('C') for char in trimmed):
            raise ValueError('Report details cannot contain control characters')
        return trimmed


class FriendAction(Request):
    target_id: UUID
    action: Literal['send', 'accept', 'decline', 'cancel', 'remove']
    activity_id: UUID | None = None


class AvatarUpload(Request):
    # Base64 JPEG from Expo image picker. Server always decodes and re-encodes.
    base64: str = Field(min_length=32, max_length=3000000)


class ActivityInput(Request):
    title: str = Field(min_length=1, max_length=120)
    description: str = Field(default='', max_length=3000)
    category: str = Field(min_length=1, max_length=60)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    location_name: str = Field(min_length=1, max_length=200)
    start_at: datetime
    end_at: datetime
    capacity: int | None = Field(default=None, gt=0)
    registration_open: bool = True
    attendance_enabled: bool = False
    check_in_opens_at: datetime | None = None
    check_in_closes_at: datetime | None = None

    @field_validator('start_at', 'end_at', 'check_in_opens_at', 'check_in_closes_at')
    @classmethod
    def timezone_required(cls, value):
        if value is not None and value.tzinfo is None:
            raise ValueError('Include a timezone offset')
        return value

    @model_validator(mode='after')
    def valid_times(self):
        if self.end_at <= self.start_at:
            raise ValueError('End must follow start')
        if self.attendance_enabled:
            if not self.check_in_opens_at or not self.check_in_closes_at:
                raise ValueError('Set a check-in window for attendance-enabled events')
            if not self.check_in_opens_at < self.check_in_closes_at <= self.end_at:
                raise ValueError('Check-in window must close no later than the event end')
            if (self.check_in_opens_at < self.start_at - timedelta(minutes=15) or
                    self.check_in_closes_at > self.start_at + timedelta(minutes=30)):
                raise ValueError('Check-in must be within 15 minutes before to 30 minutes after the event starts')
        elif self.check_in_opens_at or self.check_in_closes_at:
            raise ValueError('Enable attendance before setting a check-in window')
        return self


class ActivityState(Request):
    status: Literal['COMPLETED', 'CANCELLED']


class MessageInput(Request):
    content: str = Field(min_length=1, max_length=3000)
    reply_to_id: UUID | None = None


class MessageEditInput(Request):
    content: str = Field(min_length=1,max_length=2000)

    @field_validator('content')
    @classmethod
    def clean_text(cls, value: str) -> str:
        trimmed = value.strip()
        if not trimmed:
            raise ValueError('Message cannot be empty')
        return trimmed


class GroupMemberAdminUpdate(Request):
    admin: bool


class ChatPinUpdate(Request):
    message_id: UUID | None = None


class GroupSettingsUpdate(Request):
    allow_photos: bool
    allow_videos: bool
    review_media: bool


class ReactionInput(Request):
    message_id: UUID
    emoji: Literal['❤️', '😂', '👍', '🔥', '😮', '😢']


class QuickHeartInput(Request):
    message_id: UUID


class CardInput(Request):
    card_uid: str

    @field_validator('card_uid')
    @classmethod
    def normalize_uid(cls, value):
        value = value.upper()
        if len(value) not in (8, 14, 20) or any(c not in '0123456789ABCDEF' for c in value):
            raise ValueError('Use the 4, 7 or 10 byte UID as hexadecimal without separators')
        return value


class HardwareCheckIn(CardInput):
    activity_id: UUID


class CardEnrollment(CardInput):
    user_id: UUID


class StationAssignment(Request):
    activity_id: UUID
