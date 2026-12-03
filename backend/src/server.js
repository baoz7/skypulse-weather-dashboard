import express from "express";
import cors from "cors";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pool, initDatabase } from "./db.js";
import {
  hashPassword,
  verifyPassword,
  signToken,
  requireAuth,
  optionalAuth,
} from "./auth.js";
import {
  searchCities,
  getWeatherByCoords,
  getRandomCityWeather,
} from "./weatherService.js";
import { ACTIVITY_PRESETS, evaluateActivity } from "./activityAdvisor.js";
import { renderApiDocsHtml } from "./apiDocs.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(cors());
app.use(express.json());

// Health check
app.get("/api/health", async (_req, res) => {
  try {
    const [u, p, c] = await Promise.all([
      pool.query("SELECT COUNT(*)::int AS count FROM users"),
      pool.query("SELECT COUNT(*)::int AS count FROM pinned_cities"),
      pool.query("SELECT COUNT(*)::int AS count FROM weather_cache"),
    ]);
    res.json({
      status: "ok",
      service: "SkyPulse Weather API",
      database: "PostgreSQL",
      timestamp: new Date().toISOString(),
      stats: {
        users: u.rows[0].count,
        pins: p.rows[0].count,
        cachedLocations: c.rows[0].count,
      },
    });
  } catch (err) {
    res.status(500).json({ status: "error", error: err.message });
  }
});

// City search (public)
app.get("/api/cities/search", async (req, res) => {
  try {
    const q = String(req.query.q || "");
    const results = await searchCities(q);
    res.json({ results });
  } catch (err) {
    res.status(502).json({ error: "Failed to search cities", detail: err.message });
  }
});

// Live weather by coordinates (public)
app.get("/api/weather", async (req, res) => {
  try {
    const lat = Number(req.query.lat ?? 21.0285);
    const lon = Number(req.query.lon ?? 105.8542);
    const name = req.query.name ? String(req.query.name) : "Hanoi";
    const country = req.query.country ? String(req.query.country) : "Vietnam";
    const timezone = req.query.timezone ? String(req.query.timezone) : "auto";
    const refresh = req.query.refresh === "true";

    if (Number.isNaN(lat) || Number.isNaN(lon)) {
      return res.status(400).json({ error: "Invalid latitude or longitude" });
    }

    const data = await getWeatherByCoords({ lat, lon, name, country, timezone, refresh });
    res.json(data);
  } catch (err) {
    res.status(502).json({ error: "Failed to fetch live weather", detail: err.message });
  }
});

// Random city live weather (public)
app.get("/api/weather/random", async (req, res) => {
  try {
    const exclude = req.query.exclude ? String(req.query.exclude) : "";
    const data = await getRandomCityWeather(exclude);
    res.json(data);
  } catch (err) {
    res.status(502).json({ error: "Failed to fetch random city weather", detail: err.message });
  }
});

// Activity presets (public)
app.get("/api/advisor/presets", (_req, res) => {
  res.json({ presets: ACTIVITY_PRESETS });
});

