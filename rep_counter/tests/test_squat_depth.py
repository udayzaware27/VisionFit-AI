
import unittest
from rep_counter.form_assessment.squat_depth import SquatDepthAssessor


class TestSquatDepthAssessor(unittest.TestCase):

    def setUp(self):
        self.assessor = SquatDepthAssessor(minimum_angle=90)

    def test_good_squat_depth(self):
        self.assessor.update(100, "down")
        self.assessor.update(85, "down")

        result = self.assessor.update(170, "up", True)

        self.assertEqual(result["lowest_knee_angle"], 85)
        self.assertEqual(result["feedback"], ["Good squat depth."])
        self.assertTrue(result["depth_assessed"])

    def test_insufficient_squat_depth(self):
        self.assessor.update(120, "down")
        self.assessor.update(105, "down")

        result = self.assessor.update(170, "up", True)

        self.assertEqual(result["lowest_knee_angle"], 105)
        self.assertEqual(result["feedback"], ["Try squatting deeper."])

    def test_exact_threshold(self):
        self.assessor.update(100, "down")
        self.assessor.update(90, "down")

        result = self.assessor.update(170, "up", True)

        self.assertEqual(result["feedback"], ["Good squat depth."])

    def test_incomplete_rep_not_assessed(self):
        self.assessor.update(100, "down")
        self.assessor.update(85, "down")

        result = self.assessor.update(100, "down")

        self.assertEqual(result["feedback"], [])
        self.assertFalse(result["depth_assessed"])

    def test_missing_angle(self):
        self.assessor.update(None, "down")

        result = self.assessor.update(170, "up", True)

        self.assertIsNone(result["lowest_knee_angle"])
        self.assertEqual(
            result["feedback"],
            ["Squat depth could not be assessed."]
        )

    def test_reset(self):
        self.assessor.update(85, "down")
        self.assessor.reset()

        self.assertIsNone(self.assessor.lowest_angle)
        self.assertEqual(self.assessor.feedback, [])


if __name__ == "__main__":
    unittest.main()
