from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta
from pathlib import Path
from typing import Iterable, List, Optional
from urllib.request import urlretrieve


@dataclass(frozen=True)
class PersonDetection:
    confidence: float
    bbox: tuple[int, int, int, int]


@dataclass
class AbsenceCountdown:
    timeout_seconds: int = 300
    person_present: bool = False
    absence_started_at: Optional[datetime] = None
    timeout_triggered: bool = False

    def update(self, person_detected: bool, now: datetime) -> None:
        if person_detected:
            self.person_present = True
            self.absence_started_at = None
            self.timeout_triggered = False
            return

        self.person_present = False
        if self.absence_started_at is None:
            self.absence_started_at = now
            self.timeout_triggered = False
            return

        self.timeout_triggered = self.absence_elapsed_seconds(now) >= self.timeout_seconds

    def absence_elapsed_seconds(self, now: datetime) -> int:
        if self.absence_started_at is None:
            return 0
        return max(0, int((now - self.absence_started_at).total_seconds()))

    def remaining_seconds(self, now: datetime) -> int:
        if self.absence_started_at is None:
            return self.timeout_seconds
        return max(0, self.timeout_seconds - self.absence_elapsed_seconds(now))

    def status_text(self, now: datetime) -> str:
        if self.person_present:
            return "Person detected"
        if self.timeout_triggered:
            return "No person for 5 minutes"
        return f"No person detected, countdown: {self.remaining_seconds(now)}s"


class DeepPersonDetector:
    """MobileNet-SSD person detector using OpenCV DNN."""

    PROTOTXT_URL = (
        "https://raw.githubusercontent.com/chuanqi305/MobileNet-SSD/master/deploy.prototxt"
    )
    MODEL_URL = (
        "https://github.com/chuanqi305/MobileNet-SSD/raw/master/mobilenet_iter_73000.caffemodel"
    )
    CLASS_NAMES = [
        "background",
        "aeroplane",
        "bicycle",
        "bird",
        "boat",
        "bottle",
        "bus",
        "car",
        "cat",
        "chair",
        "cow",
        "diningtable",
        "dog",
        "horse",
        "motorbike",
        "person",
        "pottedplant",
        "sheep",
        "sofa",
        "train",
        "tvmonitor",
    ]

    def __init__(
        self,
        model_dir: Path | str = "models",
        confidence_threshold: float = 0.45,
        auto_download: bool = False,
    ) -> None:
        self.model_dir = Path(model_dir)
        self.prototxt_path = self.model_dir / "mobilenet_ssd_deploy.prototxt"
        self.model_path = self.model_dir / "mobilenet_ssd.caffemodel"
        self.confidence_threshold = confidence_threshold
        self.auto_download = auto_download
        self.net = None

    def ensure_ready(self) -> None:
        self.model_dir.mkdir(parents=True, exist_ok=True)

        if not self.prototxt_path.exists():
            if not self.auto_download:
                raise RuntimeError(
                    f"Missing model config: {self.prototxt_path}. "
                    "Run with --download-model to fetch it automatically."
                )
            urlretrieve(self.PROTOTXT_URL, self.prototxt_path)

        if not self.model_path.exists():
            if not self.auto_download:
                raise RuntimeError(
                    f"Missing model weights: {self.model_path}. "
                    "Run with --download-model to fetch it automatically."
                )
            urlretrieve(self.MODEL_URL, self.model_path)

        import cv2

        self.net = cv2.dnn.readNetFromCaffe(
            str(self.prototxt_path),
            str(self.model_path),
        )

    def detect(self, frame) -> List[PersonDetection]:
        if self.net is None:
            raise RuntimeError("Detector not initialized. Call ensure_ready() first.")

        import cv2

        height, width = frame.shape[:2]
        blob = cv2.dnn.blobFromImage(
            cv2.resize(frame, (300, 300)),
            scalefactor=0.007843,
            size=(300, 300),
            mean=127.5,
        )
        self.net.setInput(blob)
        outputs = self.net.forward()

        detections: List[PersonDetection] = []
        for i in range(outputs.shape[2]):
            confidence = float(outputs[0, 0, i, 2])
            class_id = int(outputs[0, 0, i, 1])
            if confidence < self.confidence_threshold:
                continue
            if class_id >= len(self.CLASS_NAMES) or self.CLASS_NAMES[class_id] != "person":
                continue

            box = outputs[0, 0, i, 3:7] * [width, height, width, height]
            x1, y1, x2, y2 = box.astype("int")
            detections.append(
                PersonDetection(
                    confidence=confidence,
                    bbox=(max(0, x1), max(0, y1), max(0, x2), max(0, y2)),
                )
            )
        return detections


class WebcamPresenceMonitor:
    def __init__(
        self,
        camera_index: int = 0,
        absence_timeout_seconds: int = 300,
        confidence_threshold: float = 0.45,
        auto_download_model: bool = False,
    ) -> None:
        self.camera_index = camera_index
        self.countdown = AbsenceCountdown(timeout_seconds=absence_timeout_seconds)
        self.detector = DeepPersonDetector(
            confidence_threshold=confidence_threshold,
            auto_download=auto_download_model,
        )
        self.last_timeout_notice_at: Optional[datetime] = None

    def run(self) -> None:
        import cv2

        self.detector.ensure_ready()
        capture = cv2.VideoCapture(self.camera_index)
        if not capture.isOpened():
            raise RuntimeError(
                f"Cannot open webcam index {self.camera_index}. "
                "Check whether another app is using the camera."
            )

        try:
            while True:
                ok, frame = capture.read()
                if not ok:
                    raise RuntimeError("Failed to read a frame from the webcam.")

                now = datetime.now()
                detections = self.detector.detect(frame)
                person_detected = len(detections) > 0
                self.countdown.update(person_detected=person_detected, now=now)

                self._draw_overlay(frame, detections, now)
                self._emit_timeout_notice(now)

                cv2.imshow("EnerVision AI Webcam Monitor", frame)
                key = cv2.waitKey(1) & 0xFF
                if key == ord("q"):
                    break
        finally:
            capture.release()
            cv2.destroyAllWindows()

    def _draw_overlay(
        self,
        frame,
        detections: Iterable[PersonDetection],
        now: datetime,
    ) -> None:
        import cv2

        for detection in detections:
            x1, y1, x2, y2 = detection.bbox
            cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 200, 0), 2)
            cv2.putText(
                frame,
                f"person {detection.confidence:.2f}",
                (x1, max(20, y1 - 10)),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.6,
                (0, 200, 0),
                2,
            )

        status = self.countdown.status_text(now)
        remaining = self.countdown.remaining_seconds(now)
        status_color = (0, 200, 0) if self.countdown.person_present else (0, 165, 255)
        if self.countdown.timeout_triggered:
            status_color = (0, 0, 255)

        cv2.putText(
            frame,
            status,
            (20, 30),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.75,
            status_color,
            2,
        )
        cv2.putText(
            frame,
            f"Remaining: {timedelta(seconds=remaining)}",
            (20, 60),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.75,
            status_color,
            2,
        )
        cv2.putText(
            frame,
            "Press q to quit",
            (20, 90),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.65,
            (255, 255, 255),
            2,
        )

    def _emit_timeout_notice(self, now: datetime) -> None:
        if not self.countdown.timeout_triggered:
            self.last_timeout_notice_at = None
            return

        if self.last_timeout_notice_at is None or (now - self.last_timeout_notice_at).total_seconds() >= 30:
            print(
                f"[{now.isoformat(timespec='seconds')}] "
                "No person detected for 5 minutes. Ready to trigger energy-saving automation."
            )
            self.last_timeout_notice_at = now
