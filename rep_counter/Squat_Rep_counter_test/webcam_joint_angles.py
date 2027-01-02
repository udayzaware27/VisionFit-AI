
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]

if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

import cv2
import mediapipe as mp
import numpy as np
import time
import pandas as pd

from pathlib import Path
from datetime import datetime

from rep_counter.squat_counter import SquatCounter
from rep_counter.form_assessment.squat_depth import SquatDepthAssessor
from rep_counter.form_assessment.torso_lean import TorsoLeanAssessor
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


def get_point(landmarks, index):
    landmark = landmarks[index]

    if landmark.visibility < 0.5:
        return None

    return [landmark.x, landmark.y]


def get_world_point(world_landmarks, image_landmarks, index):
    if image_landmarks[index].visibility < 0.5:
        return None

    landmark = world_landmarks[index]

    return [landmark.x, landmark.y, landmark.z]


def average_angles(angles):
    valid = [angle for angle in angles if angle is not None]

    if not valid:
        return None

    return sum(valid) / len(valid)


def draw_dashboard(
    frame,
    counter,
    stage,
    angle,
    fps,
    full_body,
    elapsed,
    latest_feedback,
    latest_depth,
    latest_lean
):
    height, width = frame.shape[:2]

    panel = frame.copy()

    cv2.rectangle(
        panel,
        (15, 15),
        (430, 470),
        (20, 25, 35),
        -1
    )

    frame = cv2.addWeighted(panel, 0.82, frame, 0.18, 0)

    minutes = int(elapsed // 60)
    seconds = int(elapsed % 60)
    timer_text = f"{minutes:02d}:{seconds:02d}"

    cv2.putText(
        frame, "VISIONFIT AI", (40, 55),
        cv2.FONT_HERSHEY_SIMPLEX, 0.9, (255, 255, 255), 2
    )

    cv2.putText(
        frame, "REAL TIME FITNESS TRACKER", (40, 85),
        cv2.FONT_HERSHEY_SIMPLEX, 0.45, (170, 180, 195), 1
    )

    cv2.line(frame, (40, 105), (400, 105), (80, 90, 105), 1)

    cv2.putText(
        frame, "REPETITIONS", (40, 145),
        cv2.FONT_HERSHEY_SIMPLEX, 0.55, (190, 190, 190), 1
    )

    cv2.putText(
        frame, str(counter), (40, 245),
        cv2.FONT_HERSHEY_SIMPLEX, 2.8, (0, 220, 160), 5
    )

    stage_color = (0, 220, 160) if stage == "up" else (0, 190, 255)

    cv2.putText(
        frame, "MOVEMENT STATUS", (40, 290),
        cv2.FONT_HERSHEY_SIMPLEX, 0.5, (190, 190, 190), 1
    )

    cv2.putText(
        frame, stage.upper(), (40, 345),
        cv2.FONT_HERSHEY_SIMPLEX, 1.0, stage_color, 2
    )

    cv2.line(frame, (40, 370), (400, 370), (80, 90, 105), 1)

    cv2.putText(
        frame, "WORKOUT DURATION", (40, 405),
        cv2.FONT_HERSHEY_SIMPLEX, 0.48, (190, 190, 190), 1
    )

    cv2.putText(
        frame, timer_text, (40, 450),
        cv2.FONT_HERSHEY_SIMPLEX, 1.0, (0, 220, 160), 2
    )

    if angle is not None:
        cv2.putText(
            frame, f"KNEE ANGLE: {angle:.1f} deg", (40, 515),
            cv2.FONT_HERSHEY_SIMPLEX, 0.65, (255, 255, 255), 2
        )

        bar_x, bar_y = 40, 535
        bar_width, bar_height = 360, 15

        cv2.rectangle(
            frame,
            (bar_x, bar_y),
            (bar_x + bar_width, bar_y + bar_height),
            (65, 70, 80),
            -1
        )

        progress = int(np.clip((angle - 60) / 120, 0, 1) * bar_width)

        cv2.rectangle(
            frame,
            (bar_x, bar_y),
            (bar_x + progress, bar_y + bar_height),
            stage_color,
            -1
        )
    else:
        cv2.putText(
            frame, "KNEE ANGLE: --", (40, 515),
            cv2.FONT_HERSHEY_SIMPLEX, 0.65, (180, 180, 180), 2
        )

    status_text = (
        "FULL BODY DETECTED"
        if full_body
        else "ADJUST CAMERA POSITION"
    )

    status_color = (0, 220, 160) if full_body else (0, 0, 255)

    cv2.rectangle(
        frame,
        (width - 390, 55),
        (width - 15, 105),
        (20, 25, 35),
        -1
    )

    cv2.putText(
        frame, status_text, (width - 375, 88),
        cv2.FONT_HERSHEY_SIMPLEX, 0.55, status_color, 2
    )

    cv2.putText(
        frame, f"FPS: {fps:.1f}", (width - 140, 35),
        cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1
    )

    feedback_y = 580

    if latest_depth is not None:
        cv2.putText(
            frame,
            f"LOWEST KNEE ANGLE: {latest_depth:.1f} deg",
            (40, feedback_y),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.55,
            (255, 255, 255),
            2
        )
        feedback_y += 30

    if latest_lean is not None:
        cv2.putText(
            frame,
            f"MAX TORSO LEAN: {latest_lean:.1f} deg",
            (40, feedback_y),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.55,
            (255, 255, 255),
            2
        )
        feedback_y += 30

    for message in latest_feedback:
        cv2.putText(
            frame,
            message,
            (40, feedback_y),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.5,
            (0, 220, 160),
            2
        )
        feedback_y += 28

    cv2.putText(
        frame, "Press Q to exit", (width - 180, height - 20),
        cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1
    )

    return frame


cap = cv2.VideoCapture(0, cv2.CAP_DSHOW)

cap.set(cv2.CAP_PROP_FRAME_WIDTH, 1280)
cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 720)
cap.set(cv2.CAP_PROP_FPS, 30)

