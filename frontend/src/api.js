const TOKEN_KEY = "skypulse_token";

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || "";
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  searchCities: (q) => request(`/api/cities/search?q=${encodeURIComponent(q)}`),
  getWeather: ({ lat, lon, name, country, timezone, refresh = false }) =>
    request(
      `/api/weather?lat=${lat}&lon=${lon}&name=${encodeURIComponent(name || "")}&country=${encodeURIComponent(
        country || ""
      )}&timezone=${encodeURIComponent(timezone || "auto")}&refresh=${refresh}`
    ),
  getRandomWeather: (exclude = "") =>
    request(`/api/weather/random?exclude=${encodeURIComponent(exclude)}`),
  getPresets: () => request("/api/advisor/presets"),
  evaluateActivity: (payload) =>
    request("/api/advisor/evaluate", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getAdvisorHistory: () => request("/api/advisor/history"),
  register: (payload) =>
    request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  login: (payload) =>
    request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getMe: () => request("/api/auth/me"),
  updatePreferences: (payload) =>
    request("/api/auth/preferences", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  getPinsWeather: () => request("/api/pins/weather"),
  addPin: (payload) =>
    request("/api/pins", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  deletePin: (id) =>
    request(`/api/pins/${id}`, {
      method: "DELETE",
    }),
};
