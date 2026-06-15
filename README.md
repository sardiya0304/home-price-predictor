# Home Price Predictor

An interactive web application and REST API that predicts residential property prices in major Indian metros (Mumbai, Delhi NCR, Bangalore, Pune, Hyderabad, Chennai, Kolkata, Ahmedabad) using a Random Forest Regressor trained on synthetic real estate transaction data.

## Stack
- **Frontend** — HTML5, CSS3, Vanilla JavaScript
- **FastAPI** — Python REST API backend
- **scikit-learn** — Random Forest ML Regressor
- **Docker** — Containerized deployment

---

## Getting Started

### 1. Run via Docker (Recommended)

To build and run the entire application (both frontend and backend) inside a container, run:

```bash
docker compose up --build
```

- The interactive **Web Frontend** is available at: `http://localhost:8000/`
- Interactive API Docs are available at: `http://localhost:8000/docs`

---

### 2. Local Development

To run the application locally outside of a Docker container:

```bash
# 1. Install dependencies
pip install -r requirements.txt

# 2. Train and save the Indian Housing model
python train_india.py          # Saves model to model/model_india.pkl

# 3. Start the FastAPI server
python -m uvicorn app.main:app --reload
```

Open your browser and navigate to **`http://127.0.0.1:8000/`** to view the frontend interface.

---

## Example Request

```bash
curl -X POST http://localhost:8000/predict \
  -H "Content-Type: application/json" \
  -d '{
    "city": "Bangalore",
    "bhk": 3,
    "area_sqft": 1600.0,
    "age_years": 2.0,
    "furnishing": "Semi-Furnished",
    "latitude": 12.9716,
    "longitude": 77.5946
  }'
```

### Response

```json
{
  "predicted_price_inr": 13093098.81,
  "predicted_price_lakhs": 130.931,
  "predicted_price_crores": 1.3093,
  "model": "RandomForest (Indian Housing)"
}
```

---

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | Serves the interactive Web Frontend |
| GET | `/health` | API Health check |
| POST | `/predict` | Predict property price (INR/Lakhs/Crores) |
| GET | `/docs` | Swagger UI Docs |
| GET | `/redoc` | ReDoc UI Docs |

---

## Input Features

| Field | Type | Description |
|-------|------|-------------|
| `city` | string | Mumbai, Delhi NCR, Bangalore, Pune, Hyderabad, Chennai, Kolkata, Ahmedabad |
| `bhk` | integer | Number of bedrooms (1 to 5 BHK) |
| `area_sqft` | float | Total property size (300 to 5,000 sq ft) |
| `age_years` | float | Property age in years (0 for brand new to 30 years) |
| `furnishing` | string | Unfurnished, Semi-Furnished, Fully Furnished |
| `latitude` | float | Latitude coordinates in India (8.0° to 37.0°) |
| `longitude` | float | Longitude coordinates in India (68.0° to 98.0°) |
