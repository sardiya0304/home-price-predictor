"""Train a Random Forest model on the California Housing dataset and save it."""
import joblib
import numpy as np
from sklearn.datasets import fetch_california_housing
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

OUTPUT_PATH = "model/model.pkl"


def train():
    data = fetch_california_housing()
    X, y = data.data, data.target  # y is in $100k units

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )

    pipeline = Pipeline([
        ("scaler", StandardScaler()),
        ("model", RandomForestRegressor(n_estimators=100, random_state=42, n_jobs=-1)),
    ])

    pipeline.fit(X_train, y_train)

    y_pred = pipeline.predict(X_test)
    mae = mean_absolute_error(y_test, y_pred)
    r2 = r2_score(y_test, y_pred)
    print(f"MAE:  ${mae * 100_000:,.0f}")
    print(f"R²:   {r2:.4f}")

    joblib.dump(pipeline, OUTPUT_PATH)
    print(f"Model saved to {OUTPUT_PATH}")

    # Save feature names alongside the model for reference
    feature_names = list(data.feature_names)
    joblib.dump(feature_names, "model/feature_names.pkl")


if __name__ == "__main__":
    train()
