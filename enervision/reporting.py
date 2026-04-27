from __future__ import annotations

from collections import Counter

from enervision.models import RunResult, SystemConfig


def build_markdown_report(
    optimized_result: RunResult,
    baseline_result: RunResult,
    config: SystemConfig,
    simulated_days: int,
) -> tuple[str, dict]:
    energy_saved_kwh = max(baseline_result.total_kwh - optimized_result.total_kwh, 0.0)
    cost_saved_myr = energy_saved_kwh * config.report_tariff_myr_per_kwh
    co2_saved_kg = energy_saved_kwh * config.report_co2_kg_per_kwh

    room_percentages = _to_percentages(optimized_result.room_kwh, optimized_result.total_kwh)
    device_percentages = _to_percentages(optimized_result.device_kwh, optimized_result.total_kwh)
    rule_counter = Counter(action.rule_id for action in optimized_result.automation_actions)
    top_room = max(optimized_result.room_kwh, key=optimized_result.room_kwh.get)
    top_device = max(optimized_result.device_kwh, key=optimized_result.device_kwh.get)

    insights = [
        f"{top_room} contributed {room_percentages[top_room]:.1f}% of optimized household energy use.",
        f"{top_device} remained the highest-consuming device category under optimized operation.",
        f"The system executed {len(optimized_result.automation_actions)} automation actions across {simulated_days} simulated days.",
    ]

    for adjustments in optimized_result.learning_summary.values():
        insights.extend(adjustments)

    summary = {
        "simulated_days": simulated_days,
        "optimized_total_kwh": round(optimized_result.total_kwh, 4),
        "baseline_total_kwh": round(baseline_result.total_kwh, 4),
        "energy_saved_kwh": round(energy_saved_kwh, 4),
        "cost_saved_myr": round(cost_saved_myr, 4),
        "co2_saved_kg": round(co2_saved_kg, 4),
        "room_breakdown_kwh": _round_dict(optimized_result.room_kwh),
        "device_breakdown_kwh": _round_dict(optimized_result.device_kwh),
        "top_rules": dict(rule_counter.most_common()),
        "learning_summary": optimized_result.learning_summary,
        "insights": insights,
    }

    report = "\n".join(
        [
            "# EnerVision AI Monthly Report",
            "",
            f"Simulation horizon: **{simulated_days} day(s)**",
            "",
            "## Energy Summary",
            f"- Optimized energy used: **{optimized_result.total_kwh:.2f} kWh**",
            f"- Baseline energy used: **{baseline_result.total_kwh:.2f} kWh**",
            f"- Energy saved: **{energy_saved_kwh:.2f} kWh**",
            f"- Estimated bill reduction: **MYR {cost_saved_myr:.2f}**",
            f"- Estimated CO2 reduction: **{co2_saved_kg:.2f} kg**",
            "",
            "## Room Breakdown",
            *[
                f"- {room}: {optimized_result.room_kwh[room]:.2f} kWh ({room_percentages[room]:.1f}%)"
                for room in sorted(optimized_result.room_kwh)
            ],
            "",
            "## Device Breakdown",
            *[
                f"- {device}: {optimized_result.device_kwh[device]:.2f} kWh ({device_percentages[device]:.1f}%)"
                for device in sorted(optimized_result.device_kwh)
            ],
            "",
            "## AI Insights",
            *[f"- {insight}" for insight in insights],
            "",
            "## Automation Rule Activity",
            *[
                f"- {rule_id}: {count} activation(s)"
                for rule_id, count in rule_counter.most_common()
            ],
        ]
    )

    return report, summary


def _to_percentages(values: dict[str, float], total: float) -> dict[str, float]:
    if total <= 0:
        return {key: 0.0 for key in values}
    return {key: value * 100.0 / total for key, value in values.items()}


def _round_dict(values: dict[str, float]) -> dict[str, float]:
    return {key: round(value, 4) for key, value in values.items()}
