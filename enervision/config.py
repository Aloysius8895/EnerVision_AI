from __future__ import annotations

from enervision.models import EnergyProfile, RoomConfig, SystemConfig


def build_system_config() -> SystemConfig:
    return SystemConfig()


def build_default_home() -> list[RoomConfig]:
    return [
        RoomConfig(
            name="Bedroom",
            room_type="bedroom",
            energy_profile=EnergyProfile(
                light_watts=12,
                ac_cool_watts=1200,
                ac_eco_watts=850,
                fan_low_watts=30,
                fan_medium_watts=50,
                fan_high_watts=70,
            ),
        ),
        RoomConfig(
            name="Living Room",
            room_type="living_room",
            energy_profile=EnergyProfile(
                light_watts=18,
                fan_low_watts=25,
                fan_medium_watts=40,
                fan_high_watts=60,
                smart_plug_watts=110,
            ),
        ),
        RoomConfig(
            name="Kitchen",
            room_type="kitchen",
            energy_profile=EnergyProfile(
                light_watts=15,
                smart_plug_watts=90,
            ),
        ),
    ]
