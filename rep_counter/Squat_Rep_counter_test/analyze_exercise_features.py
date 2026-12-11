
from pathlib import Path

import numpy as np
import pandas as pd
PROJECT_ROOT = Path(__file__).resolve().parents[2]

DATA_DIR = PROJECT_ROOT / "dataset" / "mmfit"

JOINTS = {
    "hip_center": 0,
    "left_hip": 1,
    "left_knee": 2,
    "left_foot": 3,
    "right_hip": 4,
    "right_knee": 5,
    "right_foot": 6,
    "spine": 7,
    "thorax": 8,
}

TARGET_EXERCISES = ["squat", "lunge", "pushup"]


def calculate_angle(a, b, c):
    ba = a - b
    bc = c - b

    denominator = np.linalg.norm(ba) * np.linalg.norm(bc)

    if denominator == 0:
        return np.nan

    cosine = np.dot(ba, bc) / denominator
    cosine = np.clip(cosine, -1.0, 1.0)

    return np.degrees(np.arccos(cosine))


def get_joint(pose, frame_index, joint_name):
    joint_index = JOINTS[joint_name]
    return pose[:, frame_index, joint_index + 1]


def extract_frame_features(pose, frame_index):
    left_knee = calculate_angle(
        get_joint(pose, frame_index, "left_hip"),
        get_joint(pose, frame_index, "left_knee"),
        get_joint(pose, frame_index, "left_knee") * 2
        - get_joint(pose, frame_index, "left_hip")
    )

    right_knee = calculate_angle(
        get_joint(pose, frame_index, "right_hip"),
        get_joint(pose, frame_index, "right_knee"),
        get_joint(pose, frame_index, "right_knee") * 2
        - get_joint(pose, frame_index, "right_hip")
    )

    left_knee = calculate_angle(
        get_joint(pose, frame_index, "left_hip"),
        get_joint(pose, frame_index, "left_knee"),
        get_joint(pose, frame_index, "left_foot")
    )

    right_knee = calculate_angle(
        get_joint(pose, frame_index, "right_hip"),
        get_joint(pose, frame_index, "right_knee"),
        get_joint(pose, frame_index, "right_foot")
    )

    left_hip = calculate_angle(
        get_joint(pose, frame_index, "thorax"),
        get_joint(pose, frame_index, "left_hip"),
        get_joint(pose, frame_index, "left_knee")
    )

    right_hip = calculate_angle(
        get_joint(pose, frame_index, "thorax"),
        get_joint(pose, frame_index, "right_hip"),
        get_joint(pose, frame_index, "right_knee")
    )

    torso_angle = calculate_angle(
        get_joint(pose, frame_index, "hip_center"),
        get_joint(pose, frame_index, "spine"),
        get_joint(pose, frame_index, "thorax")
    )

    left_hip_position = get_joint(pose, frame_index, "left_hip")
    right_hip_position = get_joint(pose, frame_index, "right_hip")

    hip_center = (left_hip_position + right_hip_position) / 2

    return {
        "average_knee_angle": np.nanmean([left_knee, right_knee]),
        "average_hip_angle": np.nanmean([left_hip, right_hip]),
        "torso_angle": torso_angle,
        "hip_x": hip_center[0],
        "hip_y": hip_center[1],
        "hip_z": hip_center[2],
    }


def summarize_set(pose, frame_numbers, session, label):
    start = int(label["start"])
    end = int(label["end"])

    indices = np.where(
        (frame_numbers >= start) & (frame_numbers <= end)
    )[0]

    if len(indices) == 0:
        return None

    features = []

    for index in indices:
        row = extract_frame_features(pose, index)
        features.append(row)

    df = pd.DataFrame(features)

    result = {
        "session": session,
        "exercise": str(label["exercise"]),
        "start": start,
        "end": end,
        "expected_reps": label["reps"],
        "pose_frames": len(indices),
    }

    for column in df.columns:
        values = df[column].replace([np.inf, -np.inf], np.nan).dropna()

        if len(values) == 0:
            result[f"{column}_mean"] = np.nan
            result[f"{column}_median"] = np.nan
            result[f"{column}_std"] = np.nan
            result[f"{column}_min"] = np.nan
            result[f"{column}_max"] = np.nan
            result[f"{column}_range"] = np.nan
        else:
            result[f"{column}_mean"] = values.mean()
            result[f"{column}_median"] = values.median()
            result[f"{column}_std"] = values.std()
            result[f"{column}_min"] = values.min()
            result[f"{column}_max"] = values.max()
            result[f"{column}_range"] = values.max() - values.min()

    return result


def main():
    all_results = []

    for i in range(1, 21):
        session = f"w{i:02d}"
        session_dir = DATA_DIR / session

        pose_path = session_dir / f"{session}_pose_3d.npy"
        labels_path = session_dir / f"{session}_labels.csv"

        if not pose_path.exists() or not labels_path.exists():
            print(f"Skipping {session}: files missing")
            continue

        print(f"Processing {session}...")

        pose = np.load(pose_path)

        frame_numbers = pose[0, :, 0].astype(int)

        labels = pd.read_csv(labels_path, header=None)
        labels.columns = ["start", "end", "reps", "exercise"]

        labels["start"] = pd.to_numeric(
            labels["start"], errors="coerce"
        )
        labels["end"] = pd.to_numeric(
            labels["end"], errors="coerce"
        )
        labels["reps"] = pd.to_numeric(
            labels["reps"], errors="coerce"
        )

        labels = labels.dropna(
            subset=["start", "end", "exercise"]
        )

        for _, label in labels.iterrows():
            exercise = str(label["exercise"]).lower()

            if not any(name in exercise for name in TARGET_EXERCISES):
                continue

            result = summarize_set(
                pose,
                frame_numbers,
                session,
                label
            )

            if result is not None:
                all_results.append(result)

    if not all_results:
        print("No exercise intervals were analyzed.")
        return

    set_report = pd.DataFrame(all_results)

    set_path = DATA_DIR / "exercise_feature_by_set.csv"
    set_report.to_csv(set_path, index=False)

    set_report["exercise_group"] = set_report["exercise"].str.lower().apply(
        lambda name: next(
            (target for target in TARGET_EXERCISES if target in name),
            "other"
        )
    )

    numeric_columns = set_report.select_dtypes(
        include=np.number
    ).columns.tolist()

    summary = (
        set_report
        .groupby("exercise_group")[numeric_columns]
        .mean()
        .reset_index()
    )

    summary_path = DATA_DIR / "exercise_feature_summary.csv"
    summary.to_csv(summary_path, index=False)

    print("\n========== FEATURE ANALYSIS ==========")
    print(f"Exercise sets analyzed: {len(set_report)}")

    print("\nSets per exercise:")
    print(set_report["exercise_group"].value_counts().to_string())

    print("\nAverage feature values:")
    print(summary.to_string(index=False))

    print("\nReports saved:")
    print(set_path)
    print(summary_path)


if __name__ == "__main__":
    main()
