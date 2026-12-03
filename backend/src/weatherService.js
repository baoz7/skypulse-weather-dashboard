import { pool } from "./db.js";

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

export const CURATED_CITIES = [
  { name: "Hanoi", country: "Vietnam", latitude: 21.0285, longitude: 105.8542, timezone: "Asia/Bangkok" },
  { name: "Ho Chi Minh City", country: "Vietnam", latitude: 10.8231, longitude: 106.6297, timezone: "Asia/Ho_Chi_Minh" },
  { name: "Da Nang", country: "Vietnam", latitude: 16.0544, longitude: 108.2022, timezone: "Asia/Bangkok" },
  { name: "Tokyo", country: "Japan", latitude: 35.6762, longitude: 139.6503, timezone: "Asia/Tokyo" },
  { name: "Seoul", country: "South Korea", latitude: 37.5665, longitude: 126.978, timezone: "Asia/Seoul" },
  { name: "Singapore", country: "Singapore", latitude: 1.3521, longitude: 103.8198, timezone: "Asia/Singapore" },
  { name: "Bangkok", country: "Thailand", latitude: 13.7563, longitude: 100.5018, timezone: "Asia/Bangkok" },
  { name: "Taipei", country: "Taiwan", latitude: 25.033, longitude: 121.5654, timezone: "Asia/Taipei" },
  { name: "London", country: "United Kingdom", latitude: 51.5072, longitude: -0.1276, timezone: "Europe/London" },
  { name: "Paris", country: "France", latitude: 48.8566, longitude: 2.3522, timezone: "Europe/Paris" },
  { name: "Berlin", country: "Germany", latitude: 52.52, longitude: 13.405, timezone: "Europe/Berlin" },
  { name: "Zurich", country: "Switzerland", latitude: 47.3769, longitude: 8.5417, timezone: "Europe/Zurich" },
  { name: "Reykjavik", country: "Iceland", latitude: 64.1466, longitude: -21.9426, timezone: "Atlantic/Reykjavik" },
  { name: "Lisbon", country: "Portugal", latitude: 38.7223, longitude: -9.1393, timezone: "Europe/Lisbon" },
  { name: "Rome", country: "Italy", latitude: 41.9028, longitude: 12.4964, timezone: "Europe/Rome" },
  { name: "Athens", country: "Greece", latitude: 37.9838, longitude: 23.7275, timezone: "Europe/Athens" },
  { name: "New York", country: "United States", latitude: 40.7128, longitude: -74.006, timezone: "America/New_York" },
  { name: "San Francisco", country: "United States", latitude: 37.7749, longitude: -122.4194, timezone: "America/Los_Angeles" },
  { name: "Chicago", country: "United States", latitude: 41.8781, longitude: -87.6298, timezone: "America/Chicago" },
  { name: "Toronto", country: "Canada", latitude: 43.6532, longitude: -79.3832, timezone: "America/Toronto" },
  { name: "Vancouver", country: "Canada", latitude: 49.2827, longitude: -123.1207, timezone: "America/Vancouver" },
  { name: "Mexico City", country: "Mexico", latitude: 19.4326, longitude: -99.1332, timezone: "America/Mexico_City" },
  { name: "Rio de Janeiro", country: "Brazil", latitude: -22.9068, longitude: -43.1729, timezone: "America/Sao_Paulo" },
  { name: "Buenos Aires", country: "Argentina", latitude: -34.6037, longitude: -58.3816, timezone: "America/Argentina/Buenos_Aires" },
  { name: "Cairo", country: "Egypt", latitude: 30.0444, longitude: 31.2357, timezone: "Africa/Cairo" },
  { name: "Cape Town", country: "South Africa", latitude: -33.9249, longitude: 18.4241, timezone: "Africa/Johannesburg" },
  { name: "Nairobi", country: "Kenya", latitude: -1.2921, longitude: 36.8219, timezone: "Africa/Nairobi" },
  { name: "Dubai", country: "United Arab Emirates", latitude: 25.2048, longitude: 55.2708, timezone: "Asia/Dubai" },
  { name: "Mumbai", country: "India", latitude: 19.076, longitude: 72.8777, timezone: "Asia/Kolkata" },
  { name: "Sydney", country: "Australia", latitude: -33.8688, longitude: 151.2093, timezone: "Australia/Sydney" },
  { name: "Melbourne", country: "Australia", latitude: -37.8136, longitude: 144.9631, timezone: "Australia/Melbourne" },
  { name: "Auckland", country: "New Zealand", latitude: -36.8485, longitude: 174.7633, timezone: "Pacific/Auckland" },
  { name: "Oslo", country: "Norway", latitude: 59.9139, longitude: 10.7522, timezone: "Europe/Oslo" },
  { name: "Stockholm", country: "Sweden", latitude: 59.3293, longitude: 18.0686, timezone: "Europe/Stockholm" },
  { name: "Prague", country: "Czechia", latitude: 50.0755, longitude: 14.4378, timezone: "Europe/Prague" },
  { name: "Marrakesh", country: "Morocco", latitude: 31.6295, longitude: -7.9811, timezone: "Africa/Casablanca" },
];

