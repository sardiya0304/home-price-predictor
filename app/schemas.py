from pydantic import BaseModel, Field


class IndianHouseFeatures(BaseModel):
    city: str = Field(..., description="City in India (e.g. Mumbai, Delhi NCR, Bangalore, Pune, Hyderabad, Chennai, Kolkata, Ahmedabad)")
    bhk: int = Field(..., ge=1, le=5, description="Number of bedrooms (BHK)")
    area_sqft: float = Field(..., ge=300, le=5000, description="Property area in square feet")
    age_years: float = Field(..., ge=0, le=30, description="Property age in years")
    furnishing: str = Field(..., description="Furnishing status (Unfurnished, Semi-Furnished, Fully Furnished)")
    latitude: float = Field(..., ge=8.0, le=37.0, description="Property latitude")
    longitude: float = Field(..., ge=68.0, le=98.0, description="Property longitude")

    model_config = {
        "json_schema_extra": {
            "example": {
                "city": "Bangalore",
                "bhk": 2,
                "area_sqft": 1200.0,
                "age_years": 5.0,
                "furnishing": "Semi-Furnished",
                "latitude": 12.9716,
                "longitude": 77.5946
            }
        }
    }


class PredictionResponse(BaseModel):
    predicted_price_inr: float = Field(..., description="Predicted median house value in Indian Rupees (INR)")
    predicted_price_lakhs: float = Field(..., description="Predicted median house value in Lakhs (₹100,000)")
    predicted_price_crores: float = Field(..., description="Predicted median house value in Crores (₹10,000,000)")
    model: str = "RandomForest (Indian Housing)"
