console.log("AgroAssist loaded successfully");

/* Helper to get auth header */
function getAuthHeader() {
    const token = localStorage.getItem("agroToken");
    return token ? { "Authorization": "Bearer " + token } : {};
}

/* Helper to check if user is logged in */
function isLoggedIn() {
    return !!localStorage.getItem("agroToken");
}

/* Redirect to login if not logged in (except on login/signup pages) */
const currentPath = window.location.pathname;
if (!isLoggedIn() && !currentPath.includes("login") && !currentPath.includes("signup")) {
    window.location.href = currentPath.includes("/pages/") ? "../login.html" : "login.html";
}

// ================================
// Crop AI - Image Upload & Analysis
// ================================
const cropImage = document.getElementById("cropImage");
const cropPreview = document.getElementById("cropPreview");
const previewSection = document.getElementById("previewSection");
const analyzeBtn = document.getElementById("analyzeBtn");
const resultCard = document.getElementById("resultCard");
const analysisStatus = document.getElementById("analysisStatus");

if (cropImage) {
    cropImage.addEventListener("change", function (event) {
        const file = event.target.files[0];
        if (!file) return;

        if (!file.type.startsWith("image/")) {
            alert("Please select an image file.");
            cropImage.value = "";
            return;
        }

        const reader = new FileReader();
        reader.onload = function (e) {
            cropPreview.src = e.target.result;
            previewSection.style.display = "block";
            if (resultCard) resultCard.style.display = "none";
            if (analyzeBtn) analyzeBtn.disabled = false;
        };
        reader.readAsDataURL(file);
    });
}

if (analyzeBtn) {
    analyzeBtn.addEventListener("click", async function () {
        if (!cropImage || !cropImage.files.length) {
            alert("Please upload a crop image first.");
            return;
        }

        analyzeBtn.textContent = "Analyzing...";
        analyzeBtn.disabled = true;
        if (analysisStatus) analysisStatus.textContent = "Sending image for analysis...";

        const formData = new FormData();
        formData.append("image", cropImage.files[0]);

        try {
            const res = await fetch("/api/crop-analysis", { method: "POST", body: formData });
            const data = await res.json();

            if (res.ok) {
                document.getElementById("resultCrop").textContent = data.crop || "Unknown";
                document.getElementById("resultDisease").textContent = data.disease || "None";
                document.getElementById("resultConfidence").textContent = data.confidence + "%";
                document.getElementById("resultAdvisory").textContent = data.advisory || "No advisory.";
                resultCard.style.display = "block";
                if (analysisStatus) analysisStatus.textContent = "";
                resultCard.scrollIntoView({ behavior: "smooth" });
            } else {
                alert(data.error || "Analysis failed.");
                if (analysisStatus) analysisStatus.textContent = data.error || "Analysis failed.";
            }
        } catch (err) {
            alert("Server error. Make sure backend is running.");
            if (analysisStatus) analysisStatus.textContent = "Server error.";
        }

        analyzeBtn.textContent = "Analyze Crop";
        analyzeBtn.disabled = false;
    });
}

// ================================
// Profile - Save Details
// ================================
const saveProfileBtn = document.getElementById("saveProfileBtn");
const logoutBtn = document.getElementById("logoutBtn");

// Logout
if (logoutBtn) {
    logoutBtn.addEventListener("click", function () {
        localStorage.removeItem("agroToken");
        localStorage.removeItem("farmerName");
        localStorage.removeItem("agroassistLoggedIn");
        alert("Logged out successfully!");
        window.location.href = "../login.html";
    });
}

if (saveProfileBtn) {
    // Load profile on page load
    (async function loadProfile() {
        if (!isLoggedIn()) return;
        try {
            const res = await fetch("/api/profile", { headers: getAuthHeader() });
            if (res.ok) {
                const data = await res.json();
                const nameEl = document.getElementById("farmerName");
                const phoneEl = document.getElementById("farmerPhone");
                const cropEl = document.getElementById("cropName");
                const sizeEl = document.getElementById("farmSize");
                const locEl = document.getElementById("farmLocation");
                if (nameEl && data.name) nameEl.value = data.name;
                if (phoneEl && data.mobile) phoneEl.value = data.mobile;
                if (cropEl && data.crop_name) cropEl.value = data.crop_name;
                if (sizeEl && data.farm_size) sizeEl.value = data.farm_size;
                if (locEl && data.farm_location) locEl.value = data.farm_location;
            }
        } catch (err) { /* ignore */ }
    })();

    saveProfileBtn.addEventListener("click", async function () {
        const name = document.getElementById("farmerName").value;
        const cropName = document.getElementById("cropName").value;
        const farmSize = document.getElementById("farmSize").value;
        const farmLocation = document.getElementById("farmLocation").value;

        if (!name || !cropName || !farmSize || !farmLocation) {
            alert("Please fill all details.");
            return;
        }

        if (!isLoggedIn()) {
            alert("Please login first.");
            window.location.href = "../login.html";
            return;
        }

        try {
            const res = await fetch("/api/profile", {
                method: "PUT",
                headers: { "Content-Type": "application/json", ...getAuthHeader() },
                body: JSON.stringify({ name, crop_name: cropName, farm_size: farmSize, farm_location: farmLocation }),
            });
            const data = await res.json();
            alert(data.message || "Profile saved! 🌱");
        } catch (err) {
            alert("Server error. Please try again.");
        }
    });
}

