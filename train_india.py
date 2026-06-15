"""Train a Random Forest model on synthetic Indian Housing dataset and save it."""
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

OUTPUT_PATH = "model/model_india.pkl"

# City metadata: [city_name, base_price_per_sqft, lat, lng]
CITIES = {
    "Mumbai": [16000, 19.0760, 72.8777],
    "Delhi NCR": [9500, 28.7041, 77.1025],
    "Bangalore": [8000, 12.9716, 77.5946],
    "Pune": [6500, 18.5204, 73.8567],
    "Hyderabad": [6500, 17.3850, 78.4867],
    "Chennai": [6000, 13.0827, 80.2707],
    "Kolkata": [4800, 22.5726, 88.3639],
    "Ahmedabad": [4200, 23.0225, 72.5714]
}

CITY_KEYS = list(CITIES.keys())
FURNISHING_KEYS = ["Unfurnished", "Semi-Furnished", "Fully Furnished"]

def generate_synthetic_data(num_samples=20000):
    np.random.seed(42)
    
    # 1. Randomly assign cities
    city_indices = np.random.choice(len(CITY_KEYS), num_samples)
    cities_selected = [CITY_KEYS[idx] for idx in city_indices]
    
    # 2. Area in square feet (skewed towards 800 - 1800)
    area_sqft = np.random.exponential(scale=1000, size=num_samples) + 400
    area_sqft = np.clip(area_sqft, 300, 5000)
    
    # 3. BHK determined by area with some noise
    # BHK 1: 300-800, BHK 2: 700-1400, BHK 3: 1200-2200, BHK 4: 2000-3500, BHK 5: 3000-5000
    bhk = np.zeros(num_samples, dtype=int)
    for i in range(num_samples):
        area = area_sqft[i]
        if area < 650:
            bhk[i] = np.random.choice([1, 2], p=[0.9, 0.1])
        elif area < 1100:
            bhk[i] = np.random.choice([1, 2, 3], p=[0.1, 0.8, 0.1])
        elif area < 1800:
            bhk[i] = np.random.choice([2, 3, 4], p=[0.15, 0.75, 0.10])
        elif area < 2800:
            bhk[i] = np.random.choice([3, 4, 5], p=[0.2, 0.7, 0.1])
        else:
            bhk[i] = np.random.choice([4, 5], p=[0.3, 0.7])
            
    # 4. Property age
    age_years = np.random.exponential(scale=7, size=num_samples)
    age_years = np.clip(age_years, 0, 30)
    
    # 5. Furnishing
    furnishing_indices = np.random.choice(len(FURNISHING_KEYS), num_samples, p=[0.35, 0.45, 0.20])
    
    # 6. Latitude & Longitude (jittered around city centers)
    latitudes = np.zeros(num_samples)
    longitudes = np.zeros(num_samples)
    for i in range(num_samples):
        city = cities_selected[i]
        base_lat = CITIES[city][1]
        base_lng = CITIES[city][2]
        # Jitter coordinates slightly
        latitudes[i] = base_lat + np.random.normal(0, 0.06)
        longitudes[i] = base_lng + np.random.normal(0, 0.06)

    # 7. Calculate realistic price in Lakhs (1 Lakh = 100,000 Rupees)
    prices = np.zeros(num_samples)
    for i in range(num_samples):
        city = cities_selected[i]
        area = area_sqft[i]
        bhk_val = bhk[i]
        age = age_years[i]
        furn_idx = furnishing_indices[i]
        
        base_rate = CITIES[city][0]
        
        # Base price calculation
        raw_price = area * base_rate
        
        # Furnishing modifier
        furn_mult = [1.0, 1.08, 1.18][furn_idx]
        raw_price *= furn_mult
        
        # BHK configuration value
        # Too few BHK for massive area or vice-versa has penalties/adjustments
        typical_area_per_bhk = area / bhk_val
        if typical_area_per_bhk < 400: # cramped
            raw_price *= 0.9
        elif typical_area_per_bhk > 1200: # ultra spacious
            raw_price *= 1.1
            
        # Age depreciation (up to 30% reduction)
        depreciation = max(0.7, 1.0 - 0.015 * age)
        raw_price *= depreciation
        
        # Add random market noise (+/- 12%)
        noise = np.random.normal(1.0, 0.08)
        final_price = raw_price * noise
        
        # Convert to Lakhs and cap minimum price at ₹10 Lakhs
        prices[i] = max(10.0, final_price / 100000.0)

    # Build DataFrame
    df = pd.DataFrame({
        "city_idx": city_indices,
        "bhk": bhk,
        "area_sqft": area_sqft,
        "age_years": age_years,
        "furnishing_idx": furnishing_indices,
        "latitude": latitudes,
        "longitude": longitudes,
        "price_lakhs": prices
    })
    return df

def train():
    print("Generating synthetic Indian housing data...")
    df = generate_synthetic_data()
    
    X = df[["city_idx", "bhk", "area_sqft", "age_years", "furnishing_idx", "latitude", "longitude"]].values
    y = df["price_lakhs"].values
    
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.15, random_state=42
    )
    
    print("Training Random Forest model...")
    pipeline = Pipeline([
        ("scaler", StandardScaler()),
        ("model", RandomForestRegressor(n_estimators=100, max_depth=16, random_state=42, n_jobs=-1))
    ])
    
    pipeline.fit(X_train, y_train)
    
    y_pred = pipeline.predict(X_test)
    mae = mean_absolute_error(y_test, y_pred)
    r2 = r2_score(y_test, y_pred)
    
    print(f"MAE:  Rs. {mae:.2f} Lakhs (approx. Rs. {mae*100000:,.0f})")
    print(f"R²:   {r2:.4f}")
    
    joblib.dump(pipeline, OUTPUT_PATH)
    print(f"Model successfully saved to {OUTPUT_PATH}")

if __name__ == "__main__":
    train()
