import numpy as np
import joblib
from pathlib import Path

MODEL_PATH = Path("model/model_india.pkl")
_pipeline = None


def load_model():
    global _pipeline
    if not MODEL_PATH.exists():
        raise FileNotFoundError(
            "model/model_india.pkl not found. Run `python train_india.py` first."
        )
    _pipeline = joblib.load(MODEL_PATH)


def get_pipeline():
    if _pipeline is None:
        load_model()
    return _pipeline


def predict(features: list[float]) -> float:
    """Return predicted price in Lakhs (100k Rupees)."""
    X = np.array(features).reshape(1, -1)
    return float(get_pipeline().predict(X)[0])
