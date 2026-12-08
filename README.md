# Service pulse

A morning dashboard for 30 days of service usage. It shows total requests, the share of requests that failed, and net recorded cost. Use the service and date filters to narrow the view. The service breakdown puts the largest failure counts first so you can see where the most requests were affected.

## Run locally

Requires Python 3.10+ with venv, Node.js 20.19+ or 22.12+ on the 22.x line, npm, and Make.

```sh
make dev
```

Open http://127.0.0.1:5173. The command sets up a Python virtual environment, installs backend and frontend dependencies, and starts both local servers. Use Ctrl+C to stop them.

## API and checks

- `backend/` contains the FastAPI app, the original JSON snapshot, and the data-handling tests.
- `frontend/` contains the React, TypeScript, and Tailwind interface. Vite proxies API requests locally.
- `GET /api/dashboard` accepts optional `service`, `start`, and `end` query parameters. Dates are inclusive and use `YYYY-MM-DD`. The response contains the filter options, selected rollups, daily series, reliability comparison, and source-row details for data issues. For example, `/api/dashboard?service=search&start=2026-10-24&end=2026-10-30`.

Interactive API docs are available at http://127.0.0.1:8000/docs.

Run `make test` after installing dependencies to run the Python suite and build the frontend.

## Production container

Build and run the dashboard locally with Docker.

```sh
docker build -t service-pulse .
docker run --rm --memory 128m -p 127.0.0.1:8000:8000 service-pulse
```

Open http://127.0.0.1:8000. The image serves the built frontend and the FastAPI endpoints from the same origin. On a host with an HTTPS reverse proxy, route the dashboard hostname to port `8000` on the container.

## How the data is handled

- All 241 source rows are preserved. The two identical Oct 12 payments rows share one measurement in the totals. Both source row numbers and the shared values are visible in the Data quality panel.
- On Oct 19, the canonical `payments-api` row and a row labeled `Payments-API` disagree on the measurement. The canonical row contributes to the totals. The other remains unresolved and inspectable. Its values resemble `web-gateway` on a day when that service has no record, so that day is displayed as a gap for `web-gateway`.
- Two rows have missing p95 values. Their traffic, errors, and costs still contribute. There is no aggregate p95 since the snapshot only contains per-row percentiles.
- The negative Oct 9 search cost is included as a signed amount in net cost. The snapshot gives no reason for the adjustment.
- Error rates are total errors divided by total requests. A missing observation appears as a gap, and a zero-request observation has an unavailable rate.

The reliability comparison checks the last seven calendar days of the selected range against the preceding seven. A service needs observations on every day and traffic in both windows. The dashboard flags the largest error-rate increase of at least 0.50 percentage points. In the supplied snapshot, `search` rises from 0.84% to 2.70%.
