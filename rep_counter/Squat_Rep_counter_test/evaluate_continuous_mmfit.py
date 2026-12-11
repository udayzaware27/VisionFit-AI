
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

def evaluate_session(session):

    print(f"\nProcessing {session}...")

    # Each session has its own folder
    session_dir = DATA_DIR / session

    pose_path = session_dir / f"{session}_pose_3d.npy"
    labels_path = session_dir / f"{session}_labels.csv"

    # Check files
    if not pose_path.exists() or not labels_path.exists():

        print(f"Skipping {session}: files missing")
        print(f"Checked folder: {session_dir}")

        return None

    pose = np.load(pose_path)

    labels = pd.read_csv(labels_path, header=None)
    labels.columns = ["start", "end", "reps", "exercise"]

    frame_numbers = pose[0, :, 0].astype(int)

    events = []

    repetitions = 0
    in_squat = False

    for i in range(pose.shape[1]):

        angle = get_average_knee_angle(pose, i)

        if not np.isfinite(angle):
            continue

        if not in_squat and angle < LOWER_THRESHOLD:

            in_squat = True

        elif in_squat and angle > UPPER_THRESHOLD:

            repetitions += 1

            events.append(int(frame_numbers[i]))

            in_squat = False

    squat_labels = labels[
        labels["exercise"].astype(str).str.contains(
            "squat",
            case=False,
            na=False
        )
    ]

    results = []

    for _, label in squat_labels.iterrows():

        start = int(label["start"])
        end = int(label["end"])
        expected = int(label["reps"])

        detected = sum(
            start <= event <= end
            for event in events
        )

        error = detected - expected

        status = "MATCH" if detected == expected else "CHECK"

        results.append({

            "session": session,
            "start": start,
            "end": end,
            "expected": expected,
            "detected": detected,
            "error": error,
            "status": status

        })

    squat_ranges = [

        (int(row["start"]), int(row["end"]))

        for _, row in squat_labels.iterrows()

    ]

    outside_events = [

        event

        for event in events

        if not any(
            start <= event <= end
            for start, end in squat_ranges
        )

    ]

    print(f"Total continuous repetitions: {repetitions}")
    print(f"Labeled squat sets: {len(results)}")
    print(f"Events outside squat intervals: {len(outside_events)}")

    return results

def main():

    print("==========================================")
    print(" CONTINUOUS MM-FIT SQUAT EVALUATION")
    print("==========================================")

    print(f"Dataset folder: {DATA_DIR}")
    print(f"Folder exists: {DATA_DIR.exists()}")

    if not DATA_DIR.exists():

        print("ERROR: Dataset folder does not exist.")
        return

    all_results = []

    # Process w01 to w20
    for i in range(1, 21):

        session = f"w{i:02d}"

        result = evaluate_session(session)

        if result is not None:

            all_results.extend(result)

    if not all_results:

        print("\nNo sessions were evaluated.")
        return

    report = pd.DataFrame(all_results)

    output_path = DATA_DIR / "continuous_squat_evaluation.csv"

    report.to_csv(output_path, index=False)

    total_sets = len(report)

    exact_matches = (
        report["status"] == "MATCH"
    ).sum()

    expected_total = report["expected"].sum()

    detected_total = report["detected"].sum()

    total_error = report["error"].abs().sum()

    print("\n==========================================")
    print(" FINAL CONTINUOUS EVALUATION RESULTS")
    print("==========================================")

    print(f"Total squat sets: {total_sets}")

    print(f"Exact set matches: {exact_matches}/{total_sets}")

    print(f"Set matching accuracy: {(exact_matches / total_sets) * 100:.2f}%")

    print(f"Expected repetitions: {expected_total}")

    print(f"Detected repetitions inside squat intervals: {detected_total}")

    print(f"Total absolute counting error: {total_error}")

    print("\nEvaluation report saved at:")

    print(output_path)

    print("\n==========================================")

if __name__ == "__main__":

    main()
