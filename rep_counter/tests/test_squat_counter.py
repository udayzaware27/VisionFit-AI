
import unittest
from rep_counter.squat_counter import SquatCounter


class TestSquatCounter(unittest.TestCase):

    def setUp(self):
        self.counter = SquatCounter(
            squat_threshold=120,
            standing_threshold=155,
            smoothing_frames=5
        )

    def feed_angle(self, angle, frames=6):
        result = None

        for _ in range(frames):
            result = self.counter.update(angle)

        return result

    def test_standing_does_not_count(self):
        self.feed_angle(170)
        self.assertEqual(self.counter.count, 0)

    def test_one_complete_squat(self):
        self.feed_angle(100)
        self.feed_angle(170)

        self.assertEqual(self.counter.count, 1)
        self.assertEqual(self.counter.stage, "up")

    def test_five_complete_squats(self):
        for _ in range(5):
            self.feed_angle(100)
            self.feed_angle(170)

        self.assertEqual(self.counter.count, 5)

    def test_half_squat_does_not_count(self):
        self.feed_angle(130)
        self.feed_angle(170)

        self.assertEqual(self.counter.count, 0)

    def test_incomplete_squat_does_not_count(self):
        self.feed_angle(100)

        self.assertEqual(self.counter.count, 0)
        self.assertEqual(self.counter.stage, "down")

    def test_pause_at_bottom_does_not_count(self):
        self.feed_angle(100, frames=20)

        self.assertEqual(self.counter.count, 0)
        self.assertEqual(self.counter.stage, "down")

    def test_missing_angle_does_not_count(self):
        self.feed_angle(100)

        for _ in range(5):
            self.counter.update(None)

        self.assertEqual(self.counter.count, 0)

    def test_reset_counter(self):
        self.feed_angle(100)
        self.feed_angle(170)

        self.counter.reset()

        self.assertEqual(self.counter.count, 0)
        self.assertEqual(self.counter.stage, "up")
        self.assertEqual(len(self.counter.angle_history), 0)


if __name__ == "__main__":
    unittest.main()