export function degToCompass(deg) {
  if (deg === null || deg === undefined || Number.isNaN(deg)) return "N";
  const dirs = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
  const idx = Math.round(((deg % 360) / 22.5)) % 16;
  return dirs[idx];
}

export function getWeatherMeta(code, isDay = 1) {
  const day = Boolean(isDay);
  const map = {
    0: { label: "Clear Sky", icon: day ? "sun" : "moon", severity: "clear" },
    1: { label: "Mainly Clear", icon: day ? "cloud-sun" : "cloud-moon", severity: "clear" },
    2: { label: "Partly Cloudy", icon: day ? "cloud-sun" : "cloud-moon", severity: "cloudy" },
    3: { label: "Overcast", icon: "cloud", severity: "cloudy" },
    45: { label: "Fog", icon: "fog", severity: "fog" },
    48: { label: "Depositing Rime Fog", icon: "fog", severity: "fog" },
    51: { label: "Light Drizzle", icon: "drizzle", severity: "rain" },
    53: { label: "Moderate Drizzle", icon: "drizzle", severity: "rain" },
    55: { label: "Dense Drizzle", icon: "drizzle", severity: "rain" },
    56: { label: "Freezing Drizzle", icon: "drizzle", severity: "rain" },
    57: { label: "Dense Freezing Drizzle", icon: "drizzle", severity: "rain" },
    61: { label: "Slight Rain", icon: "rain", severity: "rain" },
    63: { label: "Moderate Rain", icon: "rain", severity: "rain" },
    65: { label: "Heavy Rain", icon: "rain-heavy", severity: "storm" },
    66: { label: "Light Freezing Rain", icon: "rain", severity: "rain" },
    67: { label: "Heavy Freezing Rain", icon: "rain-heavy", severity: "storm" },
    71: { label: "Slight Snowfall", icon: "snow", severity: "snow" },
    73: { label: "Moderate Snowfall", icon: "snow", severity: "snow" },
    75: { label: "Heavy Snowfall", icon: "snow", severity: "snow" },
    77: { label: "Snow Grains", icon: "snow", severity: "snow" },
    80: { label: "Slight Rain Showers", icon: "rain", severity: "rain" },
    81: { label: "Moderate Rain Showers", icon: "rain", severity: "rain" },
    82: { label: "Violent Rain Showers", icon: "rain-heavy", severity: "storm" },
    85: { label: "Slight Snow Showers", icon: "snow", severity: "snow" },
    86: { label: "Heavy Snow Showers", icon: "snow", severity: "snow" },
    95: { label: "Thunderstorm", icon: "thunder", severity: "storm" },
    96: { label: "Thunderstorm with Hail", icon: "thunder", severity: "storm" },
    99: { label: "Severe Thunderstorm", icon: "thunder", severity: "storm" },
  };
  return map[code] || { label: "Variable Conditions", icon: "cloud", severity: "cloudy" };
}

export function getAqiCategory(aqi) {
  if (aqi === null || aqi === undefined) return { label: "Unavailable", level: "unknown" };
  if (aqi <= 50) return { label: "Good", level: "good" };
  if (aqi <= 100) return { label: "Moderate", level: "moderate" };
  if (aqi <= 150) return { label: "Sensitive Groups", level: "sensitive" };
  if (aqi <= 200) return { label: "Unhealthy", level: "unhealthy" };
  if (aqi <= 300) return { label: "Very Unhealthy", level: "very-unhealthy" };
  return { label: "Hazardous", level: "hazardous" };
}

