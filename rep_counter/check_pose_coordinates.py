
import numpy as np
from pathlib import Path
PROJECT_ROOT = Path(__file__).resolve().parents[1]

DATA_DIR = PROJECT_ROOT / "dataset" / "mmfit"

pose_path = DATA_DIR / "w01" / "w01_pose_3d.npy"
pose = np.load(pose_path)

print("Pose shape:", pose.shape)

joint_names = {
    0: "Hip",
    1: "Left Hip",
    2: "Left Knee",
    3: "Left Foot",
    4: "Right Hip",
    5: "Right Knee",
    6: "Right Foot",
    7: "Spine",
    8: "Thorax",
}

for joint_index, joint_name in joint_names.items():
    coordinates = pose[:, :, joint_index + 1]

    print(
        joint_name,
        "X:", np.nanmin(coordinates[0]), np.nanmax(coordinates[0]),
        "Y:", np.nanmin(coordinates[1]), np.nanmax(coordinates[1]),
        "Z:", np.nanmin(coordinates[2]), np.nanmax(coordinates[2])
    )
