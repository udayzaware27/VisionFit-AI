
# VisionFit-AI Computer Vision Module

## 1. Overview

The Computer Vision module extracts body landmarks and movement features from workout videos.

It uses:
- YOLO11-Pose for 2D pose estimation.
- MediaPipe Pose Landmarker for 2D landmarks and estimated 3D world landmarks.

The module exports landmark data, joint angles, movement features, and annotated videos.

## 2. Folder Structure

```text
cv/
├── pose_estimation/
├── pose_3d/
│   ├── models/
│   ├── outputs/
│   ├── test_3d_pose.py
│   ├── calculate_3d_angles.py
│   ├── plot_3d_angles.py
│   └── movement_analysis.py
├── features/
│   ├── joint_angles.py
│   └── export_joint_angles.py
├── tests/
│   ├── test_3d_pose_extraction.py
│   ├── test_export_joint_angles.py
│   ├── test_joint_angles.py
│   ├── test_movement_analysis.py
│   └── test_pose_pipeline.py
└── README.md
```

## 3. Requirements

- Python
- OpenCV
- NumPy
- MediaPipe 1.3.0
- Ultralytics
- Matplotlib

Activate the virtual environment:

```bash
source .venv/bin/activate
```

Install project dependencies:

```bash
pip install -r requirements.txt
```

## 4. YOLO11-Pose Pipeline

Run pose estimation:

```bash
python -m cv.pose_estimation.test_pose
```

Export joint angles:

```bash
python -m cv.features.export_joint_angles
```

Outputs are generated under `runs/pose/`.

## 5. MediaPipe 3D Pose Pipeline

The pipeline uses the local model:

`cv/pose_3d/models/pose_landmarker_full.task`

Run pose extraction:

```bash
python cv/pose_3d/test_3d_pose.py --input samples/exercises/squat/squats.mp4
```

Specify a custom output directory:

```bash
python cv/pose_3d/test_3d_pose.py --input samples/exercises/push_up/push-up.mp4 --output-dir cv/pose_3d/outputs
```

The pipeline exports:
- 3D landmark CSV.
- Annotated MP4 video.

Each frame contains 33 landmarks with normalized 2D coordinates, visibility, and estimated 3D world coordinates.

The landmark CSV contains 234 columns:
- 3 frame metadata columns.
- 231 landmark data columns.

## 6. Movement Feature Extraction

Run:

```bash
python cv/pose_3d/movement_analysis.py --exercise EXERCISE --input INPUT_CSV
```

Supported exercise profiles:

| Exercise | Extracted features |
|---|---|
| Squat | Left/right knee and hip angles, hip-ankle vertical offset |
| Push-up | Left/right elbow and body alignment angles, alignment deviation |
| Plank | Left/right body alignment angles, alignment deviation |
| Lunge | Left/right knee and hip angles, knee asymmetry |
| Jumping jack | Left/right arm elevation, leg and arm separation ratios |

These are movement features, not independently validated exercise-quality scores.

## 7. 3D Joint Angles and Visualization

Calculate 3D joint angles:

```bash
python cv/pose_3d/calculate_3d_angles.py
```

Generate angle visualization:

```bash
python cv/pose_3d/plot_3d_angles.py
```

## 8. Testing

Run all CV tests:

```bash
PYTHONPATH=. pytest cv/tests/ -v
```

Run tests with coverage:

```bash
PYTHONPATH=. pytest cv/tests/ --cov=cv --cov-report=term-missing
```

Latest verified results:
- 54 tests passed.
- 98% overall code coverage.
- 93% MediaPipe 3D pose extraction coverage.

## 9. Limitations

- MediaPipe 3D landmarks are estimates from monocular video, not motion-capture measurements.
- Camera angle, lighting, occlusion, and body orientation affect landmark quality.
- Far-side landmarks may be unavailable in side-view videos.
- The current pipelines assume one primary person.
- Testing across more people and recording conditions is needed before making accuracy claims.
