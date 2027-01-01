
import unittest
from rep_counter.form_assessment.torso_lean import TorsoLeanAssessor


class TestTorsoLeanAssessor(unittest.TestCase):

    def setUp(self):
        self.assessor = TorsoLeanAssessor(maximum_lean=45)

    def test_upright_torso(self):
        angle = self.assessor.calculate_lean(
            (0, 1, 0), (0, 1, 0),
            (0, 0, 0), (0, 0, 0)
        )
        self.assertAlmostEqual(angle, 0)

    def test_forward_lean(self):
        angle = self.assessor.calculate_lean(
            (1, 1, 0), (1, 1, 0),
            (0, 0, 0), (0, 0, 0)
        )
        self.assertAlmostEqual(angle, 45)

    def test_missing_landmarks(self):
        angle = self.assessor.calculate_lean(
            None, (0, 1, 0),
            (0, 0, 0), (0, 0, 0)
        )
        self.assertIsNone(angle)

    def test_excessive_lean_feedback(self):
        self.assessor.update(55, "down")
        result = self.assessor.update(30, "up", rep_completed=True)

        self.assertTrue(result["lean_assessed"])
        self.assertEqual(
            result["feedback"],
            ["Reduce excessive forward torso lean."]
        )

    def test_acceptable_lean_feedback(self):
        self.assessor.update(30, "down")
        result = self.assessor.update(20, "up", rep_completed=True)

        self.assertTrue(result["lean_assessed"])
        self.assertEqual(
            result["feedback"],
            ["Torso lean within the configured limit."]
        )

    def test_incomplete_rep_not_assessed(self):
        result = self.assessor.update(55, "down")

        self.assertFalse(result["lean_assessed"])
        self.assertEqual(result["feedback"], [])

    def test_missing_angle(self):
        result = self.assessor.update(None, "down")
        self.assertIsNone(result["maximum_torso_lean"])

    def test_reset(self):
        self.assessor.update(55, "down")
        self.assessor.reset()

        self.assertIsNone(self.assessor.maximum_observed_lean)
        self.assertEqual(self.assessor.feedback, [])


if __name__ == "__main__":
    unittest.main()
