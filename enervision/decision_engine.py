from __future__ import annotations

from datetime import datetime, timedelta
from typing import List

from enervision.models import AutomationAction, RoomRuntimeState, SystemConfig


class DecisionEngine:
    def __init__(self, config: SystemConfig) -> None:
        self.config = config

    def decide(
        self,
        room_name: str,
        runtime_state: RoomRuntimeState,
        current_time: datetime,
    ) -> List[AutomationAction]:
        if (
            runtime_state.automation_paused_until is not None
            and current_time < runtime_state.automation_paused_until
        ):
            return []

        actions: List[AutomationAction] = []
        devices = runtime_state.devices
        detection = runtime_state.detection

        if not detection.occupied and devices.light_on:
            actions.append(
                self._build_action(
                    current_time,
                    room_name,
                    device="light",
                    command="turn_off",
                    reason=f"No occupancy for {runtime_state.learning.empty_delay_minutes} minutes",
                    rule_id="R1_EMPTY_LIGHT_OFF",
                    power_delta_watts=12.0,
                )
            )

        if not detection.occupied and devices.ac_on and devices.ac_mode != "eco":
            actions.append(
                self._build_action(
                    current_time,
                    room_name,
                    device="ac",
                    command="set_eco_26c",
                    reason="Room empty, AC switched to eco mode",
                    rule_id="R2_EMPTY_AC_ECO",
                    power_delta_watts=350.0,
                )
            )

        if detection.brightness_sufficient and devices.light_on:
            actions.append(
                self._build_action(
                    current_time,
                    room_name,
                    device="light",
                    command="turn_off",
                    reason="Natural lighting is sufficient",
                    rule_id="R3_BRIGHTNESS_LIGHT_OFF",
                    power_delta_watts=12.0,
                )
            )

        if detection.sleeping:
            if devices.ac_on and (devices.ac_mode != "eco" or devices.ac_temp_c < self.config.eco_temperature_c):
                actions.append(
                    self._build_action(
                        current_time,
                        room_name,
                        device="ac",
                        command="set_eco_26c",
                        reason="Sleep state estimated, AC moved to sleep eco mode",
                        rule_id="R4_SLEEP_AC_ECO",
                        power_delta_watts=350.0,
                    )
                )
            if devices.fan_on and devices.fan_speed != "low":
                actions.append(
                    self._build_action(
                        current_time,
                        room_name,
                        device="fan",
                        command="set_low",
                        reason="Sleep state estimated, fan speed reduced",
                        rule_id="R4_SLEEP_FAN_REDUCE",
                        power_delta_watts=20.0,
                    )
                )

        deduped: List[AutomationAction] = []
        seen = set()
        for action in actions:
            key = (action.device, action.command)
            if key not in seen:
                seen.add(key)
                deduped.append(action)
        return deduped

    def pause_automation(self, runtime_state: RoomRuntimeState, current_time: datetime) -> None:
        runtime_state.automation_paused_until = current_time + timedelta(
            minutes=self.config.automation_pause_minutes
        )
        runtime_state.learning.override_count += 1

    def _build_action(
        self,
        current_time: datetime,
        room_name: str,
        device: str,
        command: str,
        reason: str,
        rule_id: str,
        power_delta_watts: float,
    ) -> AutomationAction:
        estimated_saved_kwh = (
            power_delta_watts
            * self.config.action_saving_window_minutes
            / 60.0
            / 1000.0
        )
        return AutomationAction(
            timestamp=current_time,
            room_name=room_name,
            device=device,
            command=command,
            reason=reason,
            rule_id=rule_id,
            estimated_saved_kwh=estimated_saved_kwh,
        )
