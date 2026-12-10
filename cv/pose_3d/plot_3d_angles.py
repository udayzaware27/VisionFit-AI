
import csv
from pathlib import Path

import matplotlib.pyplot as plt

INPUT_PATH = Path("cv/pose_3d/outputs/squats_3d_angles.csv")
OUTPUT_PATH = Path("cv/pose_3d/outputs/squats_knee_angles.png")

frames = []
left_angles = []
right_angles = []

with open(INPUT_PATH, "r", newline="") as input_file:
    reader = csv.DictReader(input_file)

    for row in reader:
        frames.append(int(row["frame"]))

        left_angles.append(
            float(row["left_knee_angle"])
            if row["left_knee_angle"]
            else None
        )

        right_angles.append(
            float(row["right_knee_angle"])
            if row["right_knee_angle"]
            else None
        )

plt.figure(figsize=(14, 6))

plt.plot(
    frames,
    left_angles,
    label="Left Knee",
    linewidth=1.8,
)

plt.plot(
    frames,
    right_angles,
    label="Right Knee",
    linewidth=1.8,
)

plt.xlabel("Frame Number")
plt.ylabel("Knee Angle (Degrees)")
plt.title("MediaPipe 3D Knee Angles During Squats")
plt.ylim(0, 190)
plt.grid(True, alpha=0.3)
plt.legend()
plt.tight_layout()

plt.savefig(OUTPUT_PATH, dpi=200)
plt.show()

print("Graph saved to:", OUTPUT_PATH)
