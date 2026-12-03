import React, { useEffect, useState, useCallback, useRef } from "react";
import {
  CloudSun,
  Search,
  Shuffle,
  RefreshCw,
  Pin,
  PinOff,
  Droplets,
  Wind,
  CloudRain,
  Sun,
  Eye,
  Gauge,
  Compass,
  Sparkles,
  LogIn,
  LogOut,
  User,
  Moon,
  AlertTriangle,
  CheckCircle2,
  Info,
  Clock,
  Trash2,
  Calendar,
} from "lucide-react";
import { api, getStoredToken, setStoredToken } from "./api.js";
import WeatherIcon from "./components/WeatherIcon.jsx";
import HourlyChart from "./components/HourlyChart.jsx";
import AuthModal from "./components/AuthModal.jsx";

const DEFAULT_CITY = {
  lat: 21.0285,
  lon: 105.8542,
  name: "Hanoi",
  country: "Vietnam",
  timezone: "Asia/Bangkok",
};

function formatDayName(dateStr, index) {
  if (index === 0) return "Today";
  if (index === 1) return "Tomorrow";
  const d = new Date(`${dateStr}T12:00:00`);
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

function getDaylightProgress(sunriseStr, sunsetStr, currentStr) {
  if (!sunriseStr || !sunsetStr || !currentStr) return 50;
  const sr = new Date(sunriseStr).getTime();
  const ss = new Date(sunsetStr).getTime();
  const cur = new Date(currentStr).getTime();
  if (cur <= sr) return 0;
  if (cur >= ss) return 100;
  return Math.round(((cur - sr) / Math.max(1, ss - sr)) * 100);
}

export default function App() {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState("");

  // Search
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const searchRef = useRef(null);

  // Preferences & theme
  const [theme, setTheme] = useState(() => localStorage.getItem("skypulse_theme") || "light");
  const [tempUnit, setTempUnit] = useState("C");
  const [windUnit, setWindUnit] = useState("kmh");

  // Auth & Pins
  const [user, setUser] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [pinnedItems, setPinnedItems] = useState([]);
  const [pinNotice, setPinNotice] = useState("");

  // Charts & Advisor
  const [chartTab, setChartTab] = useState("humidity-wind");
  const [presets, setPresets] = useState([]);
  const [activityInput, setActivityInput] = useState("Running / Jogging");
  const [advisorResult, setAdvisorResult] = useState(null);
  const [advisorLoading, setAdvisorLoading] = useState(false);
  const [advisorHistory, setAdvisorHistory] = useState([]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("skypulse_theme", theme);
  }, [theme]);

  const formatTemp = useCallback(
    (c) => {
      if (c === null || c === undefined) return "--";
      const val = tempUnit === "F" ? (c * 9) / 5 + 32 : c;
      return `${Math.round(val)}°`;
    },
    [tempUnit]
  );

  const formatWind = useCallback(
    (kmh) => {
      if (kmh === null || kmh === undefined) return "--";
      if (windUnit === "mph") return `${Math.round(kmh * 0.621371)} mph`;
      return `${Math.round(kmh)} km/h`;
    },
    [windUnit]
  );

  const loadPinsAndHistory = useCallback(async () => {
    if (!getStoredToken()) {
      setPinnedItems([]);
      setAdvisorHistory([]);
      return;
    }
    try {
      const [pinsData, histData] = await Promise.all([
        api.getPinsWeather(),
        api.getAdvisorHistory(),
      ]);
      setPinnedItems(pinsData.items || []);
      setAdvisorHistory(histData.history || []);
    } catch {
      // ignore if token expired
    }
  }, []);

  const fetchWeather = useCallback(async (city, refresh = false) => {
    setLoading(true);
    setError("");
    try {
      const data = await api.getWeather({ ...city, refresh });
      setWeather(data);
      setLastUpdated(new Date().toLocaleTimeString());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load: user session, presets, default city
  useEffect(() => {
    fetchWeather(DEFAULT_CITY);
    api
      .getPresets()
      .then((d) => setPresets(d.presets || []))
      .catch(() => {});

    if (getStoredToken()) {
      api
        .getMe()
        .then((d) => {
          setUser(d.user);
          setTempUnit(d.user.preferredUnit || "C");
          setWindUnit(d.user.windUnit || "kmh");
          loadPinsAndHistory();
        })
        .catch(() => {
          setStoredToken("");
        });
    }
  }, [fetchWeather, loadPinsAndHistory]);

  // Auto-refresh every 5 minutes
  useEffect(() => {
    if (!weather?.location) return;
    const timer = setInterval(() => {
      fetchWeather(
        {
          lat: weather.location.latitude,
          lon: weather.location.longitude,
          name: weather.location.name,
          country: weather.location.country,
          timezone: weather.location.timezone,
        },
        true
      );
    }, 5 * 60 * 1000);
    return () => clearInterval(timer);
  }, [weather?.location, fetchWeather]);

  // City search debounce
  useEffect(() => {
    const clean = query.trim();
    if (clean.length < 2) {
      setSearchResults([]);
      return;
    }
    const id = setTimeout(async () => {
      try {
        const data = await api.searchCities(clean);
        setSearchResults(data.results || []);
        setShowDropdown(true);
      } catch {
        setSearchResults([]);
      }
    }, 280);
    return () => clearTimeout(id);
  }, [query]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e) {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  async function handleRandomCity() {
    setLoading(true);
    setError("");
    try {
      const data = await api.getRandomWeather(weather?.location?.name || "");
      setWeather(data);
      setLastUpdated(new Date().toLocaleTimeString());
      setAdvisorResult(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleEvaluateActivity(customText) {
    const chosen = (customText ?? activityInput).trim();
    if (!chosen || !weather?.location) return;
    setActivityInput(chosen);
    setAdvisorLoading(true);
    try {
      const data = await api.evaluateActivity({
        activity: chosen,
        lat: weather.location.latitude,
        lon: weather.location.longitude,
        name: weather.location.name,
        country: weather.location.country,
        timezone: weather.location.timezone,
      });
      setAdvisorResult(data.evaluation);
      if (user) {
        loadPinsAndHistory();
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setAdvisorLoading(false);
    }
  }

  const currentPinned = weather?.location
    ? pinnedItems.find(
        (item) =>
          Math.abs(item.pin.latitude - weather.location.latitude) < 0.05 &&
          Math.abs(item.pin.longitude - weather.location.longitude) < 0.05
      )
    : null;

  async function handleTogglePin() {
    if (!weather?.location) return;
    if (!user) {
      setPinNotice("Sign in or create a free account to save pinned cities.");
      setShowAuthModal(true);
      return;
    }
    try {
      if (currentPinned) {
        await api.deletePin(currentPinned.pin.id);
      } else {
        await api.addPin({
          cityName: weather.location.name,
          country: weather.location.country,
          latitude: weather.location.latitude,
          longitude: weather.location.longitude,
          timezone: weather.location.timezone,
        });
      }
      await loadPinsAndHistory();
    } catch (err) {
      setPinNotice(err.message);
    }
  }

  async function handleUnitToggle() {
    const nextTemp = tempUnit === "C" ? "F" : "C";
    const nextWind = windUnit === "kmh" ? "mph" : "kmh";
    setTempUnit(nextTemp);
    setWindUnit(nextWind);
    if (user) {
      api.updatePreferences({ preferredUnit: nextTemp, windUnit: nextWind }).catch(() => {});
    }
  }

  function handleLogout() {
    setStoredToken("");
    setUser(null);
    setPinnedItems([]);
    setAdvisorHistory([]);
  }

  const cur = weather?.current;
  const today = weather?.daily?.[0];
  const dailyMin = weather?.daily ? Math.min(...weather.daily.map((d) => d.tempMin)) : 0;
  const dailyMax = weather?.daily ? Math.max(...weather.daily.map((d) => d.tempMax)) : 40;
  const dailySpan = Math.max(1, dailyMax - dailyMin);

  return (
    <div className="app-shell">
      {/* Top Navigation */}
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">
            <CloudSun size={21} />
          </div>
          <div>
            <h1>SkyPulse</h1>
            <div className="live-pill">
              <span className="live-dot" />
              Live · Open-Meteo {lastUpdated ? `· ${lastUpdated}` : ""}
            </div>
          </div>
        </div>

        <div className="search-wrap" ref={searchRef}>
          <div className="search-input-box">
            <Search size={16} color="var(--text-muted)" />
            <input
              type="text"
              placeholder="Search any city (e.g. Tokyo, London, Hanoi)..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => searchResults.length > 0 && setShowDropdown(true)}
            />
          </div>
          {showDropdown && searchResults.length > 0 && (
            <div className="search-dropdown">
              {searchResults.map((city) => (
                <button
                  key={city.id}
                  className="search-item"
                  onClick={() => {
                    setShowDropdown(false);
                    setQuery("");
                    setAdvisorResult(null);
                    fetchWeather({
                      lat: city.latitude,
                      lon: city.longitude,
                      name: city.name,
                      country: city.country,
                      timezone: city.timezone,
                    });
                  }}
                >
                  <span>
                    <strong>{city.name}</strong>
                    {city.admin1 ? `, ${city.admin1}` : ""}
                  </span>
                  <span className="muted-text">{city.country}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="topbar-actions">
          <button className="btn btn-soft" onClick={handleRandomCity} title="Check a random city around the world">
            <Shuffle size={15} />
            Random City
          </button>
          <button
            className="btn"
            onClick={() =>
              weather?.location &&
              fetchWeather(
                {
                  lat: weather.location.latitude,
                  lon: weather.location.longitude,
                  name: weather.location.name,
                  country: weather.location.country,
                  timezone: weather.location.timezone,
                },
                true
              )
            }
            title="Force refresh live weather"
          >
            <RefreshCw size={15} />
          </button>
          <button className="btn" onClick={handleUnitToggle} title="Switch °C/km/h and °F/mph">
            °{tempUnit} / {windUnit === "mph" ? "mph" : "km/h"}
          </button>
          <button
            className="btn"
            onClick={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
            title="Toggle light/dark mode"
          >
            {theme === "light" ? <Moon size={15} /> : <Sun size={15} />}
          </button>
          {user ? (
            <button className="btn" onClick={handleLogout} title="Sign out">
              <User size={15} />
              {user.username}
              <LogOut size={14} />
            </button>
          ) : (
            <button className="btn btn-primary" onClick={() => setShowAuthModal(true)}>
              <LogIn size={15} />
              Sign In
            </button>
          )}
        </div>
      </header>

      {error && (
        <div className="advisory-item danger" style={{ marginBottom: 16 }}>
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      {pinNotice && (
        <div className="advisory-item info" style={{ marginBottom: 16, justifyContent: "space-between" }}>
          <span>{pinNotice}</span>
          <button
            onClick={() => setPinNotice("")}
            style={{ background: "none", border: "none", cursor: "pointer", color: "inherit", fontWeight: 700 }}
          >
            Dismiss
          </button>
        </div>
      )}

      {loading && !weather ? (
        <div className="card" style={{ textAlign: "center", padding: 48 }}>
          Loading live weather data...
        </div>
      ) : (
        weather && (
          <div className="dashboard-grid">
            {/* Left Column: Current Weather, Metrics, Hourly & 7-Day */}
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              {/* Hero Current Weather */}
              <section className={`card hero-card ${cur.isDay ? "" : "night"}`}>
                <div className="hero-top">
                  <div>
                    <h2 className="hero-city">
                      {weather.location.name}
                      {weather.location.country ? `, ${weather.location.country}` : ""}
                    </h2>
                    <p className="hero-sub">
                      Local time: {cur.time.replace("T", " ")} ({weather.location.timezoneAbbreviation || "Local"})
                    </p>
                  </div>
                  <button className="btn hero-btn" onClick={handleTogglePin}>
                    {currentPinned ? <PinOff size={15} /> : <Pin size={15} />}
                    {currentPinned ? "Pinned" : "Pin City"}
                  </button>
                </div>

                <div className="hero-main">
                  <div className="hero-temp-wrap">
                    <WeatherIcon icon={cur.icon} size={58} />
                    <div>
                      <div className="hero-temp">{formatTemp(cur.temp)}</div>
                      <div className="hero-condition">{cur.condition}</div>
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div className="hero-feels">Feels like {formatTemp(cur.feelsLike)}</div>
                    {today && (
                      <div className="hero-feels">
                        High {formatTemp(today.tempMax)} · Low {formatTemp(today.tempMin)}
                      </div>
                    )}
                    <div className="hero-feels">Cloud cover {cur.cloudCover}%</div>
                  </div>
                </div>

                {today && (
                  <div className="daylight-bar">
                    <span>Sunrise {today.sunrise.slice(11, 16)}</span>
                    <div className="daylight-track">
                      <div
                        className="daylight-fill"
                        style={{ width: `${getDaylightProgress(today.sunrise, today.sunset, cur.time)}%` }}
                      />
                    </div>
                    <span>Sunset {today.sunset.slice(11, 16)}</span>
                  </div>
                )}
              </section>

              {/* Advisories + 6 Key Metrics */}
              <section className="card">
                <div className="card-title">
                  <span className="card-title-left">
                    <Gauge size={18} color="var(--accent)" />
                    Atmospheric Conditions & Advisories
                  </span>
                  <span className="muted-text" style={{ fontSize: "0.78rem" }}>
                    {weather.meta.cached ? "Cached (5m TTL)" : "Fresh Live Pull"}
                  </span>
                </div>

                <div className="advisory-list" style={{ marginTop: 0 }}>
                  {weather.advisories.map((adv) => (
                    <div key={adv.id} className={`advisory-item ${adv.level}`}>
                      {adv.level === "ok" ? (
                        <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                      ) : adv.level === "info" ? (
                        <Info size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                      ) : (
                        <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                      )}
                      <div>
                        <strong>{adv.title}: </strong>
                        <span>{adv.message}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="metrics-grid">
                  <div className="metric-box">
                    <div className="metric-label">
                      <Droplets size={14} /> Humidity
                    </div>
                    <div className="metric-value">{cur.humidity}%</div>
                    <div className="metric-sub">
                      Dew point {cur.dewPoint !== null ? formatTemp(cur.dewPoint) : "--"}
                    </div>
                  </div>

                  <div className="metric-box">
                    <div className="metric-label">
                      <Wind size={14} /> Wind & Gusts
                    </div>
                    <div className="metric-value">{formatWind(cur.windSpeed)}</div>
                    <div className="metric-sub">
                      <Compass size={12} style={{ verticalAlign: "middle" }} /> {cur.windCompass} · Gusts{" "}
                      {formatWind(cur.windGusts)}
                    </div>
                  </div>

                  <div className="metric-box">
                    <div className="metric-label">
                      <CloudRain size={14} /> Rain Chance
                    </div>
                    <div className="metric-value">{weather.hourly[0]?.precipitationProb ?? 0}%</div>
                    <div className="metric-sub">Now: {cur.precipitation} mm</div>
                  </div>

                  <div className="metric-box">
                    <div className="metric-label">
                      <Sun size={14} /> UV Index
                    </div>
                    <div className="metric-value">{Number(cur.uvIndex).toFixed(1)}</div>
                    <div className="metric-sub">
                      {cur.uvIndex >= 8 ? "Very High" : cur.uvIndex >= 6 ? "High" : cur.uvIndex >= 3 ? "Moderate" : "Low"}
                    </div>
                  </div>

                  <div className="metric-box">
                    <div className="metric-label">
                      <Eye size={14} /> Air Quality
                    </div>
                    <div className="metric-value">
                      {weather.airQuality ? `${weather.airQuality.usAqi} AQI` : "N/A"}
                    </div>
                    <div className="metric-sub">
                      {weather.airQuality
                        ? `${weather.airQuality.category.label} · PM2.5 ${weather.airQuality.pm25}`
                        : "Unavailable"}
                    </div>
                  </div>

                  <div className="metric-box">
                    <div className="metric-label">
                      <Gauge size={14} /> Pressure & Vis
                    </div>
                    <div className="metric-value">{cur.pressure} hPa</div>
                    <div className="metric-sub">Visibility {cur.visibilityKm} km</div>
                  </div>
                </div>
              </section>

              {/* Hourly Humidity / Wind & Temperature Chart */}
              <section className="card">
                <div className="card-title">
                  <span className="card-title-left">
                    <Wind size={18} color="var(--accent)" />
                    24-Hour Forecast (Humidity, Wind & Temp)
                  </span>
                  <div className="tab-group">
                    <button
                      className={`tab-btn ${chartTab === "humidity-wind" ? "active" : ""}`}
                      onClick={() => setChartTab("humidity-wind")}
                    >
                      Humidity & Wind
                    </button>
                    <button
                      className={`tab-btn ${chartTab === "temp-rain" ? "active" : ""}`}
                      onClick={() => setChartTab("temp-rain")}
                    >
                      Temp & Rain
                    </button>
                  </div>
                </div>

                <HourlyChart
                  hourly={weather.hourly}
                  mode={chartTab}
                  tempUnit={tempUnit}
                  windUnit={windUnit}
                  formatTemp={formatTemp}
                  formatWind={formatWind}
                />

                <div className="hourly-strip" style={{ marginTop: 14 }}>
                  {weather.hourly.slice(0, 16).map((h) => (
                    <div key={h.time} className="hour-pill">
                      <div className="muted-text">{h.hourLabel}</div>
                      <div style={{ margin: "6px 0" }}>
                        <WeatherIcon icon={h.icon} size={20} />
                      </div>
                      <strong>{formatTemp(h.temp)}</strong>
                      <div style={{ color: "#0284c7", fontWeight: 600 }}>{h.humidity}% RH</div>
                      <div className="muted-text">
                        {formatWind(h.windSpeed)} {h.windCompass}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* 7-Day Forecast */}
              <section className="card">
                <div className="card-title">
                  <span className="card-title-left">
                    <Calendar size={18} color="var(--accent)" />
                    7-Day Forecast
                  </span>
                </div>

                <div className="daily-list">
                  {weather.daily.map((d, idx) => {
                    const leftPct = ((d.tempMin - dailyMin) / dailySpan) * 100;
                    const widthPct = Math.max(8, ((d.tempMax - d.tempMin) / dailySpan) * 100);
                    return (
                      <div key={d.date} className="daily-row">
                        <strong>{formatDayName(d.date, idx)}</strong>
                        <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <WeatherIcon icon={d.icon} size={18} />
                          <span>{d.condition}</span>
                        </span>
                        <span style={{ color: "#0284c7", fontWeight: 600 }}>
                          {d.avgHumidity}% RH
                        </span>
                        <span className="muted-text daily-hide-sm">
                          {formatWind(d.windMax)}
                        </span>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <span className="muted-text">{formatTemp(d.tempMin)}</span>
                          <div className="temp-bar-track" style={{ flex: 1 }}>
                            <div
                              className="temp-bar-fill"
                              style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                            />
                          </div>
                          <strong>{formatTemp(d.tempMax)}</strong>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* Right Column: Activity Advisor & Pinned Cities */}
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              {/* Activity Advisor */}
              <section className="card">
                <div className="card-title">
                  <span className="card-title-left">
                    <Sparkles size={18} color="var(--accent)" />
                    What do you want to do today?
                  </span>
                </div>
                <p className="muted-text" style={{ marginTop: 0, marginBottom: 10 }}>
                  Pick an activity or type your own plan. SkyPulse checks live temperature, rain, wind, humidity, and air quality to tell you if today is a good day for it.
                </p>

                <div className="chip-row">
                  {presets.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className={`chip ${activityInput.toLowerCase() === p.label.toLowerCase() ? "active" : ""}`}
                      onClick={() => handleEvaluateActivity(p.label)}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                <form
                  className="advisor-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleEvaluateActivity();
                  }}
                >
                  <input
                    type="text"
                    placeholder="Or type any plan (e.g. play football, wash car, fly drone)..."
                    value={activityInput}
                    onChange={(e) => setActivityInput(e.target.value)}
                  />
                  <button className="btn btn-primary" type="submit" disabled={advisorLoading}>
                    {advisorLoading ? "Checking..." : "Check Day"}
                  </button>
                </form>

                {advisorResult && (
                  <div className="verdict-box">
                    <div className="verdict-header">
                      <div>
                        <div style={{ fontWeight: 700, fontSize: "0.98rem" }}>{advisorResult.activity}</div>
                        <div className="muted-text" style={{ fontSize: "0.8rem" }}>
                          Suitability Score: <strong>{advisorResult.score}/100</strong>
                        </div>
                      </div>
                      <span
                        className={`verdict-badge ${
                          advisorResult.verdict === "Great Day"
                            ? "good"
                            : advisorResult.verdict === "Okay with Caution"
                            ? "caution"
                            : "bad"
                        }`}
                      >
                        {advisorResult.verdict}
                      </span>
                    </div>

                    <p style={{ fontSize: "0.86rem", margin: "10px 0" }}>{advisorResult.summary}</p>

                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        fontSize: "0.82rem",
                        fontWeight: 600,
                        color: "var(--accent-strong)",
                        marginBottom: 8,
                      }}
                    >
                      <Clock size={14} />
                      Best time window today: {advisorResult.bestWindow}
                    </div>

                    <div className="factor-grid">
                      {advisorResult.factors.map((f) => (
                        <div key={f.label} className="factor-item">
                          <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700 }}>
                            <span>{f.label}</span>
                            <span
                              style={{
                                color:
                                  f.status === "good"
                                    ? "var(--good)"
                                    : f.status === "caution"
                                    ? "var(--warn)"
                                    : "var(--bad)",
                              }}
                            >
                              {f.value}
                            </span>
                          </div>
                          <div className="muted-text" style={{ fontSize: "0.75rem", marginTop: 2 }}>
                            {f.note}
                          </div>
                        </div>
                      ))}
                    </div>

                    <ul style={{ margin: "10px 0 0", paddingLeft: 18, fontSize: "0.82rem", color: "var(--text-muted)" }}>
                      {advisorResult.tips.map((tip, i) => (
                        <li key={i}>{tip}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>

              {/* Pinned Cities Watchlist */}
              <section className="card">
                <div className="card-title">
                  <span className="card-title-left">
                    <Pin size={18} color="var(--accent)" />
                    Pinned Weather Watchlist
                  </span>
                  {user && (
                    <span className="muted-text" style={{ fontSize: "0.8rem" }}>
                      {pinnedItems.length} saved
                    </span>
                  )}
                </div>

                {!user ? (
                  <div
                    style={{
                      padding: 16,
                      borderRadius: 12,
                      background: "var(--bg-muted)",
                      border: "1px dashed var(--border)",
                    }}
                  >
                    <p style={{ margin: "0 0 10px", fontSize: "0.88rem" }}>
                      No login is required to browse live weather, humidity/wind forecasts, or the Activity Advisor.
                      Create a free account to unlock:
                    </p>
                    <ul style={{ margin: "0 0 14px", paddingLeft: 18, fontSize: "0.84rem", color: "var(--text-muted)" }}>
                      <li>Pin multiple cities to watch live side-by-side</li>
                      <li>Save your preferred temperature & wind units</li>
                      <li>Keep a log of your recent activity checks</li>
                    </ul>
                    <button className="btn btn-primary" onClick={() => setShowAuthModal(true)}>
                      <LogIn size={15} />
                      Sign In or Create Account
                    </button>
                  </div>
                ) : pinnedItems.length === 0 ? (
                  <p className="muted-text" style={{ margin: 0 }}>
                    You haven&apos;t pinned any cities yet. Click <strong>Pin City</strong> on the main weather card to add {weather.location.name} or search for another city.
                  </p>
                ) : (
                  <div className="pin-grid">
                    {pinnedItems.map(({ pin, current }) => (
                      <div
                        key={pin.id}
                        className="pin-card"
                        onClick={() =>
                          fetchWeather({
                            lat: pin.latitude,
                            lon: pin.longitude,
                            name: pin.city_name,
                            country: pin.country,
                            timezone: pin.timezone,
                          })
                        }
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                          <div>
                            <strong>{pin.city_name}</strong>
                            <div className="muted-text" style={{ fontSize: "0.76rem" }}>
                              {pin.country}
                            </div>
                          </div>
                          <button
                            className="btn"
                            style={{ padding: 5 }}
                            title="Remove pin"
                            onClick={async (e) => {
                              e.stopPropagation();
                              await api.deletePin(pin.id);
                              loadPinsAndHistory();
                            }}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                        {current ? (
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              marginTop: 10,
                            }}
                          >
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <WeatherIcon icon={current.icon} size={22} />
                              <span style={{ fontSize: "1.25rem", fontWeight: 800 }}>
                                {formatTemp(current.temp)}
                              </span>
                            </div>
                            <div className="muted-text" style={{ fontSize: "0.76rem", textAlign: "right" }}>
                              <div>{current.humidity}% RH</div>
                              <div>{formatWind(current.windSpeed)}</div>
                            </div>
                          </div>
                        ) : (
                          <div className="muted-text" style={{ marginTop: 8 }}>
                            Loading...
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Recent Activity History (when logged in) */}
              {user && advisorHistory.length > 0 && (
                <section className="card">
                  <div className="card-title">
                    <span className="card-title-left">
                      <Clock size={18} color="var(--accent)" />
                      Recent Activity Checks
                    </span>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {advisorHistory.slice(0, 5).map((item) => (
                      <div
                        key={item.id}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          padding: "8px 10px",
                          borderRadius: 10,
                          background: "var(--bg-muted)",
                          fontSize: "0.82rem",
                        }}
                      >
                        <div>
                          <strong>{item.activity}</strong>
                          <div className="muted-text" style={{ fontSize: "0.75rem" }}>
                            {item.city_name} · {item.best_window}
                          </div>
                        </div>
                        <span
                          className={`verdict-badge ${
                            item.verdict === "Great Day"
                              ? "good"
                              : item.verdict === "Okay with Caution"
                              ? "caution"
                              : "bad"
                          }`}
                        >
                          {item.score}/100
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </div>
        )
      )}

      {showAuthModal && (
        <AuthModal
          onClose={() => setShowAuthModal(false)}
          onAuthSuccess={(u) => {
            setUser(u);
            setTempUnit(u.preferredUnit || "C");
            setWindUnit(u.windUnit || "kmh");
            setPinNotice("");
            loadPinsAndHistory();
          }}
        />
      )}
    </div>
  );
}
