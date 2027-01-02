
import unittest

from rep_counter.exercises.bicep_curl.counter import BicepCurlCounter

class TestBicepCurlCounter(unittest.TestCase):

    def setUp(self):
        self.counter = BicepCurlCounter(
            curl_threshold=60,
            extended_threshold=150,
            smoothing_frames=1
        )

    def test_extended_arm_does_not_count(self):
        result = self.counter.update(170)

        self.assertEqual(result["count"], 0)
        self.assertEqual(result["stage"], "down")

    def test_one_complete_curl(self):
        self.counter.update(50)
        result = self.counter.update(170)

        self.assertEqual(result["count"], 1)
        self.assertEqual(result["stage"], "down")
        self.assertTrue(result["rep_completed"])

    def test_five_complete_curls(self):
        for _ in range(5):
            self.counter.update(50)
            self.counter.update(170)

        self.assertEqual(self.counter.count, 5)

    def test_partial_curl_does_not_count(self):
        self.counter.update(100)
        result = self.counter.update(170)

        self.assertEqual(result["count"], 0)
        self.assertFalse(result["rep_completed"])

    def test_incomplete_curl_does_not_count(self):
        result = self.counter.update(50)

        self.assertEqual(result["count"], 0)
        self.assertEqual(result["stage"], "up")
        self.assertFalse(result["rep_completed"])

    def test_pause_at_contracted_position(self):
        self.counter.update(50)
        result = self.counter.update(50)

        self.assertEqual(result["count"], 0)
        self.assertEqual(result["stage"], "up")

    def test_missing_angle_does_not_count(self):
        self.counter.update(50)
        result = self.counter.update(None)

        self.assertEqual(result["count"], 0)
        self.assertEqual(result["stage"], "up")
        self.assertFalse(result["rep_completed"])

    def test_reset_counter(self):
        self.counter.update(50)
        self.counter.update(170)

        self.counter.reset()

        self.assertEqual(self.counter.count, 0)
        self.assertEqual(self.counter.stage, "down")
        self.assertEqual(len(self.counter.angle_history), 0)


if __name__ == "__main__":
    unittest.main()
