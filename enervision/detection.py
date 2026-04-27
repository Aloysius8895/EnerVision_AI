from __future__ import annotations

from datetime import datetime

from enervision.models import DetectionState, RoomObservation, RoomRuntimeState, SystemConfig


class AIDetectionEngine:
    """Heuristic AI layer for occupancy, brightness, and non-invasive sleep estimation."""

    def __init__(self, config: SystemConfig) -> None:
        self.config = config

    def update(
        self,
        runtime_state: RoomRuntimeState,
        observation: RoomObservation,
        current_time: datetime,
    ) -> DetectionState:
        detection = runtime_state.detection

        if observation.person_detected:
            detection.occupied = True
            detection.no_person_minutes = 0
            runtime_state.last_seen_occupied_at = current_time
        else:
            detection.no_person_minutes += 1
            if detection.no_person_minutes >= runtime_state.learning.empty_delay_minutes:
                detection.occupied = False

        detection.brightness_sufficient = observation.brightness >= self.config.brightness_threshold

        in_sleep_window = (
            current_time.hour >= self.config.sleep_start_hour
            or current_time.hour < self.config.sleep_end_hour
        )
        low_motion_on_bed = (
            observation.person_detected
            and observation.on_bed
            and observation.movement_level <= self.config.sleep_motion_threshold
            and not runtime_state.devices.light_on
        )

        if in_sleep_window and low_motion_on_bed:
            detection.low_motion_bed_minutes += 1
        else:
            detection.low_motion_bed_minutes = 0

        detection.sleeping = (
            detection.low_motion_bed_minutes >= self.config.sleep_confirmation_minutes
        )
        return detection
