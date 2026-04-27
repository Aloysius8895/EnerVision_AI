from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime
from typing import Dict, List, Optional


@dataclass(frozen=True)
class SystemConfig:
    empty_delay_minutes: int = 5
    automation_pause_minutes: int = 30
    brightness_threshold: float = 72.0
    sleep_start_hour: int = 23
    sleep_end_hour: int = 6
    sleep_motion_threshold: float = 0.08
    sleep_confirmation_minutes: int = 20
    eco_temperature_c: int = 26
    report_tariff_myr_per_kwh: float = 0.57
    report_co2_kg_per_kwh: float = 0.62
    action_saving_window_minutes: int = 15
    learning_quick_return_minutes: int = 7
    learning_delay_cap_minutes: int = 8


@dataclass(frozen=True)
class EnergyProfile:
    light_watts: float = 0.0
    ac_cool_watts: float = 0.0
    ac_eco_watts: float = 0.0
    fan_low_watts: float = 0.0
    fan_medium_watts: float = 0.0
    fan_high_watts: float = 0.0
    smart_plug_watts: float = 0.0


@dataclass(frozen=True)
class RoomConfig:
    name: str
    room_type: str
    energy_profile: EnergyProfile


@dataclass
class DeviceState:
    light_on: bool = False
    ac_on: bool = False
    ac_mode: str = "cool"
    ac_temp_c: int = 24
    fan_on: bool = False
    fan_speed: str = "medium"
    smart_plug_on: bool = False


@dataclass
class RoomObservation:
    timestamp: datetime
    room_name: str
    person_detected: bool
    on_bed: bool
    movement_level: float
    brightness: float
    note: str = ""


@dataclass
class UserCommand:
    timestamp: datetime
    room_name: str
    device: str
    command: str
    value: Optional[object] = None
    is_override: bool = False
    note: str = ""


@dataclass
class TimestepBatch:
    timestamp: datetime
    observations: Dict[str, RoomObservation]
    user_commands: List[UserCommand]


@dataclass
class DetectionState:
    occupied: bool = False
    no_person_minutes: int = 0
    brightness_sufficient: bool = False
    sleeping: bool = False
    low_motion_bed_minutes: int = 0


@dataclass
class LearningState:
    empty_delay_minutes: int
    last_auto_light_off_time: Optional[datetime] = None
    recent_quick_returns: int = 0
    override_count: int = 0
    learned_adjustments: List[str] = field(default_factory=list)


@dataclass
class AutomationAction:
    timestamp: datetime
    room_name: str
    device: str
    command: str
    reason: str
    rule_id: str
    estimated_saved_kwh: float
    source: str = "automation"


@dataclass
class ConsumptionRecord:
    timestamp: datetime
    room_name: str
    device: str
    kwh: float


@dataclass
class RoomRuntimeState:
    devices: DeviceState = field(default_factory=DeviceState)
    detection: DetectionState = field(default_factory=DetectionState)
    learning: LearningState = field(default_factory=lambda: LearningState(empty_delay_minutes=5))
    automation_paused_until: Optional[datetime] = None
    last_seen_occupied_at: Optional[datetime] = None


@dataclass
class RunResult:
    total_kwh: float
    room_kwh: Dict[str, float]
    device_kwh: Dict[str, float]
    action_log: List[AutomationAction]
    automation_actions: List[AutomationAction]
    learning_summary: Dict[str, List[str]]
    consumption_records: List[ConsumptionRecord]
