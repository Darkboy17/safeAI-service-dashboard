import unittest
from decimal import Decimal

from backend.dashboard import Dashboard


class DashboardTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.dashboard = Dashboard.from_file()

    def test_snapshot_totals_preserve_source_and_weight_by_requests(self):
        view = self.dashboard.view()
        self.assertEqual(len(self.dashboard.source), 241)
        self.assertEqual(len(view["options"]["services"]), 8)
        self.assertEqual(view["totals"], {
            "records": 239,
            "requests": 44_229_319,
            "errors": 167_518,
            "error_rate": 167_518 / 44_229_319,
            "cost_usd": 16_582.97,
        })

    def test_duplicate_source_rows_count_as_one_measurement(self):
        view = self.dashboard.view("service=payments-api&start=2026-10-12&end=2026-10-12")
        group, = view["quality"]["repeated"]
        self.assertEqual([row["row"] for row in group["rows"]], [90, 91])
        self.assertEqual(group["counted_row"], 90)
        self.assertEqual(view["totals"]["records"], 1)
        self.assertEqual(view["totals"]["requests"], 92_895)

    def test_conflict_is_inspectable_and_leaves_an_explicit_gap(self):
        query = "start=2026-10-19&end=2026-10-19"
        payments = self.dashboard.view("service=payments-api&" + query)
        conflict, = payments["quality"]["conflicts"]
        self.assertEqual(conflict["counted_row"]["service"], "payments-api")
        self.assertEqual(conflict["excluded_row"]["service"], "Payments-API")
        self.assertEqual(payments["totals"]["requests"], 95_398)

        gateway = self.dashboard.view("service=web-gateway&" + query)
        self.assertEqual(gateway["daily"], [{"date": "2026-10-19", "totals": None}])
        self.assertEqual(gateway["totals"]["records"], 0)
        self.assertIsNone(gateway["totals"]["error_rate"])

    def test_signed_cost_and_missing_latency_keep_other_metrics(self):
        search = self.dashboard.view("service=search&start=2026-10-09&end=2026-10-09")
        self.assertEqual(search["totals"]["cost_usd"], -130.28)
        self.assertEqual(search["totals"]["requests"], 273_809)
        media = self.dashboard.view("service=media-resize&start=2026-10-05&end=2026-10-05")
        self.assertEqual(media["totals"]["requests"], 56_975)
        self.assertEqual(len(media["quality"]["missing_latency"]), 2)

    def test_no_requests_has_undefined_rate_but_is_still_an_observation(self):
        view = Dashboard([{
            "date": "2026-10-01", "service": "sample", "region": "eu-west-1",
            "requests": 0, "errors": 0, "p95_ms": None, "cost_usd": Decimal("0.00"),
        }]).view()
        self.assertEqual(view["daily"][0]["totals"]["records"], 1)
        self.assertIsNone(view["daily"][0]["totals"]["error_rate"])

    def test_watch_compares_complete_seven_day_windows(self):
        watch = self.dashboard.view()["watch"]
        self.assertEqual(watch["status"], "flagged")
        self.assertEqual(watch["service"], "search")
        self.assertEqual(watch["previous"]["start"], "2026-10-17")
        self.assertEqual(watch["current"]["start"], "2026-10-24")
        self.assertAlmostEqual(watch["increase"], 0.01854570280828)
        self.assertEqual(self.dashboard.view("service=web-gateway")["watch"]["status"], "insufficient")
        self.assertEqual(self.dashboard.view("start=2026-10-18")["watch"]["status"], "insufficient")
        self.assertEqual(self.dashboard.view("service=auth-api")["watch"]["status"], "clear")

    def test_invalid_filters(self):
        for query in (
            "service=bogus", "service=search&service=ledger", "region=us-east-1",
            "start=20261001", "start=2026-09-30", "end=2026-10-31",
            "start=2026-10-25&end=2026-10-24", "end=",
        ):
            with self.subTest(query=query), self.assertRaises(ValueError):
                self.dashboard.view(query)


if __name__ == "__main__":
    unittest.main()
