# AgroAssist - Full Stack Agriculture App

Farmer ke liye smart agriculture assistant with AI crop disease detection, market prices, buyer connections, and logistics.

## Tech Stack

- **Frontend:** HTML, CSS, JavaScript (vanilla)
- **Backend:** Python Flask
- **Database:** SQLite (file-based, zero setup)
- **Auth:** JWT tokens + bcrypt password hashing
- **External API:** Kindwise Crop Health API (for Crop AI)

## Setup & Run

### 1. Install Python (3.10+)

Download from https://www.python.org/downloads/

### 2. Install dependencies

```powershell
cd hcthon/backend
python -m pip install -r requirements.txt
```

### 3. Setup environment

```powershell
copy .env.example .env
```

Edit `backend/.env` and add your Kindwise API key (optional, only for Crop AI feature).

### 4. Run the server

```powershell
python app.py
```

Server starts at http://127.0.0.1:5000

## API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/signup` | Register new user |
| POST | `/api/login` | Login (returns JWT token) |

### Profile (requires auth)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/profile` | Get user profile |
| PUT | `/api/profile` | Update profile |

### Market & Buyers (public)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/market-prices` | All crop prices |
| GET | `/api/buyers?search=` | Search buyers |
| GET | `/api/forecast?crop=Tomato` | Price forecast |
| GET | `/api/forecast/crops` | Available crops |

### Logistics (requires auth for booking)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/transport` | Available vehicles |
| POST | `/api/transport/book` | Book transport |
| GET | `/api/bookings` | My bookings |

### Soil (requires auth)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/soil` | Get soil data |
| POST | `/api/soil` | Save soil reading |

### Other
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/crop-analysis` | Upload crop image for AI analysis |
| GET | `/api/weather` | Weather data |
| GET | `/api/health` | API health check |

## Database

SQLite database auto-creates at `backend/agroassist.db` on first run with sample data for market prices, buyers, transport options, and price forecasts.
