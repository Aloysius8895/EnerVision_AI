from __future__ import annotations

from collections import defaultdict
from datetime import datetime
from typing import Dict, Iterable, List

from enervision.detection import AIDetectionEngine
from enervision.decision_engine import DecisionEngine
from enervision.models import (
    AutomationAction,
    ConsumptionRecord,
    DeviceState,
    RoomConfig,
    RoomRuntimeState,
    RunResult,
    SystemConfig,
    TimestepBatch,
    UserCommand,
)


class EnerVisionSystem:
    def __init__(
        self,
        home: list[RoomConfig],
        config: SystemConfig,
        automation_enabled: bool = True,
    ) -> None:
        self.home = {room.name: room for room in home}
        self.config = config
        self.automation_enabled = automation_enabled
        self.detector = AIDetectionEngine(config)
        self.decider = DecisionEngine(config)
        self.states: Dict[str, RoomRuntimeState] = {
            room.name: RoomRuntimeState(
                devices=DeviceState(),
                learning=self._initial_learning_state(),
            )
            for room in home
        }
        self.action_log: List[AutomationAction] = []
        self.automation_actions: List[AutomationAction] = []
        self.consumption_records: List[ConsumptionRecord] = []
        self.room_kwh = defaultdict(float)
        self.device_kwh = defaultdict(float)

    def run(self, timeline: Iterable[TimestepBatch]) -> RunResult:
        for batch in timeline:
            self._apply_user_commands(batch.user_commands)
            self._update_detections(batch)
            if self.automation_enabled:
                self._run_decisions(batch.timestamp)
            self._accumulate_energy(batch.timestamp)
            self._update_learning(batch.timestamp)

        return RunResult(
            total_kwh=sum(self.room_kwh.values()),
            room_kwh=dict(self.room_kwh),
            device_kwh=dict(self.device_kwh),
            action_log=self.action_log,
            automation_actions=self.automation_actions,
            learning_summary={
                room_name: state.learning.learned_adjustments
                for room_name, state in self.states.items()
                if state.learning.learned_adjustments
            },
            consumption_records=self.consumption_records,
        )

    def _initial_learning_state(self):
        from enervision.models import LearningState

        return LearningState(empty_delay_minutes=self.config.empty_delay_minutes)

    def _apply_user_commands(self, commands: List[UserCommand]) -> None:
        for command in commands:
            state = self.states[command.room_name]
            if command.is_override:
                self.decider.pause_automation(state, command.timestamp)
            self._execute_device_command(state.devices, command.device, command.command, command.value)
            self.action_log.append(
                AutomationAction(
                    timestamp=command.timestamp,
                    room_name=command.room_name,
                    device=command.device,
                    command=command.command,
                    reason=command.note or "Manual user action",
                    rule_id="USER_OVERRIDE" if command.is_override else "USER_ACTION",
                    estimated_saved_kwh=0.0,
                    source="user",
                )
            )

    def _update_detections(self, batch: TimestepBatch) -> None:
        for room_name, observation in batch.observations.items():
            self.detector.update(self.states[room_name], observation, batch.timestamp)

    def _run_decisions(self, current_time: datetime) -> None:
        for room_name, state in self.states.items():
            actions = self.decider.decide(room_name, state, current_time)
            for action in actions:
                self._execute_device_command(state.devices, action.device, action.command, None)
                self.action_log.append(action)
                self.automation_actions.append(action)
                if action.rule_id == "R1_EMPTY_LIGHT_OFF":
                    state.learning.last_auto_light_off_time = current_time

    def _accumulate_energy(self, current_time: datetime) -> None:
        for room_name, room in self.home.items():
            state = self.states[room_name].devices
            profile = room.energy_profile

            per_device_kwh = {
                "light": profile.light_watts / 60000.0 if state.light_on else 0.0,
                "ac": self._ac_watts(profile, state) / 60000.0 if state.ac_on else 0.0,
                "fan": self._fan_watts(profile, state) / 60000.0 if state.fan_on else 0.0,
                "smart_plug": profile.smart_plug_watts / 60000.0 if state.smart_plug_on else 0.0,
            }

            for device_name, kwh in per_device_kwh.items():
                if kwh <= 0:
                    continue
                self.room_kwh[room_name] += kwh
                self.device_kwh[device_name] += kwh
                self.consumption_records.append(
                    ConsumptionRecord(
                        timestamp=current_time,
                        room_name=room_name,
                        device=device_name,
                        kwh=kwh,
                    )
                )

    def _update_learning(self, current_time: datetime) -> None:
        for room_name, state in self.states.items():
            if not state.detection.occupied:
                continue

            auto_light_off_time = state.learning.last_auto_light_off_time
            if auto_light_off_time is None:
                continue

            minutes_since_off = int((current_time - auto_light_off_time).total_seconds() / 60)
            if 0 < minutes_since_off <= self.config.learning_quick_return_minutes:
                state.learning.recent_quick_returns += 1
                state.learning.last_auto_light_off_time = None

                if (
                    state.learning.recent_quick_returns >= 2
                    and state.learning.empty_delay_minutes < self.config.learning_delay_cap_minutes
                ):
                    state.learning.empty_delay_minutes += 1
                    message = (
                        f"{room_name}: user often returned within "
                        f"{self.config.learning_quick_return_minutes} minutes, "
                        f"auto-off delay adjusted to {state.learning.empty_delay_minutes} minutes."
                    )
                    state.learning.learned_adjustments.append(message)
                    state.learning.recent_quick_returns = 0

    def _execute_device_command(
        self,
        devices: DeviceState,
        device: str,
        command: str,
        value: object | None,
    ) -> None:
        if device == "light":
            devices.light_on = command == "turn_on"
            return

        if device == "smart_plug":
            devices.smart_plug_on = command == "turn_on"
            return

        if device == "fan":
            if command == "turn_on":
                devices.fan_on = True
                if devices.fan_speed not in {"low", "medium", "high"}:
                    devices.fan_speed = "medium"
            elif command == "turn_off":
                devices.fan_on = False
            elif command == "set_low":
                devices.fan_on = True
                devices.fan_speed = "low"
            elif command == "set_medium":
                devices.fan_on = True
                devices.fan_speed = "medium"
            elif command == "set_high":
                devices.fan_on = True
                devices.fan_speed = "high"
            return

        if device == "ac":
            if command == "turn_on":
                devices.ac_on = True
                devices.ac_mode = "cool"
                devices.ac_temp_c = 24 if value is None else int(value)
            elif command == "turn_off":
                devices.ac_on = False
            elif command == "set_eco_26c":
                devices.ac_on = True
                devices.ac_mode = "eco"
                devices.ac_temp_c = self.config.eco_temperature_c
            return

    def _ac_watts(self, profile, state: DeviceState) -> float:
        if state.ac_mode == "eco":
            return profile.ac_eco_watts
        return profile.ac_cool_watts

    def _fan_watts(self, profile, state: DeviceState) -> float:
        if state.fan_speed == "low":
            return profile.fan_low_watts
        if state.fan_speed == "high":
            return profile.fan_high_watts
        return profile.fan_medium_watts
