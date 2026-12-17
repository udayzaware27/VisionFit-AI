
import argparse
import csv
import math
from pathlib import Path

VISIBILITY_THRESHOLD = 0.5

EXERCISE_FEATURES = {
    "squat": [
        "left_knee_angle",
        "right_knee_angle",
        "left_hip_angle",
        "right_hip_angle",
        "hip_ankle_vertical_offset_2d"
    ],
    "push_up": [
        "left_elbow_angle",
        "right_elbow_angle",
        "left_body_alignment_angle",
        "right_body_alignment_angle",
        "body_alignment_deviation"
    ],
    "plank": [
        "left_body_alignment_angle",
        "right_body_alignment_angle",
        "body_alignment_deviation"
    ],
    "lunge": [
        "left_knee_angle",
        "right_knee_angle",
        "left_hip_angle",
        "right_hip_angle",
        "knee_angle_asymmetry"
    ],
    "jumping_jack": [
        "left_arm_elevation_angle",
        "right_arm_elevation_angle",
        "leg_separation_ratio",
        "arm_separation_ratio"
    ]
}


def safe_float(value):
    try:
        number = float(value)
        return number if math.isfinite(number) else None
    except (TypeError, ValueError):
        return None


def get_point(row, landmark, coordinate_type="3d"):
    visibility = safe_float(row.get(f"{landmark}_visibility"))

    if visibility is None or visibility < VISIBILITY_THRESHOLD:
        return None

    coordinates = [
        safe_float(row.get(f"{landmark}_{axis}_{coordinate_type}"))
        for axis in ("x", "y", "z")
    ]

    if any(value is None for value in coordinates):
        return None

    return coordinates


def midpoint(a, b):
    if a is None or b is None:
        return None

    return [(x + y) / 2 for x, y in zip(a, b)]


def distance(a, b):
    if a is None or b is None:
        return None

    return math.sqrt(sum((x - y) ** 2 for x, y in zip(a, b)))


def calculate_angle(a, b, c):
    if a is None or b is None or c is None:
        return None

    ba = [a[i] - b[i] for i in range(3)]
    bc = [c[i] - b[i] for i in range(3)]

    magnitude_ba = math.sqrt(sum(value ** 2 for value in ba))
    magnitude_bc = math.sqrt(sum(value ** 2 for value in bc))

    if magnitude_ba == 0 or magnitude_bc == 0:
        return None

    dot_product = sum(ba[i] * bc[i] for i in range(3))
    cosine = dot_product / (magnitude_ba * magnitude_bc)
    cosine = max(-1.0, min(1.0, cosine))

    return math.degrees(math.acos(cosine))


def get_angle(row, first, middle, last):
    return calculate_angle(
        get_point(row, first),
        get_point(row, middle),
        get_point(row, last)
    )


def calculate_alignment_deviation(shoulder, hip, ankle):
    if shoulder is None or hip is None or ankle is None:
        return None

    line = [ankle[i] - shoulder[i] for i in range(3)]
    offset = [hip[i] - shoulder[i] for i in range(3)]

    line_length_squared = sum(value ** 2 for value in line)

    if line_length_squared == 0:
        return None

    projection = sum(
        offset[i] * line[i] for i in range(3)
    ) / line_length_squared

    projection = max(0.0, min(1.0, projection))

    closest = [
        shoulder[i] + projection * line[i]
        for i in range(3)
    ]

    torso_length = distance(shoulder, hip)

    if torso_length is None or torso_length == 0:
        return None

    return distance(hip, closest) / torso_length


