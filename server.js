// Minimal server: serves the static app and proxies weather lookups so the API key never reaches the browser.
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const PORT = Number(process.env.PORT) || 3000;
const KEY = process.env.WEATHER_API_KEY;
const PUBLIC = path.join(__dirname, "public");
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".png": "image/png", ".svg": "image/svg+xml" };

// Cache lookups for 10 minutes; UV does not change faster than that.
const cache = new Map();
const TTL_MS = 10 * 60 * 1000;

async function weather(q) {
  const hit = cache.get(q);
  if (hit && hit.expires > Date.now()) return hit.body;
  const url = `https://api.weatherapi.com/v1/current.json?key=${encodeURIComponent(KEY)}&q=${encodeURIComponent(q)}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
  const body = await res.text();
  if (!res.ok) throw Object.assign(new Error("upstream"), { status: res.status === 400 ? 400 : 502 });
  cache.set(q, { body, expires: Date.now() + TTL_MS });
  return body;
}

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname === "/api/weather") {
      const q = (url.searchParams.get("q") || "").trim().slice(0, 100);
      if (!q) return send(res, 400, "application/json", '{"error":"missing q"}');
      if (!KEY) return send(res, 500, "application/json", '{"error":"WEATHER_API_KEY is not set"}');
      try {
        return send(res, 200, "application/json", await weather(q));
      } catch (e) {
        return send(res, e.status || 502, "application/json", '{"error":"weather lookup failed"}');
      }
    }
    const file = path.normalize(path.join(PUBLIC, url.pathname === "/" ? "index.html" : url.pathname));
    if (!file.startsWith(PUBLIC)) return send(res, 403, "text/plain", "forbidden");
    fs.readFile(file, (err, data) => (err ? send(res, 404, "text/plain", "not found") : send(res, 200, TYPES[path.extname(file)] || "application/octet-stream", data)));
  })
  .listen(PORT, () => console.log(`SunShield on http://localhost:${PORT}`));

function send(res, status, type, body) {
  res.writeHead(status, { "Content-Type": type, "X-Content-Type-Options": "nosniff" });
  res.end(body);
}
