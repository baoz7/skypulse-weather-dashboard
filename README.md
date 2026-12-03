# SkyPulse — Live Weather Dashboard & Activity Advisor

SkyPulse is a full-stack weather dashboard web application built as a student project. It pulls live meteorological and air-quality data from the Open-Meteo API, displays hourly humidity and wind forecasts alongside temperature and 7-day outlooks, lets users explore random cities around the world, and includes an Activity Advisor that evaluates whether today is a good day for whatever plan you have in mind.

You can use the entire dashboard immediately as a guest without logging in. Creating a free account is optional and unlocks personal features backed by **PostgreSQL**—such as pinning cities to a live watchlist, saving your preferred temperature/wind units, and keeping a history of your activity checks.

---

## Key Features

- **Live Updating Weather Data (No API Key Needed):** Fetches current conditions, 24-hour forecasts, 7-day outlooks, sunrise/sunset times, UV index, visibility, pressure, and US Air Quality Index (AQI, PM2.5, PM10) from Open-Meteo. Automatically refreshes every 5 minutes, with a manual refresh button and a 5-minute PostgreSQL `JSONB` cache on the backend.
- **Humidity & Wind Forecast Charts:** Dedicated interactive 24-hour SVG chart comparing relative humidity (%) and wind speed/gusts alongside a temperature & rain-probability view, plus a scrollable hourly strip and 7-day summary.
- **Activity Advisor ("What do you want to do today?"):** Choose a preset (Running, Cycling, Picnic, Photography, Dry Laundry, Hiking, Motorbike Commute, Stargazing, Beach/Swim, Gardening) or type your own activity. The backend scores current and upcoming hourly conditions (0–100), gives a clear verdict (*Great Day*, *Okay with Caution*, or *Not Recommended*), finds the best 2-hour time window today, and lists practical tips.
- **Random City Explorer:** Click **Random City** to jump to a random city across the globe and inspect its live weather.
- **Optional User Accounts & Pinned Watchlist:** Register or sign in with `scrypt` password hashing and signed JWT tokens. Logged-in users can pin multiple cities to monitor them side-by-side in one watchlist, save `°C / km/h` or `°F / mph` preferences, and view recent activity checks.
- **Smart Weather Advisories & Light/Dark Mode:** Automatic alerts for high UV, strong wind gusts, heavy rain risk, high humidity, or elevated AQI, plus a light/dark theme toggle.

---

## Tech Stack

- **Frontend:** React 18, Vite 5, Lucide Icons, custom CSS with light/dark themes and responsive SVG charts.
- **Backend:** Node.js 24, Express 4, `pg` (`node-postgres`) connection pool, `node:crypto` for `scrypt` password hashing and HS256 JWT authentication.
- **Database:** PostgreSQL (`users`, `pinned_cities`, `activity_logs`, `weather_cache`).
- **External APIs:** Open-Meteo Forecast API, Open-Meteo Air Quality API, Open-Meteo Geocoding API.

---

## Project Structure

```text
weather-dashboard/
├── backend/
│   ├── src/
│   │   ├── schema.sql         # PostgreSQL DDL (tables, foreign keys, indexes)
│   │   ├── db.js              # pg.Pool connection & initDatabase()
│   │   ├── auth.js            # scrypt password hashing & JWT middleware
│   │   ├── weatherService.js  # Open-Meteo integration, JSONB cache & advisories
│   │   ├── activityAdvisor.js # Activity suitability scoring & best-window finder
│   │   └── server.js          # Express API routes & static frontend serving
│   ├── tests/
│   │   └── api.test.js        # Unit tests using node:test
│   ├── .env.example           # Example DATABASE_URL & PORT configuration
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.jsx            # Main dashboard layout & state
│   │   ├── api.js             # Frontend API client
│   │   ├── index.css          # Theme variables & responsive styles
│   │   └── components/
│   │       ├── HourlyChart.jsx
│   │       ├── WeatherIcon.jsx
│   │       └── AuthModal.jsx
│   ├── index.html
│   └── package.json
├── docs/
│   ├── FEATURE_AND_CODE_GUIDE.txt
│   ├── SkyPulse_Feature_and_Code_Guide.pdf
│   └── SkyPulse_Project_Report.pdf
├── package.json
└── README.md
```

---

## How to Run Locally

### Prerequisites
- **Node.js 22+** (tested on Node.js 24.11.1)
- **PostgreSQL** running locally (default port `5432`)
- Internet connection (to fetch live weather from Open-Meteo)

### 1. Create the PostgreSQL database
Using `createdb`, `psql`, or pgAdmin, create a database named `skypulse`:
```bash
createdb -U postgres skypulse
```

### 2. Configure environment variables
Copy `backend/.env.example` to `backend/.env` (or export `DATABASE_URL` in your terminal):
```bash
export DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/skypulse"
```

### 3. Install dependencies, build, and start
```bash
npm run install:all
npm run build
npm start
```
The server automatically runs `backend/src/schema.sql` on startup. Open **http://localhost:3000** in your browser.

### Development Mode (optional)
```bash
# Terminal 1 (Backend on port 3000)
npm run dev:backend

# Terminal 2 (Frontend on port 5173 with /api proxy)
npm run dev:frontend
```

### Run Backend Tests
```bash
npm run test:backend
```
