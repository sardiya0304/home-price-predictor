/* ─── Global State & Configuration ────────────────────────── */
let map = null;
let marker = null;
let historyChartInstance = null;
const MAE_LAKHS = 7.70; // Mean Absolute Error in Lakhs
const MAE_INR = MAE_LAKHS * 100000;
const HISTORY_KEY = 'home_price_predictor_india_history';

// Indian City Center coordinates for centering the map dynamically
const cityCoordinates = {
  'Mumbai': [19.0760, 72.8777],
  'Delhi NCR': [28.7041, 77.1025],
  'Bangalore': [12.9716, 77.5946],
  'Pune': [18.5204, 73.8567],
  'Hyderabad': [17.3850, 78.4867],
  'Chennai': [13.0827, 80.2707],
  'Kolkata': [22.5726, 88.3639],
  'Ahmedabad': [23.0225, 72.5714]
};

/* ─── Indian Rupee Number Formatting Utility ───────────────── */
function formatIndianRupee(valueInINR) {
  if (valueInINR < 100000) {
    return '₹' + Math.round(valueInINR).toLocaleString('en-IN');
  } else if (valueInINR < 10000000) {
    const lakhs = valueInINR / 100000;
    return '₹' + lakhs.toFixed(2) + ' Lakh';
  } else {
    const crores = valueInINR / 10000000;
    return '₹' + crores.toFixed(2) + ' Crore';
  }
}

/* ─── Slider configuration ────────────────────────────────── */
const sliderMap = [
  { id: 'area_sqft', valId: 'v-area', fmt: v => `${parseInt(v).toLocaleString()} sqft` },
  { id: 'bhk', valId: 'v-bhk', fmt: v => `${v} BHK` },
  { id: 'age_years', valId: 'v-age', fmt: v => v === '0' ? 'New' : `${v} yrs` },
  { id: 'latitude', valId: 'v-lat', fmt: v => `${parseFloat(v).toFixed(2)}°` },
  { id: 'longitude', valId: 'v-lng', fmt: v => `${parseFloat(v).toFixed(2)}°` },
];

/* Update slider fill track color dynamically */
function updateSliderFill(el) {
  const min = parseFloat(el.min);
  const max = parseFloat(el.max);
  const val = parseFloat(el.value);
  const pct = ((val - min) / (max - min)) * 100;
  el.style.background = `linear-gradient(to right, #6366f1 ${pct}%, #e2e8f0 ${pct}%)`;
}

// Bind slider event listeners
sliderMap.forEach(({ id, valId, fmt }) => {
  const slider = document.getElementById(id);
  const display = document.getElementById(valId);
  if (!slider || !display) return;

  updateSliderFill(slider);

  slider.addEventListener('input', () => {
    display.textContent = fmt(slider.value);
    updateSliderFill(slider);

    // Bidirectional sync: slider input moves the map marker and pans map
    if (id === 'latitude' || id === 'longitude') {
      const lat = parseFloat(document.getElementById('latitude').value);
      const lng = parseFloat(document.getElementById('longitude').value);
      if (marker && map) {
        marker.setLatLng([lat, lng]);
        map.panTo([lat, lng]);
      }
    }

    debouncedPredict();
  });
});

// Bind select dropdown event listeners
['city', 'furnishing'].forEach(id => {
  const selectEl = document.getElementById(id);
  if (!selectEl) return;

  selectEl.addEventListener('change', () => {
    // Dropdown change pan/zoom map to selected Indian city center
    if (id === 'city') {
      const city = selectEl.value;
      const coords = cityCoordinates[city];
      if (coords && map && marker) {
        marker.setLatLng(coords);
        map.setView(coords, 11);

        const latSlider = document.getElementById('latitude');
        const lngSlider = document.getElementById('longitude');
        latSlider.value = coords[0].toFixed(4);
        lngSlider.value = coords[1].toFixed(4);

        document.getElementById('v-lat').textContent = `${coords[0].toFixed(2)}°`;
        document.getElementById('v-lng').textContent = `${coords[1].toFixed(2)}°`;

        updateSliderFill(latSlider);
        updateSliderFill(lngSlider);
      }
    }
    debouncedPredict();
  });
});

