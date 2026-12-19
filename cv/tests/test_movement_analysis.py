
import unittest
import csv
import tempfile
import sys
from pathlib import Path
from unittest.mock import patch

from cv.pose_3d.movement_analysis import (
    EXERCISE_FEATURES,
    safe_float,
    get_point,
    midpoint,
    distance,
    calculate_angle,
    calculate_alignment_deviation,
    calculate_visible_body_alignment,
    calculate_features,
    main,
)


class TestMovementAnalysis(unittest.TestCase):

    def setUp(self):
        self.row = {
            "pose_detected": "true",
            "frame": "0",
            "timestamp_ms": "0",
        }

        landmarks = {
            "shoulder": [0, 2, 0],
            "elbow": [0, 1.5, 0],
            "wrist": [0, 1, 0],
            "hip": [0, 1, 0],
            "knee": [0, 0.5, 0],
            "ankle": [0, 0, 0],
        }

        for side in ("left", "right"):
            side_offset = -0.5 if side == "left" else 0.5

            for landmark, coords in landmarks.items():
                name = f"{side}_{landmark}"

                x = side_offset if landmark in (
                    "hip", "ankle", "shoulder", "wrist"
                ) else coords[0]

                y = coords[1]
                z = coords[2]

                self.row[f"{name}_x_3d"] = str(x)
                self.row[f"{name}_y_3d"] = str(y)
                self.row[f"{name}_z_3d"] = str(z)

                self.row[f"{name}_x_2d"] = str(x / 10)
                self.row[f"{name}_y_2d"] = str(y / 10)
                self.row[f"{name}_z_2d"] = str(z / 10)

                self.row[f"{name}_visibility"] = "0.9"

    def test_safe_float_valid(self):
        self.assertEqual(safe_float("12.5"), 12.5)

    def test_safe_float_invalid(self):
        self.assertIsNone(safe_float("invalid"))

    def test_safe_float_none(self):
        self.assertIsNone(safe_float(None))

    def test_get_point_valid(self):
        point = get_point(self.row, "left_shoulder")
        self.assertEqual(point, [-0.5, 2.0, 0.0])

    def test_get_point_low_visibility(self):
        self.row["left_shoulder_visibility"] = "0.1"
        self.assertIsNone(get_point(self.row, "left_shoulder"))

    def test_get_point_visibility_threshold(self):
        self.row["left_shoulder_visibility"] = "0.5"
        self.assertIsNotNone(get_point(self.row, "left_shoulder"))

    def test_get_point_invalid_coordinate(self):
        self.row["left_shoulder_x_3d"] = "invalid"
        self.assertIsNone(get_point(self.row, "left_shoulder"))

    def test_midpoint(self):
        result = midpoint([0, 0, 0], [2, 2, 2])
        self.assertEqual(result, [1, 1, 1])

    def test_distance(self):
        result = distance([0, 0, 0], [3, 4, 0])
        self.assertAlmostEqual(result, 5.0)

    def test_calculate_angle_right_angle(self):
        angle = calculate_angle(
            [1, 0, 0],
            [0, 0, 0],
            [0, 1, 0],
        )
        self.assertAlmostEqual(angle, 90.0)

    def test_calculate_angle_straight_line(self):
        angle = calculate_angle(
            [-1, 0, 0],
            [0, 0, 0],
            [1, 0, 0],
        )
        self.assertAlmostEqual(angle, 180.0)

    def test_calculate_angle_missing_point(self):
        self.assertIsNone(
            calculate_angle(None, [0, 0, 0], [1, 1, 1])
        )

    def test_alignment_deviation_straight_body(self):
        deviation = calculate_alignment_deviation(
            [0, 0, 0],
            [0, 1, 0],
            [0, 2, 0],
        )
        self.assertAlmostEqual(deviation, 0.0)

    def test_alignment_deviation_missing_point(self):
        self.assertIsNone(
            calculate_alignment_deviation(
                None,
                [0, 1, 0],
                [0, 2, 0],
            )
        )

    def test_alignment_deviation_zero_line(self):
        self.assertIsNone(
            calculate_alignment_deviation(
                [1, 1, 1],
                [1, 1, 1],
                [1, 1, 1],
            )
        )

    def test_visible_body_alignment(self):
        deviation = calculate_visible_body_alignment(self.row)
        self.assertIsNotNone(deviation)

    def test_visible_body_alignment_no_visible_side(self):
        for side in ("left", "right"):
            self.row[f"{side}_shoulder_visibility"] = "0.1"
            self.row[f"{side}_hip_visibility"] = "0.1"
            self.row[f"{side}_ankle_visibility"] = "0.1"

        self.assertIsNone(calculate_visible_body_alignment(self.row))

    def test_all_exercise_profiles_return_expected_features(self):
        for exercise, expected_features in EXERCISE_FEATURES.items():
            with self.subTest(exercise=exercise):
                features = calculate_features(self.row, exercise)
                self.assertEqual(
                    set(features),
                    set(expected_features),
                )

    def test_all_exercises_handle_missing_pose(self):
        row = {"pose_detected": "false"}

        for exercise, expected_features in EXERCISE_FEATURES.items():
            with self.subTest(exercise=exercise):
                features = calculate_features(row, exercise)
                self.assertEqual(
                    set(features),
                    set(expected_features),
                )
                self.assertTrue(
                    all(value is None for value in features.values())
                )

    def test_squat_calculates_features(self):
        features = calculate_features(self.row, "squat")
        self.assertIsNotNone(features["left_knee_angle"])
        self.assertIsNotNone(features["right_knee_angle"])
        self.assertIsNotNone(features["hip_ankle_vertical_offset_2d"])

    def test_push_up_calculates_features(self):
        features = calculate_features(self.row, "push_up")
        self.assertIsNotNone(features["left_elbow_angle"])
        self.assertIsNotNone(features["body_alignment_deviation"])

    def test_plank_calculates_features(self):
        features = calculate_features(self.row, "plank")
        self.assertIsNotNone(features["left_body_alignment_angle"])
        self.assertIsNotNone(features["body_alignment_deviation"])

    def test_lunge_calculates_features(self):
        features = calculate_features(self.row, "lunge")
        self.assertIsNotNone(features["left_knee_angle"])
        self.assertIsNotNone(features["knee_angle_asymmetry"])

    def test_jumping_jack_calculates_features(self):
        features = calculate_features(self.row, "jumping_jack")
        self.assertIsNotNone(features["left_arm_elevation_angle"])
        self.assertIsNotNone(features["leg_separation_ratio"])
        self.assertIsNotNone(features["arm_separation_ratio"])

    def test_main_exports_movement_features_csv(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            temp_path = Path(temp_dir)
            input_path = temp_path / "input.csv"
            output_path = temp_path / "output.csv"

            with input_path.open("w", newline="") as file:
                writer = csv.DictWriter(
                    file,
                    fieldnames=list(self.row.keys()),
                )
                writer.writeheader()
                writer.writerow(self.row)

            test_args = [
                "movement_analysis.py",
                "--exercise", "plank",
                "--input", str(input_path),
                "--output", str(output_path),
            ]

            with patch.object(sys, "argv", test_args):
                main()

            self.assertTrue(output_path.exists())

            with output_path.open("r", newline="") as file:
                rows = list(csv.DictReader(file))

            self.assertEqual(len(rows), 1)
            self.assertEqual(rows[0]["exercise"], "plank")
            self.assertEqual(rows[0]["frame"], "0")
            self.assertEqual(rows[0]["pose_detected"], "true")

    def test_main_missing_input_file(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            input_path = Path(temp_dir) / "missing.csv"
            output_path = Path(temp_dir) / "output.csv"

            test_args = [
                "movement_analysis.py",
                "--exercise", "plank",
                "--input", str(input_path),
                "--output", str(output_path),
            ]

            with patch.object(sys, "argv", test_args):
                with self.assertRaises(SystemExit):
                    main()

    def test_main_empty_csv(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            temp_path = Path(temp_dir)
            input_path = temp_path / "empty.csv"
            output_path = temp_path / "output.csv"

            input_path.write_text("")

            test_args = [
                "movement_analysis.py",
                "--exercise", "plank",
                "--input", str(input_path),
                "--output", str(output_path),
            ]

            with patch.object(sys, "argv", test_args):
                with self.assertRaises(SystemExit):
                    main()

    def test_main_missing_required_columns(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            temp_path = Path(temp_dir)
            input_path = temp_path / "incomplete.csv"
            output_path = temp_path / "output.csv"

            input_path.write_text("frame,timestamp_ms\n0,0\n")

            test_args = [
                "movement_analysis.py",
                "--exercise", "plank",
                "--input", str(input_path),
                "--output", str(output_path),
            ]

            with patch.object(sys, "argv", test_args):
                with self.assertRaises(SystemExit):
                    main()


if __name__ == "__main__":
    unittest.main()
