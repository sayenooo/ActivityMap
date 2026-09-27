from app.core.security import hash_password, verify_password
from app.models.user import User
from app.repositories.user_repository import UserRepository


class AuthService:
    def __init__(self, repository: UserRepository) -> None:
        self.repository = repository

    def register(
        self,
        *,
        display_name: str,
        email: str,
        password: str,
    ) -> User:
        normalized_email = email.strip().lower()
        normalized_name = display_name.strip()

        if "@" not in normalized_email:
            raise ValueError("invalid_email")
        if self.repository.get_by_email(normalized_email) is not None:
            raise ValueError("email_exists")

        user = self.repository.create(
            display_name=normalized_name,
            email=normalized_email,
            password_hash=hash_password(password),
        )
        self.repository.commit()
        self.repository.refresh(user)
        return user

    def authenticate(self, *, email: str, password: str) -> User | None:
        user = self.repository.get_by_email(email.strip().lower())
        if user is None:
            return None
        if not verify_password(password, user.password_hash):
            return None
        return user