/* ─── Leaflet Map Integration ────────────────────────────── */
function initMap() {
  const defaultLat = parseFloat(document.getElementById('latitude').value) || 12.9716;
  const defaultLng = parseFloat(document.getElementById('longitude').value) || 77.5946;

  // Initialize map centered on India (Bangalore default)
  map = L.map('ca-map').setView([defaultLat, defaultLng], 11);

  // Add CartoDB Positron (clean modern theme) tiles
  L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
    subdomains: 'abcd',
    maxZoom: 20
  }).addTo(map);

  // Add draggable marker
  marker = L.marker([defaultLat, defaultLng], { draggable: true }).addTo(map);

  // Update sliders on marker drag
  marker.on('drag', () => {
    const latLng = marker.getLatLng();
    const latSlider = document.getElementById('latitude');
    const lngSlider = document.getElementById('longitude');

    latSlider.value = latLng.lat.toFixed(4);
    lngSlider.value = latLng.lng.toFixed(4);

    document.getElementById('v-lat').textContent = `${latLng.lat.toFixed(2)}°`;
    document.getElementById('v-lng').textContent = `${latLng.lng.toFixed(2)}°`;

    updateSliderFill(latSlider);
    updateSliderFill(lngSlider);
  });

  // Fetch prediction once drag action finishes
  marker.on('dragend', () => {
    debouncedPredict();
  });

  // Click map to select location
  map.on('click', (e) => {
    const latSlider = document.getElementById('latitude');
    const lngSlider = document.getElementById('longitude');

    const minLat = parseFloat(latSlider.min);
    const maxLat = parseFloat(latSlider.max);
    const minLng = parseFloat(lngSlider.min);
    const maxLng = parseFloat(lngSlider.max);

    // Limit click coordinates to valid India bounding box ranges
    if (e.latlng.lat >= minLat && e.latlng.lat <= maxLat && e.latlng.lng >= minLng && e.latlng.lng <= maxLng) {
      marker.setLatLng(e.latlng);

      latSlider.value = e.latlng.lat.toFixed(4);
      lngSlider.value = e.latlng.lng.toFixed(4);

      document.getElementById('v-lat').textContent = `${e.latlng.lat.toFixed(2)}°`;
      document.getElementById('v-lng').textContent = `${e.latlng.lng.toFixed(2)}°`;

      updateSliderFill(latSlider);
      updateSliderFill(lngSlider);

      debouncedPredict();
    }
  });
}

/* ─── Debounce Helper ────────────────────────────────────── */
let debounceTimer = null;
function debouncedPredict() {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(runPredict, 500);
}

/* ─── State Management ───────────────────────────────────── */
function showState(name) {
  ['stateIdle', 'stateLoading', 'stateResult', 'stateError'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.style.display = id === name ? 'flex' : 'none';
    }
  });
}

/* ─── Animated Counter ───────────────────────────────────── */
function animatePrice(targetINR) {
  const el = document.getElementById('priceDisplay');
  const duration = 900;
  const start = performance.now();
  const startVal = parseFloat(el.dataset.current || '0');

  el.style.animation = 'countUp 0.4s ease both';
  setTimeout(() => el.style.animation = '', 400);

  function tick(now) {
    const progress = Math.min((now - start) / duration, 1);
    const ease = 1 - Math.pow(1 - progress, 3); // ease-out cubic
    const current = startVal + (targetINR - startVal) * ease;
    el.textContent = formatIndianRupee(current);
    if (progress < 1) requestAnimationFrame(tick);
    else el.dataset.current = targetINR;
  }
  requestAnimationFrame(tick);
}

