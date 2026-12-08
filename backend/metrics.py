"""Calculate dashboard totals and compare weekly error rates."""

from datetime import timedelta

DAY = timedelta(days=1)
WEEK = timedelta(days=7)
WATCH_THRESHOLD = 0.005


def days_between(start, end):
    return ((start + timedelta(days=offset)).isoformat()
            for offset in range((end - start).days + 1))


def totals(rows):
    # Sum traffic before dividing so higher-volume days and services carry more weight.
    requests = sum(row.requests for row in rows)
    errors = sum(row.errors for row in rows)
    return {
        "records": len(rows),
        "requests": requests,
        "errors": errors,
        "error_rate": errors / requests if requests else None,
        "cost_usd": float(sum(row.cost_usd for row in rows)),
    }


def deterioration(by_service, start, end):
    """Find the largest error-rate increase across two complete seven-day windows."""
    current_start = end - WEEK + DAY
    previous_start = current_start - WEEK
    previous_days = set(days_between(previous_start, current_start - DAY))
    current_days = set(days_between(current_start, end))
    if start > previous_start:
        return {"status": "insufficient"}

    comparisons = []
    for service, rows in by_service.items():
        previous = [row for row in rows if row.date in previous_days]
        current = [row for row in rows if row.date in current_days]
        if {row.date for row in previous} != previous_days or {row.date for row in current} != current_days:
            continue
        previous_rate = totals(previous)["error_rate"]
        current_rate = totals(current)["error_rate"]
        if previous_rate is not None and current_rate is not None:
            comparisons.append((current_rate - previous_rate, service, previous_rate, current_rate))

    if not comparisons:
        return {"status": "insufficient"}
    increase, service, previous_rate, current_rate = min(
        comparisons, key=lambda item: (-item[0], item[1])
    )
    if increase < WATCH_THRESHOLD:
        return {"status": "clear"}

    return {
        "status": "flagged",
        "service": service,
        "increase": increase,
        "previous": {"start": previous_start.isoformat(),
                     "end": (current_start - DAY).isoformat(), "rate": previous_rate},
        "current": {"start": current_start.isoformat(), "end": end.isoformat(), "rate": current_rate},
    }
