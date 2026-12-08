"""FastAPI routes for the service usage dashboard."""

import argparse

import uvicorn
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from .dashboard import Dashboard

app = FastAPI(title="Service Pulse API", redirect_slashes=False)
# Load and normalize the fixed snapshot once per server process.
dashboard = Dashboard.from_file()


@app.get(
    "/api/dashboard",
    responses={400: {"description": "Invalid filters"}},
    openapi_extra={"parameters": [
        {"name": "service", "in": "query", "schema": {"type": "string"}},
        {"name": "start", "in": "query", "schema": {"type": "string", "format": "date"}},
        {"name": "end", "in": "query", "schema": {"type": "string", "format": "date"}},
    ]},
)
def get_dashboard(request: Request):
    """Get totals, daily metrics, and service breakdowns for the selected filters."""
    try:
        # Validate the original query so repeated and unknown filters still return 400.
        return dashboard.view(request.url.query)
    except ValueError as error:
        return JSONResponse(status_code=400, content={"error": str(error)})


@app.exception_handler(404)
async def not_found(_request: Request, _error: Exception):
    return JSONResponse(status_code=404, content={"error": "Endpoint not found."})


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Serve the usage dashboard API.")
    parser.add_argument("--port", type=int, default=8000)
    args = parser.parse_args()
    uvicorn.run(app, host="127.0.0.1", port=args.port)
