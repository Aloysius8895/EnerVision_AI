from __future__ import annotations

from datetime import date, datetime, time, timedelta
from typing import Dict, Iterable, List

from enervision.models import RoomConfig, RoomObservation, SystemConfig, TimestepBatch, UserCommand


def _dt(day: date, hour: int, minute: int) -> datetime:
    return datetime.combine(day, time(hour=hour, minute=minute))


class SimulationInputProvider:
    """Produces minute-level home observations and user commands."""

    def __init__(self, home: list[RoomConfig], config: SystemConfig) -> None:
        self.home = home
        self.config = config
        self.room_names = [room.name for room in home]

    def generate(self, days: int, start_date: date | None = None) -> List[TimestepBatch]:
        start_date = start_date or date(2026, 4, 1)
        timeline: List[TimestepBatch] = []

        for day_offset in range(days):
            current_day = start_date + timedelta(days=day_offset)
            user_commands = self._build_user_commands(current_day)

            for minute in range(24 * 60):
                current_time = datetime.combine(current_day, time.min) + timedelta(minutes=minute)
                observations = self._build_observations(current_time)
                timeline.append(
                    TimestepBatch(
                        timestamp=current_time,
                        observations=observations,
                        user_commands=user_commands.get(current_time, []),
                    )
                )

        return timeline

    def _build_user_commands(self, current_day: date) -> Dict[datetime, List[UserCommand]]:
        commands: Dict[datetime, List[UserCommand]] = {}

        def add_command(cmd: UserCommand) -> None:
            commands.setdefault(cmd.timestamp, []).append(cmd)

        add_command(UserCommand(_dt(current_day, 6, 30), "Bedroom", "light", "turn_on", note="Wake-up light"))
        add_command(UserCommand(_dt(current_day, 6, 30), "Bedroom", "fan", "turn_on", note="Morning fan"))
        add_command(UserCommand(_dt(current_day, 22, 50), "Bedroom", "ac", "turn_on", note="Night cooling"))
        add_command(UserCommand(_dt(current_day, 22, 50), "Bedroom", "fan", "turn_on", note="Night ventilation"))
        add_command(UserCommand(_dt(current_day, 22, 55), "Bedroom", "light", "turn_on", note="Prepare for sleep"))
        add_command(UserCommand(_dt(current_day, 23, 20), "Bedroom", "light", "turn_off", note="Lights off before sleep"))
        add_command(UserCommand(_dt(current_day, 7, 5), "Bedroom", "light", "turn_off", note="Leave bedroom"))
        add_command(UserCommand(_dt(current_day, 7, 10), "Bedroom", "fan", "turn_off", note="Leave bedroom"))
        add_command(UserCommand(_dt(current_day, 7, 10), "Bedroom", "ac", "turn_off", note="Leave bedroom"))

        add_command(UserCommand(_dt(current_day, 7, 0), "Living Room", "light", "turn_on", note="Morning habit"))
        add_command(UserCommand(_dt(current_day, 7, 0), "Living Room", "smart_plug", "turn_on", note="TV / media"))
        add_command(UserCommand(_dt(current_day, 7, 20), "Living Room", "smart_plug", "turn_off", note="Leave living room"))
        add_command(UserCommand(_dt(current_day, 19, 0), "Living Room", "light", "turn_on", note="Evening usage"))
        add_command(UserCommand(_dt(current_day, 19, 0), "Living Room", "smart_plug", "turn_on", note="TV / media"))
        add_command(UserCommand(_dt(current_day, 19, 0), "Living Room", "fan", "turn_on", note="Evening comfort"))
        add_command(UserCommand(_dt(current_day, 22, 45), "Living Room", "smart_plug", "turn_off", note="Stop TV"))
        add_command(UserCommand(_dt(current_day, 22, 45), "Living Room", "fan", "turn_off", note="Leave living room"))

        add_command(UserCommand(_dt(current_day, 6, 30), "Kitchen", "light", "turn_on", note="Breakfast prep"))
        add_command(UserCommand(_dt(current_day, 6, 30), "Kitchen", "smart_plug", "turn_on", note="Kettle / appliance"))
        add_command(
            UserCommand(
                _dt(current_day, 6, 56),
                "Kitchen",
                "light",
                "turn_on",
                is_override=True,
                note="Return after short exit and re-enable light",
            )
        )
        add_command(UserCommand(_dt(current_day, 7, 30), "Kitchen", "smart_plug", "turn_off", note="Breakfast done"))
        add_command(UserCommand(_dt(current_day, 18, 0), "Kitchen", "light", "turn_on", note="Dinner prep"))
        add_command(UserCommand(_dt(current_day, 18, 0), "Kitchen", "smart_plug", "turn_on", note="Dinner appliance"))
        add_command(
            UserCommand(
                _dt(current_day, 18, 26),
                "Kitchen",
                "light",
                "turn_on",
                is_override=True,
                note="Return after short exit and re-enable light",
            )
        )
        add_command(UserCommand(_dt(current_day, 19, 0), "Kitchen", "smart_plug", "turn_off", note="Dinner done"))
        add_command(UserCommand(_dt(current_day, 19, 0), "Kitchen", "light", "turn_off", note="Kitchen cleared"))

        return commands

    def _build_observations(self, current_time: datetime) -> Dict[str, RoomObservation]:
        return {
            "Bedroom": self._bedroom_observation(current_time),
            "Living Room": self._living_room_observation(current_time),
            "Kitchen": self._kitchen_observation(current_time),
        }

    def _bedroom_observation(self, current_time: datetime) -> RoomObservation:
        minutes = current_time.hour * 60 + current_time.minute
        sleeping = minutes >= (23 * 60 + 30) or minutes < (6 * 60 + 30)
        waking_period = 6 * 60 + 30 <= minutes < 7 * 60 + 5
        night_prep = 22 * 60 + 50 <= minutes < 23 * 60 + 30

        brightness = 5.0
        if 7 * 60 <= minutes < 18 * 60:
            brightness = 78.0
        elif 6 * 60 <= minutes < 7 * 60:
            brightness = 35.0
        elif 18 * 60 <= minutes < 19 * 60:
            brightness = 30.0

        if sleeping:
            return RoomObservation(
                timestamp=current_time,
                room_name="Bedroom",
                person_detected=True,
                on_bed=True,
                movement_level=0.02,
                brightness=brightness,
                note="Expected sleeping window",
            )

        if waking_period or night_prep:
            return RoomObservation(
                timestamp=current_time,
                room_name="Bedroom",
                person_detected=True,
                on_bed=False,
                movement_level=0.32,
                brightness=brightness,
                note="Active in bedroom",
            )

        return RoomObservation(
            timestamp=current_time,
            room_name="Bedroom",
            person_detected=False,
            on_bed=False,
            movement_level=0.0,
            brightness=brightness,
            note="Bedroom empty",
        )

    def _living_room_observation(self, current_time: datetime) -> RoomObservation:
        minutes = current_time.hour * 60 + current_time.minute
        morning_use = 7 * 60 <= minutes < 7 * 60 + 20
        evening_use = 19 * 60 <= minutes < 22 * 60 + 30

        if 8 * 60 <= minutes < 17 * 60:
            brightness = 88.0
        elif 7 * 60 <= minutes < 8 * 60 or 17 * 60 <= minutes < 18 * 60 + 30:
            brightness = 68.0
        else:
            brightness = 18.0

        occupied = morning_use or evening_use
        return RoomObservation(
            timestamp=current_time,
            room_name="Living Room",
            person_detected=occupied,
            on_bed=False,
            movement_level=0.25 if occupied else 0.0,
            brightness=brightness,
            note="Routine living room pattern",
        )

    def _kitchen_observation(self, current_time: datetime) -> RoomObservation:
        minutes = current_time.hour * 60 + current_time.minute
        morning_use = 6 * 60 + 30 <= minutes < 7 * 60 + 30
        evening_use = 18 * 60 <= minutes < 19 * 60

        morning_gap = 6 * 60 + 50 <= minutes < 6 * 60 + 56
        evening_gap = 18 * 60 + 20 <= minutes < 18 * 60 + 26
        occupied = (morning_use and not morning_gap) or (evening_use and not evening_gap)

        if 7 * 60 <= minutes < 17 * 60:
            brightness = 65.0
        elif 6 * 60 <= minutes < 7 * 60:
            brightness = 55.0
        else:
            brightness = 28.0

        return RoomObservation(
            timestamp=current_time,
            room_name="Kitchen",
            person_detected=occupied,
            on_bed=False,
            movement_level=0.45 if occupied else 0.0,
            brightness=brightness,
            note="Kitchen activity with short exits",
        )


class WebcamInputProvider:
    """Optional integration point for a real webcam/OpenCV pipeline."""

    def __init__(self) -> None:
        try:
            import cv2  # noqa: F401
        except ImportError as exc:  # pragma: no cover - informative runtime path
            raise RuntimeError(
                "Webcam mode requires OpenCV. Install opencv-python first."
            ) from exc

    def generate(self, days: int) -> Iterable[TimestepBatch]:  # pragma: no cover
        raise NotImplementedError(
            "The hackathon prototype ships with a simulation provider. "
            "Replace this method with a real webcam capture loop when OpenCV is available."
        )
