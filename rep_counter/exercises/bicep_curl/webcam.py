
import cv2
import mediapipe as mp
import numpy as np
import pandas as pd
import time

from pathlib import Path
from datetime import datetime

from rep_counter.exercises.bicep_curl.counter import BicepCurlCounter
from rep_counter.exercises.bicep_curl.form_assessment import BicepCurlFormAssessor
from rep_counter.result_schema import create_exercise_result


mp_pose = mp.solutions.pose
mp_drawing = mp.solutions.drawing_utils


def calculate_angle(a, b, c):
    a = np.array(a)
    b = np.array(b)
    c = np.array(c)

    ba = a - b
    bc = c - b

    denominator = np.linalg.norm(ba) * np.linalg.norm(bc)

    if denominator == 0:
        return None

    cosine = np.dot(ba, bc) / denominator
    cosine = np.clip(cosine, -1.0, 1.0)

    return float(np.degrees(np.arccos(cosine)))


def get_arm_angle(landmarks, shoulder_id, elbow_id, wrist_id):
    shoulder = landmarks[shoulder_id]
    elbow = landmarks[elbow_id]
    wrist = landmarks[wrist_id]

    visibility = min(
        shoulder.visibility,
        elbow.visibility,
        wrist.visibility
    )

    if visibility < 0.5:
        return None, visibility

    angle = calculate_angle(
        [shoulder.x, shoulder.y],
        [elbow.x, elbow.y],
        [wrist.x, wrist.y]
    )

    return angle, visibility


def get_best_elbow_angle(landmarks):
    left_angle, left_visibility = get_arm_angle(
        landmarks, 11, 13, 15
    )

    right_angle, right_visibility = get_arm_angle(
        landmarks, 12, 14, 16
    )

    candidates = []

    if left_angle is not None:
        candidates.append((left_angle, left_visibility))

    if right_angle is not None:
        candidates.append((right_angle, right_visibility))

    if not candidates:
        return None

    return max(candidates, key=lambda item: item[1])[0]


def draw_dashboard(
    frame,
    counter,
    stage,
    elbow_angle,
    fps,
    elapsed,
    feedback
):
    height, width = frame.shape[:2]

    panel = frame.copy()

    cv2.rectangle(
        panel,
        (15, 15),
        (440, 440),
        (20, 25, 35),
        -1
    )

    frame = cv2.addWeighted(panel, 0.82, frame, 0.18, 0)

    minutes = int(elapsed // 60)
    seconds = int(elapsed % 60)

    cv2.putText(
        frame, "VISIONFIT AI", (40, 55),
        cv2.FONT_HERSHEY_SIMPLEX, 0.9, (255, 255, 255), 2
    )

    cv2.putText(
        frame, "BICEP CURL TRACKER", (40, 90),
        cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 220, 160), 2
    )

    cv2.line(frame, (40, 110), (410, 110), (80, 90, 105), 1)

    cv2.putText(
        frame, "REPETITIONS", (40, 155),
        cv2.FONT_HERSHEY_SIMPLEX, 0.55, (190, 190, 190), 1
    )

    cv2.putText(
        frame, str(counter), (40, 245),
        cv2.FONT_HERSHEY_SIMPLEX, 2.8, (0, 220, 160), 5
    )

    stage_color = (
        (0, 220, 160) if stage == "down"
        else (0, 190, 255)
    )

    cv2.putText(
        frame, "MOVEMENT STATUS", (40, 295),
        cv2.FONT_HERSHEY_SIMPLEX, 0.5, (190, 190, 190), 1
    )

    cv2.putText(
        frame, stage.upper(), (40, 345),
        cv2.FONT_HERSHEY_SIMPLEX, 1.0, stage_color, 2
    )

    if elbow_angle is not None:
        cv2.putText(
            frame,
            f"ELBOW ANGLE: {elbow_angle:.1f} deg",
            (40, 395),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.6,
            (255, 255, 255),
            2
        )
    else:
        cv2.putText(
            frame, "ELBOW ANGLE: --", (40, 395),
            cv2.FONT_HERSHEY_SIMPLEX, 0.6, (180, 180, 180), 2
        )

    cv2.putText(
        frame,
        f"TIME: {minutes:02d}:{seconds:02d}",
        (width - 220, 40),
        cv2.FONT_HERSHEY_SIMPLEX,
        0.6,
        (255, 255, 255),
        2
    )

    cv2.putText(
        frame,
        f"FPS: {fps:.1f}",
        (width - 130, 75),
        cv2.FONT_HERSHEY_SIMPLEX,
        0.5,
        (255, 255, 255),
        1
    )

    feedback_y = 480

    for message in feedback:
        cv2.putText(
            frame,
            message,
            (40, feedback_y),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.6,
            (0, 220, 160),
            2
        )
        feedback_y += 35

    cv2.putText(
        frame,
        "Press Q to exit",
        (width - 180, height - 20),
        cv2.FONT_HERSHEY_SIMPLEX,
        0.5,
        (255, 255, 255),
        1
    )

    return frame


