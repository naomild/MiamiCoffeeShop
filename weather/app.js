// Simple weather app using the free Open-Meteo APIs (no API key needed).
const DEFAULT = { name: "Boca Raton", region: "Florida", lat: 26.3587, lon: -80.0831 };

const $ = (id) => document.getElementById(id);

// WMO weather codes -> label + emoji icon
const CODES = {
  0: ["Clear", "☀️", "🌙"], 1: ["Mostly Clear", "🌤️", "🌙"], 2: ["Partly Cloudy", "⛅", "☁️"], 3: ["Cloudy", "☁️", "☁️"],
  45: ["Fog", "🌫️"], 48: ["Fog", "🌫️"],
  51: ["Light Drizzle", "🌦️"], 53: ["Drizzle", "🌦️"], 55: ["Heavy Drizzle", "🌧️"],
  56: ["Freezing Drizzle", "🌧️"], 57: ["Freezing Drizzle", "🌧️"],
  61: ["Light Rain", "🌦️"], 63: ["Rain", "🌧️"], 65: ["Heavy Rain", "🌧️"],
  66: ["Freezing Rain", "🌧️"], 67: ["Freezing Rain", "🌧️"],
  71: ["Light Snow", "🌨️"], 73: ["Snow", "🌨️"], 75: ["Heavy Snow", "❄️"], 77: ["Snow Grains", "🌨️"],
  80: ["Showers", "🌦️"], 81: ["Showers", "🌧️"], 82: ["Heavy Showers", "⛈️"],
  85: ["Snow Showers", "🌨️"], 86: ["Snow Showers", "❄️"],
  95: ["Thunderstorm", "⛈️"], 96: ["Thunderstorm", "⛈️"], 99: ["Thunderstorm", "⛈️"],
};
const label = (c) => (CODES[c] || ["—"])[0];
const icon = (c, isDay = 1) => {
  const e = CODES[c] || ["", "🌡️"];
  return !isDay && e[2] ? e[2] : e[1];
};
const deg = (n) => `${Math.round(n)}°`;

async function loadWeather(place) {
  $("place").textContent = place.name;
  $("cond").textContent = "Loading…";

  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.search = new URLSearchParams({
    latitude: place.lat,
    longitude: place.lon,
    current: "temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day",
    hourly: "temperature_2m,weather_code,is_day",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,uv_index_max",
    temperature_unit: "fahrenheit",
    wind_speed_unit: "mph",
    timezone: "auto",
    forecast_days: 7,
  });

  // Be polite to the free API: reuse a result for 10 minutes
  const key = `wx:${url}`;
  const cached = JSON.parse(sessionStorage.getItem(key) || "null");
  if (cached && Date.now() - cached.at < 10 * 60 * 1000) return render(cached.data);

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(res.status);
    const data = await res.json();
    sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), data }));
    render(data);
  } catch {
    $("cond").textContent = "Couldn't load weather. Try again.";
  }
}

function render(d) {
  const c = d.current;
  const day = d.daily;

  $("temp").textContent = deg(c.temperature_2m);
  $("cond").textContent = label(c.weather_code);
  $("hilo").textContent = `H:${deg(day.temperature_2m_max[0])}  L:${deg(day.temperature_2m_min[0])}`;
  $("feels").textContent = deg(c.apparent_temperature);
  $("humidity").textContent = `${c.relative_humidity_2m}%`;
  $("wind").textContent = `${Math.round(c.wind_speed_10m)} mph`;
  $("uv").textContent = Math.round(day.uv_index_max[0]);

  // Background mood
  const code = c.weather_code;
  const bg = document.querySelector(".bg");
  bg.className = "bg" + (code >= 51 ? " rain" : code >= 3 ? " clouds" : !c.is_day ? " night" : "");

  // Next 24 hours, starting at the current hour
  const now = c.time.slice(0, 13);
  const start = Math.max(0, d.hourly.time.findIndex((t) => t.startsWith(now)));
  $("hourly").innerHTML = d.hourly.time.slice(start, start + 24).map((t, i) => {
    const j = start + i;
    const h = new Date(t).getHours();
    const when = i === 0 ? "Now" : `${h % 12 || 12}${h < 12 ? "AM" : "PM"}`;
    return `<li><span>${when}</span><span class="icon" role="img" aria-label="${label(d.hourly.weather_code[j])}">${icon(d.hourly.weather_code[j], d.hourly.is_day[j])}</span><strong>${deg(d.hourly.temperature_2m[j])}</strong></li>`;
  }).join("");

  // 7-day with a range bar scaled to the week's min/max
  const min = Math.min(...day.temperature_2m_min);
  const max = Math.max(...day.temperature_2m_max);
  const pct = (v) => ((v - min) / (max - min || 1)) * 100;
  $("daily").innerHTML = day.time.map((t, i) => {
    const name = i === 0 ? "Today" : new Date(t + "T12:00").toLocaleDateString("en-US", { weekday: "short" });
    const lo = day.temperature_2m_min[i], hi = day.temperature_2m_max[i];
    return `<li><span>${name}</span><span class="icon" role="img" aria-label="${label(day.weather_code[i])}">${icon(day.weather_code[i])}</span>
      <span class="lo">${deg(lo)}</span>
      <span class="bar" aria-hidden="true"><span style="left:${pct(lo)}%;right:${100 - pct(hi)}%"></span></span>
      <span>${deg(hi)}</span></li>`;
  }).join("");
}

// City search via the Open-Meteo geocoding API
const results = $("results");
let timer;

$("q").addEventListener("input", (e) => {
  clearTimeout(timer);
  const q = e.target.value.trim();
  if (q.length < 2) { results.hidden = true; return; }
  timer = setTimeout(() => searchCity(q), 300);
});

$("search").addEventListener("submit", (e) => {
  e.preventDefault();
  results.querySelector("button")?.click();
});

async function searchCity(q) {
  try {
    const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=5&language=en&format=json&name=${encodeURIComponent(q)}`);
    const { results: list = [] } = await res.json();
    results.replaceChildren(...list.map((r) => {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = r.name + " ";
      const small = document.createElement("small");
      small.textContent = [r.admin1, r.country].filter(Boolean).join(", ");
      btn.append(small);
      btn.addEventListener("click", () => {
        results.hidden = true;
        $("q").value = "";
        loadWeather({ name: r.name, lat: r.latitude, lon: r.longitude });
      });
      li.append(btn);
      return li;
    }));
    results.hidden = list.length === 0;
  } catch {
    results.hidden = true;
  }
}

document.addEventListener("click", (e) => {
  if (!$("search").contains(e.target)) results.hidden = true;
});

loadWeather(DEFAULT);
