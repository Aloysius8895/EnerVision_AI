from __future__ import annotations

import argparse
import json
from pathlib import Path

from enervision.config import build_default_home, build_system_config
from enervision.input_layer import SimulationInputProvider
from enervision.reporting import build_markdown_report
from enervision.system import EnerVisionSystem


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="EnerVision AI prototype for CCTV-based smart home energy optimization."
    )
    parser.add_argument("--days", type=int, default=30, help="Number of simulated days.")
    parser.add_argument(
        "--report",
        type=Path,
        default=Path("monthly_report.md"),
        help="Where to save the markdown report.",
    )
    parser.add_argument(
        "--summary-json",
        type=Path,
        default=Path("summary.json"),
        help="Where to save the machine-readable summary.",
    )
    parser.add_argument(
        "--print-actions",
        type=int,
        default=12,
        help="How many automation actions to print to console.",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    config = build_system_config()
    home = build_default_home()
    provider = SimulationInputProvider(home=home, config=config)

    optimized_system = EnerVisionSystem(home=home, config=config, automation_enabled=True)
    optimized_result = optimized_system.run(provider.generate(days=args.days))

    baseline_system = EnerVisionSystem(home=home, config=config, automation_enabled=False)
    baseline_result = baseline_system.run(provider.generate(days=args.days))

    report_text, summary = build_markdown_report(
        optimized_result=optimized_result,
        baseline_result=baseline_result,
        config=config,
        simulated_days=args.days,
    )

    args.report.write_text(report_text, encoding="utf-8")
    args.summary_json.write_text(json.dumps(summary, indent=2), encoding="utf-8")

    print("EnerVision AI prototype completed.")
    print(f"Simulated days: {args.days}")
    print(f"Optimized energy: {optimized_result.total_kwh:.2f} kWh")
    print(f"Baseline energy: {baseline_result.total_kwh:.2f} kWh")
    print(f"Energy saved: {summary['energy_saved_kwh']:.2f} kWh")
    print(f"Estimated cost saved: MYR {summary['cost_saved_myr']:.2f}")
    print(f"Report saved to: {args.report}")
    print(f"Summary saved to: {args.summary_json}")
    print("")
    print("Sample automation actions:")

    for action in optimized_result.automation_actions[: args.print_actions]:
        print(
            f"- {action.timestamp.isoformat()} | {action.room_name:<11} | "
            f"{action.device:<10} | {action.command:<16} | {action.reason}"
        )


if __name__ == "__main__":
    main()
