
import pandas as pd
import joblib

from pathlib import Path
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import GroupShuffleSplit
from sklearn.metrics import classification_report, confusion_matrix, accuracy_score

DATA_DIR = Path(r"C:\Users\Krushna\Desktop\VisionFit-AI\dataset\mmfit")
MODEL_DIR = Path(r"C:\Users\Krushna\Desktop\VisionFit-AI\models")

INPUT_FILE = DATA_DIR / "exercise_ml_dataset.csv"
MODEL_FILE = MODEL_DIR / "exercise_classifier.pkl"

df = pd.read_csv(INPUT_FILE)

df["exercise"] = df["exercise"].replace({
    "squats": "squat",
    "lunges": "lunge",
    "pushups": "pushup"
})

X = df.drop(columns=["exercise", "session"])
y = df["exercise"]
groups = df["session"]

splitter = GroupShuffleSplit(
    n_splits=1,
    test_size=0.25,
    random_state=42
)

train_index, test_index = next(
    splitter.split(X, y, groups)
)

X_train = X.iloc[train_index]
X_test = X.iloc[test_index]

y_train = y.iloc[train_index]
y_test = y.iloc[test_index]

print("Training sessions:")
print(sorted(groups.iloc[train_index].unique()))

print("\nTesting sessions:")
print(sorted(groups.iloc[test_index].unique()))

model = RandomForestClassifier(
    n_estimators=200,
    random_state=42,
    class_weight="balanced"
)

model.fit(X_train, y_train)

predictions = model.predict(X_test)

print("\nAccuracy:", accuracy_score(y_test, predictions))

print("\nClassification Report:")
print(classification_report(y_test, predictions, zero_division=0))

print("\nConfusion Matrix:")
print(confusion_matrix(
    y_test,
    predictions,
    labels=["squat", "lunge", "pushup"]
))

MODEL_DIR.mkdir(parents=True, exist_ok=True)

joblib.dump(model, MODEL_FILE)

print("\nModel saved:", MODEL_FILE)
