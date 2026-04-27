from __future__ import annotations

import argparse

from enervision.webcam_monitor import WebcamPresenceMonitor


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Open the webcam, detect a person with a deep learning model, and start a 5-minute absence countdown."
    )
    parser.add_argument("--camera-index", type=int, default=0, help="Webcam index to open.")
    parser.add_argument(
        "--absence-seconds",
        type=int,
        default=300,
        help="How long to wait after no person is detected before timeout.",
    )
    parser.add_argument(
        "--confidence-threshold",
        type=float,
        default=0.45,
        help="Confidence threshold for person detection.",
    )
    parser.add_argument(
        "--download-model",
        action="store_true",
        help="Automatically download the MobileNet-SSD model files if they are missing.",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    monitor = WebcamPresenceMonitor(
        camera_index=args.camera_index,
        absence_timeout_seconds=args.absence_seconds,
        confidence_threshold=args.confidence_threshold,
        auto_download_model=args.download_model,
    )
    monitor.run()


if __name__ == "__main__":
    main()
