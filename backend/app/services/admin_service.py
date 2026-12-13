from collections import defaultdict

from app.models.admin import AdminUserBookingsResponse
from app.models.booking import BookingResponse
from app.repositories.booking_repository import BookingRepository
from app.repositories.user_repository import UserRepository
from app.services.booking_service import booking_to_response


class AdminService:
    """Business logic for administrator reporting."""

    def __init__(
        self,
        user_repository: UserRepository,
        booking_repository: BookingRepository,
    ) -> None:
        """Initialize the service with user and booking repositories."""
        self._user_repository = user_repository
        self._booking_repository = booking_repository

    def list_customers_with_bookings(self) -> list[AdminUserBookingsResponse]:
        """Return every customer account with its complete booking history."""
        bookings_by_user: defaultdict[str, list[BookingResponse]] = defaultdict(list)
        for document in self._booking_repository.list_all():
            bookings_by_user[document["user_id"]].append(
                booking_to_response(document)
            )

        return [
            AdminUserBookingsResponse(
                id=str(user["_id"]),
                name=user["name"],
                email=user["email"],
                role=user["role"],
                created_at=user.get("created_at"),
                bookings=bookings_by_user[str(user["_id"])],
            )
            for user in self._user_repository.list_customers()
        ]
