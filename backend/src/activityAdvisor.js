export const ACTIVITY_PRESETS = [
  { id: "running", label: "Running / Jogging", category: "Fitness" },
  { id: "cycling", label: "Cycling", category: "Fitness" },
  { id: "picnic", label: "Picnic in the Park", category: "Leisure" },
  { id: "photography", label: "Outdoor Photography", category: "Creative" },
  { id: "laundry", label: "Dry Laundry Outside", category: "Home" },
  { id: "hiking", label: "Hiking / Trail Walk", category: "Outdoor" },
  { id: "motorbike", label: "Motorbike Commute", category: "Travel" },
  { id: "stargazing", label: "Stargazing", category: "Night" },
  { id: "swimming", label: "Beach / Outdoor Swim", category: "Leisure" },
  { id: "gardening", label: "Gardening", category: "Home" },
];

const PROFILES = {
  running: {
    idealTemp: [12, 24],
    okTemp: [6, 30],
    maxWind: 28,
    maxHumidity: 80,
    maxRainProb: 30,
    maxAqi: 100,
    nightFriendly: true,
    tips: [
      "Wear breathable moisture-wicking fabric.",
      "Hydrate before heading out if humidity is above 70%.",
    ],
  },
  cycling: {
    idealTemp: [14, 27],
    okTemp: [8, 33],
    maxWind: 24,
    maxHumidity: 85,
    maxRainProb: 25,
    maxAqi: 120,
    nightFriendly: false,
    tips: [
      "Watch out for crosswinds on bridges or open roads.",
      "Use front and rear lights if visibility drops or clouds thicken.",
    ],
  },
  picnic: {
    idealTemp: [19, 28],
    okTemp: [15, 32],
    maxWind: 20,
    maxHumidity: 78,
    maxRainProb: 20,
    maxAqi: 120,
    nightFriendly: false,
    tips: [
      "Bring a waterproof mat in case the grass is damp.",
      "Pack sun protection if UV index rises above 6.",
    ],
  },
  photography: {
    idealTemp: [10, 30],
    okTemp: [0, 36],
    maxWind: 30,
    maxHumidity: 90,
    maxRainProb: 35,
    maxAqi: 150,
    nightFriendly: true,
    tips: [
      "Golden hour around sunrise or sunset gives the softest light.",
      "Keep a microfiber cloth handy if humidity is high.",
    ],
  },
  laundry: {
    idealTemp: [20, 36],
    okTemp: [14, 40],
    maxWind: 35,
    maxHumidity: 65,
    maxRainProb: 15,
    maxAqi: 200,
    nightFriendly: false,
    tips: [
      "Clothes dry fastest when humidity is below 65% with a light breeze.",
      "Use extra clips if wind gusts exceed 25 km/h.",
    ],
  },
  hiking: {
    idealTemp: [12, 25],
    okTemp: [5, 31],
    maxWind: 30,
    maxHumidity: 85,
    maxRainProb: 25,
    maxAqi: 120,
    nightFriendly: false,
    tips: [
      "Check trail mud conditions if it rained earlier.",
      "Start early enough to finish before sunset.",
    ],
  },
  motorbike: {
    idealTemp: [16, 31],
    okTemp: [10, 36],
    maxWind: 30,
    maxHumidity: 90,
    maxRainProb: 30,
    maxAqi: 150,
    nightFriendly: true,
    tips: [
      "Pack a rain poncho under the seat if rain probability is over 30%.",
      "Keep a safe braking distance if roads are wet.",
    ],
  },
  stargazing: {
    idealTemp: [10, 26],
    okTemp: [2, 32],
    maxWind: 25,
    maxHumidity: 80,
    maxRainProb: 15,
    maxAqi: 150,
    nightOnly: true,
    tips: [
      "Look for hours after sunset with low cloud cover and good visibility.",
      "Bring a light jacket as temperatures drop at night.",
    ],
  },
  swimming: {
    idealTemp: [26, 35],
    okTemp: [22, 39],
    maxWind: 26,
    maxHumidity: 95,
    maxRainProb: 25,
    maxAqi: 150,
    nightFriendly: false,
    tips: [
      "Reapply water-resistant sunscreen every 2 hours.",
      "Avoid open water immediately if thunder is heard.",
    ],
  },
  gardening: {
    idealTemp: [16, 28],
    okTemp: [10, 33],
    maxWind: 28,
    maxHumidity: 85,
    maxRainProb: 40,
    maxAqi: 150,
    nightFriendly: false,
    tips: [
      "Water plants early morning or late afternoon to reduce evaporation.",
      "Wear gloves and a hat if UV index is elevated.",
    ],
  },
  general: {
    idealTemp: [16, 28],
    okTemp: [8, 34],
    maxWind: 30,
    maxHumidity: 82,
    maxRainProb: 30,
    maxAqi: 130,
    nightFriendly: true,
    tips: [
      "Dress in layers so you can adapt as temperatures shift.",
      "Keep an eye on the hourly rain probability before heading out.",
    ],
  },
};

