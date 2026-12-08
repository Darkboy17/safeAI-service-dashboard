"""Validate filters and assemble dashboard views from a normalized snapshot."""

from collections import defaultdict
from datetime import date
from urllib.parse import parse_qs

from .metrics import days_between, deterioration, totals
from .snapshot import DATA_PATH, load_source, normalize_snapshot


class Dashboard:
    def __init__(self, source):
        self.source, self.records, self.quality = normalize_snapshot(source)
        self.services = sorted({row.service_key for row in self.records})
        self.start = min(row.date for row in self.records)
        self.end = max(row.date for row in self.records)

    @classmethod
    def from_file(cls, path=DATA_PATH):
        return cls(load_source(path))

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

        # Emit every calendar date so the chart can show missing days as gaps.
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
