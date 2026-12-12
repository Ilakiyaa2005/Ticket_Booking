from fastapi import APIRouter, status
from fastapi.responses import JSONResponse
from pymongo.errors import PyMongoError

from app.core.database import ping_database

router = APIRouter(prefix="/api", tags=["health"])


@router.get("/health")
def health_check() -> JSONResponse:
    """Report application and MongoDB connection health."""
    try:
        ping_database()
        return JSONResponse(
            status_code=status.HTTP_200_OK,
            content={"status": "ok", "database": "connected"},
        )
    except PyMongoError:
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content={"status": "error", "database": "disconnected"},
        )
