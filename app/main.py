from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from contextlib import asynccontextmanager

from app.schemas import IndianHouseFeatures, PredictionResponse
from app.model import load_model, predict

# Metadata mapping lists (aligned with train_india.py encoding order)
CITIES = ["Mumbai", "Delhi NCR", "Bangalore", "Pune", "Hyderabad", "Chennai", "Kolkata", "Ahmedabad"]
FURNISHING_STATUSES = ["Unfurnished", "Semi-Furnished", "Fully Furnished"]


@asynccontextmanager
async def lifespan(app: FastAPI):
    load_model()
    yield


app = FastAPI(
    title="Indian Home Price Predictor",
    description="Predicts residential property prices in Indian metros using a Random Forest model trained on synthetic real estate data.",
    version="1.0.0",
    lifespan=lifespan,
)

# Serve static files from the frontend directory
app.mount("/static", StaticFiles(directory="frontend"), name="static")


@app.get("/", include_in_schema=False)
def serve_ui():
    return FileResponse("frontend/index.html")


@app.get("/health", tags=["Health"])
def health():
    return {"status": "healthy"}


@app.post("/predict", response_model=PredictionResponse, tags=["Prediction"])
def predict_price(features: IndianHouseFeatures):
    if features.city not in CITIES:
        raise HTTPException(
            status_code=400,
            detail=f"City '{features.city}' is not supported. Supported cities: {CITIES}"
        )
    if features.furnishing not in FURNISHING_STATUSES:
        raise HTTPException(
            status_code=400,
            detail=f"Furnishing status '{features.furnishing}' is not supported. Supported statuses: {FURNISHING_STATUSES}"
        )

    try:
        # Convert category string labels to index encoding for the Random Forest pipeline
        city_idx = CITIES.index(features.city)
        furnishing_idx = FURNISHING_STATUSES.index(features.furnishing)

        feature_values = [
            float(city_idx),
            float(features.bhk),
            float(features.area_sqft),
            float(features.age_years),
            float(furnishing_idx),
            float(features.latitude),
            float(features.longitude),
        ]

        # Model returns price in Lakhs (₹100,000 units)
        price_lakhs = predict(feature_values)

        return PredictionResponse(
            predicted_price_inr=round(price_lakhs * 100_000, 2),
            predicted_price_lakhs=round(price_lakhs, 4),
            predicted_price_crores=round(price_lakhs / 100, 4),
        )
    except FileNotFoundError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")
