
import math


class BicepCurlFormAssessor:
    def __init__(
        self,
        maximum_flexion_angle=60,
        minimum_extension_angle=150
    ):
        if maximum_flexion_angle >= minimum_extension_angle:
            raise ValueError(
                "Flexion threshold must be lower than extension threshold"
            )

        self.maximum_flexion_angle = maximum_flexion_angle
        self.minimum_extension_angle = minimum_extension_angle

        self.lowest_elbow_angle = None
        self.highest_elbow_angle = None
        self.feedback = []

    def update(self, elbow_angle, stage, rep_completed=False):
        if elbow_angle is not None and math.isfinite(elbow_angle):
            if elbow_angle >= 0 and stage == "up":
                if (
                    self.lowest_elbow_angle is None
                    or elbow_angle < self.lowest_elbow_angle
                ):
                    self.lowest_elbow_angle = elbow_angle

            if elbow_angle >= 0 and stage == "down":
                if (
                    self.highest_elbow_angle is None
                    or elbow_angle > self.highest_elbow_angle
                ):
                    self.highest_elbow_angle = elbow_angle

        if rep_completed:
            self.feedback = []

            if (
                self.lowest_elbow_angle is None
                or self.highest_elbow_angle is None
            ):
                self.feedback.append(
                    "Bicep curl form could not be assessed."
                )

            else:
                if self.lowest_elbow_angle > self.maximum_flexion_angle:
                    self.feedback.append(
                        "Curl your arm further."
                    )

                if self.highest_elbow_angle < self.minimum_extension_angle:
                    self.feedback.append(
                        "Extend your arm more before the next curl."
                    )

                if not self.feedback:
                    self.feedback.append(
                        "Good bicep curl range of motion."
                    )

            result = {
                "lowest_elbow_angle": self.lowest_elbow_angle,
                "highest_elbow_angle": self.highest_elbow_angle,
                "feedback": self.feedback.copy(),
                "form_assessed": (
                    self.lowest_elbow_angle is not None
                    and self.highest_elbow_angle is not None
                )
            }

            self.reset()
            return result

        return {
            "lowest_elbow_angle": self.lowest_elbow_angle,
            "highest_elbow_angle": self.highest_elbow_angle,
            "feedback": [],
            "form_assessed": False
        }

    def reset(self):
        self.lowest_elbow_angle = None
        self.highest_elbow_angle = None
        self.feedback = []
