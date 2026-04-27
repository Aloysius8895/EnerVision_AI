from __future__ import annotations

import unittest
from datetime import date

from enervision.config import build_default_home, build_system_config
from enervision.input_layer import SimulationInputProvider
from enervision.system import EnerVisionSystem


class EnerVisionSystemTests(unittest.TestCase):
    def setUp(self) -> None:
        self.config = build_system_config()
        self.home = build_default_home()
        self.provider = SimulationInputProvider(home=self.home, config=self.config)

    def test_optimized_mode_saves_energy_against_baseline(self) -> None:
        timeline = self.provider.generate(days=3, start_date=date(2026, 4, 1))
        optimized = EnerVisionSystem(self.home, self.config, automation_enabled=True).run(timeline)
        baseline = EnerVisionSystem(self.home, self.config, automation_enabled=False).run(timeline)

        self.assertLess(optimized.total_kwh, baseline.total_kwh)
        self.assertTrue(any(action.rule_id == "R4_SLEEP_AC_ECO" for action in optimized.automation_actions))
        self.assertTrue(any(action.rule_id == "R3_BRIGHTNESS_LIGHT_OFF" for action in optimized.automation_actions))

    def test_learning_adjusts_empty_delay(self) -> None:
        timeline = self.provider.generate(days=5, start_date=date(2026, 4, 1))
        optimized = EnerVisionSystem(self.home, self.config, automation_enabled=True).run(timeline)

        kitchen_adjustments = optimized.learning_summary.get("Kitchen", [])
        self.assertTrue(kitchen_adjustments)
        self.assertIn("auto-off delay adjusted", kitchen_adjustments[0])


if __name__ == "__main__":
    unittest.main()
