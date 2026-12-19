# VisionFit-AI — Computer Vision Module

## 1. Overview

The Computer Vision module processes workout videos using two pose-estimation pipelines:

1. YOLO11-Pose for 2D body landmark detection and joint-angle calculation.
2. MediaPipe Pose Landmarker for 2D landmark extraction, estimated 3D world landmarks, and exercise-specific movement feature extraction.

The module exports structured CSV files and annotated videos. Its outputs are designed to support downstream exercise-analysis and machine-learning modules.

## 2. Features

### YOLO11-Pose pipeline

- Detects 17 body landmarks.
- Exports landmark coordinates and confidence scores.
- Generates annotated pose videos.
- Calculates left and right knee, hip, and elbow angles.
- Handles missing and low-confidence landmarks.
- Includes joint-angle unit tests.

### MediaPipe 3D pipeline

- Detects 33 body landmarks.
- Exports normalized 2D landmarks and estimated 3D world landmarks.
- Stores landmark visibility values.
- Calculates 3D joint angles and movement features.
- Generates annotated videos.
- Supports five exercise movement profiles:
  - Squat
  - Push-up
  - Plank
  - Lunge
  - Jumping jack
- Handles missing and low-visibility landmarks.

## 3. Folder Structure

```text
cv/
├── pose_estimation/
├── pose_3d/
│   ├── models/
│   │   └── pose_landmarker_full.task
│   ├── outputs/
│   ├── test_3d_pose.py
│   ├── calculate_3d_angles.py
│   ├── plot_3d_angles.py
│   └── movement_analysis.py
├── features/
│   ├── joint_angles.py
│   └── export_joint_angles.py
├── tests/
│   ├── test_joint_angles.py
│   └── test_pose_pipeline.py
└── README.md
```

## 4. Requirements

The Computer Vision pipelines use:

- Python
- Ultralytics
- OpenCV
- NumPy
- MediaPipe 1.3.0
- Matplotlib

Install the repository dependencies:

```bash
pip install -r requirements.txt
```

Activate the virtual environment:

```bash
source .venv/bin/activate
```

## 5. YOLO11-Pose Pipeline

Run pose estimation:

```bash
python -m cv.pose_estimation.test_pose
```

The output is generated under:

```text
runs/pose/
```

Expected outputs:

- `squats_keypoints.csv`
- `squats_pose.mp4`

Export joint angles:

```bash
python -m cv.features.export_joint_angles
```

Expected output:

```text
runs/pose/squats_joint_angles.csv
```

## 6. MediaPipe 3D Pose Extraction

The MediaPipe pipeline uses the locally stored full pose landmarker model:

```text
cv/pose_3d/models/pose_landmarker_full.task
```

Run extraction from the repository root:

```bash
python cv/pose_3d/test_3d_pose.py --input samples/exercises/squat/squats.mp4
```

The script accepts an input video path and optional model and output-directory arguments.

Example with a custom output directory:

```bash
python cv/pose_3d/test_3d_pose.py --input samples/exercises/push_up/push-up.mp4 --output-dir cv/pose_3d/outputs
```

The extraction generates:

- `<video-name>_3d_landmarks.csv`
- `<video-name>_3d_annotated.mp4`

The landmark CSV contains frame numbers, timestamps, pose detection status, 2D landmarks, visibility values, and estimated 3D world landmarks.

## 7. 3D Movement Feature Analysis

The movement-analysis script calculates exercise-specific movement features from the extracted landmark CSV.

General command:

```bash
python cv/pose_3d/movement_analysis.py --exercise EXERCISE --input INPUT_CSV
```

Supported exercise values:

- `squat`
- `push_up`
- `plank`
- `lunge`
- `jumping_jack`

Examples:

### Squat

```bash
python cv/pose_3d/movement_analysis.py --exercise squat --input cv/pose_3d/outputs/squats_3d_landmarks.csv
```

### Push-up

```bash
python cv/pose_3d/movement_analysis.py --exercise push_up --input cv/pose_3d/outputs/push-up_3d_landmarks.csv
```

### Plank

```bash
python cv/pose_3d/movement_analysis.py --exercise plank --input cv/pose_3d/outputs/plank_3d_landmarks.csv
```

### Lunge

```bash
python cv/pose_3d/movement_analysis.py --exercise lunge --input cv/pose_3d/outputs/lunge_3d_landmarks.csv
```

### Jumping jack

```bash
python cv/pose_3d/movement_analysis.py --exercise jumping_jack --input cv/pose_3d/outputs/jumping_jack_3d_landmarks.csv
```

The default movement-feature outputs are saved under:

```text
cv/pose_3d/outputs/
```

Each exercise generates its own movement-feature CSV.

## 8. Exercise Feature Profiles

| Exercise | Extracted movement features |
|---|---|
| Squat | Left/right knee angles, left/right hip angles, hip-ankle vertical offset |
| Push-up | Left/right elbow angles, left/right body alignment angles, body alignment deviation |
| Plank | Left/right body alignment angles, body alignment deviation |
| Lunge | Left/right knee angles, left/right hip angles, knee angle asymmetry |
| Jumping jack | Left/right arm elevation, leg separation ratio, arm separation ratio |

These are movement features, not independently validated exercise-quality scores.

## 9. 3D Joint-Angle Calculation and Visualization

The separate 3D angle calculation script can be run using:

```bash
python cv/pose_3d/calculate_3d_angles.py
```

The angle plotting script can be run using:

```bash
python cv/pose_3d/plot_3d_angles.py
```

These scripts use the configured input and output paths in their implementations.

## 10. Run Tests

Run the joint-angle tests:

```bash
python -m unittest cv.tests.test_joint_angles -v
```

The tests check joint-angle calculations, invalid coordinates, missing landmarks, and confidence validation.

## 11. Documentation

Refer to:

- `docs/FEATURE_SCHEMA.md` for landmark and movement-feature CSV schemas.
- `docs/COUNTER_SCHEMA.md` for the existing counter data contract.

## 12. Current Limitations

- The module uses pretrained YOLO11-Pose and MediaPipe models.
- MediaPipe 3D world landmarks are estimated from monocular video and are not calibrated motion-capture measurements.
- Camera angle, perspective, occlusion, lighting, and body orientation affect landmark quality.
- Side-view videos may cause incomplete far-side landmark measurements.
- The current pipelines assume one primary person in the video.
- Exercise classification, repetition counting, and form assessment are separate modules.
- Additional testing across different people and recording conditions is required before making accuracy claims.
