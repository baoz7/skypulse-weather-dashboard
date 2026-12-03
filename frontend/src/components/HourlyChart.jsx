import React from "react";

export default function HourlyChart({ hourly, mode, tempUnit, windUnit, formatTemp, formatWind }) {
  const slice = (hourly || []).slice(0, 12);
  if (slice.length === 0) return null;

  const width = 640;
  const height = 190;
  const padX = 34;
  const padTop = 22;
  const padBottom = 30;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;

  const xFor = (idx) => padX + (idx / Math.max(1, slice.length - 1)) * plotW;

  if (mode === "humidity-wind") {
    const maxWind = Math.max(...slice.map((h) => h.windGusts || h.windSpeed || 0), 30);

    const humPoints = slice
      .map((h, i) => {
        const y = padTop + plotH - (Math.min(100, Math.max(0, h.humidity)) / 100) * plotH;
        return `${xFor(i)},${y}`;
      })
      .join(" ");

    const windPoints = slice
      .map((h, i) => {
        const y = padTop + plotH - ((h.windSpeed || 0) / maxWind) * plotH;
        return `${xFor(i)},${y}`;
      })
      .join(" ");

    const areaPoints = `${xFor(0)},${padTop + plotH} ${humPoints} ${xFor(slice.length - 1)},${padTop + plotH}`;

    return (
      <div>
        <div style={{ display: "flex", gap: 16, fontSize: "0.78rem", marginBottom: 6, color: "var(--text-muted)" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <span style={{ width: 10, height: 10, borderRadius: 2, background: "#0284c7", display: "inline-block" }} />
            Humidity (%)
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <span style={{ width: 10, height: 10, borderRadius: 2, background: "#10b981", display: "inline-block" }} />
            Wind Speed ({windUnit === "mph" ? "mph" : "km/h"})
          </span>
        </div>

        <svg viewBox={`0 0 ${width} ${height}`} style={{ width: "100%", height: "auto", display: "block" }}>
          {[0, 0.5, 1].map((t) => {
            const y = padTop + plotH * t;
            return (
              <line
                key={t}
                x1={padX}
                x2={width - padX}
                y1={y}
                y2={y}
                stroke="var(--border)"
                strokeDasharray="3 3"
              />
            );
          })}

          <polygon points={areaPoints} fill="rgba(2, 132, 199, 0.14)" />
          <polyline fill="none" stroke="#0284c7" strokeWidth="2.5" points={humPoints} />
          <polyline fill="none" stroke="#10b981" strokeWidth="2.5" points={windPoints} />

          {slice.map((h, i) => {
            const x = xFor(i);
            const yHum = padTop + plotH - (Math.min(100, Math.max(0, h.humidity)) / 100) * plotH;
            const yWind = padTop + plotH - ((h.windSpeed || 0) / maxWind) * plotH;
            return (
              <g key={h.time}>
                <circle cx={x} cy={yHum} r="3.5" fill="#0284c7" />
                <text x={x} y={yHum - 7} textAnchor="middle" fontSize="10" fill="#0284c7" fontWeight="600">
                  {h.humidity}%
                </text>
                <circle cx={x} cy={yWind} r="3.5" fill="#10b981" />
                {i % 2 === 0 && (
                  <text x={x} y={height - 8} textAnchor="middle" fontSize="10.5" fill="var(--text-muted)">
                    {h.hourLabel}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
        <div className="muted-text" style={{ fontSize: "0.78rem", marginTop: 4 }}>
          Peak wind in next 12h: {formatWind(Math.max(...slice.map((h) => h.windSpeed || 0)))} · Gusts up to{" "}
          {formatWind(Math.max(...slice.map((h) => h.windGusts || 0)))}
        </div>
      </div>
    );
  }

  // Temperature & Rain Chance view
  const temps = slice.map((h) => h.temp);
  const minT = Math.min(...temps) - 2;
  const maxT = Math.max(...temps) + 2;
  const range = Math.max(1, maxT - minT);

  const tempPoints = slice
    .map((h, i) => {
      const y = padTop + plotH - ((h.temp - minT) / range) * plotH;
      return `${xFor(i)},${y}`;
    })
    .join(" ");

  return (
    <div>
      <div style={{ display: "flex", gap: 16, fontSize: "0.78rem", marginBottom: 6, color: "var(--text-muted)" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 10, height: 10, borderRadius: 2, background: "#f59e0b", display: "inline-block" }} />
          Temperature (°{tempUnit})
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 10, height: 10, borderRadius: 2, background: "rgba(56, 189, 248, 0.5)", display: "inline-block" }} />
          Rain Probability (%)
        </span>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: "100%", height: "auto", display: "block" }}>
        {slice.map((h, i) => {
          const x = xFor(i);
          const barH = ((h.precipitationProb || 0) / 100) * plotH;
          return (
            <rect
              key={`bar-${h.time}`}
              x={x - 9}
              y={padTop + plotH - barH}
              width="18"
              height={barH}
              rx="4"
              fill="rgba(56, 189, 248, 0.28)"
            />
          );
        })}

        <polyline fill="none" stroke="#f59e0b" strokeWidth="2.8" points={tempPoints} />

        {slice.map((h, i) => {
          const x = xFor(i);
          const y = padTop + plotH - ((h.temp - minT) / range) * plotH;
          return (
            <g key={h.time}>
              <circle cx={x} cy={y} r="3.8" fill="#f59e0b" />
              <text x={x} y={y - 8} textAnchor="middle" fontSize="10.5" fill="var(--text)" fontWeight="700">
                {formatTemp(h.temp)}
              </text>
              {i % 2 === 0 && (
                <text x={x} y={height - 8} textAnchor="middle" fontSize="10.5" fill="var(--text-muted)">
                  {h.hourLabel}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
