console.log("AgroAssist loaded successfully");

// ================================
// Live Weather (Open-Meteo)
// ================================

const weatherCard = document.querySelector(".weather-card");

const weatherDescriptions = {
    0: { label: "Clear sky", icon: "☀️" },
    1: { label: "Mostly clear", icon: "🌤️" },
    2: { label: "Partly cloudy", icon: "⛅" },
    3: { label: "Overcast", icon: "☁️" },
    45: { label: "Foggy", icon: "🌫️" },
    48: { label: "Foggy", icon: "🌫️" },
    51: { label: "Light drizzle", icon: "🌦️" },
    53: { label: "Drizzle", icon: "🌦️" },
    55: { label: "Heavy drizzle", icon: "🌧️" },
    61: { label: "Light rain", icon: "🌦️" },
    63: { label: "Rain", icon: "🌧️" },
    65: { label: "Heavy rain", icon: "🌧️" },
    71: { label: "Light snow", icon: "🌨️" },
    73: { label: "Snow", icon: "🌨️" },
    75: { label: "Heavy snow", icon: "❄️" },
    80: { label: "Rain showers", icon: "🌦️" },
    81: { label: "Rain showers", icon: "🌧️" },
    82: { label: "Heavy showers", icon: "⛈️" },
    95: { label: "Thunderstorm", icon: "⛈️" },
    96: { label: "Thunderstorm with hail", icon: "⛈️" },
    99: { label: "Thunderstorm with hail", icon: "⛈️" }
};

function showWeatherMessage(message) {
    const temperature = weatherCard.querySelector(".weather-info strong");
    const values = weatherCard.querySelectorAll(".weather-info span");

    temperature.textContent = "--°C";
    values[0].textContent = message;
    values[1].textContent = "Location unavailable";
    values[2].textContent = "";
}

async function loadWeather(latitude, longitude) {
    const apiUrl = new URL("https://api.open-meteo.com/v1/forecast");
    apiUrl.search = new URLSearchParams({
        latitude,
        longitude,
        current: "temperature_2m,relative_humidity_2m,weather_code,precipitation",
        timezone: "auto"
    });

    const response = await fetch(apiUrl);

    if (!response.ok) {
        throw new Error("Weather request failed");
    }

    const { current } = await response.json();
    const condition = weatherDescriptions[current.weather_code] || {
        label: "Current conditions",
        icon: "🌤️"
    };
    const temperature = weatherCard.querySelector(".weather-info strong");
    const values = weatherCard.querySelectorAll(".weather-info span");

    weatherCard.querySelector(".weather-title span").textContent = condition.icon;
    temperature.textContent = `${Math.round(current.temperature_2m)}°C`;
    values[0].textContent = condition.label;
    values[1].textContent = `Humidity ${current.relative_humidity_2m}%`;
    values[2].textContent = `Rain ${current.precipitation} mm`;
}

function initialiseWeather() {
    if (!weatherCard || !navigator.geolocation) {
        if (weatherCard) {
            showWeatherMessage("Weather unavailable");
        }
        return;
    }

    weatherCard.setAttribute("aria-live", "polite");
    weatherCard.querySelector(".weather-info span").textContent = "Loading local weather...";

    navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
            loadWeather(coords.latitude, coords.longitude).catch(() => {
                showWeatherMessage("Could not load weather");
            });
        },
        () => showWeatherMessage("Allow location to see weather"),
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
}

initialiseWeather();

const cropImage = document.getElementById("cropImage");
const cropPreview = document.getElementById("cropPreview");
const previewSection = document.getElementById("previewSection");
const analyzeBtn = document.getElementById("analyzeBtn");
const resultCard = document.getElementById("resultCard");
const analysisStatus = document.getElementById("analysisStatus");

function setAnalysisStatus(message, isError = false) {
    if (!analysisStatus) return;
    analysisStatus.textContent = message;
    analysisStatus.classList.toggle("is-error", isError);
}

if (cropImage) {
    cropImage.addEventListener("change", function (event) {

        const file = event.target.files[0];

        if (!file) {
            return;
        }

        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
            setAnalysisStatus("Please choose a JPG, PNG, or WebP image.", true);
            cropImage.value = "";
            return;
        }

        if (file.size > 10 * 1024 * 1024) {
            setAnalysisStatus("The image must be smaller than 10 MB.", true);
            cropImage.value = "";
            return;
        }

        // Create image preview
        const reader = new FileReader();

        reader.onload = function (e) {
            cropPreview.src = e.target.result;
            previewSection.style.display = "block";
            resultCard.style.display = "none";
            analyzeBtn.disabled = false;
            setAnalysisStatus("Image ready for analysis.");
        };

        reader.readAsDataURL(file);
    });
}

if (analyzeBtn) {
    analyzeBtn.addEventListener("click", async function () {
        const file = cropImage?.files[0];
        if (!file) {
            setAnalysisStatus("Please upload a crop image first.", true);
            return;
        }

        analyzeBtn.disabled = true;
        analyzeBtn.textContent = "Analyzing…";
        resultCard.style.display = "none";
        setAnalysisStatus("Crop AI is analyzing your image…");

        try {
            const formData = new FormData();
            formData.append("image", file);
            const response = await fetch("/api/crop-analysis", { method: "POST", body: formData });
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || "Analysis failed. Please try again.");

            document.getElementById("resultCrop").textContent = data.crop;
            document.getElementById("resultDisease").textContent = data.disease;
            document.getElementById("resultConfidence").textContent = `${data.confidence}%`;
            document.getElementById("resultAdvisory").textContent = data.advisory;
            resultCard.style.display = "block";
            setAnalysisStatus("Analysis complete.");
            resultCard.scrollIntoView({ behavior: "smooth", block: "start" });
        } catch (error) {
            setAnalysisStatus(error.message || "Analysis failed. Please try again.", true);
        } finally {
            analyzeBtn.disabled = false;
            analyzeBtn.textContent = "Analyze Crop";
        }
    });
}
// ================================
// Profile - Save Details
// ================================

const saveProfileBtn = document.getElementById("saveProfileBtn");

if (saveProfileBtn) {

    saveProfileBtn.addEventListener("click", function () {

        const farmerName = document.getElementById("farmerName").value;
        const farmerPhone = document.getElementById("farmerPhone").value;
        const cropName = document.getElementById("cropName").value;
        const farmSize = document.getElementById("farmSize").value;
        const farmLocation = document.getElementById("farmLocation").value;


        // Check required details
        if (
            farmerName === "" ||
            farmerPhone === "" ||
            cropName === "" ||
            farmSize === "" ||
            farmLocation === ""
        ) {
            alert("Please fill all details.");
            return;
        }


        // Save details in browser
        localStorage.setItem("farmerName", farmerName);
        localStorage.setItem("farmerPhone", farmerPhone);
        localStorage.setItem("cropName", cropName);
        localStorage.setItem("farmSize", farmSize);
        localStorage.setItem("farmLocation", farmLocation);


        alert("Your details have been saved successfully! 🌱");

    });

}