// ================================
// Market Prices - Load from API
// ================================
const marketList = document.querySelector(".market-list");

if (marketList && window.location.pathname.includes("market")) {
    (async function loadMarket() {
        try {
            const res = await fetch("/api/market-prices");
            const data = await res.json();

            const icons = { "Tomato": "🍅", "Potato": "🥔", "Onion": "🧅", "Wheat": "🌾", "Rice": "🍚", "Soybean": "🫘" };

            marketList.innerHTML = data.map(item => `
                <div class="market-card">
                    <div class="crop-info">
                        <span class="crop-icon">${icons[item.crop_name] || "🌱"}</span>
                        <div>
                            <h2>${item.crop_name}</h2>
                            <p>₹/kg • ${item.market_name || 'Mandi'}</p>
                        </div>
                    </div>
                    <div class="price-info">
                        <strong>₹${item.price_per_kg}</strong>
                        ${item.change_percent !== 0 ? `<span class="${item.change_percent >= 0 ? 'price-up' : 'price-down'}">
                            ${item.change_percent >= 0 ? '↑' : '↓'} ${Math.abs(item.change_percent)}%
                        </span>` : ''}
                    </div>
                </div>
            `).join("");
        } catch (err) {
            marketList.innerHTML = "<p>Failed to load market prices.</p>";
        }
    })();
}

// ================================
// Buyers - Load from API
// ================================
const buyerList = document.querySelector(".buyer-list");
const buyerSearch = document.getElementById("buyerSearch");

if (buyerList && window.location.pathname.includes("buyers")) {
    async function loadBuyers(search = "") {
        try {
            const url = search ? `/api/buyers?search=${encodeURIComponent(search)}` : "/api/buyers";
            const res = await fetch(url);
            const data = await res.json();

            buyerList.innerHTML = data.map(b => `
                <div class="buyer-card">
                    <div class="buyer-icon">${b.icon}</div>
                    <div class="buyer-info">
                        <h2>${b.name}</h2>
                        <p>Looking for: ${b.looking_for}</p>
                        <span>📍 ${b.location}</span>
                    </div>
                    <button class="contact-btn" onclick="alert('Contact: ${b.phone}')">Contact</button>
                </div>
            `).join("");
        } catch (err) {
            console.error("Failed to load buyers:", err);
        }
    }

    loadBuyers();

    if (buyerSearch) {
        let timeout;
        buyerSearch.addEventListener("input", function () {
            clearTimeout(timeout);
            timeout = setTimeout(() => loadBuyers(buyerSearch.value), 300);
        });
    }
}

// ================================
// Price Forecast - Load from API
// ================================
const forecastChart = document.querySelector(".forecast-chart");
const cropSelect = document.getElementById("cropSelect");

if (forecastChart && window.location.pathname.includes("forecast")) {
    async function loadForecast(crop) {
        try {
            const res = await fetch(`/api/forecast?crop=${encodeURIComponent(crop)}`);
            const data = await res.json();

            // Update current price
            const forecastCard = document.querySelector(".forecast-card p + h2");
            if (forecastCard) forecastCard.textContent = `₹${data.current_price} / kg`;

            const direction = data.change_percent >= 0 ? "↑ Expected to increase" : "↓ Expected to decrease";
            const dirClass = data.change_percent >= 0 ? "price-up" : "price-down";
            const dirSpan = document.querySelector(".forecast-card .price-up, .forecast-card .price-down");
            if (dirSpan) {
                dirSpan.className = dirClass;
                dirSpan.textContent = direction;
            }

            // Update chart
            const maxPrice = Math.max(...data.forecast.map(f => f.predicted_price));
            forecastChart.innerHTML = data.forecast.map(f => `
                <div class="chart-bar">
                    <span>₹${f.predicted_price}</span>
                    <div style="height: ${(f.predicted_price / maxPrice) * 100}%;"></div>
                    <small>${f.day_label}</small>
                </div>
            `).join("");
        } catch (err) {
            console.error("Failed to load forecast:", err);
        }
    }

    loadForecast(cropSelect ? cropSelect.value : "Tomato");

    if (cropSelect) {
        cropSelect.addEventListener("change", () => loadForecast(cropSelect.value));
    }
}