function matchProfileKey(activityInput) {
  const text = (activityInput || "").toLowerCase().trim();
  if (!text) return "general";
  if (PROFILES[text]) return text;

  const keywords = [
    ["running", ["run", "jog", "sprint", "marathon", "cardio"]],
    ["cycling", ["cycle", "bike", "biking", "bicycle"]],
    ["picnic", ["picnic", "park", "bbq", "barbecue", "hangout", "chill"]],
    ["photography", ["photo", "camera", "shoot", "vlog", "film", "drone"]],
    ["laundry", ["laundry", "wash clothes", "dry clothes", "hang clothes"]],
    ["hiking", ["hike", "trek", "mountain", "trail", "climb", "camp"]],
    ["motorbike", ["motorbike", "scooter", "commute", "ride", "drive"]],
    ["stargazing", ["star", "astronomy", "telescope", "night sky", "moon"]],
    ["swimming", ["swim", "beach", "pool", "surf", "kayak"]],
    ["gardening", ["garden", "plant", "lawn", "yard", "car wash", "wash car"]],
  ];

  for (const [profileKey, words] of keywords) {
    if (words.some((w) => text.includes(w))) {
      return profileKey;
    }
  }
  return "general";
}

function scoreHour(hour, profile, aqi) {
  let score = 100;

  // Temperature penalty
  const t = hour.feelsLike ?? hour.temp;
  const [idealMin, idealMax] = profile.idealTemp;
  const [okMin, okMax] = profile.okTemp;
  if (t < okMin) {
    score -= Math.min(40, (okMin - t) * 4 + 15);
  } else if (t > okMax) {
    score -= Math.min(40, (t - okMax) * 4 + 15);
  } else if (t < idealMin) {
    score -= (idealMin - t) * 2;
  } else if (t > idealMax) {
    score -= (t - idealMax) * 2;
  }

  // Rain penalty
  const rainProb = hour.precipitationProb ?? 0;
  if (rainProb > profile.maxRainProb) {
    score -= Math.min(45, (rainProb - profile.maxRainProb) * 0.8 + 10);
  } else if (rainProb > 10) {
    score -= rainProb * 0.25;
  }

  if ([95, 96, 99, 65, 82].includes(hour.weatherCode)) {
    score -= 35;
  }

  // Wind penalty
  const wind = hour.windSpeed ?? 0;
  if (wind > profile.maxWind) {
    score -= Math.min(30, (wind - profile.maxWind) * 1.3 + 8);
  }

  // Humidity penalty
  const hum = hour.humidity ?? 50;
  if (hum > profile.maxHumidity) {
    score -= Math.min(20, (hum - profile.maxHumidity) * 0.8 + 5);
  }

  // AQI penalty
  if (aqi && aqi > profile.maxAqi) {
    score -= Math.min(25, (aqi - profile.maxAqi) * 0.35 + 6);
  }

  // Stargazing prefers night hours
  const hourNum = Number((hour.hourLabel || "12:00").slice(0, 2));
  if (profile.nightOnly && hourNum >= 6 && hourNum < 19) {
    score -= 35;
  }

  return Math.max(5, Math.min(100, Math.round(score)));
}

