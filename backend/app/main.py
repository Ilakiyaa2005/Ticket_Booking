from fastapi import FastAPI

from app.routes import health


def create_app() -> FastAPI:
    """Create and configure the FastAPI application."""
    application = FastAPI(title="Event Ticket Booking API")
    application.include_router(health.router)
    return application


app = create_app()
