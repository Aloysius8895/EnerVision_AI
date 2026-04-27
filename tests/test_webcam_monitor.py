from __future__ import annotations

import unittest
from datetime import datetime, timedelta

from enervision.webcam_monitor import AbsenceCountdown


class AbsenceCountdownTests(unittest.TestCase):
    def test_countdown_starts_when_person_disappears(self) -> None:
        state = AbsenceCountdown(timeout_seconds=300)
        start = datetime(2026, 4, 27, 12, 0, 0)

        state.update(person_detected=False, now=start)

        self.assertFalse(state.person_present)
        self.assertEqual(state.remaining_seconds(start), 300)
        self.assertFalse(state.timeout_triggered)

    def test_countdown_resets_when_person_returns(self) -> None:
        state = AbsenceCountdown(timeout_seconds=300)
        start = datetime(2026, 4, 27, 12, 0, 0)

        state.update(person_detected=False, now=start)
        state.update(person_detected=False, now=start + timedelta(seconds=200))
        state.update(person_detected=True, now=start + timedelta(seconds=201))

        self.assertTrue(state.person_present)
        self.assertIsNone(state.absence_started_at)
        self.assertEqual(state.remaining_seconds(start + timedelta(seconds=201)), 300)
        self.assertFalse(state.timeout_triggered)

    def test_timeout_triggers_after_five_minutes(self) -> None:
        state = AbsenceCountdown(timeout_seconds=300)
        start = datetime(2026, 4, 27, 12, 0, 0)

        state.update(person_detected=False, now=start)
        state.update(person_detected=False, now=start + timedelta(seconds=300))

        self.assertTrue(state.timeout_triggered)
        self.assertEqual(state.remaining_seconds(start + timedelta(seconds=300)), 0)


if __name__ == "__main__":
    unittest.main()
