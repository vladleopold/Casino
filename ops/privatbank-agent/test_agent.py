import importlib.util
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

MODULE = Path(__file__).with_name("agent.py")
SPEC = importlib.util.spec_from_file_location("slotcity_bank_agent", MODULE)
agent = importlib.util.module_from_spec(SPEC)
assert SPEC and SPEC.loader
SPEC.loader.exec_module(agent)


class StatementNormalizationTests(unittest.TestCase):
    def test_amount_is_normalized_to_minor_units(self):
        self.assertEqual(agent.parse_amount("125.50"), 12550)
        self.assertEqual(agent.parse_amount("1 000,25"), 100025)

    def test_amount_rejects_zero_and_negative_values(self):
        for value in ("0", "-1.00"):
            with self.subTest(value=value):
                with self.assertRaises(ValueError):
                    agent.parse_amount(value)

    def test_timestamp_requires_timezone_and_is_normalized_to_utc(self):
        self.assertEqual(
            agent.normalize_datetime("2026-12-25T10:00:00+02:00"),
            "2026-12-25T08:00:00Z",
        )
        with self.assertRaises(ValueError):
            agent.normalize_datetime("2026-12-25T10:00:00")

    def test_only_last_four_sender_digits_are_forwarded(self):
        row = {
            "transaction_id": "bank-tx-1",
            "amount": "100.00",
            "currency": "UAH",
            "sender_card": "5168751234567890",
            "occurred_at": "2026-12-25T10:00:00+02:00",
            "direction": "credit",
            "description": "Incoming transfer",
        }
        normalized = agent.normalize_row(row)
        self.assertEqual(normalized["senderLast4"], "7890")
        self.assertNotIn("sender_card", normalized)
        self.assertNotIn("5168751234567890", repr(normalized))

    def test_signed_body_uses_compact_json_compatible_with_javascript(self):
        payload = {"transactions": [{"externalId": "tx-1", "description": "Переказ"}]}
        self.assertEqual(
            agent.serialize_payload(payload),
            '{"transactions":[{"externalId":"tx-1","description":"Переказ"}]}'.encode("utf-8"),
        )

    def test_outgoing_rows_without_sender_card_are_ignored(self):
        with tempfile.TemporaryDirectory() as directory:
            statement = Path(directory) / "outgoing.csv"
            statement.write_text(
                "transaction_id,amount,currency,occurred_at,direction\\n"
                "debit-1,50.00,UAH,2026-12-25T10:00:00+02:00,debit\\n",
                encoding="utf-8",
            )
            with patch.object(agent, "signed_post") as signed_post:
                agent.process_file(statement, "https://example.test/import", "secret")
                signed_post.assert_not_called()

    def test_invalid_incoming_row_is_not_silently_discarded(self):
        with tempfile.TemporaryDirectory() as directory:
            statement = Path(directory) / "invalid.csv"
            statement.write_text(
                "transaction_id,amount,currency,sender_card,occurred_at,direction\\n"
                "bad-1,50.00,UAH,,2026-12-25T10:00:00+02:00,credit\\n",
                encoding="utf-8",
            )
            with patch.object(agent, "signed_post") as signed_post:
                with self.assertRaisesRegex(ValueError, "statement_contains_invalid_rows"):
                    agent.process_file(statement, "https://example.test/import", "secret")
                signed_post.assert_not_called()
                self.assertTrue(statement.exists())

    def test_missing_transaction_id_is_rejected(self):
        row = {
            "amount": "100.00",
            "currency": "UAH",
            "sender_last4": "1234",
            "occurred_at": "2026-12-25T10:00:00+02:00",
        }
        with self.assertRaisesRegex(ValueError, "missing_transaction_id"):
            agent.normalize_row(row)


if __name__ == "__main__":
    unittest.main()
