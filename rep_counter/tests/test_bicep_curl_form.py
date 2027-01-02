
import unittest

from rep_counter.exercises.bicep_curl.form_assessment import BicepCurlFormAssessor


class TestBicepCurlFormAssessor(unittest.TestCase):

    def setUp(self):
        self.assessor = BicepCurlFormAssessor(
            maximum_flexion_angle=60,
            minimum_extension_angle=150
        )

    def test_good_curl_range(self):
        self.assessor.update(50, "up")
        result = self.assessor.update(165, "down", rep_completed=True)

        self.assertTrue(result["form_assessed"])
        self.assertEqual(
            result["feedback"],
            ["Good bicep curl range of motion."]
        )

    def test_insufficient_flexion(self):
        self.assessor.update(85, "up")
        result = self.assessor.update(165, "down", rep_completed=True)

        self.assertTrue(result["form_assessed"])
        self.assertIn(
            "Curl your arm further.",
            result["feedback"]
        )

    def test_insufficient_extension(self):
        self.assessor.update(50, "up")
        result = self.assessor.update(130, "down", rep_completed=True)

        self.assertTrue(result["form_assessed"])
        self.assertIn(
            "Extend your arm more before the next curl.",
            result["feedback"]
        )

    def test_both_movements_insufficient(self):
        self.assessor.update(85, "up")
        result = self.assessor.update(130, "down", rep_completed=True)

        self.assertEqual(len(result["feedback"]), 2)

    def test_incomplete_rep_not_assessed(self):
        result = self.assessor.update(50, "up")

        self.assertFalse(result["form_assessed"])
        self.assertEqual(result["feedback"], [])

    def test_missing_angle(self):
        result = self.assessor.update(None, "up", rep_completed=True)

        self.assertFalse(result["form_assessed"])
        self.assertEqual(
            result["feedback"],
            ["Bicep curl form could not be assessed."]
        )

    def test_reset(self):
        self.assessor.update(50, "up")
        self.assessor.reset()

        self.assertIsNone(self.assessor.lowest_elbow_angle)
        self.assertIsNone(self.assessor.highest_elbow_angle)
        self.assertEqual(self.assessor.feedback, [])

    def test_invalid_angle(self):
        self.assessor.update(float("nan"), "up")
        result = self.assessor.update(165, "down", rep_completed=True)

        self.assertFalse(result["form_assessed"])


if __name__ == "__main__":
    unittest.main()