// ================================
// Logistics - Load from API
// ================================
const transportList = document.querySelector(".transport-list");

if (transportList && window.location.pathname.includes("logistics")) {
    (async function loadTransport() {
        try {
            const res = await fetch("/api/transport");
            const data = await res.json();

            transportList.innerHTML = data.map(t => `
                <div class="transport-card">
                    <div class="transport-icon">${t.icon}</div>
                    <div class="transport-info">
                        <h2>${t.vehicle_name}</h2>
                        <p>Capacity: ${t.capacity}</p>
                        <span>Estimated: ₹${t.price_estimate.toLocaleString()}</span>
                    </div>
                    <button class="book-btn" onclick="bookTransport(${t.id})">Book</button>
                </div>
            `).join("");
        } catch (err) {
            console.error("Failed to load transport:", err);
        }
    })();
}

async function bookTransport(transportId) {
    if (!isLoggedIn()) {
        alert("Please login first to book transport.");
        window.location.href = "../login.html";
        return;
    }

    try {
        const res = await fetch("/api/transport/book", {
            method: "POST",
            headers: { "Content-Type": "application/json", ...getAuthHeader() },
            body: JSON.stringify({ transport_id: transportId }),
        });
        const data = await res.json();
        alert(data.message || data.error);
    } catch (err) {
        alert("Booking failed. Please try again.");
    }
}

// ================================
// Soil Data - Load from API
// ================================
const soilMoisture = document.getElementById("soilMoisture");

if (soilMoisture && window.location.pathname.includes("soil")) {
    (async function loadSoil() {
        try {
            const res = await fetch("/api/soil", { headers: getAuthHeader() });
            const data = await res.json();

            document.getElementById("soilMoisture").textContent = data.moisture + "%";
            document.getElementById("soilTemp").textContent = data.temperature + "°C";
            document.getElementById("soilPh").textContent = data.ph;
            document.getElementById("soilN").textContent = data.nitrogen;
            document.getElementById("soilP").textContent = data.phosphorus;
            document.getElementById("soilK").textContent = data.potassium;

            // Generate advisory based on data
            let advisory = "";
            if (data.moisture < 30) advisory += "Soil moisture is low. Irrigation needed soon. ";
            else if (data.moisture > 70) advisory += "Soil is too wet. Reduce watering. ";
            else advisory += "Soil moisture is optimal. ";

            if (data.ph < 6.0) advisory += "Soil is acidic, consider adding lime. ";
            else if (data.ph > 7.5) advisory += "Soil is alkaline, add organic matter. ";
            else advisory += "Soil pH is in good range. ";

            if (data.nitrogen < 30) advisory += "Nitrogen is low, consider urea fertilizer.";
            else advisory += "Nutrient levels are adequate.";

            document.getElementById("soilAdvisory").textContent = advisory;
        } catch (err) {
            document.getElementById("soilAdvisory").textContent = "Could not load soil data. Please login first.";
        }
    })();
}

// ================================
// Weather - Load from API (homepage)
// ================================
const weatherInfo = document.querySelector(".weather-info");

if (weatherInfo && (window.location.pathname === "/" || window.location.pathname.includes("index"))) {
    (async function loadWeather() {
        try {
            // Try to get user's location
            if (navigator.geolocation) {
                navigator.geolocation.getCurrentPosition(
                    async (position) => {
                        const lat = position.coords.latitude;
                        const lon = position.coords.longitude;
                        const res = await fetch(`/api/weather?lat=${lat}&lon=${lon}`);
                        const data = await res.json();
                        updateWeatherUI(data);
                    },
                    async () => {
                        // Location denied - use default
                        const res = await fetch("/api/weather");
                        const data = await res.json();
                        updateWeatherUI(data);
                    }
                );
            } else {
                const res = await fetch("/api/weather");
                const data = await res.json();
                updateWeatherUI(data);
            }
        } catch (err) { /* use default */ }
    })();
}

function updateWeatherUI(data) {
    if (!weatherInfo) return;
    weatherInfo.innerHTML = `
        <div>
            <strong>${data.temperature}°C</strong>
            <span>${data.condition}</span>
            <small style="display:block;opacity:0.8;">📍 ${data.location || ''}</small>
        </div>
        <div>
            <span>Humidity ${data.humidity}%</span>
            <span>Rain ${data.rain_chance}%</span>
        </div>
    `;
}
