from app.models.activity import Activity
from app.repositories.activity_repository import ActivityRepository


class ActivityService:
    def __init__(self, repository: ActivityRepository) -> None:
        self.repository = repository

    def list_discoverable(self) -> list[Activity]:
        return self.repository.list_discoverable()

    def get_by_id(self, activity_id: int) -> Activity | None:
        return self.repository.get_by_id(activity_id)
