import unittest
from datetime import datetime, timezone

from reconciliation import classify_transaction


class ReconciliationTests(unittest.TestCase):
    def setUp(self):
        self.transaction = {
            "amountMinor": 12550,
            "currency": "UAH",
            "senderLast4": "4321",
            "occurredAt": "2026-12-25T10:05:00Z",
        }

    def test_matches_only_one_exact_amount_currency_and_sender_last4_candidate(self):
        candidates = [{
            "depositId": "dep_1",
            "amountMinor": 12550,
            "currency": "UAH",
            "senderLast4": "4321",
            "createdAt": "2026-12-25T10:00:00Z",
        }]
        self.assertEqual(classify_transaction(self.transaction, candidates)["status"], "matched")

    def test_ambiguous_candidates_require_manual_review(self):
        candidates = [
            {"depositId": "dep_1", "amountMinor": 12550, "currency": "UAH",
             "senderLast4": "4321", "createdAt": "2026-12-25T10:00:00Z"},
            {"depositId": "dep_2", "amountMinor": 12550, "currency": "UAH",
             "senderLast4": "4321", "createdAt": "2026-12-25T10:02:00Z"},
        ]
        self.assertEqual(classify_transaction(self.transaction, candidates)["status"], "review")

    def test_different_last4_is_not_a_match(self):
        candidate = {"depositId": "dep_1", "amountMinor": 12550, "currency": "UAH",
                     "senderLast4": "9999", "createdAt": "2026-12-25T10:00:00Z"}
        self.assertEqual(classify_transaction(self.transaction, [candidate])["status"], "unmatched")

    def test_outside_time_window_is_not_a_match(self):
        candidate = {"depositId": "dep_1", "amountMinor": 12550, "currency": "UAH",
                     "senderLast4": "4321", "createdAt": "2026-12-25T08:00:00Z"}
        self.assertEqual(classify_transaction(self.transaction, [candidate])["status"], "unmatched")


if __name__ == "__main__":
    unittest.main()