/* ─── Main Predict Function ──────────────────────────────── */
async function runPredict() {
  const btn = document.getElementById('predictBtn');
  if (!btn) return;

  const payload = {
    city: document.getElementById('city').value,
    furnishing: document.getElementById('furnishing').value,
    area_sqft: parseFloat(document.getElementById('area_sqft').value),
    bhk: parseInt(document.getElementById('bhk').value),
    age_years: parseFloat(document.getElementById('age_years').value),
    latitude: parseFloat(document.getElementById('latitude').value),
    longitude: parseFloat(document.getElementById('longitude').value),
  };

  btn.classList.add('loading');
  showState('stateLoading');

  try {
    const res = await fetch('/predict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || `HTTP ${res.status}`);
    }

    const data = await res.json();
    renderResult(data);
    savePrediction(data.predicted_price_inr);

  } catch (err) {
    showState('stateError');
    const msgEl = document.getElementById('errMsg');
    if (msgEl) {
      msgEl.textContent = err.message || 'Prediction failed. Is the server running?';
    }
  } finally {
    btn.classList.remove('loading');
  }
}

/* ─── Render Result Details ──────────────────────────────── */
function renderResult(data) {
  showState('stateResult');

  const price = data.predicted_price_inr;
  const low = Math.max(100000, price - MAE_INR);
  const high = price + MAE_INR;

  // 1. Animate Price Counter
  animatePrice(price);

  // 2. Set Units Display (Lakhs & Crores)
  if (price >= 10000000) {
    document.getElementById('price100k').textContent =
      `${data.predicted_price_crores.toFixed(2)} Crore Rupees`;
  } else {
    document.getElementById('price100k').textContent =
      `${data.predicted_price_lakhs.toFixed(2)} Lakh Rupees`;
  }

  // 3. Set Low/High Estimates
  document.getElementById('priceLow').textContent = formatIndianRupee(low);
  document.getElementById('priceHigh').textContent = formatIndianRupee(high);

  // 4. Update Range Bar Track & Dot (Scaled up to ₹3 Crores)
  const maxScale = 30000000; // 3 Crores
  const pct = Math.min(100, Math.max(0, (price / maxScale) * 100));
  setTimeout(() => {
    document.getElementById('prbFill').style.width = `${pct}%`;
    document.getElementById('prbDot').style.left = `${pct}%`;
  }, 100);

  // 5. Update Tier Badge (Indian market standards)
  const badge = document.getElementById('tierBadge');
  badge.className = 'tier-badge'; // reset classes
  if (price < 4500000) { // < 45 Lakhs
    badge.textContent = 'Budget';
    badge.classList.add('tier-budget');
  } else if (price < 12000000) { // 45 Lakhs - 1.2 Crore
    badge.textContent = 'Mid-Range';
    badge.classList.add('tier-mid');
  } else if (price < 30000000) { // 1.2 Crore - 3 Crore
    badge.textContent = 'Premium';
    badge.classList.add('tier-premium');
  } else { // > 3 Crore
    badge.textContent = 'Luxury';
    badge.classList.add('tier-luxury');
  }

  // 6. Render Feature Input Profile Progress Bars
  renderFeatureProfile();
}

/* ─── Render Dynamic Feature Profile Bars ────────────────── */
function renderFeatureProfile() {
  const profileList = [
    { type: 'select', id: 'city', name: 'Selected City', icon: '🏙️' },
    { type: 'select', id: 'furnishing', name: 'Furnishing', icon: '🛋️' },
    { type: 'slider', id: 'area_sqft', name: 'Area', icon: '📐', fmt: v => `${parseInt(v).toLocaleString()} sqft` },
    { type: 'slider', id: 'bhk', name: 'BHK Count', icon: '🛏️', fmt: v => `${v} BHK` },
    { type: 'slider', id: 'age_years', name: 'Property Age', icon: '🏚️', fmt: v => v === '0' ? 'New' : `${v} yrs` },
    { type: 'slider', id: 'latitude', name: 'Latitude', icon: '🌐', fmt: v => `${parseFloat(v).toFixed(2)}°` },
    { type: 'slider', id: 'longitude', name: 'Longitude', icon: '🗺️', fmt: v => `${parseFloat(v).toFixed(2)}°` }
  ];

  const container = document.getElementById('fpBars');
  if (!container) return;

  container.innerHTML = profileList.map(feat => {
    if (feat.type === 'select') {
      const selectEl = document.getElementById(feat.id);
      const val = selectEl ? selectEl.value : '--';
      return `
        <div class="fp-bar">
          <div class="fp-header">
            <span class="fp-label">${feat.icon} ${feat.name}</span>
            <span class="fp-val">${val}</span>
          </div>
          <div class="fp-track">
            <div class="fp-fill" style="width: 100%; background: var(--primary)"></div>
          </div>
        </div>
      `;
    } else {
      const slider = document.getElementById(feat.id);
      if (!slider) return '';
      const val = parseFloat(slider.value);
      const min = parseFloat(slider.min);
      const max = parseFloat(slider.max);
      const pct = ((val - min) / (max - min)) * 100;

      return `
        <div class="fp-bar">
          <div class="fp-header">
            <span class="fp-label">${feat.icon} ${feat.name}</span>
            <span class="fp-val">${feat.fmt(val)}</span>
          </div>
          <div class="fp-track">
            <div class="fp-fill" style="width: ${pct}%"></div>
          </div>
        </div>
      `;
    }
  }).join('');
}

