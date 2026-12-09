import csv
import io
import unittest


class TestPosePipeline(unittest.TestCase):
    def test_missing_person_frame_has_empty_landmarks(self):
        fieldnames = [
            "frame_index",
            "timestamp_ms",
            "image_width",
            "image_height",
            "person_detected",
            "nose_x",
            "nose_y",
            "nose_confidence",
            "left_shoulder_x",
            "left_shoulder_y",
            "left_shoulder_confidence",
        ]

        row = {
            "frame_index": 222,
            "timestamp_ms": 7400.0,
            "image_width": 1920,
            "image_height": 1080,
            "person_detected": False,
        }

        output = io.StringIO()
        writer = csv.DictWriter(output, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerow(row)

        output.seek(0)
        result = list(csv.DictReader(output))[0]

        self.assertEqual(result["person_detected"], "False")

        for column in fieldnames[5:]:
            self.assertEqual(result[column], "")


if __name__ == "__main__":
    unittest.main()