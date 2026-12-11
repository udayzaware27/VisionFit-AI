
from pathlib import Path

import numpy as np
import pandas as pd
PROJECT_ROOT = Path(__file__).resolve().parents[2]

DATA_DIR = PROJECT_ROOT / "dataset" / "mmfit"

LOWER_THRESHOLD = 120
UPPER_THRESHOLD = 155

JOINTS = {
    "left_hip": 1,
    "left_knee": 2,
    "left_foot": 3,
    "right_hip": 4,
    "right_knee": 5,
    "right_foot": 6,
}


def calculate_angle(a, b, c):
    ba = a - b
    bc = c - b

    denominator = np.linalg.norm(ba) * np.linalg.norm(bc)

    if denominator == 0:
        return np.nan

    cosine = np.dot(ba, bc) / denominator
    cosine = np.clip(cosine, -1.0, 1.0)

    return np.degrees(np.arccos(cosine))


def get_average_knee_angle(pose, frame_index):
    left_angle = calculate_angle(
        pose[:, frame_index, JOINTS["left_hip"] + 1],
        pose[:, frame_index, JOINTS["left_knee"] + 1],
        pose[:, frame_index, JOINTS["left_foot"] + 1],
    )

    right_angle = calculate_angle(
        pose[:, frame_index, JOINTS["right_hip"] + 1],
        pose[:, frame_index, JOINTS["right_knee"] + 1],
        pose[:, frame_index, JOINTS["right_foot"] + 1],
    )

    if not np.isfinite(left_angle) or not np.isfinite(right_angle):
        return np.nan

    return (left_angle + right_angle) / 2


def detect_events(pose):
    frame_numbers = pose[0, :, 0].astype(int)

    events = []
    in_squat = False

    for i in range(pose.shape[1]):
        angle = get_average_knee_angle(pose, i)

        if not np.isfinite(angle):
            continue

        if not in_squat and angle < LOWER_THRESHOLD:
            in_squat = True

        elif in_squat and angle > UPPER_THRESHOLD:
            events.append({
                "frame": int(frame_numbers[i]),
                "angle": float(angle)
            })
            in_squat = False

    return events


def classify_event(event, labels):
    event_frame = event["frame"]

    matching_labels = labels[
        (labels["start"] <= event_frame) &
        (labels["end"] >= event_frame)
    ]

    if matching_labels.empty:
        return {
            **event,
            "exercise": "OUTSIDE_ALL_LABELS",
            "label_start": None,
            "label_end": None,
            "expected_reps": None
        }

    exercises = matching_labels["exercise"].astype(str).tolist()

    return {
        **event,
        "exercise": " | ".join(exercises),
        "label_start": matching_labels.iloc[0]["start"],
        "label_end": matching_labels.iloc[0]["end"],
        "expected_reps": matching_labels.iloc[0]["reps"]
    }


def process_session(session):
    print(f"\nProcessing {session}...")

    session_dir = DATA_DIR / session

    pose_path = session_dir / f"{session}_pose_3d.npy"
    labels_path = session_dir / f"{session}_labels.csv"

    if not pose_path.exists() or not labels_path.exists():
        print("Files missing. Skipping session.")
        return []

    pose = np.load(pose_path)

    labels = pd.read_csv(labels_path, header=None)
    labels.columns = ["start", "end", "reps", "exercise"]

    labels["start"] = pd.to_numeric(labels["start"], errors="coerce")
    labels["end"] = pd.to_numeric(labels["end"], errors="coerce")
    labels["reps"] = pd.to_numeric(labels["reps"], errors="coerce")

    labels = labels.dropna(
        subset=["start", "end", "exercise"]
    )

    events = detect_events(pose)

    classified = []

    for event in events:
        result = classify_event(event, labels)
        result["session"] = session
        classified.append(result)

    print(f"Total detected events: {len(events)}")

    return classified


def main():
    all_events = []

    for i in range(1, 21):
        session = f"w{i:02d}"
        results = process_session(session)
        all_events.extend(results)

    if not all_events:
        print("\nNo events found.")
        return

    event_report = pd.DataFrame(all_events)

    event_path = DATA_DIR / "all_detected_event_classifications.csv"
    event_report.to_csv(event_path, index=False)

    summary = (
        event_report
        .groupby("exercise")
        .size()
        .reset_index(name="detected_events")
        .sort_values("detected_events", ascending=False)
    )

    summary_path = DATA_DIR / "exercise_event_summary.csv"
    summary.to_csv(summary_path, index=False)

    session_summary = (
        event_report
        .groupby(["session", "exercise"])
        .size()
        .reset_index(name="detected_events")
    )

    session_path = DATA_DIR / "session_exercise_event_summary.csv"
    session_summary.to_csv(session_path, index=False)

    squat_events = event_report[
        event_report["exercise"].str.contains(
            "squat", case=False, na=False
        )
    ]

    other_exercise_events = event_report[
        ~event_report["exercise"].str.contains(
            "squat", case=False, na=False
        )
        &
        (event_report["exercise"] != "OUTSIDE_ALL_LABELS")
    ]

    outside_events = event_report[
        event_report["exercise"] == "OUTSIDE_ALL_LABELS"
    ]

    print("\n========== EVENT CLASSIFICATION RESULTS ==========")

    print(f"Total detected events: {len(event_report)}")
    print(f"Events inside squat labels: {len(squat_events)}")
    print(f"Events inside other exercise labels: {len(other_exercise_events)}")
    print(f"Events outside all labels: {len(outside_events)}")

    print("\nExercise-wise summary:")
    print(summary.to_string(index=False))

    print("\nReports saved:")
    print(event_path)
    print(summary_path)
    print(session_path)


if __name__ == "__main__":
    main()
