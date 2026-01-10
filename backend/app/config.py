"""Configuration for TJ Launch Advisor backend."""

import os
from dotenv import load_dotenv

# Load from root .env file
load_dotenv(os.path.join(os.path.dirname(__file__), "..", "..", ".env"))

# MongoDB
MONGODB_URI = os.environ.get("MONGODB_URI", "")
DATABASE_NAME = os.environ.get("DATABASE_NAME", "tj_launch_advisor")

# Google AI
GOOGLE_API_KEY = os.environ.get("GOOGLE_API_KEY", "")
GOOGLE_SEARCH_API_KEY = os.environ.get("GOOGLE_SEARCH_API_KEY", "")
GOOGLE_SEARCH_CX = os.environ.get("GOOGLE_SEARCH_CX", "")

# Models (following retail-ai-location-strategy pattern)
FAST_MODEL = "gemini-2.0-flash"
PRO_MODEL = "gemini-2.5-pro"

# CORS
CORS_ORIGINS = os.environ.get("CORS_ORIGINS", "http://localhost:5173").split(",")

# App
APP_NAME = "tj_launch_advisor"
