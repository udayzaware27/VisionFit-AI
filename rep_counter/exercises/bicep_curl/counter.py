
from collections import deque
import math


class BicepCurlCounter:
    def __init__(
        self,
        curl_threshold=60,
        extended_threshold=150,
        smoothing_frames=5
    ):
        if curl_threshold >= extended_threshold:
            raise ValueError(
                "Curl threshold must be lower than extended threshold"
            )

        if smoothing_frames < 1:
            raise ValueError(
                "Smoothing frames must be at least 1"
            )

        self.curl_threshold = curl_threshold
        self.extended_threshold = extended_threshold
        self.angle_history = deque(maxlen=smoothing_frames)

        self.count = 0
        self.stage = "down"

    def update(self, elbow_angle):
        if elbow_angle is None:
            return self.get_result(None, False)

        if not math.isfinite(elbow_angle):
            return self.get_result(None, False)

        self.angle_history.append(float(elbow_angle))

        smooth_angle = (
            sum(self.angle_history) / len(self.angle_history)
        )

        rep_completed = False

        if smooth_angle < self.curl_threshold:
            self.stage = "up"

        elif (
            smooth_angle > self.extended_threshold
            and self.stage == "up"
        ):
            self.stage = "down"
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
        self.stage = "down"
