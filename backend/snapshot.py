"""Load the source snapshot and retain audit details for normalized measurements."""

import json
from collections import defaultdict
from dataclasses import asdict, dataclass
from decimal import Decimal
from pathlib import Path

DATA_PATH = Path(__file__).with_name("service-usage.json")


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


def load_source(path):
    # Preserve exact decimal costs until they are ready to serialize as JSON.
    with path.open(encoding="utf-8") as source:
        return json.load(source, parse_float=Decimal)


def normalize_snapshot(rows):
    """Return the source rows, counted measurements, and data-quality details."""
    # Keep original row numbers so the data-quality panel can identify source records.
    source = tuple(Record(row=index, **row) for index, row in enumerate(rows, 1))
    groups = defaultdict(list)
    for row in source:
        groups[row.date, row.service_key, row.region].append(row)

    records = []
    repeated = []
    conflicts = []
    for group in groups.values():
        # Prefer the canonical spelling when the same key has disagreeing values.
        representative = min(group, key=lambda row: (row.service != row.service_key, row.row))
        # Count one observation per date, service, and region. Keep duplicate and
        # conflicting rows in the audit details.
        records.append(representative)
        matches = [row.public() for row in group if row.measurement == representative.measurement]
        if len(matches) > 1:
            repeated.append({"counted_row": representative.row, "rows": matches})
        conflicts.extend({"counted_row": representative.public(), "excluded_row": row.public()}
                         for row in group if row.measurement != representative.measurement)

    quality = {
        "source_records": len(source),
        "counted_measurements": len(records),
        "repeated": repeated,
        "conflicts": conflicts,
        "missing_latency": [row.public() for row in records if row.p95_ms is None],
        "negative_costs": [row.public() for row in records if row.cost_usd < 0],
    }
    return source, tuple(records), quality
