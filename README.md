# Home Price Predictor

A REST API that predicts California median house prices using a Random Forest model trained on the [California Housing dataset](https://scikit-learn.org/stable/datasets/real_world.html#california-housing-dataset).

## Stack
- **FastAPI** — REST API
- **scikit-learn** — Random Forest Regressor
- **Docker** — containerised deployment

## Quick start (Docker)

```bash
docker compose up --build
```

API is available at `http://localhost:8000`  
Interactive docs at `http://localhost:8000/docs`

## Local development

```bash
pip install -r requirements.txt
python train.py          # trains & saves model/model.pkl
uvicorn app.main:app --reload
```

## Example request

```bash
curl -X POST http://localhost:8000/predict \
  -H "Content-Type: application/json" \
  -d '{
    "med_income": 8.3252,
    "house_age": 41.0,
    "avg_rooms": 6.984,
    "avg_bedrooms": 1.024,
    "population": 322.0,
    "avg_occupancy": 2.556,
    "latitude": 37.88,
    "longitude": -122.23
  }'
```

### Response

```json
{
  "predicted_price_usd": 452300.0,
  "predicted_price_100k": 4.523,
  "model": "RandomForest (California Housing)"
}
```

## API endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | Root health check |
| GET | `/health` | Health check |
| POST | `/predict` | Predict house price |
| GET | `/docs` | Swagger UI |
| GET | `/redoc` | ReDoc UI |

## Input features

| Field | Description |
|-------|-------------|
| `med_income` | Median income in block group ($10k units) |
| `house_age` | Median house age in years |
| `avg_rooms` | Average rooms per household |
| `avg_bedrooms` | Average bedrooms per household |
| `population` | Block group population |
| `avg_occupancy` | Average household members |
| `latitude` | Block group latitude |
| `longitude` | Block group longitude |