// Activity suitability evaluation (public; logs to PostgreSQL)
app.post("/api/advisor/evaluate", optionalAuth, async (req, res) => {
  try {
    const { activity, lat, lon, name, country, timezone } = req.body || {};
    if (!activity || !String(activity).trim()) {
      return res.status(400).json({ error: "Please enter or select an activity." });
    }

    const weatherData = await getWeatherByCoords({
      lat: Number(lat ?? 21.0285),
      lon: Number(lon ?? 105.8542),
      name: name || "Hanoi",
      country: country || "",
      timezone: timezone || "auto",
    });

    const evaluation = evaluateActivity(String(activity), weatherData);

    await pool.query(
      `INSERT INTO activity_logs (user_id, city_name, activity, verdict, score, best_window, summary)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        req.user?.id ?? null,
        weatherData.location.name,
        evaluation.activity,
        evaluation.verdict,
        evaluation.score,
        evaluation.bestWindow,
        evaluation.summary,
      ]
    );

    res.json({ evaluation, location: weatherData.location });
  } catch (err) {
    res.status(500).json({ error: "Failed to evaluate activity", detail: err.message });
  }
});

// Recent activity history (authenticated)
app.get("/api/advisor/history", requireAuth, async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, city_name, activity, verdict, score, best_window, summary, created_at
       FROM activity_logs
       WHERE user_id = $1
       ORDER BY id DESC
       LIMIT 15`,
      [req.user.id]
    );
    res.json({ history: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to load activity history", detail: err.message });
  }
});

// Auth: Register
app.post("/api/auth/register", async (req, res) => {
  try {
    const { username, email, password } = req.body || {};
    const cleanUser = String(username || "").trim();
    const cleanEmail = String(email || "").trim().toLowerCase();
    const rawPass = String(password || "");

    if (cleanUser.length < 3 || cleanUser.length > 24) {
      return res.status(400).json({ error: "Username must be 3–24 characters." });
    }
    if (!cleanEmail.includes("@") || cleanEmail.length < 5) {
      return res.status(400).json({ error: "Please enter a valid email address." });
    }
    if (rawPass.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters." });
    }

    const existing = await pool.query(
      "SELECT id FROM users WHERE lower(username) = lower($1) OR lower(email) = lower($2)",
      [cleanUser, cleanEmail]
    );
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: "Username or email is already registered." });
    }

    const { salt, hash } = hashPassword(rawPass);
    const { rows } = await pool.query(
      `INSERT INTO users (username, email, password_hash, salt)
       VALUES ($1, $2, $3, $4)
       RETURNING id, username, email, preferred_unit, wind_unit`,
      [cleanUser, cleanEmail, hash, salt]
    );

    const row = rows[0];
    const user = {
      id: row.id,
      username: row.username,
      email: row.email,
      preferredUnit: row.preferred_unit,
      windUnit: row.wind_unit,
    };
    const token = signToken({ sub: user.id, username: user.username });
    res.status(201).json({ user, token });
  } catch (err) {
    res.status(500).json({ error: "Registration failed", detail: err.message });
  }
});

// Auth: Login
app.post("/api/auth/login", async (req, res) => {
  try {
    const { identifier, password } = req.body || {};
    const cleanId = String(identifier || "").trim();
    const rawPass = String(password || "");

    if (!cleanId || !rawPass) {
      return res.status(400).json({ error: "Username/email and password are required." });
    }

    const { rows } = await pool.query(
      `SELECT id, username, email, password_hash, salt, preferred_unit, wind_unit
       FROM users
       WHERE lower(username) = lower($1) OR lower(email) = lower($2)`,
      [cleanId, cleanId]
    );
    const row = rows[0];

    if (!row || !verifyPassword(rawPass, row.salt, row.password_hash)) {
      return res.status(401).json({ error: "Invalid credentials." });
    }

    const user = {
      id: row.id,
      username: row.username,
      email: row.email,
      preferredUnit: row.preferred_unit,
      windUnit: row.wind_unit,
    };
    const token = signToken({ sub: user.id, username: user.username });
    res.json({ user, token });
  } catch (err) {
    res.status(500).json({ error: "Login failed", detail: err.message });
  }
});