def calculate_features(row, exercise):
    features = {name: None for name in EXERCISE_FEATURES[exercise]}

    if row.get("pose_detected", "").strip().lower() != "true":
        return features

    if exercise == "squat":
        features["left_knee_angle"] = get_angle(
            row, "left_hip", "left_knee", "left_ankle"
        )
        features["right_knee_angle"] = get_angle(
            row, "right_hip", "right_knee", "right_ankle"
        )
        features["left_hip_angle"] = get_angle(
            row, "left_shoulder", "left_hip", "left_knee"
        )
        features["right_hip_angle"] = get_angle(
            row, "right_shoulder", "right_hip", "right_knee"
        )

        hip = midpoint(
            get_point(row, "left_hip", "2d"),
            get_point(row, "right_hip", "2d")
        )
        ankle = midpoint(
            get_point(row, "left_ankle", "2d"),
            get_point(row, "right_ankle", "2d")
        )

        if hip is not None and ankle is not None:
            features["hip_ankle_vertical_offset_2d"] = (
                ankle[1] - hip[1]
            )

    elif exercise == "push_up":
        features["left_elbow_angle"] = get_angle(
            row, "left_shoulder", "left_elbow", "left_wrist"
        )
        features["right_elbow_angle"] = get_angle(
            row, "right_shoulder", "right_elbow", "right_wrist"
        )

        features["left_body_alignment_angle"] = get_angle(
            row, "left_shoulder", "left_hip", "left_ankle"
        )
        features["right_body_alignment_angle"] = get_angle(
            row, "right_shoulder", "right_hip", "right_ankle"
        )

        shoulder = midpoint(
            get_point(row, "left_shoulder"),
            get_point(row, "right_shoulder")
        )
        hip = midpoint(
            get_point(row, "left_hip"),
            get_point(row, "right_hip")
        )
        ankle = midpoint(
            get_point(row, "left_ankle"),
            get_point(row, "right_ankle")
        )

        features["body_alignment_deviation"] = (
            calculate_alignment_deviation(shoulder, hip, ankle)
        )

    elif exercise == "plank":
        features["left_body_alignment_angle"] = get_angle(
            row, "left_shoulder", "left_hip", "left_ankle"
        )
        features["right_body_alignment_angle"] = get_angle(
            row, "right_shoulder", "right_hip", "right_ankle"
        )

        shoulder = midpoint(
            get_point(row, "left_shoulder"),
            get_point(row, "right_shoulder")
        )
        hip = midpoint(
            get_point(row, "left_hip"),
            get_point(row, "right_hip")
        )
        ankle = midpoint(
            get_point(row, "left_ankle"),
            get_point(row, "right_ankle")
        )

        features["body_alignment_deviation"] = (
            calculate_alignment_deviation(shoulder, hip, ankle)
        )

    elif exercise == "lunge":
        features["left_knee_angle"] = get_angle(
            row, "left_hip", "left_knee", "left_ankle"
        )
        features["right_knee_angle"] = get_angle(
            row, "right_hip", "right_knee", "right_ankle"
        )
        features["left_hip_angle"] = get_angle(
            row, "left_shoulder", "left_hip", "left_knee"
        )
        features["right_hip_angle"] = get_angle(
            row, "right_shoulder", "right_hip", "right_knee"
        )

        left = features["left_knee_angle"]
        right = features["right_knee_angle"]

        if left is not None and right is not None:
            features["knee_angle_asymmetry"] = abs(left - right)

    elif exercise == "jumping_jack":
        features["left_arm_elevation_angle"] = get_angle(
            row, "left_hip", "left_shoulder", "left_wrist"
        )
        features["right_arm_elevation_angle"] = get_angle(
            row, "right_hip", "right_shoulder", "right_wrist"
        )

        left_ankle = get_point(row, "left_ankle")
        right_ankle = get_point(row, "right_ankle")
        left_hip = get_point(row, "left_hip")
        right_hip = get_point(row, "right_hip")

        ankle_separation = distance(left_ankle, right_ankle)
        hip_width = distance(left_hip, right_hip)

        if ankle_separation is not None and hip_width:
            features["leg_separation_ratio"] = (
                ankle_separation / hip_width
            )

        wrist_separation = distance(
            get_point(row, "left_wrist"),
            get_point(row, "right_wrist")
        )
        shoulder_width = distance(
            get_point(row, "left_shoulder"),
            get_point(row, "right_shoulder")
        )

        if wrist_separation is not None and shoulder_width:
            features["arm_separation_ratio"] = (
                wrist_separation / shoulder_width
            )

    return features