export function evaluateActivity(activityInput, weatherData) {
  const cleanActivity = (activityInput || "Outdoor walk").trim();
  const profileKey = matchProfileKey(cleanActivity);
  const profile = PROFILES[profileKey];
  const cur = weatherData.current;
  const aqi = weatherData.airQuality?.usAqi ?? null;

  const currentSnapshot = {
    temp: cur.temp,
    feelsLike: cur.feelsLike,
    humidity: cur.humidity,
    precipitationProb: weatherData.hourly[0]?.precipitationProb ?? (cur.precipitation > 0 ? 80 : 10),
    windSpeed: cur.windSpeed,
    weatherCode: cur.weatherCode,
    hourLabel: cur.time.slice(11, 16),
  };

  const score = scoreHour(currentSnapshot, profile, aqi);

  // Find best 2-hour window in the next 16 hours
  const slice = weatherData.hourly.slice(0, 16);
  let bestWindow = null;
  for (let i = 0; i < slice.length - 1; i++) {
    const avgScore = Math.round(
      (scoreHour(slice[i], profile, aqi) + scoreHour(slice[i + 1], profile, aqi)) / 2
    );
    if (!bestWindow || avgScore > bestWindow.score) {
      bestWindow = {
        start: slice[i].hourLabel,
        end: slice[i + 1].hourLabel,
        score: avgScore,
      };
    }
  }

  let verdict = "Great Day";
  if (score < 50) verdict = "Not Recommended";
  else if (score < 75) verdict = "Okay with Caution";

  const tempVal = cur.feelsLike ?? cur.temp;
  const rainVal = currentSnapshot.precipitationProb;

  const factors = [
    {
      label: "Temperature (Feels Like)",
      value: `${Math.round(tempVal)}°C`,
      status:
        tempVal >= profile.idealTemp[0] && tempVal <= profile.idealTemp[1]
          ? "good"
          : tempVal >= profile.okTemp[0] && tempVal <= profile.okTemp[1]
          ? "caution"
          : "bad",
      note:
        tempVal < profile.idealTemp[0]
          ? "A bit chilly for this activity"
          : tempVal > profile.idealTemp[1]
          ? "Warm — take breaks and hydrate"
          : "Comfortable temperature range",
    },
    {
      label: "Rain Probability",
      value: `${rainVal}%`,
      status: rainVal <= 20 ? "good" : rainVal <= profile.maxRainProb + 15 ? "caution" : "bad",
      note: rainVal <= 20 ? "Dry conditions expected" : "Possible showers — plan backup cover",
    },
    {
      label: "Wind Speed",
      value: `${Math.round(cur.windSpeed)} km/h (${cur.windCompass})`,
      status: cur.windSpeed <= profile.maxWind * 0.75 ? "good" : cur.windSpeed <= profile.maxWind ? "caution" : "bad",
      note: cur.windSpeed <= profile.maxWind ? "Manageable breeze" : "Windy conditions may interfere",
    },
    {
      label: "Humidity",
      value: `${cur.humidity}%`,
      status: cur.humidity <= profile.maxHumidity ? "good" : "caution",
      note: cur.humidity <= profile.maxHumidity ? "Comfortable moisture level" : "Feels muggy / slower drying",
    },
  ];

  if (aqi !== null) {
    factors.push({
      label: "Air Quality (US AQI)",
      value: `${aqi} (${weatherData.airQuality.category.label})`,
      status: aqi <= 50 ? "good" : aqi <= profile.maxAqi ? "caution" : "bad",
      note: aqi <= 100 ? "Air quality is acceptable" : "Consider reducing prolonged exertion",
    });
  }

  let summary = "";
  if (verdict === "Great Day") {
    summary = `Today looks great for "${cleanActivity}" in ${weatherData.location.name}. Current conditions (${Math.round(
      cur.temp
    )}°C, ${cur.condition.toLowerCase()}, ${cur.humidity}% humidity) are well-suited.`;
  } else if (verdict === "Okay with Caution") {
    summary = `"${cleanActivity}" is doable today in ${weatherData.location.name}, though a few factors need attention (score ${score}/100).`;
  } else {
    summary = `Weather in ${weatherData.location.name} is not ideal for "${cleanActivity}" right now. Consider rescheduling or moving indoors.`;
  }

  return {
    activity: cleanActivity,
    matchedProfile: profileKey,
    verdict,
    score,
    summary,
    bestWindow: bestWindow
      ? `${bestWindow.start} – ${bestWindow.end} (Score ${bestWindow.score}/100)`
      : "Anytime today",
    factors,
    tips: profile.tips,
  };
}
