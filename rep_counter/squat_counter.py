
from collections import deque
import math


class SquatCounter:
    def __init__(
        self,
        squat_threshold=120,
        standing_threshold=155,
        smoothing_frames=5
    ):
        if squat_threshold >= standing_threshold:
            raise ValueError(
                "Squat threshold must be lower than standing threshold"
            )

        if smoothing_frames < 1:
            raise ValueError(
                "Smoothing frames must be at least 1"
            )

        self.squat_threshold = squat_threshold
        self.standing_threshold = standing_threshold
        self.angle_history = deque(maxlen=smoothing_frames)

        self.count = 0
        self.stage = "up"

    def update(self, knee_angle):
        if knee_angle is None:
            return self.get_result(None, False)

        if not math.isfinite(knee_angle):
            return self.get_result(None, False)

        self.angle_history.append(float(knee_angle))

        smooth_angle = sum(self.angle_history) / len(self.angle_history)
        rep_completed = False

        if smooth_angle < self.squat_threshold:
            self.stage = "down"

        elif (
            smooth_angle > self.standing_threshold
            and self.stage == "down"
        ):
            self.stage = "up"
            self.count += 1
            rep_completed = True

        return self.get_result(smooth_angle, rep_completed)

    def get_result(self, angle, rep_completed):
        return {
            "count": self.count,
            "stage": self.stage,
            "angle": angle,
            "rep_completed": rep_completed
        }

    def reset(self):
        self.angle_history.clear()
        self.count = 0
        self.stage = "up"