def main():
    parser = argparse.ArgumentParser(
        description="3D exercise movement feature extraction"
    )
    parser.add_argument(
        "--exercise",
        required=True,
        choices=list(EXERCISE_FEATURES)
    )
    parser.add_argument("--input", required=True)
    parser.add_argument("--output", default=None)

    args = parser.parse_args()

    input_path = Path(args.input)

    if not input_path.is_file():
        parser.error(f"Input CSV not found: {input_path}")

    output_path = (
        Path(args.output)
        if args.output
        else Path("cv/pose_3d/outputs")
        / f"{args.exercise}_movement_features.csv"
    )

    output_path.parent.mkdir(parents=True, exist_ok=True)

    output_columns = [
        "exercise",
        "frame",
        "timestamp_ms",
        "pose_detected"
    ] + EXERCISE_FEATURES[args.exercise]

    processed_frames = 0
    detected_frames = 0

    with input_path.open("r", newline="") as input_file:
        reader = csv.DictReader(input_file)

        if not reader.fieldnames:
            parser.error("Input CSV is empty or has no header")

        required_columns = {
            "frame",
            "timestamp_ms",
            "pose_detected"
        }

        for feature in EXERCISE_FEATURES[args.exercise]:
            if feature in {
                "left_knee_angle",
                "right_knee_angle",
                "left_hip_angle",
                "right_hip_angle",
                "left_elbow_angle",
                "right_elbow_angle",
                "left_body_alignment_angle",
                "right_body_alignment_angle",
                "body_alignment_deviation",
                "knee_angle_asymmetry",
                "left_arm_elevation_angle",
                "right_arm_elevation_angle",
                "leg_separation_ratio",
                "arm_separation_ratio"
            }:
                required_columns.update(
                    f"{landmark}_{suffix}"
                    for landmark in (
                        "left_shoulder",
                        "right_shoulder",
                        "left_hip",
                        "right_hip",
                        "left_knee",
                        "right_knee",
                        "left_ankle",
                        "right_ankle",
                        "left_elbow",
                        "right_elbow",
                        "left_wrist",
                        "right_wrist"
                    )
                    for suffix in (
                        "visibility",
                        "x_3d",
                        "y_3d",
                        "z_3d"
                    )
                )

        if "hip_ankle_vertical_offset_2d" in EXERCISE_FEATURES[args.exercise]:
            required_columns.update(
                f"{landmark}_{suffix}"
                for landmark in (
                    "left_hip",
                    "right_hip",
                    "left_ankle",
                    "right_ankle"
                )
                for suffix in ("x_2d", "y_2d", "z_2d")
            )

        missing = required_columns - set(reader.fieldnames)

        if missing:
            parser.error(
                f"Missing CSV columns: {sorted(missing)}"
            )

        with output_path.open("w", newline="") as output_file:
            writer = csv.DictWriter(
                output_file,
                fieldnames=output_columns
            )
            writer.writeheader()

            for row in reader:
                features = calculate_features(row, args.exercise)

                output_row = {
                    "exercise": args.exercise,
                    "frame": row["frame"],
                    "timestamp_ms": row["timestamp_ms"],
                    "pose_detected": row["pose_detected"]
                }

                for name, value in features.items():
                    output_row[name] = (
                        round(value, 4)
                        if value is not None
                        else ""
                    )

                writer.writerow(output_row)
                processed_frames += 1

                if row["pose_detected"].strip().lower() == "true":
                    detected_frames += 1

    print("\n3D MOVEMENT ANALYSIS COMPLETE")
    print("Exercise:", args.exercise)
    print("Processed frames:", processed_frames)
    print("Detected frames:", detected_frames)
    print("Output:", output_path)


if __name__ == "__main__":
    main()
