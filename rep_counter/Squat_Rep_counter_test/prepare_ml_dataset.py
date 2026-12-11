
import pandas as pd
from pathlib import Path
PROJECT_ROOT = Path(__file__).resolve().parents[2]

DATA_DIR = PROJECT_ROOT / "dataset" / "mmfit"

INPUT_FILE = DATA_DIR / "exercise_feature_by_set.csv"
OUTPUT_FILE = DATA_DIR / "exercise_ml_dataset.csv"

df = pd.read_csv(INPUT_FILE)

df.columns = df.columns.str.strip()

df["exercise"] = df["exercise"].str.strip().str.lower()

print("Original shape:", df.shape)

print("\nExercise distribution:")
print(df["exercise"].value_counts())

print("\nSession distribution:")
print(df["session"].value_counts().sort_index())

drop_columns = [
    "start",
    "end",
    "expected_reps"
]

df = df.drop(columns=drop_columns, errors="ignore")

constant_columns = [
    column for column in df.columns
    if column not in ["session", "exercise"]
    and df[column].nunique(dropna=False) <= 1
]

df = df.drop(columns=constant_columns)

df = df.replace([float("inf"), float("-inf")], float("nan"))

feature_columns = [
    column for column in df.columns
    if column not in ["session", "exercise"]
]

df[feature_columns] = df[feature_columns].apply(
    pd.to_numeric, errors="coerce"
)

print("\nConstant columns removed:", constant_columns)

print("\nMissing values:")
print(df.isnull().sum())

df = df.dropna(subset=feature_columns + ["exercise", "session"])

df.to_csv(OUTPUT_FILE, index=False)

print("\nFinal shape:", df.shape)

print("\nFinal exercise distribution:")
print(df["exercise"].value_counts())

print("\nSaved:", OUTPUT_FILE)
