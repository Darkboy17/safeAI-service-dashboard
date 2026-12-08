"""Serve the built frontend alongside the API in the production container."""

from pathlib import Path

from fastapi.staticfiles import StaticFiles

from .server import app

assets = Path(__file__).resolve().parents[1] / "frontend" / "dist"
# Mount after the API routes so the root static app handles only unmatched paths.
app.mount("/", StaticFiles(directory=assets, html=True), name="frontend")
