-- SkyPulse Weather Dashboard — PostgreSQL Schema

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(24) NOT NULL UNIQUE,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  preferred_unit VARCHAR(2) NOT NULL DEFAULT 'C',
  wind_unit VARCHAR(5) NOT NULL DEFAULT 'kmh',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pinned_cities (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  city_name VARCHAR(120) NOT NULL,
  country VARCHAR(120) NOT NULL DEFAULT '',
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  timezone VARCHAR(80) NOT NULL DEFAULT 'auto',
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, latitude, longitude)
);

CREATE TABLE IF NOT EXISTS activity_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  city_name VARCHAR(120) NOT NULL,
  activity VARCHAR(200) NOT NULL,
  verdict VARCHAR(40) NOT NULL,
  score INTEGER NOT NULL,
  best_window VARCHAR(80) NOT NULL DEFAULT '',
  summary TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS weather_cache (
  cache_key VARCHAR(64) PRIMARY KEY,
  payload_json JSONB NOT NULL,
  fetched_at BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_pins_user ON pinned_cities(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_user ON activity_logs(user_id);
