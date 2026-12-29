
import cv2
import mediapipe as mp
import numpy as np
from collections import deque
import time
import pandas as pd
from pathlib import Path
from datetime import datetime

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

    return np.degrees(np.arccos(cosine))


def get_point(landmarks, index):
    landmark = landmarks[index]

    if landmark.visibility < 0.5:
        return None

    return [landmark.x, landmark.y]


def average_angles(angles):
    valid = [angle for angle in angles if angle is not None]

    if not valid:
        return None

    return sum(valid) / len(valid)


def draw_dashboard(frame, counter, stage, angle, fps, full_body, elapsed):
    height, width = frame.shape[:2]

    panel = frame.copy()

    cv2.rectangle(panel, (15, 15), (430, 470), (20, 25, 35), -1)
    frame = cv2.addWeighted(panel, 0.82, frame, 0.18, 0)

    minutes = int(elapsed // 60)
    seconds = int(elapsed % 60)
    timer_text = f"{minutes:02d}:{seconds:02d}"

    cv2.putText(frame, "VISIONFIT AI", (40, 55),
                cv2.FONT_HERSHEY_SIMPLEX, 0.9, (255, 255, 255), 2)

    cv2.putText(frame, "REAL TIME FITNESS TRACKER", (40, 85),
                cv2.FONT_HERSHEY_SIMPLEX, 0.45, (170, 180, 195), 1)

    cv2.line(frame, (40, 105), (400, 105), (80, 90, 105), 1)

    cv2.putText(frame, "REPETITIONS", (40, 145),
                cv2.FONT_HERSHEY_SIMPLEX, 0.55, (190, 190, 190), 1)

    cv2.putText(frame, str(counter), (40, 245),
                cv2.FONT_HERSHEY_SIMPLEX, 2.8, (0, 220, 160), 5)

    stage_color = (0, 220, 160) if stage == "up" else (0, 190, 255)

    cv2.putText(frame, "MOVEMENT STATUS", (40, 290),
                cv2.FONT_HERSHEY_SIMPLEX, 0.5, (190, 190, 190), 1)

    cv2.putText(frame, stage.upper(), (40, 345),
                cv2.FONT_HERSHEY_SIMPLEX, 1.0, stage_color, 2)

    cv2.line(frame, (40, 370), (400, 370), (80, 90, 105), 1)

    cv2.putText(frame, "WORKOUT DURATION", (40, 405),
                cv2.FONT_HERSHEY_SIMPLEX, 0.48, (190, 190, 190), 1)

    cv2.putText(frame, timer_text, (40, 450),
                cv2.FONT_HERSHEY_SIMPLEX, 1.0, (0, 220, 160), 2)

    if angle is not None:
        cv2.putText(frame, f"KNEE ANGLE: {angle:.1f} deg", (40, 515),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.65, (255, 255, 255), 2)

        bar_x, bar_y = 40, 535
        bar_width, bar_height = 360, 15

        cv2.rectangle(frame, (bar_x, bar_y),
                      (bar_x + bar_width, bar_y + bar_height),
                      (65, 70, 80), -1)

        progress = int(np.clip((angle - 60) / 120, 0, 1) * bar_width)

        cv2.rectangle(frame, (bar_x, bar_y),
                      (bar_x + progress, bar_y + bar_height),
                      stage_color, -1)
    else:
        cv2.putText(frame, "KNEE ANGLE: --", (40, 515),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.65, (180, 180, 180), 2)

    status_text = "FULL BODY DETECTED" if full_body else "ADJUST CAMERA POSITION"
    status_color = (0, 220, 160) if full_body else (0, 0, 255)

    cv2.rectangle(frame, (width - 390, 55), (width - 15, 105),
                  (20, 25, 35), -1)

    cv2.putText(frame, status_text, (width - 375, 88),
                cv2.FONT_HERSHEY_SIMPLEX, 0.55, status_color, 2)

    cv2.putText(frame, f"FPS: {fps:.1f}", (width - 140, 35),
                cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1)

    cv2.putText(frame, "Press Q to exit", (width - 180, height - 20),
                cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1)

    return frame


cap = cv2.VideoCapture(0, cv2.CAP_DSHOW)

cap.set(cv2.CAP_PROP_FRAME_WIDTH, 1280)
cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 720)
cap.set(cv2.CAP_PROP_FPS, 30)

if not cap.isOpened():
    print("Webcam not detected")
    exit()

window_name = "VisionFit AI - Fitness Dashboard"

cv2.namedWindow(window_name, cv2.WINDOW_NORMAL)
cv2.setWindowProperty(
    window_name,
    cv2.WND_PROP_FULLSCREEN,
    cv2.WINDOW_FULLSCREEN
)

counter = 0
stage = "up"
angle_history = deque(maxlen=5)

start_time = time.time()
previous_time = time.time()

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

        rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        results = pose.process(rgb_frame)

        knee_angle = None
        full_body = False

        if results.pose_landmarks:
            landmarks = results.pose_landmarks.landmark

            mp_drawing.draw_landmarks(
                frame,
                results.pose_landmarks,
                mp_pose.POSE_CONNECTIONS
            )

            required_joints = [11, 12, 23, 24, 25, 26, 27, 28]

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
                    left_hip, left_knee, left_ankle
                )

            if right_hip and right_knee and right_ankle:
                right_angle = calculate_angle(
                    right_hip, right_knee, right_ankle
                )

            knee_angle = average_angles([
                left_angle,
                right_angle
            ])

            if knee_angle is not None:
                angle_history.append(knee_angle)
                smooth_angle = sum(angle_history) / len(angle_history)

                if smooth_angle < 120:
                    stage = "down"

                elif smooth_angle > 155 and stage == "down":
                    stage = "up"
                    counter += 1

                knee_angle = smooth_angle

        current_time = time.time()
        fps = 1 / max(current_time - previous_time, 0.001)
        elapsed = current_time - start_time
        previous_time = current_time

        frame = draw_dashboard(
            frame,
            counter,
            stage,
            knee_angle,
            fps,
            full_body,
            elapsed
        )

        cv2.imshow(window_name, frame)

        if cv2.waitKey(1) & 0xFF == ord("q"):
            break


cap.release()

end_time = time.time()
total_seconds = int(end_time - start_time)

minutes = total_seconds // 60
seconds = total_seconds % 60

average_reps = counter / (total_seconds / 60) if total_seconds > 0 else 0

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
    session.to_csv(history_file, mode="a", header=False, index=False)
else:
    session.to_csv(history_file, index=False)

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

cv2.line(summary, (50, 145), (850, 145), (90, 100, 110), 2)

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

cv2.line(summary, (50, 340), (850, 340), (90, 100, 110), 2)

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

cv2.imshow("VisionFit AI - Workout Summary", summary)
cv2.waitKey(0)
cv2.destroyAllWindows()

print("Total repetitions:", counter)
print("Workout duration:", total_seconds, "seconds")
print("Average reps per minute:", round(average_reps, 2))
