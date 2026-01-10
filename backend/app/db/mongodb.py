"""MongoDB connection using Motor async driver."""

from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from typing import Optional

from app.config import MONGODB_URI, DATABASE_NAME

_client: Optional[AsyncIOMotorClient] = None
_db: Optional[AsyncIOMotorDatabase] = None


async def connect_to_mongodb() -> AsyncIOMotorDatabase:
    """Connect to MongoDB and return the database instance."""
    global _client, _db

    if _client is None:
        _client = AsyncIOMotorClient(MONGODB_URI)
        _db = _client[DATABASE_NAME]

        # Verify connection
        await _client.admin.command("ping")
        print(f"Connected to MongoDB: {DATABASE_NAME}")

    return _db


async def close_mongodb_connection():
    """Close the MongoDB connection."""
    global _client, _db

    if _client is not None:
        _client.close()
        _client = None
        _db = None
        print("Closed MongoDB connection")


def get_database() -> AsyncIOMotorDatabase:
    """Get the database instance. Must call connect_to_mongodb first."""
    if _db is None:
        raise RuntimeError("Database not connected. Call connect_to_mongodb first.")
    return _db


async def create_indexes():
    """Create indexes for collections."""
    db = get_database()

    # Sessions collection
    await db.sessions.create_index("session_id", unique=True)
    await db.sessions.create_index("status")
    await db.sessions.create_index("created_at")

    # Agent events collection
    await db.agent_events.create_index([("session_id", 1), ("timestamp", 1)])
    await db.agent_events.create_index("agent_id")

    # Stakeholder votes collection
    await db.stakeholder_votes.create_index([("session_id", 1), ("agent_id", 1)])
    await db.stakeholder_votes.create_index("round")

    # Human interventions collection
    await db.human_interventions.create_index([("session_id", 1), ("timestamp", 1)])

    # Research data collection
    await db.research_data.create_index("session_id", unique=True)

    print("Created MongoDB indexes")
