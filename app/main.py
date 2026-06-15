from fastapi import FastAPI, HTTPException
from contextlib import asynccontextmanager

from app.schemas import HouseFeatures, PredictionResponse
from app.model import load_model, predict


@asynccontextmanager
async def lifespan(app: FastAPI):
    load_model()
    yield


app = FastAPI(
    title="Home Price Predictor",
    description="Predicts California median house prices using a Random Forest model trained on the California Housing dataset.",
    version="1.0.0",
    lifespan=lifespan,
)


@app.get("/", tags=["Health"])
def root():
    return {"status": "ok", "message": "Home Price Predictor API is running."}


@app.get("/health", tags=["Health"])
def health():
    return {"status": "healthy"}


@app.post("/predict", response_model=PredictionResponse, tags=["Prediction"])
def predict_price(features: HouseFeatures):
    try:
        feature_values = [
            features.med_income,
            features.house_age,
            features.avg_rooms,
            features.avg_bedrooms,
            features.population,
            features.avg_occupancy,
            features.latitude,
            features.longitude,
        ]
        price_100k = predict(feature_values)
        return PredictionResponse(
            predicted_price_usd=round(price_100k * 100_000, 2),
            predicted_price_100k=round(price_100k, 4),
        )
    except FileNotFoundError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")
