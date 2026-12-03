import React from "react";
import {
  Sun,
  Moon,
  CloudSun,
  CloudMoon,
  Cloud,
  CloudFog,
  CloudDrizzle,
  CloudRain,
  CloudSnow,
  CloudLightning,
} from "lucide-react";

export default function WeatherIcon({ icon, size = 24, className = "" }) {
  const props = { size, className };
  switch (icon) {
    case "sun":
      return <Sun {...props} color="#f59e0b" />;
    case "moon":
      return <Moon {...props} color="#93c5fd" />;
    case "cloud-sun":
      return <CloudSun {...props} color="#f59e0b" />;
    case "cloud-moon":
      return <CloudMoon {...props} color="#93c5fd" />;
    case "fog":
      return <CloudFog {...props} color="#94a3b8" />;
    case "drizzle":
      return <CloudDrizzle {...props} color="#38bdf8" />;
    case "rain":
    case "rain-heavy":
      return <CloudRain {...props} color="#0284c7" />;
    case "snow":
      return <CloudSnow {...props} color="#bae6fd" />;
    case "thunder":
      return <CloudLightning {...props} color="#eab308" />;
    case "cloud":
    default:
      return <Cloud {...props} color="#94a3b8" />;
  }
}
