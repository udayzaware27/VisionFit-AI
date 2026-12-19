
import csv
import importlib.util
import sys
import types
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import MagicMock, patch


SCRIPT_PATH = (
    Path(__file__).resolve().parents[1]
    / "pose_3d"
    / "test_3d_pose.py"
)

spec = importlib.util.spec_from_file_location(
    "pose_extraction",
    SCRIPT_PATH,
)
pose_extraction = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = pose_extraction
spec.loader.exec_module(pose_extraction)


class TestPoseExtraction(unittest.TestCase):

    def setUp(self):
        self.temp_dir = TemporaryDirectory()
        self.root = Path(self.temp_dir.name)
        self.video = self.root / "sample.mp4"
        self.model = self.root / "model.task"
        self.output = self.root / "output"

        self.video.touch()
        self.model.touch()

    def tearDown(self):
        self.temp_dir.cleanup()

    def run_main(self):
        with patch.object(
            pose_extraction,
            "parse_arguments",
            return_value=types.SimpleNamespace(
                input=str(self.video),
                model=str(self.model),
                output_dir=str(self.output),
            ),
        ):
            pose_extraction.main()

    def test_missing_input_video(self):
        self.video.unlink()

        with patch.object(
            pose_extraction,
            "parse_arguments",
            return_value=types.SimpleNamespace(
                input=str(self.video),
                model=str(self.model),
                output_dir=str(self.output),
            ),
        ):
            with self.assertRaisesRegex(
                FileNotFoundError,
                "Input video not found",
            ):
                pose_extraction.main()

    def test_missing_model_file(self):
        self.model.unlink()

        with patch.object(
            pose_extraction,
            "parse_arguments",
            return_value=types.SimpleNamespace(
                input=str(self.video),
                model=str(self.model),
                output_dir=str(self.output),
            ),
        ):
            with self.assertRaisesRegex(
                FileNotFoundError,
                "MediaPipe model not found",
            ):
                pose_extraction.main()

    def test_video_cannot_be_opened(self):
        capture = MagicMock()
        capture.isOpened.return_value = False

        with patch.object(
            pose_extraction.cv2,
            "VideoCapture",
            return_value=capture,
        ):
            with self.assertRaisesRegex(
                RuntimeError,
                "Could not open input video",
            ):
                self.run_main()

        capture.release.assert_not_called()

    def test_invalid_video_properties(self):
        capture = MagicMock()
        capture.isOpened.return_value = True
        capture.get.side_effect = [0, 640, 480, 0]

        with patch.object(
            pose_extraction.cv2,
            "VideoCapture",
            return_value=capture,
        ):
            with self.assertRaisesRegex(
                RuntimeError,
                "Invalid video properties",
            ):
                self.run_main()

        capture.release.assert_called_once()

    def test_output_writer_failure(self):
        capture = MagicMock()
        capture.isOpened.return_value = True
        capture.get.side_effect = [30, 640, 480, 10]

        writer = MagicMock()
        writer.isOpened.return_value = False

        with (
            patch.object(
                pose_extraction.cv2,
                "VideoCapture",
                return_value=capture,
            ),
            patch.object(
                pose_extraction.cv2,
                "VideoWriter",
                return_value=writer,
            ),
        ):
            with self.assertRaisesRegex(
                RuntimeError,
                "Could not create output video",
            ):
                self.run_main()

        capture.release.assert_called_once()

    def test_successful_export_with_detected_pose(self):
        capture = MagicMock()
        capture.isOpened.return_value = True
        capture.get.side_effect = [30, 640, 480, 1]
        capture.read.side_effect = [
            (True, MagicMock()),
            (False, None),
        ]

        writer = MagicMock()
        writer.isOpened.return_value = True

        points_2d = [
            types.SimpleNamespace(
                x=0.5,
                y=0.5,
                z=0.1,
                visibility=0.9,
            )
            for _ in range(33)
        ]

        points_3d = [
            types.SimpleNamespace(
                x=0.1,
                y=0.2,
                z=0.3,
            )
            for _ in range(33)
        ]

        result = types.SimpleNamespace(
            pose_landmarks=[points_2d],
            pose_world_landmarks=[points_3d],
        )

        landmarker = MagicMock()
        landmarker.__enter__.return_value = landmarker
        landmarker.detect_for_video.return_value = result

        pose_landmarker_class = MagicMock()
        pose_landmarker_class.create_from_options.return_value = landmarker

        fake_mp = types.SimpleNamespace(
            tasks=types.SimpleNamespace(
                BaseOptions=MagicMock(),
                vision=types.SimpleNamespace(
                    PoseLandmarker=pose_landmarker_class,
                    PoseLandmarkerOptions=MagicMock(),
                    RunningMode=types.SimpleNamespace(VIDEO="VIDEO"),
                ),
            ),
            Image=MagicMock(),
            ImageFormat=types.SimpleNamespace(SRGB="SRGB"),
        )

        with (
            patch.object(
                pose_extraction.cv2,
                "VideoCapture",
                return_value=capture,
            ),
            patch.object(
                pose_extraction.cv2,
                "VideoWriter",
                return_value=writer,
            ),
            patch.object(
                pose_extraction.cv2,
                "cvtColor",
                side_effect=lambda frame, code: frame,
            ),
            patch.object(
                pose_extraction.cv2,
                "circle",
            ),
            patch.object(
                pose_extraction.cv2,
                "line",
            ),
            patch.object(
                pose_extraction,
                "mp",
                fake_mp,
            ),
        ):
            self.run_main()

        csv_path = self.output / "sample_3d_landmarks.csv"
        video_path = self.output / "sample_3d_annotated.mp4"

        self.assertTrue(csv_path.exists())
        self.assertTrue(video_path.parent.exists())

        with csv_path.open(newline="") as file:
            rows = list(csv.reader(file))

        self.assertEqual(len(rows), 2)
        self.assertEqual(len(rows[0]), 234)
        self.assertEqual(len(rows[1]), 234)
        self.assertEqual(rows[1][0], "0")
        self.assertEqual(rows[1][1], "0")
        self.assertEqual(rows[1][2], "True")

        self.assertEqual(writer.write.call_count, 1)
        capture.release.assert_called_once()
        writer.release.assert_called_once()

    def test_successful_export_without_detected_pose(self):
        capture = MagicMock()
        capture.isOpened.return_value = True
        capture.get.side_effect = [30, 640, 480, 1]
        capture.read.side_effect = [
            (True, MagicMock()),
            (False, None),
        ]

        writer = MagicMock()
        writer.isOpened.return_value = True

        result = types.SimpleNamespace(
            pose_landmarks=[],
            pose_world_landmarks=[],
        )

        landmarker = MagicMock()
        landmarker.__enter__.return_value = landmarker
        landmarker.detect_for_video.return_value = result

        pose_landmarker_class = MagicMock()
        pose_landmarker_class.create_from_options.return_value = landmarker

        fake_mp = types.SimpleNamespace(
            tasks=types.SimpleNamespace(
                BaseOptions=MagicMock(),
                vision=types.SimpleNamespace(
                    PoseLandmarker=pose_landmarker_class,
                    PoseLandmarkerOptions=MagicMock(),
                    RunningMode=types.SimpleNamespace(VIDEO="VIDEO"),
                ),
            ),
            Image=MagicMock(),
            ImageFormat=types.SimpleNamespace(SRGB="SRGB"),
        )

        with (
            patch.object(
                pose_extraction.cv2,
                "VideoCapture",
                return_value=capture,
            ),
            patch.object(
                pose_extraction.cv2,
                "VideoWriter",
                return_value=writer,
            ),
            patch.object(
                pose_extraction.cv2,
                "cvtColor",
                side_effect=lambda frame, code: frame,
            ),
            patch.object(
                pose_extraction,
                "mp",
                fake_mp,
            ),
        ):
            self.run_main()

        csv_path = self.output / "sample_3d_landmarks.csv"

        with csv_path.open(newline="") as file:
            rows = list(csv.reader(file))

        self.assertEqual(rows[1][2], "False")
        self.assertEqual(len(rows[1]), 234)
        self.assertTrue(all(value == "" for value in rows[1][3:]))

        capture.release.assert_called_once()
        writer.release.assert_called_once()


if __name__ == "__main__":
    unittest.main()
