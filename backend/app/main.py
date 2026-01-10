"""FastAPI application entry point."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import CORS_ORIGINS, APP_NAME
from app.db.mongodb import connect_to_mongodb, close_mongodb_connection, create_indexes
from app.api import sessions
from app.api import voting


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan handler."""
    # Startup
    await connect_to_mongodb()
    await create_indexes()
    yield
    # Shutdown
    await close_mongodb_connection()


app = FastAPI(
    title="TJ Launch Advisor API",
    description="Multi-agent location evaluation system for Trader Joe's",
    version="0.1.0",
    lifespan=lifespan,
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(sessions.router, prefix="/api/sessions", tags=["Sessions"])
app.include_router(voting.router, prefix="/api/sessions", tags=["Voting"])


@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "app": APP_NAME}


@app.get("/")
async def root():
    """Root endpoint."""
    return {
        "app": APP_NAME,
        "version": "0.1.0",
        "docs": "/docs",
    }
