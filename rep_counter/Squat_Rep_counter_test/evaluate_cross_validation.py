
import pandas as pd

from pathlib import Path
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import GroupKFold, cross_validate
from sklearn.metrics import make_scorer, f1_score
PROJECT_ROOT = Path(__file__).resolve().parents[2]

DATA_DIR = PROJECT_ROOT / "dataset" / "mmfit"

INPUT_FILE = DATA_DIR / "exercise_ml_dataset.csv"

df = pd.read_csv(INPUT_FILE)

df["exercise"] = df["exercise"].replace({
    "squats": "squat",
    "lunges": "lunge",
    "pushups": "pushup"
})

X = df.drop(columns=["exercise", "session"])
y = df["exercise"]
groups = df["session"]

model = RandomForestClassifier(
    n_estimators=200,
    random_state=42,
    class_weight="balanced"
)

cv = GroupKFold(n_splits=5)

scoring = {
    "accuracy": "accuracy",
    "precision": "precision_macro",
    "recall": "recall_macro",
    "f1": "f1_macro"
}

results = cross_validate(
    model,
    X,
    y,
    groups=groups,
    cv=cv,
    scoring=scoring,
    return_train_score=False
)

print("\n5-FOLD GROUP CROSS-VALIDATION RESULTS")

for metric in scoring:
    scores = results[f"test_{metric}"]

    print(
        f"{metric.capitalize()}: "
        f"{scores.mean():.4f} "
        f"+/- {scores.std():.4f}"
    )

print("\nIndividual fold accuracy:")

for i, score in enumerate(results["test_accuracy"], start=1):
    print(f"Fold {i}: {score:.4f}")
