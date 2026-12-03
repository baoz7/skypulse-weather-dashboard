import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { hashPassword, verifyPassword, signToken, verifyToken } from "../src/auth.js";
import { degToCompass, getWeatherMeta, getAqiCategory } from "../src/weatherService.js";
import { evaluateActivity } from "../src/activityAdvisor.js";

describe("Authentication & Security Helpers", () => {
  it("hashes and verifies passwords with per-user salt", () => {
    const { salt, hash } = hashPassword("student123");
    assert.ok(salt.length === 32);
    assert.ok(verifyPassword("student123", salt, hash));
    assert.equal(verifyPassword("wrongpass", salt, hash), false);
  });

  it("signs and verifies JWT tokens", () => {
    const token = signToken({ sub: 42, username: "giabao" });
    const decoded = verifyToken(token);
    assert.equal(decoded.sub, 42);
    assert.equal(decoded.username, "giabao");
    assert.equal(verifyToken(token + "tamper"), null);
  });
});

describe("Weather Metadata & Compass Helpers", () => {
  it("converts wind degrees to compass directions", () => {
    assert.equal(degToCompass(0), "N");
    assert.equal(degToCompass(90), "E");
    assert.equal(degToCompass(180), "S");
    assert.equal(degToCompass(270), "W");
  });

  it("maps WMO codes and AQI levels", () => {
    assert.equal(getWeatherMeta(0, 1).label, "Clear Sky");
    assert.equal(getWeatherMeta(95, 1).severity, "storm");
    assert.equal(getAqiCategory(35).label, "Good");
    assert.equal(getAqiCategory(135).label, "Sensitive Groups");
  });
});

describe("Activity Advisor Engine", () => {
  const pleasantWeather = {
    location: { name: "Hanoi" },
    current: {
      time: "2026-11-29T08:00",
      temp: 22,
      feelsLike: 22,
      humidity: 58,
      precipitation: 0,
      windSpeed: 10,
      windCompass: "NE",
      weatherCode: 1,
      condition: "Mainly Clear",
    },
    hourly: Array.from({ length: 16 }, (_, i) => ({
      hourLabel: `${String((8 + i) % 24).padStart(2, "0")}:00`,
      temp: 22,
      feelsLike: 22,
      humidity: 58,
      precipitationProb: 5,
      windSpeed: 10,
      weatherCode: 1,
    })),
    airQuality: { usAqi: 42, category: { label: "Good" } },
  };

  const stormyWeather = {
    location: { name: "Hanoi" },
    current: {
      time: "2026-11-29T14:00",
      temp: 33,
      feelsLike: 38,
      humidity: 92,
      precipitation: 8.5,
      windSpeed: 42,
      windCompass: "SE",
      weatherCode: 95,
      condition: "Thunderstorm",
    },
    hourly: Array.from({ length: 16 }, (_, i) => ({
      hourLabel: `${String((14 + i) % 24).padStart(2, "0")}:00`,
      temp: 32,
      feelsLike: 37,
      humidity: 90,
      precipitationProb: 90,
      windSpeed: 40,
      weatherCode: 95,
    })),
    airQuality: { usAqi: 130, category: { label: "Sensitive Groups" } },
  };

  it("recommends outdoor running in pleasant weather", () => {
    const res = evaluateActivity("Running / Jogging", pleasantWeather);
    assert.equal(res.verdict, "Great Day");
    assert.ok(res.score >= 80);
    assert.ok(res.bestWindow.includes("–"));
  });

  it("warns against outdoor cycling in thunderstorm conditions", () => {
    const res = evaluateActivity("Cycling", stormyWeather);
    assert.equal(res.verdict, "Not Recommended");
    assert.ok(res.score < 50);
  });
});