function buildAdvisories(current, hourly24, airQuality) {
  const alerts = [];
  const maxRainProb = Math.max(...hourly24.slice(0, 12).map((h) => h.precipitationProb ?? 0), 0);
  const maxGusts = Math.max(...hourly24.slice(0, 12).map((h) => h.windGusts ?? 0), current.windGusts ?? 0);
  const maxUv = Math.max(...hourly24.slice(0, 12).map((h) => h.uvIndex ?? 0), 0);

  if ([95, 96, 99].includes(current.weatherCode)) {
    alerts.push({
      id: "storm",
      level: "danger",
      title: "Thunderstorm Activity",
      message: "Thunderstorms detected right now. Avoid open fields and exposed ridges.",
    });
  } else if (maxRainProb >= 65) {
    alerts.push({
      id: "rain",
      level: "warning",
      title: "High Rain Chance Today",
      message: `Precipitation probability peaks at ${maxRainProb}% in the next 12 hours. Carry an umbrella or raincoat.`,
    });
  }

  if (maxGusts >= 42) {
    alerts.push({
      id: "wind",
      level: "warning",
      title: "Strong Wind Gusts",
      message: `Gusts up to ${Math.round(maxGusts)} km/h expected. Secure loose items and take care when cycling or riding.`,
    });
  }

  if (maxUv >= 8) {
    alerts.push({
      id: "uv",
      level: "warning",
      title: "Very High UV Index",
      message: `UV index reaches ${maxUv.toFixed(1)} today. Wear SPF 30+ sunscreen and sunglasses between 10:00 and 15:00.`,
    });
  }

  if (current.humidity >= 85) {
    alerts.push({
      id: "humidity",
      level: "info",
      title: "High Humidity",
      message: `Relative humidity is ${current.humidity}%. Sweat evaporates slower, so pace outdoor workouts and hydrate.`,
    });
  }

  if (airQuality?.usAqi >= 101) {
    alerts.push({
      id: "aqi",
      level: "warning",
      title: "Elevated Air Pollution",
      message: `US AQI is ${airQuality.usAqi} (${airQuality.category.label}). Consider lighter outdoor intensity.`,
    });
  }

  if (alerts.length === 0) {
    alerts.push({
      id: "clear",
      level: "ok",
      title: "Calm Weather Conditions",
      message: "No severe weather advisories for the next 12 hours.",
    });
  }

  return alerts;
}