/* ─── Prediction History & Chart.js ──────────────────────── */
function getHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function savePrediction(price) {
  const history = getHistory();
  const timeLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  history.push({ time: timeLabel, price: Math.round(price) });

  // Cap at last 12 predictions
  if (history.length > 12) {
    history.shift();
  }

  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  renderHistoryChart();
}

function clearHistory() {
  localStorage.removeItem(HISTORY_KEY);
  renderHistoryChart();
}

function renderHistoryChart() {
  const history = getHistory();
  const emptyEl = document.getElementById('historyEmpty');
  const canvasEl = document.getElementById('historyChart');

  if (!emptyEl || !canvasEl) return;

  if (history.length === 0) {
    emptyEl.style.display = 'flex';
    canvasEl.style.display = 'none';
    if (historyChartInstance) {
      historyChartInstance.destroy();
      historyChartInstance = null;
    }
    return;
  }

  emptyEl.style.display = 'none';
  canvasEl.style.display = 'block';

  const ctx = canvasEl.getContext('2d');
  if (historyChartInstance) {
    historyChartInstance.destroy();
  }

  // Create subtle indigo background gradient
  const gradient = ctx.createLinearGradient(0, 0, 0, 220);
  gradient.addColorStop(0, 'rgba(99, 102, 241, 0.35)');
  gradient.addColorStop(1, 'rgba(99, 102, 241, 0.00)');

  historyChartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels: history.map(item => item.time),
      datasets: [{
        label: 'Prediction',
        data: history.map(item => item.price),
        borderColor: '#6366f1',
        borderWidth: 3,
        backgroundColor: gradient,
        fill: true,
        tension: 0.4,
        pointBackgroundColor: '#8b5cf6',
        pointBorderColor: '#ffffff',
        pointBorderWidth: 2,
        pointRadius: 5,
        pointHoverRadius: 7
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: 'rgba(15, 23, 42, 0.95)',
          titleFont: { family: 'Inter', size: 11, weight: 'bold' },
          bodyFont: { family: 'Inter', size: 12 },
          padding: 10,
          cornerRadius: 6,
          displayColors: false,
          callbacks: {
            label: function (context) {
              return `Value: ${formatIndianRupee(context.raw)}`;
            }
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: '#94a3b8', font: { family: 'Inter', size: 10 } }
        },
        y: {
          grid: { color: 'rgba(226, 232, 240, 0.5)' },
          ticks: {
            color: '#94a3b8',
            font: { family: 'Inter', size: 10 },
            callback: function (value) {
              // Format axis values as L (Lakhs) and Cr (Crores)
              if (value >= 10000000) {
                return '₹' + (value / 10000000).toFixed(1) + ' Cr';
              } else if (value >= 100000) {
                return '₹' + (value / 100000).toFixed(0) + ' L';
              } else {
                return '₹' + (value / 1000).toFixed(0) + ' K';
              }
            }
          }
        }
      }
    }
  });
}

/* ─── Initialization ─────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  initMap();
  renderHistoryChart();
});
