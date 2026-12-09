
import csv
import math
from pathlib import Path

INPUT_PATH = Path("cv/pose_3d/outputs/squats_3d_landmarks.csv")
OUTPUT_PATH = Path("cv/pose_3d/outputs/squats_3d_angles.csv")

VISIBILITY_THRESHOLD = 0.5


def calculate_angle(a, b, c):
    ba = [a[i] - b[i] for i in range(3)]
    bc = [c[i] - b[i] for i in range(3)]

    dot_product = sum(ba[i] * bc[i] for i in range(3))

    magnitude_ba = math.sqrt(sum(x * x for x in ba))
    magnitude_bc = math.sqrt(sum(x * x for x in bc))

    if magnitude_ba == 0 or magnitude_bc == 0:
        return None

    cosine = dot_product / (magnitude_ba * magnitude_bc)
    cosine = max(-1.0, min(1.0, cosine))

    return math.degrees(math.acos(cosine))


def get_point(row, landmark):
    visibility = float(row[f"{landmark}_visibility"])

    if visibility < VISIBILITY_THRESHOLD:
        return None

    return [
        float(row[f"{landmark}_x_3d"]),
        float(row[f"{landmark}_y_3d"]),
        float(row[f"{landmark}_z_3d"]),
    ]


def get_joint_angle(row, first, middle, last):
    points = [
        get_point(row, first),
        get_point(row, middle),
        get_point(row, last),
    ]

    if any(point is None for point in points):
        return None

    return calculate_angle(*points)


angle_columns = [
    "left_knee_angle",
    "right_knee_angle",
    "left_hip_angle",
    "right_hip_angle",
    "left_elbow_angle",
    "right_elbow_angle",
]

joint_definitions = {
    "left_knee_angle": ("left_hip", "left_knee", "left_ankle"),
    "right_knee_angle": ("right_hip", "right_knee", "right_ankle"),
    "left_hip_angle": ("left_shoulder", "left_hip", "left_knee"),
    "right_hip_angle": ("right_shoulder", "right_hip", "right_knee"),
    "left_elbow_angle": ("left_shoulder", "left_elbow", "left_wrist"),
    "right_elbow_angle": ("right_shoulder", "right_elbow", "right_wrist"),
}

with open(INPUT_PATH, "r", newline="") as input_file:
    reader = csv.DictReader(input_file)

    output_columns = [
        "frame",
        "timestamp_ms",
        "pose_detected",
    ] + angle_columns

    with open(OUTPUT_PATH, "w", newline="") as output_file:
        writer = csv.DictWriter(
            output_file,
            fieldnames=output_columns,
        )

        writer.writeheader()

        processed_frames = 0
        valid_angles = {column: 0 for column in angle_columns}

        for row in reader:
            output_row = {
                "frame": row["frame"],
                "timestamp_ms": row["timestamp_ms"],
                "pose_detected": row["pose_detected"],
            }

            if row["pose_detected"] == "True":
                for angle_name, landmarks in joint_definitions.items():
                    angle = get_joint_angle(row, *landmarks)

                    output_row[angle_name] = (
                        round(angle, 2) if angle is not None else ""
                    )

                    if angle is not None:
                        valid_angles[angle_name] += 1
            else:
                for angle_name in angle_columns:
                    output_row[angle_name] = ""

            writer.writerow(output_row)
            processed_frames += 1

print("\n3D JOINT ANGLE CALCULATION COMPLETE")
print("Processed frames:", processed_frames)
print("Output:", OUTPUT_PATH)

print("\nValid angle counts:")
for angle_name, count in valid_angles.items():
    print(f"{angle_name}: {count}/{processed_frames}")