if not cap.isOpened():
    print("Webcam not detected")
    raise SystemExit


window_name = "VisionFit AI - Fitness Dashboard"

cv2.namedWindow(window_name, cv2.WINDOW_NORMAL)

cv2.setWindowProperty(
    window_name,
    cv2.WND_PROP_FULLSCREEN,
    cv2.WINDOW_FULLSCREEN
)


squat_counter = SquatCounter(
    squat_threshold=120,
    standing_threshold=155,
    smoothing_frames=5
)

depth_assessor = SquatDepthAssessor(
    minimum_angle=90
)

torso_assessor = TorsoLeanAssessor(
    maximum_lean=45
)


counter = 0
stage = "up"
knee_angle = None

latest_feedback = []
latest_depth = None
latest_lean = None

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

            knee_angle = None
            torso_lean = None
            full_body = False

            if results.pose_landmarks:
                landmarks = results.pose_landmarks.landmark

                mp_drawing.draw_landmarks(
                    frame,
                    results.pose_landmarks,
                    mp_pose.POSE_CONNECTIONS
                )

                required_joints = [
                    11, 12, 23, 24, 25, 26, 27, 28
                ]

                full_body = all(
                    landmarks[index].visibility > 0.5
                    for index in required_joints
                )

                left_hip = get_point(landmarks, 23)
                left_knee = get_point(landmarks, 25)
                left_ankle = get_point(landmarks, 27)

                right_hip = get_point(landmarks, 24)
                right_knee = get_point(landmarks, 26)
                right_ankle = get_point(landmarks, 28)

                left_angle = None
                right_angle = None

                if left_hip and left_knee and left_ankle:
                    left_angle = calculate_angle(
                        left_hip,
                        left_knee,
                        left_ankle
                    )

                if right_hip and right_knee and right_ankle:
                    right_angle = calculate_angle(
                        right_hip,
                        right_knee,
                        right_ankle
                    )

                knee_angle = average_angles([
                    left_angle,
                    right_angle
                ])

                if results.pose_world_landmarks:
                    world_landmarks = (
                        results.pose_world_landmarks.landmark
                    )

                    left_shoulder_3d = get_world_point(
                        world_landmarks, landmarks, 11
                    )

                    right_shoulder_3d = get_world_point(
                        world_landmarks, landmarks, 12
                    )

                    left_hip_3d = get_world_point(
                        world_landmarks, landmarks, 23
                    )

                    right_hip_3d = get_world_point(
                        world_landmarks, landmarks, 24
                    )

                    torso_lean = torso_assessor.calculate_lean(
                        left_shoulder_3d,
                        right_shoulder_3d,
                        left_hip_3d,
                        right_hip_3d
                    )

            counter_result = squat_counter.update(knee_angle)

            counter = counter_result["count"]
            stage = counter_result["stage"]
            knee_angle = counter_result["angle"]

            rep_completed = counter_result["rep_completed"]

            depth_result = depth_assessor.update(
                knee_angle,
                stage,
                rep_completed
            )

            lean_result = torso_assessor.update(
                torso_lean,
                stage,
                rep_completed
            )

            if rep_completed:
                latest_feedback = (
                    depth_result["feedback"]
                    + lean_result["feedback"]
                )

                latest_depth = depth_result["lowest_knee_angle"]
                latest_lean = lean_result["maximum_torso_lean"]

                depth_assessed = (
                    latest_depth is not None
                )

                lean_assessed = (
                    latest_lean is not None
                )

                exercise_result = create_exercise_result(
                    exercise="squat",
                    repetitions=counter,
                    stage=stage,
                    assessments={
                        "depth": {
                            "status": (
                                "assessed"
                                if depth_assessed
                                else "unavailable"
                            ),
                            "lowest_knee_angle": latest_depth
                        },
                        "torso_lean": {
                            "status": (
                                "assessed"
                                if lean_assessed
                                else "unavailable"
                            ),
                            "maximum_torso_lean": latest_lean
                        }
                    },
                    feedback=latest_feedback,
                    confidence_status=(
                        "normal"
                        if depth_assessed and lean_assessed
                        else "unavailable"
                    )
                )

                print("\nCompleted squat:", counter)
                print("Structured result:", exercise_result)

                for message in latest_feedback:
                    print("Feedback:", message)

                if latest_depth is not None:
                    print(
                        "Lowest knee angle:",
                        round(latest_depth, 2)
                    )

                if latest_lean is not None:
                    print(
                        "Maximum torso lean:",
                        round(latest_lean, 2)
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
                knee_angle,
                fps,
                full_body,
                elapsed,
                latest_feedback,
                latest_depth,
                latest_lean
            )

            cv2.imshow(window_name, frame)

            if cv2.waitKey(1) & 0xFF == ord("q"):
                break

