from pydantic import BaseModel, Field


class HouseFeatures(BaseModel):
    med_income: float = Field(..., gt=0, description="Median income in block group ($10k units)")
    house_age: float = Field(..., ge=0, description="Median house age in years")
    avg_rooms: float = Field(..., gt=0, description="Average number of rooms per household")
    avg_bedrooms: float = Field(..., gt=0, description="Average number of bedrooms per household")
    population: float = Field(..., gt=0, description="Block group population")
    avg_occupancy: float = Field(..., gt=0, description="Average number of household members")
    latitude: float = Field(..., ge=32.0, le=42.0, description="Block group latitude")
    longitude: float = Field(..., ge=-125.0, le=-114.0, description="Block group longitude")

    model_config = {
        "json_schema_extra": {
            "example": {
                "med_income": 8.3252,
                "house_age": 41.0,
                "avg_rooms": 6.984,
                "avg_bedrooms": 1.024,
                "population": 322.0,
                "avg_occupancy": 2.556,
                "latitude": 37.88,
                "longitude": -122.23,
            }
        }
    }


class PredictionResponse(BaseModel):
    predicted_price_usd: float = Field(..., description="Predicted median house value in USD")
    predicted_price_100k: float = Field(..., description="Predicted median house value in $100k units")
    model: str = "RandomForest (California Housing)"
