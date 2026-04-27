# EnerVision AI

EnerVision AI is a runnable prototype for a CCTV-based smart home energy optimization system. It simulates:

- occupancy detection
- brightness-aware lighting control
- non-invasive sleep state estimation
- rule-based automation for lights, AC, fan, and smart plugs
- energy logging, adaptive learning, and monthly reporting

## Run

```bash
python main.py --days 30
```

This generates:

- `monthly_report.md`
- `summary.json`

## Frontend Prototype

A playful dollhouse-style energy experience prototype is available in [prototype/index.html](./prototype/index.html).

To serve it locally:

```bash
python -m http.server 8080
```

Then open:

```text
http://127.0.0.1:8080/prototype/
```

The prototype includes:

- a fully closed default house at first load
- click-to-reveal local zones where only the selected area becomes transparent
- a richer fallback house model inspired by a real dollhouse / isometric cutaway
- real household profiling inputs to reshape the house
- browser geolocation support
- Google Maps address search, reverse geocoding, and nearby Street View integration
- daily loop and social leaderboard

## Google Maps Notes

For real neighborhood lookup, the prototype expects a Google Maps JavaScript API key pasted into the app.

Features that become real with the key:

- search an area with Google Maps
- reverse geocode the current browser location
- show a live Google map
- attempt to load nearby Street View as neighborhood reference

The generated house is now influenced by:

- resolved locality / country
- climate heuristics based on latitude
- Street View availability as a neighborhood signal
- dwelling type, floors, bedrooms, bathrooms, residents, garage, EV, and laundry inputs

## Webcam Person Tracking

To open your webcam, detect a person with a deep learning model, and start a 5-minute countdown when nobody is in frame:

```bash
python webcam_monitor.py --download-model
```

Notes:

- This mode requires `opencv-python`.
- Press `q` to quit the webcam window.
- If no person is detected, the countdown starts immediately.
- After 5 minutes without a detected person, the program prints a timeout message that can later be connected to your automation logic.

## Architecture

The code is organized to mirror the framework:

1. `enervision/input_layer.py`: simulated CCTV, device, and context input
2. `enervision/detection.py`: occupancy, brightness, and sleep estimation
3. `enervision/decision_engine.py`: automation rules and override handling
4. `enervision/system.py`: device control, energy logging, and adaptive learning
5. `enervision/reporting.py`: monthly report generation
6. `enervision/webcam_monitor.py`: real-time webcam person detection and 5-minute absence countdown

## Optional Webcam Extension

The prototype runs without extra dependencies. Real webcam support is now available through `webcam_monitor.py`. Install `opencv-python` first if it is not already available.
