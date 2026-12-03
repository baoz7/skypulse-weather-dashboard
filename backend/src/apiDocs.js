export function renderApiDocsHtml() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>SkyPulse REST API Explorer</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #0f172a;
      color: #e2e8f0;
      padding: 24px;
    }
    .wrap { max-width: 980px; margin: 0 auto; }
    h1 { margin: 0 0 6px; font-size: 1.5rem; }
    .sub { color: #94a3b8; margin: 0 0 20px; font-size: 0.92rem; }
    .token-bar {
      background: #1e293b;
      border: 1px solid #334155;
      border-radius: 12px;
      padding: 14px;
      margin-bottom: 18px;
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      align-items: center;
    }
    .token-bar input {
      flex: 1;
      min-width: 240px;
      padding: 8px 10px;
      border-radius: 8px;
      border: 1px solid #475569;
      background: #0f172a;
      color: #e2e8f0;
      font-family: monospace;
      font-size: 0.84rem;
    }
    .endpoint {
      background: #1e293b;
      border: 1px solid #334155;
      border-radius: 12px;
      margin-bottom: 12px;
      overflow: hidden;
    }
    .ep-head {
      padding: 12px 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      cursor: pointer;
      gap: 10px;
    }
    .ep-head:hover { background: #263449; }
    .ep-left { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .method {
      font-weight: 700;
      font-size: 0.78rem;
      padding: 3px 8px;
      border-radius: 6px;
      min-width: 60px;
      text-align: center;
    }
    .GET { background: #0369a1; color: #e0f2fe; }
    .POST { background: #15803d; color: #dcfce7; }
    .PATCH { background: #b45309; color: #fef3c7; }
    .DELETE { background: #b91c1c; color: #fee2e2; }
    .path { font-family: monospace; font-size: 0.94rem; font-weight: 600; }
    .auth-tag {
      font-size: 0.74rem;
      padding: 2px 8px;
      border-radius: 999px;
      background: #334155;
      color: #cbd5e1;
    }
    .ep-body {
      display: none;
      padding: 14px 16px;
      border-top: 1px solid #334155;
      background: #0b1220;
    }
    .ep-body.open { display: block; }
    label { display: block; font-size: 0.8rem; color: #94a3b8; margin: 8px 0 4px; }
    input.url-input, textarea {
      width: 100%;
      padding: 8px 10px;
      border-radius: 8px;
      border: 1px solid #334155;
      background: #1e293b;
      color: #e2e8f0;
      font-family: monospace;
      font-size: 0.84rem;
    }
    textarea { min-height: 92px; resize: vertical; }
    .btn {
      margin-top: 10px;
      padding: 8px 14px;
      border-radius: 8px;
      border: none;
      background: #0284c7;
      color: #fff;
      font-weight: 600;
      cursor: pointer;
    }
    .btn:hover { background: #0369a1; }
    .res-box {
      margin-top: 12px;
      background: #020617;
      border: 1px solid #334155;
      border-radius: 8px;
      padding: 10px;
      display: none;
    }
    .res-meta { font-size: 0.8rem; margin-bottom: 6px; font-weight: 600; }
    pre {
      margin: 0;
      white-space: pre-wrap;
      word-break: break-word;
      font-size: 0.82rem;
      color: #a7f3d0;
      max-height: 300px;
      overflow-y: auto;
    }
  </style>
</head>
<body>
  <div class="wrap">
    <h1>SkyPulse REST API Explorer</h1>
    <p class="sub">Interactive tester for all Express + PostgreSQL endpoints. Click any endpoint below to test GET / POST / PATCH / DELETE live in the browser.</p>

    <div class="token-bar">
      <strong style="font-size:0.86rem;">Bearer JWT:</strong>
      <input id="jwtToken" type="text" placeholder="Optional — auto-fills when you test POST /api/auth/login or /register" />
      <button class="btn" style="margin-top:0;background:#334155;" onclick="document.getElementById('jwtToken').value=''">Clear Token</button>
    </div>

    <div id="list"></div>
  </div>

  <script>
    const ENDPOINTS = [
      { method: "GET", path: "/api/health", auth: "Public", desc: "Server status & live PostgreSQL table row counts", body: null },
      { method: "GET", path: "/api/weather?lat=21.0285&lon=105.8542&name=Hanoi&country=Vietnam", auth: "Public", desc: "Live weather, 24h humidity/wind, 7-day & AQI (Open-Meteo + PostgreSQL cache)", body: null },
      { method: "GET", path: "/api/weather/random?exclude=Hanoi", auth: "Public", desc: "Random city live weather from 36-city global pool", body: null },
      { method: "GET", path: "/api/cities/search?q=Tokyo", auth: "Public", desc: "City search autocomplete via Open-Meteo Geocoding", body: null },
      { method: "POST", path: "/api/advisor/evaluate", auth: "Optional", desc: "Score an activity (0-100), get verdict & best 2-hour window", body: { activity: "motorbike commute", lat: 21.0285, lon: 105.8542, name: "Hanoi", country: "Vietnam" } },
      { method: "POST", path: "/api/auth/login", auth: "Public", desc: "Sign in (auto-saves returned JWT into Bearer box above)", body: { identifier: "Johnson", password: "123456" } },
      { method: "POST", path: "/api/auth/register", auth: "Public", desc: "Create a new account (auto-saves returned JWT)", body: { username: "student_demo", email: "student@neu.edu.vn", password: "password123" } },
      { method: "GET", path: "/api/pins", auth: "Auth Required", desc: "List pinned cities for logged-in user (returns 401 without token)", body: null },
      { method: "GET", path: "/api/pins/weather", auth: "Auth Required", desc: "Fetch live weather for all pinned cities", body: null },
      { method: "POST", path: "/api/pins", auth: "Auth Required", desc: "Pin a city to watchlist", body: { cityName: "Tokyo", country: "Japan", latitude: 35.6762, longitude: 139.6503, timezone: "Asia/Tokyo" } },
      { method: "DELETE", path: "/api/pins/1", auth: "Auth Required", desc: "Delete a pinned city by ID", body: null },
    ];

    const list = document.getElementById("list");
    ENDPOINTS.forEach((ep, idx) => {
      const card = document.createElement("div");
      card.className = "endpoint";
      card.innerHTML = \`
        <div class="ep-head" onclick="document.getElementById('body-\${idx}').classList.toggle('open')">
          <div class="ep-left">
            <span class="method \${ep.method}">\${ep.method}</span>
            <span class="path">\${ep.path.split('?')[0]}</span>
            <span style="color:#94a3b8;font-size:0.84rem;">\${ep.desc}</span>
          </div>
          <span class="auth-tag">\${ep.auth}</span>
        </div>
        <div class="ep-body" id="body-\${idx}">
          <label>Request URL</label>
          <input class="url-input" id="url-\${idx}" value="\${ep.path}" />
          \${ep.body ? \`<label>JSON Body</label><textarea id="json-\${idx}">\${JSON.stringify(ep.body, null, 2)}</textarea>\` : ""}
          <button class="btn" onclick="sendReq(\${idx}, '\${ep.method}')">Send \${ep.method} Request</button>
          <div class="res-box" id="res-\${idx}">
            <div class="res-meta" id="meta-\${idx}"></div>
            <pre id="pre-\${idx}"></pre>
          </div>
        </div>
      \`;
      list.appendChild(card);
    });

    async function sendReq(idx, method) {
      const url = document.getElementById("url-" + idx).value.trim();
      const token = document.getElementById("jwtToken").value.trim();
      const headers = { "Content-Type": "application/json" };
      if (token) headers.Authorization = "Bearer " + token;

      const opts = { method, headers };
      const jsonEl = document.getElementById("json-" + idx);
      if (jsonEl) opts.body = jsonEl.value;

      const t0 = performance.now();
      const res = await fetch(url, opts);
      const ms = Math.round(performance.now() - t0);
      const text = await res.text();

      let formatted = text;
      try {
        const parsed = JSON.parse(text);
        formatted = JSON.stringify(parsed, null, 2);
        if (parsed.token) {
          document.getElementById("jwtToken").value = parsed.token;
        }
      } catch {}

      const box = document.getElementById("res-" + idx);
      const meta = document.getElementById("meta-" + idx);
      const pre = document.getElementById("pre-" + idx);
      box.style.display = "block";
      meta.textContent = "Status: " + res.status + " " + res.statusText + " (" + ms + " ms)";
      meta.style.color = res.ok ? "#4ade80" : "#f87171";
      pre.textContent = formatted;
    }
  </script>
</body>
</html>`;
}