// Auth: Current user
app.get("/api/auth/me", requireAuth, async (req, res) => {
  try {
    const { rows } = await pool.query(
      "SELECT id, username, email, preferred_unit, wind_unit, created_at FROM users WHERE id = $1",
      [req.user.id]
    );
    const row = rows[0];
    if (!row) return res.status(404).json({ error: "User not found." });
    res.json({
      user: {
        id: row.id,
        username: row.username,
        email: row.email,
        preferredUnit: row.preferred_unit,
        windUnit: row.wind_unit,
        createdAt: row.created_at,
      },
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to load user", detail: err.message });
  }
});

// Auth: Update unit preferences
app.patch("/api/auth/preferences", requireAuth, async (req, res) => {
  try {
    const { preferredUnit, windUnit } = req.body || {};
    const unit = preferredUnit === "F" ? "F" : "C";
    const wUnit = windUnit === "mph" ? "mph" : "kmh";

    await pool.query(
      "UPDATE users SET preferred_unit = $1, wind_unit = $2 WHERE id = $3",
      [unit, wUnit, req.user.id]
    );
    res.json({ preferredUnit: unit, windUnit: wUnit });
  } catch (err) {
    res.status(500).json({ error: "Failed to update preferences", detail: err.message });
  }
});

// Pinned cities: List
app.get("/api/pins", requireAuth, async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, city_name, country, latitude, longitude, timezone, note, created_at
       FROM pinned_cities
       WHERE user_id = $1
       ORDER BY id DESC`,
      [req.user.id]
    );
    res.json({ pins: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to load pinned cities", detail: err.message });
  }
});

// Pinned cities: Live weather for all pinned cities
app.get("/api/pins/weather", requireAuth, async (req, res) => {
  try {
    const { rows: pins } = await pool.query(
      `SELECT id, city_name, country, latitude, longitude, timezone, note, created_at
       FROM pinned_cities
       WHERE user_id = $1
       ORDER BY id DESC`,
      [req.user.id]
    );

    const results = await Promise.all(
      pins.map(async (pin) => {
        try {
          const w = await getWeatherByCoords({
            lat: pin.latitude,
            lon: pin.longitude,
            name: pin.city_name,
            country: pin.country,
            timezone: pin.timezone,
          });
          return {
            pin,
            current: w.current,
            today: w.daily[0] || null,
            advisories: w.advisories,
          };
        } catch {
          return { pin, current: null, today: null, advisories: [] };
        }
      })
    );

    res.json({ items: results });
  } catch (err) {
    res.status(500).json({ error: "Failed to load pinned cities weather", detail: err.message });
  }
});

// Pinned cities: Add
app.post("/api/pins", requireAuth, async (req, res) => {
  const { cityName, country, latitude, longitude, timezone, note } = req.body || {};
  if (!cityName || latitude === undefined || longitude === undefined) {
    return res.status(400).json({ error: "City name, latitude, and longitude are required." });
  }

  const lat = Number(Number(latitude).toFixed(4));
  const lon = Number(Number(longitude).toFixed(4));

  try {
    const { rows } = await pool.query(
      `INSERT INTO pinned_cities (user_id, city_name, country, latitude, longitude, timezone, note)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        req.user.id,
        String(cityName).trim(),
        String(country || "").trim(),
        lat,
        lon,
        String(timezone || "auto"),
        String(note || "").trim(),
      ]
    );
    res.status(201).json({ pin: rows[0] });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({ error: "This city is already in your pinned list." });
    }
    res.status(500).json({ error: "Failed to save pin", detail: err.message });
  }
});

// Pinned cities: Delete
app.delete("/api/pins/:id", requireAuth, async (req, res) => {
  try {
    const result = await pool.query(
      "DELETE FROM pinned_cities WHERE id = $1 AND user_id = $2",
      [Number(req.params.id), req.user.id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Pinned city not found." });
    }
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete pin", detail: err.message });
  }
});

// Interactive REST API Explorer
app.get("/api-docs", (_req, res) => {
  res.type("html").send(renderApiDocsHtml());
});

// Serve built frontend in production if dist/ exists
const distPath = path.resolve(__dirname, "../../frontend/dist");
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api/")) return next();
    res.sendFile(path.join(distPath, "index.html"));
  });
}

if (process.env.NODE_ENV !== "test") {
  initDatabase()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`SkyPulse Weather Dashboard (PostgreSQL) running at http://localhost:${PORT}`);
      });
    })
    .catch((err) => {
      console.error("Failed to initialize PostgreSQL database:", err.message);
      console.error("Check DATABASE_URL or PG* environment variables and ensure database exists.");
      process.exit(1);
    });
}

export default app;