cap = cv2.VideoCapture(0, cv2.CAP_DSHOW)

cap.set(cv2.CAP_PROP_FRAME_WIDTH, 1280)
cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 720)
cap.set(cv2.CAP_PROP_FPS, 30)

if not cap.isOpened():
    print("Webcam not detected")
    raise SystemExit


window_name = "VisionFit AI - Bicep Curl Tracker"

cv2.namedWindow(window_name, cv2.WINDOW_NORMAL)

cv2.setWindowProperty(
    window_name,
    cv2.WND_PROP_FULLSCREEN,
    cv2.WINDOW_FULLSCREEN
)


curl_counter = BicepCurlCounter(
    curl_threshold=60,
    extended_threshold=150,
    smoothing_frames=5
)

form_assessor = BicepCurlFormAssessor(
    maximum_flexion_angle=60,
    minimum_extension_angle=150
)


counter = 0
stage = "down"
elbow_angle = None
latest_feedback = []

start_time = time.time()
previous_time = time.time()

try:
    with mp_pose.Pose(
        static_image_mode=False,
        model_complexity=1,
        min_detection_confidence=0.5,
        min_tracking_confidence=0.5
    ) as pose:

        while True:
            success, frame = cap.read()

            if not success:
                break

            frame = cv2.flip(frame, 1)

            rgb_frame = cv2.cvtColor(
                frame,
                cv2.COLOR_BGR2RGB
            )

            results = pose.process(rgb_frame)

            elbow_angle = None

            if results.pose_landmarks:
                landmarks = results.pose_landmarks.landmark

                mp_drawing.draw_landmarks(
                    frame,
                    results.pose_landmarks,
                    mp_pose.POSE_CONNECTIONS
                )

                elbow_angle = get_best_elbow_angle(landmarks)

            counter_result = curl_counter.update(elbow_angle)

            counter = counter_result["count"]
            stage = counter_result["stage"]
            elbow_angle = counter_result["angle"]

            rep_completed = counter_result["rep_completed"]

            form_result = form_assessor.update(
                elbow_angle,
                stage,
                rep_completed
            )

            if rep_completed:
                latest_feedback = form_result["feedback"]

                form_assessed = (
                    form_result["lowest_elbow_angle"] is not None
                    and form_result["highest_elbow_angle"] is not None
                )

                exercise_result = create_exercise_result(
                    exercise="bicep_curl",
                    repetitions=counter,
                    stage=stage,
                    assessments={
                        "form": {
                            "status": (
                                "assessed" if form_assessed
                                else "unavailable"
                            ),
                            "lowest_elbow_angle": form_result[
                                "lowest_elbow_angle"
                            ],
                            "highest_elbow_angle": form_result[
                                "highest_elbow_angle"
                            ]
                        }
                    },
                    feedback=latest_feedback,
                    confidence_status=(
                        "normal" if form_assessed
                        else "unavailable"
                    )
                )

                print("\nCompleted bicep curl:", counter)
                print("Structured result:", exercise_result)

                for message in latest_feedback:
                    print("Feedback:", message)

                print(
                    "Lowest elbow angle:",
                    form_result["lowest_elbow_angle"]
                )

                print(
                    "Highest elbow angle:",
                    form_result["highest_elbow_angle"]
                )

            current_time = time.time()

            fps = 1 / max(
                current_time - previous_time,
                0.001
            )

            elapsed = current_time - start_time
            previous_time = current_time

            frame = draw_dashboard(
                frame,
                counter,
                stage,
                elbow_angle,
                fps,
                elapsed,
                latest_feedback
            )

            cv2.imshow(window_name, frame)

            if cv2.waitKey(1) & 0xFF == ord("q"):
                break

finally:
    cap.release()
    cv2.destroyAllWindows()


end_time = time.time()

total_seconds = int(end_time - start_time)

average_reps = (
    counter / (total_seconds / 60)
    if total_seconds > 0
    else 0
)

history_file = Path("workout_history.csv")

session = pd.DataFrame([{
    "date": datetime.now().strftime("%Y-%m-%d"),
    "time": datetime.now().strftime("%H:%M:%S"),
    "exercise": "Bicep Curl",
    "repetitions": counter,
    "duration_seconds": total_seconds,
    "average_reps_per_minute": round(average_reps, 2)
}])

if history_file.exists():
    session.to_csv(
        history_file,
        mode="a",
        header=False,
        index=False
    )
else:
    session.to_csv(history_file, index=False)

print("\nBicep curl workout saved successfully!")
print("Total repetitions:", counter)
print("Workout duration:", total_seconds, "seconds")
print("Average reps per minute:", round(average_reps, 2))
