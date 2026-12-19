
import csv
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from cv.features.export_joint_angles import (
    get_landmark,
    calculate_squat_angles_safe,
    calculate_curl_angles_safe,
    main,
)


class TestExportJointAngles(unittest.TestCase):
    def setUp(self):
        self.landmarks = {
            "left_shoulder": (0, 0),
            "left_hip": (0, 1),
            "left_knee": (1, 1),
            "left_ankle": (1, 2),
            "right_shoulder": (3, 0),
            "right_hip": (3, 1),
            "right_knee": (4, 1),
            "right_ankle": (4, 2),
            "left_elbow": (1, 0),
            "right_elbow": (4, 0),
            "left_wrist": (2, 0),
            "right_wrist": (5, 0),
        }

    def test_landmark_confidence_boundary(self):
        row = {
            "hip_x": "10",
            "hip_y": "20",
            "hip_confidence": "0.25",
        }
        self.assertEqual(get_landmark(row, "hip"), (10.0, 20.0))

    def test_landmark_missing_value(self):
        row = {
            "hip_x": "10",
            "hip_y": "20",
        }
        self.assertIsNone(get_landmark(row, "hip"))

    def test_landmark_invalid_confidence(self):
        row = {
            "hip_x": "10",
            "hip_y": "20",
            "hip_confidence": "-0.1",
        }
        self.assertIsNone(get_landmark(row, "hip"))

    def test_landmark_infinite_coordinate(self):
        row = {
            "hip_x": "inf",
            "hip_y": "20",
            "hip_confidence": "0.9",
        }
        self.assertIsNone(get_landmark(row, "hip"))

    def test_squat_angles_with_valid_landmarks(self):
        angles = calculate_squat_angles_safe(self.landmarks)

        self.assertEqual(angles["left_knee_angle_deg"], 90.0)
        self.assertEqual(angles["right_knee_angle_deg"], 90.0)
        self.assertEqual(angles["left_hip_angle_deg"], 90.0)
        self.assertEqual(angles["right_hip_angle_deg"], 90.0)

    def test_squat_angles_with_missing_landmark(self):
        landmarks = self.landmarks.copy()
        landmarks["left_ankle"] = None

        angles = calculate_squat_angles_safe(landmarks)

        self.assertIsNone(angles["left_knee_angle_deg"])
        self.assertEqual(angles["right_knee_angle_deg"], 90.0)

    def test_curl_angles_with_valid_landmarks(self):
        angles = calculate_curl_angles_safe(self.landmarks)

        self.assertEqual(angles["left_elbow_angle_deg"], 180.0)
        self.assertEqual(angles["right_elbow_angle_deg"], 180.0)

    def test_curl_angles_with_missing_landmark(self):
        landmarks = self.landmarks.copy()
        landmarks["right_wrist"] = None

        angles = calculate_curl_angles_safe(landmarks)

        self.assertEqual(angles["left_elbow_angle_deg"], 180.0)
        self.assertIsNone(angles["right_elbow_angle_deg"])

    def test_main_missing_input_file(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            fake_file = Path(temp_dir) / "missing.csv"

            with patch(
                "cv.features.export_joint_angles.Path.resolve"
            ) as mock_resolve:
                mock_resolve.return_value = fake_file.parent / "fake.py"

                with self.assertRaises(FileNotFoundError):
                    main()

    def test_main_exports_csv(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            input_dir = root / "runs" / "pose"
            input_dir.mkdir(parents=True)

            input_file = input_dir / "squats_keypoints.csv"
            output_file = input_dir / "squats_joint_angles.csv"

            fields = [
                "frame_index",
                "timestamp_ms",
            ]

            for name in (
                "left_shoulder",
                "right_shoulder",
                "left_elbow",
                "right_elbow",
                "left_wrist",
                "right_wrist",
                "left_hip",
                "right_hip",
                "left_knee",
                "right_knee",
                "left_ankle",
                "right_ankle",
            ):
                fields.extend([
                    f"{name}_x",
                    f"{name}_y",
                    f"{name}_confidence",
                ])

            row = {
                "frame_index": "0",
                "timestamp_ms": "0",
            }

            for name in (
                "left_shoulder",
                "right_shoulder",
                "left_elbow",
                "right_elbow",
                "left_wrist",
                "right_wrist",
                "left_hip",
                "right_hip",
                "left_knee",
                "right_knee",
                "left_ankle",
                "right_ankle",
            ):
                row[f"{name}_x"] = "1"
                row[f"{name}_y"] = "1"
                row[f"{name}_confidence"] = "0.9"

            with input_file.open("w", newline="", encoding="utf-8") as file:
                writer = csv.DictWriter(file, fieldnames=fields)
                writer.writeheader()
                writer.writerow(row)

            with patch(
                "cv.features.export_joint_angles.Path.resolve"
            ) as mock_resolve:
                mock_resolve.return_value = root / "a" / "b" / "fake.py"
                main()

            self.assertTrue(output_file.exists())

            with output_file.open(
                "r", newline="", encoding="utf-8"
            ) as file:
                reader = csv.DictReader(file)
                rows = list(reader)

            self.assertEqual(len(rows), 1)
            self.assertEqual(rows[0]["frame_index"], "0")
            self.assertEqual(rows[0]["timestamp_ms"], "0")


if __name__ == "__main__":
    unittest.main()