export async function searchCities(query) {
  const clean = (query || "").trim();
  if (clean.length < 2) return [];

  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.searchParams.set("name", clean);
  url.searchParams.set("count", "8");
  url.searchParams.set("language", "en");
  url.searchParams.set("format", "json");

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Geocoding API failed with status ${res.status}`);
  }
  const data = await res.json();
  return (data.results || []).map((item) => ({
    id: item.id,
    name: item.name,
    country: item.country || "",
    admin1: item.admin1 || "",
    latitude: item.latitude,
    longitude: item.longitude,
    timezone: item.timezone || "auto",
    population: item.population || 0,
  }));
}

export async function getWeatherByCoords({ lat, lon, name, country = "", timezone = "auto", refresh = false }) {
  const roundedLat = Number(Number(lat).toFixed(3));
  const roundedLon = Number(Number(lon).toFixed(3));
  const cacheKey = `${roundedLat},${roundedLon}`;

  if (!refresh) {
    try {
      const { rows } = await pool.query(
        "SELECT payload_json, fetched_at FROM weather_cache WHERE cache_key = $1",
        [cacheKey]
      );
      const cached = rows[0];
      if (cached && Date.now() - Number(cached.fetched_at) < CACHE_TTL_MS) {
        const parsed =
          typeof cached.payload_json === "string"
            ? JSON.parse(cached.payload_json)
            : cached.payload_json;
        return {
          ...parsed,
          location: {
            ...parsed.location,
            name: name || parsed.location.name,
            country: country || parsed.location.country,
          },
          meta: {
            ...parsed.meta,
            cached: true,
          },
        };
      }
    } catch {
      // Proceed to live fetch if cache lookup fails
    }
  }

  const forecastUrl = new URL("https://api.open-meteo.com/v1/forecast");
  forecastUrl.searchParams.set("latitude", String(lat));
  forecastUrl.searchParams.set("longitude", String(lon));
  forecastUrl.searchParams.set("timezone", timezone || "auto");
  forecastUrl.searchParams.set(
    "current",
    [
      "temperature_2m",
      "relative_humidity_2m",
      "apparent_temperature",
      "is_day",
      "precipitation",
      "weather_code",
      "cloud_cover",
      "pressure_msl",
      "wind_speed_10m",
      "wind_direction_10m",
      "wind_gusts_10m",
    ].join(",")
  );
  forecastUrl.searchParams.set(
    "hourly",
    [
      "temperature_2m",
      "relative_humidity_2m",
      "dew_point_2m",
      "apparent_temperature",
      "precipitation_probability",
      "precipitation",
      "weather_code",
      "wind_speed_10m",
      "wind_direction_10m",
      "wind_gusts_10m",
      "uv_index",
      "visibility",
    ].join(",")
  );
  forecastUrl.searchParams.set(
    "daily",
    [
      "weather_code",
      "temperature_2m_max",
      "temperature_2m_min",
      "apparent_temperature_max",
      "apparent_temperature_min",
      "sunrise",
      "sunset",
      "uv_index_max",
      "precipitation_sum",
      "precipitation_probability_max",
      "wind_speed_10m_max",
      "wind_gusts_10m_max",
    ].join(",")
  );
  forecastUrl.searchParams.set("forecast_days", "7");

  const aqiUrl = new URL("https://air-quality-api.open-meteo.com/v1/air-quality");
  aqiUrl.searchParams.set("latitude", String(lat));
  aqiUrl.searchParams.set("longitude", String(lon));
  aqiUrl.searchParams.set("timezone", timezone || "auto");
  aqiUrl.searchParams.set("current", "us_aqi,pm10,pm2_5,ozone,nitrogen_dioxide,uv_index");

  const [forecastRes, aqiRes] = await Promise.all([fetch(forecastUrl), fetch(aqiUrl).catch(() => null)]);

  if (!forecastRes.ok) {
    throw new Error(`Open-Meteo Forecast API failed with status ${forecastRes.status}`);
  }

  const forecast = await forecastRes.json();
  const aqiData = aqiRes && aqiRes.ok ? await aqiRes.json() : null;

  const cur = forecast.current;
  const currentMeta = getWeatherMeta(cur.weather_code, cur.is_day);

  // Align hourly slice to current local hour
  const curHourPrefix = cur.time.slice(0, 13); // "YYYY-MM-DDTHH"
  let startIdx = forecast.hourly.time.findIndex((t) => t.startsWith(curHourPrefix));
  if (startIdx === -1) startIdx = 0;

  const hourly24 = [];
  for (let i = startIdx; i < Math.min(startIdx + 24, forecast.hourly.time.length); i++) {
    const timeStr = forecast.hourly.time[i];
    const hourNum = Number(timeStr.slice(11, 13));
    const isHourDay = hourNum >= 6 && hourNum < 19 ? 1 : 0;
    const hMeta = getWeatherMeta(forecast.hourly.weather_code[i], isHourDay);
    hourly24.push({
      time: timeStr,
      hourLabel: timeStr.slice(11, 16),
      temp: forecast.hourly.temperature_2m[i],
      feelsLike: forecast.hourly.apparent_temperature[i],
      humidity: forecast.hourly.relative_humidity_2m[i],
      dewPoint: forecast.hourly.dew_point_2m[i],
      precipitationProb: forecast.hourly.precipitation_probability[i] ?? 0,
      precipitation: forecast.hourly.precipitation[i] ?? 0,
      windSpeed: forecast.hourly.wind_speed_10m[i],
      windDirection: forecast.hourly.wind_direction_10m[i],
      windCompass: degToCompass(forecast.hourly.wind_direction_10m[i]),
      windGusts: forecast.hourly.wind_gusts_10m[i],
      uvIndex: forecast.hourly.uv_index[i] ?? 0,
      visibilityKm: Number(((forecast.hourly.visibility[i] ?? 10000) / 1000).toFixed(1)),
      weatherCode: forecast.hourly.weather_code[i],
      condition: hMeta.label,
      icon: hMeta.icon,
    });
  }

  // Compute daily average humidity from hourly values
  const humidityByDay = {};
  for (let i = 0; i < forecast.hourly.time.length; i++) {
    const dayKey = forecast.hourly.time[i].slice(0, 10);
    if (!humidityByDay[dayKey]) humidityByDay[dayKey] = [];
    humidityByDay[dayKey].push(forecast.hourly.relative_humidity_2m[i]);
  }

  const daily7 = forecast.daily.time.map((dateStr, idx) => {
    const dMeta = getWeatherMeta(forecast.daily.weather_code[idx], 1);
    const dayHums = humidityByDay[dateStr] || [];
    const avgHumidity = dayHums.length
      ? Math.round(dayHums.reduce((a, b) => a + b, 0) / dayHums.length)
      : cur.relative_humidity_2m;

    return {
      date: dateStr,
      weatherCode: forecast.daily.weather_code[idx],
      condition: dMeta.label,
      icon: dMeta.icon,
      tempMax: forecast.daily.temperature_2m_max[idx],
      tempMin: forecast.daily.temperature_2m_min[idx],
      feelsMax: forecast.daily.apparent_temperature_max[idx],
      feelsMin: forecast.daily.apparent_temperature_min[idx],
      sunrise: forecast.daily.sunrise[idx],
      sunset: forecast.daily.sunset[idx],
      uvMax: forecast.daily.uv_index_max[idx],
      precipitationSum: forecast.daily.precipitation_sum[idx],
      precipitationProbMax: forecast.daily.precipitation_probability_max[idx] ?? 0,
      windMax: forecast.daily.wind_speed_10m_max[idx],
      windGustsMax: forecast.daily.wind_gusts_10m_max[idx],
      avgHumidity,
    };
  });

  const airQuality = aqiData?.current
    ? {
        usAqi: aqiData.current.us_aqi,
        pm25: aqiData.current.pm2_5,
        pm10: aqiData.current.pm10,
        ozone: aqiData.current.ozone,
        no2: aqiData.current.nitrogen_dioxide,
        category: getAqiCategory(aqiData.current.us_aqi),
      }
    : null;

  const currentPayload = {
    time: cur.time,
    temp: cur.temperature_2m,
    feelsLike: cur.apparent_temperature,
    humidity: cur.relative_humidity_2m,
    dewPoint: hourly24[0]?.dewPoint ?? null,
    isDay: Boolean(cur.is_day),
    precipitation: cur.precipitation,
    weatherCode: cur.weather_code,
    condition: currentMeta.label,
    icon: currentMeta.icon,
    severity: currentMeta.severity,
    cloudCover: cur.cloud_cover,
    pressure: Math.round(cur.pressure_msl),
    windSpeed: cur.wind_speed_10m,
    windDirection: cur.wind_direction_10m,
    windCompass: degToCompass(cur.wind_direction_10m),
    windGusts: cur.wind_gusts_10m,
    uvIndex: hourly24[0]?.uvIndex ?? aqiData?.current?.uv_index ?? 0,
    visibilityKm: hourly24[0]?.visibilityKm ?? 10,
  };

  const result = {
    location: {
      name: name || `${roundedLat}, ${roundedLon}`,
      country,
      latitude: forecast.latitude,
      longitude: forecast.longitude,
      timezone: forecast.timezone,
      timezoneAbbreviation: forecast.timezone_abbreviation,
    },
    current: currentPayload,
    hourly: hourly24,
    daily: daily7,
    airQuality,
    advisories: buildAdvisories(currentPayload, hourly24, airQuality),
    meta: {
      source: "Open-Meteo Live API",
      fetchedAt: new Date().toISOString(),
      cached: false,
    },
  };

  await pool
    .query(
      `INSERT INTO weather_cache (cache_key, payload_json, fetched_at)
       VALUES ($1, $2::jsonb, $3)
       ON CONFLICT (cache_key) DO UPDATE
       SET payload_json = EXCLUDED.payload_json, fetched_at = EXCLUDED.fetched_at`,
      [cacheKey, JSON.stringify(result), Date.now()]
    )
    .catch(() => {});

  return result;
}

export async function getRandomCityWeather(excludeName = "") {
  const pool = CURATED_CITIES.filter(
    (c) => c.name.toLowerCase() !== (excludeName || "").trim().toLowerCase()
  );
  const chosen = pool[Math.floor(Math.random() * pool.length)] || CURATED_CITIES[0];
  return getWeatherByCoords({
    lat: chosen.latitude,
    lon: chosen.longitude,
    name: chosen.name,
    country: chosen.country,
    timezone: chosen.timezone,
  });
}
