# SunShield

Hackpost Guide Hackathon, September 2024 (2nd place). Built with my hackathon team; the original submission is at [prableenkaurr/SunShield](https://github.com/prableenkaurr/SunShield).

SunShield reads the local UV index from your location or a city name, maps it to an SPF tier, and recommends sustainable sunscreens for your skin type and sensitivity. It can also send browser reminders to reapply.

## How it works

- A small Node server (`server.js`) serves the app and proxies `/api/weather`, so the WeatherAPI key never reaches the browser. Lookups are cached for 10 minutes.
- The UV index maps to an SPF tier (15, 30, 50, 50+), filtered by skin type and sensitivity.
- Reminders use the browser Notifications API.

## Run

```bash
WEATHER_API_KEY=your_weatherapi_key npm start   # http://localhost:3000
```

Get a free key at weatherapi.com.
