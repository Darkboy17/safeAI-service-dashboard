"""Normalize the supplied snapshot and calculate dashboard metrics."""

import json
from collections import defaultdict
from dataclasses import asdict, dataclass
from datetime import date, timedelta
from decimal import Decimal
from pathlib import Path
from urllib.parse import parse_qs

DATA_PATH = Path(__file__).with_name("service-usage.json")
WEEK = timedelta(days=7)
DAY = timedelta(days=1)
WATCH_THRESHOLD = 0.005


@dataclass(frozen=True)
class Record:
    row: int
    date: str
    service: str
    region: str
    requests: int
    errors: int
    p95_ms: int | None
    cost_usd: Decimal

    @property
    def service_key(self):
        return self.service.strip().casefold()

    @property
    def measurement(self):
        return self.requests, self.errors, self.p95_ms, self.cost_usd

    def public(self):
        return {**asdict(self), "cost_usd": float(self.cost_usd)}


def days_between(start, end):
    return ((start + timedelta(days=offset)).isoformat()
            for offset in range((end - start).days + 1))


def totals(rows):
    requests = sum(row.requests for row in rows)
    errors = sum(row.errors for row in rows)
    return {
        "records": len(rows),
        "requests": requests,
        "errors": errors,
        "error_rate": errors / requests if requests else None,
        "cost_usd": float(sum(row.cost_usd for row in rows)),
    }


class Dashboard:
    def __init__(self, source):
        self.source = tuple(Record(row=index, **row) for index, row in enumerate(source, 1))
        groups = defaultdict(list)
        for row in self.source:
            groups[row.date, row.service_key, row.region].append(row)

        records = []
        repeated = []
        conflicts = []
        for group in groups.values():
            # Prefer the canonical spelling when the same key has disagreeing values.
            representative = min(group, key=lambda row: (row.service != row.service_key, row.row))
            records.append(representative)
            matches = [row.public() for row in group if row.measurement == representative.measurement]
            if len(matches) > 1:
                repeated.append({"counted_row": representative.row, "rows": matches})
            conflicts.extend({"counted_row": representative.public(), "excluded_row": row.public()}
                             for row in group if row.measurement != representative.measurement)

        self.records = tuple(records)
        self.services = sorted({row.service_key for row in records})
        self.start = min(row.date for row in records)
        self.end = max(row.date for row in records)
        self.quality = {
            "source_records": len(self.source),
            "counted_measurements": len(records),
            "repeated": repeated,
            "conflicts": conflicts,
            "missing_latency": [row.public() for row in records if row.p95_ms is None],
            "negative_costs": [row.public() for row in records if row.cost_usd < 0],
        }

    @classmethod
    def from_file(cls, path=DATA_PATH):
        with path.open(encoding="utf-8") as source:
            return cls(json.load(source, parse_float=Decimal))

    def filters(self, query):
        values = parse_qs(query, keep_blank_values=True)
        if any(key not in {"service", "start", "end"} or len(items) != 1
               for key, items in values.items()):
            raise ValueError("Use one value each for service, start, and end.")
        service = values.get("service", [None])[0]
        if service is not None and service not in self.services:
            raise ValueError("Choose a service from this dataset.")

        dates = []
        for key, default in (("start", self.start), ("end", self.end)):
            value = values.get(key, [default])[0]
            try:
                parsed = date.fromisoformat(value)
            except ValueError as error:
                raise ValueError("Enter dates in YYYY-MM-DD format.") from error
            if parsed.isoformat() != value:
                raise ValueError("Enter dates in YYYY-MM-DD format.")
            dates.append(parsed)
        start, end = dates
        if start > end:
            raise ValueError("Start date must be on or before the end date.")
        if start.isoformat() < self.start or end.isoformat() > self.end:
            raise ValueError(f"Choose dates between {self.start} and {self.end}.")
        return service, start, end

    def view(self, query=""):
        service, start, end = self.filters(query)
        days = list(days_between(start, end))
        rows = [row for row in self.records
                if days[0] <= row.date <= days[-1] and (service is None or row.service_key == service)]
        by_day = defaultdict(list)
        by_service = defaultdict(list)
        for row in rows:
            by_day[row.date].append(row)
            by_service[row.service_key].append(row)

        return {
            "options": {"services": self.services, "start": self.start, "end": self.end},
            "selection": {"service": service, "start": days[0], "end": days[-1]},
            "totals": totals(rows),
            "daily": [{"date": day, "totals": totals(by_day[day]) if by_day[day] else None}
                      for day in days],
            "services": sorted(
                [{"service": key, **totals(items)} for key, items in by_service.items()],
                key=lambda item: (-item["errors"], item["service"]),
            ),
            "watch": deterioration(by_service, start, end),
            "quality": self.quality,
        }


def deterioration(by_service, start, end):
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