finally:
    cap.release()
    cv2.destroyAllWindows()


end_time = time.time()

total_seconds = int(end_time - start_time)

minutes = total_seconds // 60
seconds = total_seconds % 60

average_reps = (
    counter / (total_seconds / 60)
    if total_seconds > 0
    else 0
)


history_file = Path("workout_history.csv")

session = pd.DataFrame([{
    "date": datetime.now().strftime("%Y-%m-%d"),
    "time": datetime.now().strftime("%H:%M:%S"),
    "exercise": "Squat",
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
    session.to_csv(
        history_file,
        index=False
    )


print("Workout saved successfully!")


summary = np.zeros((550, 900, 3), dtype=np.uint8)
summary[:] = (25, 30, 40)


cv2.putText(
    summary, "VISIONFIT AI", (50, 65),
    cv2.FONT_HERSHEY_SIMPLEX, 1.2, (255, 255, 255), 2
)

cv2.putText(
    summary, "WORKOUT SESSION SUMMARY", (50, 115),
    cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 220, 160), 2
)

cv2.line(
    summary, (50, 145), (850, 145),
    (90, 100, 110), 2
)

cv2.putText(
    summary, "TOTAL REPETITIONS", (70, 215),
    cv2.FONT_HERSHEY_SIMPLEX, 0.7, (180, 190, 200), 2
)

cv2.putText(
    summary, str(counter), (70, 290),
    cv2.FONT_HERSHEY_SIMPLEX, 2.0, (0, 220, 160), 4
)

cv2.putText(
    summary, "WORKOUT DURATION", (480, 215),
    cv2.FONT_HERSHEY_SIMPLEX, 0.7, (180, 190, 200), 2
)

cv2.putText(
    summary, f"{minutes:02d}:{seconds:02d}", (480, 290),
    cv2.FONT_HERSHEY_SIMPLEX, 1.8, (255, 255, 255), 3
)

cv2.line(
    summary, (50, 340), (850, 340),
    (90, 100, 110), 2
)

cv2.putText(
    summary, "AVERAGE REPS PER MINUTE", (70, 405),
    cv2.FONT_HERSHEY_SIMPLEX, 0.7, (180, 190, 200), 2
)

cv2.putText(
    summary, f"{average_reps:.1f}", (70, 475),
    cv2.FONT_HERSHEY_SIMPLEX, 1.5, (0, 220, 160), 3
)

cv2.putText(
    summary, "Great work! Keep training.", (480, 435),
    cv2.FONT_HERSHEY_SIMPLEX, 0.8, (255, 255, 255), 2
)

cv2.putText(
    summary, "Press any key to close", (480, 480),
    cv2.FONT_HERSHEY_SIMPLEX, 0.55, (180, 190, 200), 1
)

cv2.imshow(
    "VisionFit AI - Workout Summary",
    summary
)

cv2.waitKey(0)
cv2.destroyAllWindows()


print("Total repetitions:", counter)
print("Workout duration:", total_seconds, "seconds")
print("Average reps per minute:", round(average_reps, 2))
