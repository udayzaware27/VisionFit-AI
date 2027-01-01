
class SquatDepthAssessor:
    def __init__(self, minimum_angle=90):
        self.minimum_angle = minimum_angle
        self.lowest_angle = None
        self.feedback = []

    def update(self, knee_angle, stage, rep_completed=False):
        if stage == "down" and knee_angle is not None:
            if (
                self.lowest_angle is None
                or knee_angle < self.lowest_angle
            ):
                self.lowest_angle = knee_angle

        if rep_completed:
            self.feedback = []

            if self.lowest_angle is None:
                self.feedback.append(
                    "Squat depth could not be assessed."
                )

            elif self.lowest_angle > self.minimum_angle:
                self.feedback.append(
                    "Try squatting deeper."
                )

            else:
                self.feedback.append(
                    "Good squat depth."
                )

            result = {
                "lowest_knee_angle": self.lowest_angle,
                "feedback": self.feedback.copy(),
                "depth_assessed": self.lowest_angle is not None
            }

            self.lowest_angle = None
            return result

        return {
            "lowest_knee_angle": self.lowest_angle,
            "feedback": [],
            "depth_assessed": False
        }

    def reset(self):
        self.lowest_angle = None
        self.feedback = []
