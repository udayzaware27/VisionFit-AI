
import csv
import cv2
import mediapipe as mp
from pathlib import Path

VIDEO_PATH = "samples/squats.mp4"
MODEL_PATH = "cv/pose_3d/models/pose_landmarker_full.task"

OUTPUT_DIR = Path("cv/pose_3d/outputs")
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

CSV_PATH = OUTPUT_DIR / "squats_3d_landmarks.csv"
VIDEO_OUTPUT_PATH = OUTPUT_DIR / "squats_3d_annotated.mp4"

BaseOptions = mp.tasks.BaseOptions
PoseLandmarker = mp.tasks.vision.PoseLandmarker
PoseLandmarkerOptions = mp.tasks.vision.PoseLandmarkerOptions
RunningMode = mp.tasks.vision.RunningMode

options = PoseLandmarkerOptions(
    base_options=BaseOptions(model_asset_path=MODEL_PATH),
    running_mode=RunningMode.VIDEO,
    num_poses=1,
    output_segmentation_masks=False,
)

landmark_names = [
    "nose", "left_eye_inner", "left_eye", "left_eye_outer",
    "right_eye_inner", "right_eye", "right_eye_outer",
    "left_ear", "right_ear", "mouth_left", "mouth_right",
    "left_shoulder", "right_shoulder", "left_elbow", "right_elbow",
    "left_wrist", "right_wrist", "left_pinky", "right_pinky",
    "left_index", "right_index", "left_thumb", "right_thumb",
    "left_hip", "right_hip", "left_knee", "right_knee",
    "left_ankle", "right_ankle", "left_heel", "right_heel",
    "left_foot_index", "right_foot_index",
]

POSE_CONNECTIONS = [
    (0, 1), (1, 2), (2, 3),
    (0, 4), (4, 5), (5, 6),
    (11, 12), (11, 23), (12, 24), (23, 24),
    (11, 13), (13, 15), (15, 17), (15, 19), (15, 21),
    (12, 14), (14, 16), (16, 18), (16, 20), (16, 22),
    (23, 25), (25, 27), (27, 29), (29, 31),
    (24, 26), (26, 28), (28, 30), (30, 32),
]

cap = cv2.VideoCapture(VIDEO_PATH)

if not cap.isOpened():
    raise RuntimeError(f"Could not open input video: {VIDEO_PATH}")

fps = cap.get(cv2.CAP_PROP_FPS)
width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))

if fps <= 0:
    cap.release()
    raise RuntimeError("Invalid video FPS")

fourcc = cv2.VideoWriter_fourcc(*"mp4v")
writer = cv2.VideoWriter(
    str(VIDEO_OUTPUT_PATH),
    fourcc,
    fps,
    (width, height),
)

if not writer.isOpened():
    cap.release()
    raise RuntimeError("Could not create output video")

header = ["frame", "timestamp_ms", "pose_detected"]

for name in landmark_names:
    header.extend([
        f"{name}_x_2d",
        f"{name}_y_2d",
        f"{name}_z_2d",
        f"{name}_visibility",
        f"{name}_x_3d",
        f"{name}_y_3d",
        f"{name}_z_3d",
    ])

frame_count = 0
detected_frames = 0

try:
    with PoseLandmarker.create_from_options(options) as landmarker:
        with open(CSV_PATH, "w", newline="") as csv_file:
            csv_writer = csv.writer(csv_file)
            csv_writer.writerow(header)

            while True:
                success, frame = cap.read()

                if not success:
                    break

                timestamp_ms = round(frame_count * 1000 / fps)

                rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)

                mp_image = mp.Image(
                    image_format=mp.ImageFormat.SRGB,
                    data=rgb_frame,
                )

                result = landmarker.detect_for_video(
                    mp_image,
                    timestamp_ms,
                )

                pose_detected = bool(
                    result.pose_landmarks
                    and result.pose_world_landmarks
                )

                row = [frame_count, timestamp_ms, pose_detected]

                if pose_detected:
                    detected_frames += 1

                    landmarks_2d = result.pose_landmarks[0]
                    landmarks_3d = result.pose_world_landmarks[0]

                    for i in range(33):
                        point_2d = landmarks_2d[i]
                        point_3d = landmarks_3d[i]

                        row.extend([
                            point_2d.x,
                            point_2d.y,
                            point_2d.z,
                            point_2d.visibility,
                            point_3d.x,
                            point_3d.y,
                            point_3d.z,
                        ])

                        x = int(point_2d.x * width)
                        y = int(point_2d.y * height)

                        if 0 <= x < width and 0 <= y < height:
                            cv2.circle(frame, (x, y), 4, (0, 255, 0), -1)

                    for start, end in POSE_CONNECTIONS:
                        p1 = landmarks_2d[start]
                        p2 = landmarks_2d[end]

                        x1 = int(p1.x * width)
                        y1 = int(p1.y * height)
                        x2 = int(p2.x * width)
                        y2 = int(p2.y * height)

                        if (
                            0 <= x1 < width and 0 <= y1 < height
                            and 0 <= x2 < width and 0 <= y2 < height
                        ):
                            cv2.line(
                                frame,
                                (x1, y1),
                                (x2, y2),
                                (255, 0, 0),
                                2,
                            )
                else:
                    row.extend([""] * (33 * 7))

                csv_writer.writerow(row)
                writer.write(frame)

                frame_count += 1

                if frame_count % 30 == 0:
                    print(f"Processed {frame_count}/{total_frames} frames")

finally:
    cap.release()
    writer.release()

detection_rate = (
    detected_frames / frame_count * 100
    if frame_count > 0
    else 0
)

print("\nMEDIAPIPE 3D EXPORT COMPLETE")
print("Total frames:", frame_count)
print("Detected frames:", detected_frames)
print(f"Detection rate: {detection_rate:.2f}%")
print("CSV:", CSV_PATH)
print("Annotated video:", VIDEO_OUTPUT_PATH)
