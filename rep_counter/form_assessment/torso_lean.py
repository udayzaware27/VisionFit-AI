
import math


class TorsoLeanAssessor:
    def __init__(self, maximum_lean=45):
        if maximum_lean <= 0 or maximum_lean >= 90:
            raise ValueError("Maximum lean must be between 0 and 90 degrees")

        self.maximum_lean = maximum_lean
        self.maximum_observed_lean = None
        self.feedback = []

    def calculate_lean(self, left_shoulder, right_shoulder,
                       left_hip, right_hip):

        landmarks = [
            left_shoulder,
            right_shoulder,
            left_hip,
            right_hip
        ]

        if any(point is None or len(point) < 3 for point in landmarks):
            return None

        if not all(
            math.isfinite(float(value))
            for point in landmarks
            for value in point[:3]
        ):
            return None

        shoulder_mid = [
            (left_shoulder[i] + right_shoulder[i]) / 2
            for i in range(3)
        ]

        hip_mid = [
            (left_hip[i] + right_hip[i]) / 2
            for i in range(3)
        ]

        dx = shoulder_mid[0] - hip_mid[0]
        dy = shoulder_mid[1] - hip_mid[1]
        dz = shoulder_mid[2] - hip_mid[2]

        horizontal = math.sqrt(dx ** 2 + dz ** 2)
        vertical = abs(dy)

        if horizontal == 0 and vertical == 0:
            return None

        lean_angle = math.degrees(
            math.atan2(horizontal, vertical)
        )

        return lean_angle

    def update(self, lean_angle, stage, rep_completed=False):
        if stage == "down" and lean_angle is not None:
            if math.isfinite(lean_angle) and lean_angle >= 0:
                if (
                    self.maximum_observed_lean is None
                    or lean_angle > self.maximum_observed_lean
                ):
                    self.maximum_observed_lean = lean_angle

        if rep_completed:
            self.feedback = []

            if self.maximum_observed_lean is None:
                self.feedback.append(
                    "Torso lean could not be assessed."
                )
            elif self.maximum_observed_lean > self.maximum_lean:
                self.feedback.append(
                    "Reduce excessive forward torso lean."
                )
            else:
                self.feedback.append(
                    "Torso lean within the configured limit."
                )

            result = {
                "maximum_torso_lean": self.maximum_observed_lean,
                "feedback": self.feedback.copy(),
                "lean_assessed": self.maximum_observed_lean is not None
            }

            self.maximum_observed_lean = None
            return result

        return {
            "maximum_torso_lean": self.maximum_observed_lean,
            "feedback": [],
            "lean_assessed": False
        }

    def reset(self):
        self.maximum_observed_lean = None
        self.feedback = []
