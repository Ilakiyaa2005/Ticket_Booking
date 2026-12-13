from typing import Any

from fastapi import APIRouter, Depends
from pymongo.database import Database

from app.core.database import get_db
from app.core.dependencies import require_admin
from app.models.admin import AdminUserBookingsResponse
from app.repositories.booking_repository import BookingRepository
from app.repositories.user_repository import UserRepository
from app.services.admin_service import AdminService

router = APIRouter(prefix="/api/admin", tags=["admin"])


def get_admin_service(db: Database = Depends(get_db)) -> AdminService:
    """Construct an AdminService wired to the current database."""
    return AdminService(UserRepository(db), BookingRepository(db))


@router.get(
    "/users/bookings",
    response_model=list[AdminUserBookingsResponse],
)
def list_customers_with_bookings(
    _: dict[str, Any] = Depends(require_admin),
    admin_service: AdminService = Depends(get_admin_service),
) -> list[AdminUserBookingsResponse]:
    """List all customer accounts and their booking histories (Admin only)."""
    return admin_service.list_customers_with_bookings()
