/*
  SkyCast — Datheon Task 3: live weather app.

  How the whole app works, in one paragraph:
  The user types a place name — a city, a town, or a small village.
  We find its coordinates, then fetch its weather:
    1. searchPlaces(name)    place name -> matching places
    2. fetchWeather(lat,lon) coordinates -> current weather + forecast
  Place search asks TWO free, keyless sources and merges them:
  Open-Meteo geocoding knows cities well, and Photon (built on
  OpenStreetMap) knows small towns and villages — for example
  Molyko, Mile 16 and Muea inside Buea, Cameroon, which Open-Meteo
  geocoding does not list at all. No API key anywhere, so no secret
  ever sits in this public repo. Matching places appear as
  suggestions under the search bar, so the user picks the exact
  village, not just a city with a similar name.
  Then renderCurrentWeather() fills the big card and the metric boxes,
  renderForecast() builds the 5 forecast cards with Array.map(), and
  the page background changes to match the sky: sunny, rainy,
  cloudy or night.

  Every network step is wrapped in try / catch, so a wrong city name
  or a dropped connection shows a friendly message instead of a
  broken page. The last good weather stays on screen.
*/

"use strict";

/* ------------------------------------------------------------------ */
/* 1. Small helpers: loading spinner, error box, theme                 */
/* ------------------------------------------------------------------ */

// The four sky themes defined in css/styles.css.
const THEMES = ["theme-sunny", "theme-rainy", "theme-cloudy", "theme-night"];

// Switch the whole page background by swapping ONE class on <body>.
// The sky-preview buttons are kept in sync here, in this ONE place,
// so the highlighted button always shows the sky actually on screen —
// whether the theme came from live weather or a manual preview tap.
function setTheme(themeName) {
  if (!THEMES.includes(themeName)) return;
  document.body.classList.remove(...THEMES);
  document.body.classList.add(themeName);

  document.querySelectorAll(".sky-button").forEach((button) => {
    button.setAttribute(
      "aria-pressed",
      button.dataset.theme === themeName ? "true" : "false"
    );
  });
}

/*
  Sky preview (bonus feature): the four buttons under the forecast
  let the user navigate the skies by hand — Sunny, Rainy, Cloudy,
  Night. Tapping one is a manual override of the background only;
  the weather data on screen does not change. The next successful
  city search calls renderCurrentWeather(), which calls setTheme()
  with the live condition, so automatic control takes over again
  and the button highlight follows.
*/
function wireSkyPreview() {
  document.querySelectorAll(".sky-button").forEach((button) => {
    button.addEventListener("click", () => setTheme(button.dataset.theme));
  });
}

function showLoading() {
  document.getElementById("loading").hidden = false;
  // Stop double-searches while a request is already running.
  document.getElementById("search-button").disabled = true;
}

function hideLoading() {
  document.getElementById("loading").hidden = true;
  document.getElementById("search-button").disabled = false;
}

function showError(message) {
  const box = document.getElementById("error-message");
  // textContent, never innerHTML: the message may contain the city
  // name the user typed, and typed text must never become code.
  box.textContent = message;
  box.hidden = false;
}

function hideError() {
  document.getElementById("error-message").hidden = true;
}

/* ------------------------------------------------------------------ */
/* 2. Weather codes: turning Open-Meteo numbers into words + pictures  */
/* ------------------------------------------------------------------ */

/*
  Open-Meteo reports the condition as a WMO weather code (a number):
  0 = clear sky, 2 = partly cloudy, 61 = rain, 95 = thunderstorm...
  getWeatherInfo() translates one code into everything the page needs:
    label  the words shown to the user ("Light rain")
    icon   which inline SVG to draw ("rain")
    theme  which sky background to use ("theme-rainy")
  isDay is 1 in daytime, 0 at night, so a clear night gets a moon
  and the night sky instead of a sun.
*/
function getWeatherInfo(code, isDay) {
  const day = isDay === 1 || isDay === true;

  // Rain, drizzle, snow and storms always get the rainy sky,
  // even at night — the weather matters more than the clock.
  const rainy = (label, icon) => ({ label, icon, theme: "theme-rainy" });
  // Dry conditions follow the clock: night sky after dark.
  const dry = (label, icon, dayTheme) => ({
    label: day ? label : label.replace("Sunny", "Clear night"),
    icon: day ? icon : icon === "sunny" ? "night" : icon,
    theme: day ? dayTheme : "theme-night",
  });

  switch (code) {
    case 0:
      return dry("Sunny", "sunny", "theme-sunny");
    case 1:
      return dry("Mainly sunny", "sunny", "theme-sunny");
    case 2:
      return dry("Partly cloudy", "partly-cloudy", "theme-sunny");
    case 3:
      return dry("Overcast", "cloudy", "theme-cloudy");
    case 45:
    case 48:
      return dry("Foggy", "fog", "theme-cloudy");
    case 51:
    case 53:
    case 55:
      return rainy("Drizzle", "rain");
    case 56:
    case 57:
      return rainy("Freezing drizzle", "rain");
    case 61:
      return rainy("Light rain", "rain");
    case 63:
      return rainy("Rain", "rain");
    case 65:
      return rainy("Heavy rain", "rain");
    case 66:
    case 67:
      return rainy("Freezing rain", "rain");
    case 71:
    case 73:
    case 75:
      return rainy("Snow", "snow");
    case 77:
      return rainy("Snow grains", "snow");
    case 80:
    case 81:
      return rainy("Rain showers", "rain");
    case 82:
      return rainy("Violent rain showers", "rain");
    case 85:
    case 86:
      return rainy("Snow showers", "snow");
    case 95:
      return rainy("Thunderstorm", "storm");
    case 96:
    case 99:
      return rainy("Thunderstorm with hail", "storm");
    default:
      return dry("Unknown conditions", "cloudy", "theme-cloudy");
  }
}

/*
  The condition icons, drawn as inline SVG strings.
  They are OUR OWN trusted markup (never user input), so putting
  them into the page with innerHTML is safe.
*/
const ICONS = {
  sunny: `
    <circle cx="32" cy="30" r="14" fill="#f6b84b"/>
    <g stroke="#f6b84b" stroke-width="4" stroke-linecap="round">
      <line x1="32" y1="6" x2="32" y2="12"/><line x1="32" y1="48" x2="32" y2="54"/>
      <line x1="8" y1="30" x2="14" y2="30"/><line x1="50" y1="30" x2="56" y2="30"/>
      <line x1="15" y1="13" x2="19" y2="17"/><line x1="45" y1="43" x2="49" y2="47"/>
      <line x1="49" y1="13" x2="45" y2="17"/><line x1="19" y1="43" x2="15" y2="47"/>
    </g>`,
  "partly-cloudy": `
    <circle cx="25" cy="24" r="11" fill="#f6b84b"/>
    <g stroke="#f6b84b" stroke-width="3.5" stroke-linecap="round">
      <line x1="25" y1="5" x2="25" y2="10"/><line x1="6" y1="24" x2="11" y2="24"/>
      <line x1="12" y1="11" x2="15" y2="14"/><line x1="38" y1="11" x2="35" y2="14"/>
    </g>
    <path d="M18 52h29a10 10 0 0 0 1-20 16 16 0 0 0-30 4 9 9 0 0 0 0 16z" fill="#fff7ea"/>`,
  cloudy: `
    <path d="M17 44h30a11 11 0 0 0 1-22 17 17 0 0 0-32 5 10 10 0 0 0 1 17z" fill="#e8edf2"/>
    <path d="M23 52h25a8 8 0 0 0 0-16" fill="none" stroke="#c7d2dc" stroke-width="4" stroke-linecap="round"/>`,
  fog: `
    <path d="M17 36h30a11 11 0 0 0 1-22 17 17 0 0 0-32 5 10 10 0 0 0 1 17z" fill="#e8edf2"/>
    <g stroke="#c7d2dc" stroke-width="4" stroke-linecap="round">
      <line x1="16" y1="46" x2="48" y2="46"/><line x1="20" y1="54" x2="44" y2="54"/>
    </g>`,
  rain: `
    <path d="M17 38h30a11 11 0 0 0 1-22 17 17 0 0 0-32 5 10 10 0 0 0 1 17z" fill="#fff7ea"/>
    <g stroke="#8fd0f2" stroke-width="4" stroke-linecap="round">
      <line x1="24" y1="44" x2="21" y2="54"/><line x1="34" y1="44" x2="31" y2="54"/>
      <line x1="44" y1="44" x2="41" y2="54"/>
    </g>`,
  snow: `
    <path d="M17 38h30a11 11 0 0 0 1-22 17 17 0 0 0-32 5 10 10 0 0 0 1 17z" fill="#fff7ea"/>
    <g fill="#dff2ff">
      <circle cx="23" cy="48" r="3"/><circle cx="33" cy="53" r="3"/><circle cx="43" cy="48" r="3"/>
    </g>`,
  storm: `
    <path d="M17 38h30a11 11 0 0 0 1-22 17 17 0 0 0-32 5 10 10 0 0 0 1 17z" fill="#dfe6ee"/>
    <path d="M34 40 26 53h6l-3 9 11-14h-6l4-8z" fill="#f6b84b"/>`,
  night: `
    <path d="M42 8a20 20 0 1 0 14 29A22 22 0 0 1 42 8z" fill="#f3d98b"/>
    <path d="M18 14l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fff7ea"/>`,
};

function iconSvg(iconName, className) {
  const drawing = ICONS[iconName] || ICONS.cloudy;
  return `<svg class="${className}" viewBox="0 0 64 64" aria-hidden="true" focusable="false">${drawing}</svg>`;
}

/* ------------------------------------------------------------------ */
/* 3. The two API calls                                                */
/* ------------------------------------------------------------------ */

/*
  Call 1 — place search: turn a typed name into coordinates.

  Why TWO sources? Open-Meteo geocoding is excellent for cities,
  but it does not list small towns and villages. Searching
  "Molyko" (a quarter/village inside Buea, Cameroon) returns no
  results there at all. Photon, a free geocoder built on
  OpenStreetMap, DOES know Molyko, Mile 16, Muea and thousands of
  other villages, because local people mapped them.

  So searchPlaces() asks both, merges the answers into one list of
  normalised place objects, removes duplicates, and puts exact
  name matches first. Every place looks the same to the rest of
  the app, whichever source found it:
    { name, displayName, detail, label,
      latitude, longitude, timezone, source }
  Example: name "Molyko", displayName "Molyko, Buea",
  detail "Southwest, Cameroon",
  label "Molyko, Buea, Southwest, Cameroon".
*/

// Photon sometimes returns a country in its local language
// ("Cameroun"). The country code lets the browser translate it
// to English ("Cameroon") with no lookup table of our own.
function englishCountry(country, countryCode) {
  if (countryCode) {
    try {
      const name = new Intl.DisplayNames(["en"], { type: "region" })
        .of(countryCode.toUpperCase());
      if (name) return name;
    } catch (error) {
      // Unknown code: keep the name the API gave us.
    }
  }
  return country || "";
}

// Build the display strings once, here, so rendering stays simple.
function makePlace({ name, city, region, country, latitude, longitude, timezone, source }) {
  const displayName =
    city && city.toLowerCase() !== name.toLowerCase()
      ? `${name}, ${city}`
      : name;
  const detail = [region, country].filter(Boolean).join(", ");
  const label = [displayName, region, country].filter(Boolean).join(", ");
  return {
    name,
    displayName,
    detail,
    label,
    latitude,
    longitude,
    timezone: timezone || null,
    source,
  };
}

// Source A: Open-Meteo geocoding. Strong on cities and towns,
// and it also returns each place's timezone.
async function searchOpenMeteo(name) {
  const url =
    "https://geocoding-api.open-meteo.com/v1/search" +
    `?name=${encodeURIComponent(name)}&count=5&language=en&format=json`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Geocoding failed with status ${response.status}`);
  }

  const data = await response.json();
  // Unknown places come back with NO "results" key at all.
  if (!data.results) return [];

  return data.results.map((result) =>
    makePlace({
      name: result.name,
      city: null,
      region: result.admin1,
      country: englishCountry(result.country, result.country_code),
      latitude: result.latitude,
      longitude: result.longitude,
      timezone: result.timezone,
      source: "open-meteo",
    })
  );
}

/*
  Source B: Photon (OpenStreetMap). Strong on villages, quarters
  and neighbourhoods. Photon also returns businesses and landmarks
  (a stadium, a hospital, a road), so we keep only place-like
  results: osm_key "place" (city, town, village, hamlet, suburb,
  locality...) or a place-like type. Weather for "Molyko Stadium"
  is really weather for Molyko, and the village itself is in the
  list anyway.
  Note Photon coordinates are [longitude, latitude] — the opposite
  order from most APIs. Getting that backwards would put Molyko
  in the ocean, so it is spelled out below.
*/
const PHOTON_PLACE_TYPES = ["city", "district", "locality", "county", "state", "country"];

async function searchPhoton(name) {
  const url =
    "https://photon.komoot.io/api/" +
    `?q=${encodeURIComponent(name)}&limit=8&lang=en`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Photon failed with status ${response.status}`);
  }

  const data = await response.json();
  const features = (data && data.features) || [];

  return features
    .filter((feature) => {
      const props = feature.properties || {};
      return (
        props.name &&
        feature.geometry &&
        Array.isArray(feature.geometry.coordinates) &&
        (props.osm_key === "place" || PHOTON_PLACE_TYPES.includes(props.type))
      );
    })
    .map((feature) => {
      const props = feature.properties;
      const [longitude, latitude] = feature.geometry.coordinates;
      return makePlace({
        name: props.name,
        city: props.city || props.district || null,
        region: props.state || props.county || null,
        country: englishCountry(props.country, props.countrycode),
        latitude,
        longitude,
        timezone: null, // forecast response supplies it (timezone=auto)
        source: "photon",
      });
    });
}

/*
  Merge both sources into one clean list.
  Promise.allSettled means one source being down does not kill the
  search — the other source can still answer. Only if BOTH fail
  do we throw, so the caller can say "no connection" instead of
  the misleading "place not found".
*/
async function searchPlaces(name) {
  const [openMeteo, photon] = await Promise.allSettled([
    searchOpenMeteo(name),
    searchPhoton(name),
  ]);

  if (openMeteo.status === "rejected" && photon.status === "rejected") {
    throw new Error("Both place-search services failed");
  }

  const merged = [
    ...(openMeteo.status === "fulfilled" ? openMeteo.value : []),
    ...(photon.status === "fulfilled" ? photon.value : []),
  ];

  // Dedupe: same name at (nearly) the same spot from both sources
  // is one place. Coordinates rounded to 2 decimals ≈ 1 km.
  const seen = new Set();
  const unique = merged.filter((place) => {
    const key =
      `${place.name.toLowerCase()}|` +
      `${place.latitude.toFixed(2)}|${place.longitude.toFixed(2)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  // Exact name matches first: typing "Molyko" should surface the
  // village Molyko above "Molyko Avenue" style near-matches.
  const wanted = name.split(",")[0].trim().toLowerCase();
  unique.sort((a, b) => {
    const aExact = a.name.toLowerCase() === wanted ? 0 : 1;
    const bExact = b.name.toLowerCase() === wanted ? 0 : 1;
    return aExact - bExact;
  });

  return unique.slice(0, 8);
}

// Kept for compatibility: first matching place, or null.
async function searchCity(name) {
  const places = await searchPlaces(name);
  return places.length > 0 ? places[0] : null;
}

/*
  Call 2 — forecast: turn coordinates into weather.
  current= asks for the measurements the brief names (temperature,
  humidity, wind, pressure) plus feels-like and day/night.
  daily= asks for the 5-day forecast ingredients, sunrise and sunset.
  pressure_msl is pressure adjusted to sea level — the standard
  reported value. (Raw surface pressure in mountainous Buea reads
  ~920 hPa, which looks like an error to anyone checking.)
  timezone=auto makes every time local to the searched city.
  forecast_days=5 gives today plus the next four days: 5 cards total.
*/
async function fetchWeather(latitude, longitude) {
  const params = new URLSearchParams({
    latitude,
    longitude,
    current:
      "temperature_2m,relative_humidity_2m,apparent_temperature," +
      "is_day,weather_code,pressure_msl,wind_speed_10m,wind_direction_10m",
    daily:
      "weather_code,temperature_2m_max,temperature_2m_min," +
      "precipitation_probability_max,sunrise,sunset",
    timezone: "auto",
    forecast_days: "5",
  });

  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
  if (!response.ok) {
    throw new Error(`Forecast failed with status ${response.status}`);
  }
  return response.json();
}

/* ------------------------------------------------------------------ */
/* 4. Formatting helpers                                               */
/* ------------------------------------------------------------------ */

// Open-Meteo local times look like "2026-12-31T10:15" (already in the
// city's timezone). We format the clock part by hand so the browser
// never shifts it into the visitor's own timezone.
function formatLocalTime(isoLocal) {
  if (!isoLocal || !isoLocal.includes("T")) return "";
  const [hourText, minuteText] = isoLocal.split("T")[1].split(":");
  let hour = Number(hourText);
  const suffix = hour >= 12 ? "PM" : "AM";
  hour = hour % 12 || 12;
  return `${hour}:${minuteText} ${suffix}`;
}

// "2026-12-31" -> "Thu". Built from year/month/day parts so the
// weekday is the city's calendar day, not a timezone-shifted one.
function formatWeekday(isoDate) {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-GB", {
    weekday: "short",
  });
}

// Wind direction in degrees -> compass words (0 = from the north).
function compassPoint(degrees) {
  if (degrees === null || degrees === undefined) return "";
  const points = [
    "the north", "the north-east", "the east", "the south-east",
    "the south", "the south-west", "the west", "the north-west",
  ];
  return points[Math.round(degrees / 45) % 8];
}

function humidityNote(percent) {
  if (percent >= 80) return "Very humid air";
  if (percent >= 60) return "Humid air";
  if (percent >= 40) return "Comfortable air";
  return "Dry air";
}

function pressureNote(hPa) {
  if (hPa >= 1020) return "High — settled weather";
  if (hPa <= 1000) return "Low — unsettled weather";
  return "Steady";
}

/*
  Live local clock for the displayed city.

  IMPORTANT: the API's current.time is the time the weather was
  OBSERVED, rounded to a 15-minute step (for example 10:15). Showing
  that as "local time" looks frozen and disagrees with a real clock.
  So instead we take the city's timezone (for example
  "Africa/Douala" for Buea, "Europe/London" for London) and let the
  browser compute the true current time in that timezone, updating
  every second. Searching a new city restarts the clock in the new
  timezone; the old interval is always cleared first, so intervals
  never stack up.
*/
let clockTimer = null;
let clockTimeZone = null;
let clockUtcOffsetSeconds = null;

function formatClockNow() {
  const now = new Date();

  // Preferred path: the browser knows every timezone by name,
  // including daylight-saving changes.
  if (clockTimeZone) {
    try {
      const time = new Intl.DateTimeFormat("en-GB", {
        timeZone: clockTimeZone,
        hour: "numeric",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      }).format(now);
      const date = new Intl.DateTimeFormat("en-GB", {
        timeZone: clockTimeZone,
        weekday: "short",
        day: "numeric",
        month: "short",
      }).format(now);
      return `Local time ${time.toUpperCase()} · ${date}`;
    } catch (error) {
      // Unknown timezone name: fall through to the offset path below.
      clockTimeZone = null;
    }
  }

  // Fallback: shift UTC by the city's offset from the API, then read
  // the UTC fields of the shifted time. Still ticks every second.
  if (clockUtcOffsetSeconds !== null && clockUtcOffsetSeconds !== undefined) {
    const shifted = new Date(now.getTime() + clockUtcOffsetSeconds * 1000);
    const time = new Intl.DateTimeFormat("en-GB", {
      timeZone: "UTC",
      hour: "numeric",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    }).format(shifted);
    const date = new Intl.DateTimeFormat("en-GB", {
      timeZone: "UTC",
      weekday: "short",
      day: "numeric",
      month: "short",
    }).format(shifted);
    return `Local time ${time.toUpperCase()} · ${date}`;
  }

  return "Local time —";
}

function tickClock() {
  document.getElementById("local-time").textContent = formatClockNow();
}

function startLiveClock(place, data) {
  // Forecast response timezone wins; geocoding timezone is backup.
  clockTimeZone = (data && data.timezone) || (place && place.timezone) || null;
  clockUtcOffsetSeconds =
    data && data.utc_offset_seconds !== undefined
      ? data.utc_offset_seconds
      : null;

  // Restart cleanly on every city change: never two intervals.
  if (clockTimer !== null) clearInterval(clockTimer);
  tickClock();
  clockTimer = setInterval(tickClock, 1000);
}

/* ------------------------------------------------------------------ */
/* 5. Rendering: putting the data on the page                          */
/* ------------------------------------------------------------------ */

/*
  Fill the big card and the four metric boxes.
  Every value from the API or the user goes in with textContent,
  so a city name can never inject markup into the page.
*/
function renderCurrentWeather(data, place) {
  const current = data.current;
  const info = getWeatherInfo(current.weather_code, current.is_day);

  // "Molyko, Buea" for a village, plain "London" for a city,
  // with region + country underneath: "Southwest, Cameroon".
  document.getElementById("city-name").textContent =
    place.displayName || place.name;
  document.getElementById("country-name").textContent =
    place.detail ||
    [place.admin1, place.country].filter(Boolean).join(", ");
  // Live ticking clock in this city's timezone (not the API's
  // 15-minute observation timestamp — see startLiveClock above).
  startLiveClock(place, data);
  document.getElementById("temperature").textContent =
    Math.round(current.temperature_2m);
  document.getElementById("condition").textContent = info.label;
  document.getElementById("feels-like").textContent =
    `${Math.round(current.apparent_temperature)}°C`;
  document.getElementById("condition-icon").innerHTML =
    iconSvg(info.icon, "condition-icon-svg");

  document.getElementById("humidity").textContent =
    `${Math.round(current.relative_humidity_2m)}%`;
  document.getElementById("humidity-note").textContent =
    humidityNote(current.relative_humidity_2m);

  document.getElementById("wind-speed").textContent =
    `${Math.round(current.wind_speed_10m)} km/h`;
  document.getElementById("wind-direction").textContent =
    `From ${compassPoint(current.wind_direction_10m)}`;

  document.getElementById("pressure").textContent =
    `${Math.round(current.pressure_msl)} hPa`;
  document.getElementById("pressure-note").textContent =
    pressureNote(current.pressure_msl);

  // Sunrise / sunset are the first entries of the daily arrays.
  document.getElementById("sun-times").textContent =
    `${formatLocalTime(data.daily.sunrise[0])} · ` +
    `${formatLocalTime(data.daily.sunset[0])}`;

  // The sky itself: one class swap recolours the whole page.
  setTheme(info.theme);
}

/*
  Build the 5 forecast cards.
  Open-Meteo sends the forecast as parallel arrays:
    daily.time[0..4], daily.temperature_2m_max[0..4], ...
  First Array.map() zips them into one object per day, then a second
  Array.map() turns each day object into a card element — exactly
  the Array.map() approach the brief asks for.
  Cards are 5 in total: Today plus the next four days.
*/
function renderForecast(daily) {
  const days = daily.time.map((date, index) => ({
    date,
    code: daily.weather_code[index],
    high: daily.temperature_2m_max[index],
    low: daily.temperature_2m_min[index],
    rainChance: daily.precipitation_probability_max[index],
  }));

  const cards = days.map((day, index) => {
    // Forecast cards describe the whole day, so use daytime icons.
    const info = getWeatherInfo(day.code, 1);

    const card = document.createElement("article");
    card.className = "forecast-card glass";

    const title = document.createElement("h3");
    title.textContent = index === 0 ? "Today" : formatWeekday(day.date);

    const iconHolder = document.createElement("div");
    iconHolder.innerHTML = iconSvg(info.icon, "forecast-icon");

    const condition = document.createElement("p");
    condition.className = "forecast-condition";
    condition.textContent = info.label;

    const temps = document.createElement("p");
    temps.className = "forecast-temps";
    const high = document.createElement("strong");
    high.textContent = `${Math.round(day.high)}°`;
    const low = document.createElement("span");
    low.textContent = ` ${Math.round(day.low)}°`;
    temps.append(high, low);

    const rain = document.createElement("p");
    rain.className = "forecast-rain";
    rain.textContent =
      day.rainChance === null || day.rainChance === undefined
        ? "Rain —"
        : `Rain ${Math.round(day.rainChance)}%`;

    card.append(title, iconHolder, condition, temps, rain);
    return card;
  });

  document.getElementById("forecast-grid").replaceChildren(...cards);
}

/* ------------------------------------------------------------------ */
/* 6. Putting it together: one search, start to finish                 */
/* ------------------------------------------------------------------ */

/*
  loadPlace() shows weather for ONE chosen place:
    spinner ON -> forecast -> render -> spinner OFF.
  The finally block guarantees the spinner stops even when
  something fails. On any failure the previous weather stays
  visible and only the error box appears.
*/
async function loadPlace(place) {
  showLoading();
  hideError();
  hideSuggestions();

  try {
    const weather = await fetchWeather(place.latitude, place.longitude);
    renderCurrentWeather(weather, place);
    renderForecast(weather.daily);
    // Show exactly which place is on screen, e.g. "Molyko, Buea".
    document.getElementById("city-input").value = place.displayName;
  } catch (error) {
    // Network down, API unreachable, bad response — one calm message.
    console.error("SkyCast could not load weather:", error);
    showError(
      "Could not reach the weather service. " +
        "Check your internet connection and try again."
    );
  } finally {
    hideLoading();
  }
}

/*
  loadCity(name) searches by typed name. Rules:
    - No match in either source -> friendly "not found" guidance.
    - One match, or an exact name match -> load it directly.
      (Typing "Molyko" loads the village Molyko immediately.)
    - Several different places, none exact -> show the suggestions
      list and let the user pick, instead of guessing wrong.
*/
async function loadCity(name) {
  showLoading();
  hideError();

  let places;
  try {
    places = await searchPlaces(name);
  } catch (error) {
    console.error("SkyCast could not search places:", error);
    showError(
      "Could not reach the weather service. " +
        "Check your internet connection and try again."
    );
    hideLoading();
    return;
  }
  hideLoading();

  if (places.length === 0) {
    showError(
      `Place not found: “${name}”. Check the spelling, or add the ` +
        "city or country — for example, “Molyko, Buea”."
    );
    return;
  }

  const wanted = name.split(",")[0].trim().toLowerCase();
  const exact = places.find((place) => place.name.toLowerCase() === wanted);

  if (exact || places.length === 1) {
    await loadPlace(exact || places[0]);
    return;
  }

  // Ambiguous: several places, none an exact match. Ask, don't guess.
  renderSuggestions(places);
  showError(
    `Several places match “${name}”. Pick the exact one from the list.`
  );
}

/* ------------------------------------------------------------------ */
/* 7. Suggestions dropdown: pick the exact town or village             */
/* ------------------------------------------------------------------ */

/*
  As the user types (3+ characters), matching places appear under
  the search bar: "Molyko, Buea — Southwest, Cameroon". Clicking
  one, or arrowing to it and pressing Enter, loads that exact
  place. Typing is debounced (we wait ~400 ms after the last
  keystroke) so we never spam the free search services.
*/
let suggestionPlaces = [];
let activeSuggestion = -1;
let suggestionTimer = null;
let suggestionRequest = 0; // guards against slow, stale responses

function hideSuggestions() {
  const list = document.getElementById("suggestions");
  list.hidden = true;
  list.replaceChildren();
  suggestionPlaces = [];
  activeSuggestion = -1;
  const input = document.getElementById("city-input");
  input.setAttribute("aria-expanded", "false");
  input.removeAttribute("aria-activedescendant");
}

function setActiveSuggestion(index) {
  activeSuggestion = index;
  const items = document.querySelectorAll(".suggestion");
  items.forEach((item, i) => {
    item.classList.toggle("suggestion-active", i === index);
    item.setAttribute("aria-selected", i === index ? "true" : "false");
  });
  const input = document.getElementById("city-input");
  if (index >= 0 && items[index]) {
    input.setAttribute("aria-activedescendant", items[index].id);
    items[index].scrollIntoView({ block: "nearest" });
  } else {
    input.removeAttribute("aria-activedescendant");
  }
}

function renderSuggestions(places) {
  const list = document.getElementById("suggestions");
  suggestionPlaces = places;
  activeSuggestion = -1;

  if (places.length === 0) {
    hideSuggestions();
    return;
  }

  const items = places.map((place, index) => {
    const item = document.createElement("li");
    item.className = "suggestion";
    item.id = `suggestion-${index}`;
    item.setAttribute("role", "option");
    item.setAttribute("aria-selected", "false");

    const name = document.createElement("span");
    name.className = "suggestion-name";
    name.textContent = place.displayName;

    const detail = document.createElement("span");
    detail.className = "suggestion-detail";
    detail.textContent = place.detail;

    item.append(name, detail);
    // mousedown (not click) so the pick lands before the input
    // loses focus and the list would close.
    item.addEventListener("mousedown", (event) => {
      event.preventDefault();
      loadPlace(place);
    });
    return item;
  });

  list.replaceChildren(...items);
  list.hidden = false;
  document.getElementById("city-input").setAttribute("aria-expanded", "true");
}

function wireSuggestions() {
  const input = document.getElementById("city-input");

  input.addEventListener("input", () => {
    const query = input.value.trim();
    clearTimeout(suggestionTimer);

    if (query.length < 3) {
      hideSuggestions();
      return;
    }

    // Debounce: only search when typing pauses. Fair use of the
    // free services, and fewer flickering half-typed results.
    const request = ++suggestionRequest;
    suggestionTimer = setTimeout(async () => {
      try {
        const places = await searchPlaces(query);
        // A newer keystroke already started another search:
        // this response is stale, ignore it.
        if (request !== suggestionRequest) return;
        if (document.activeElement === input) renderSuggestions(places);
      } catch (error) {
        // Suggestions are a helper, not the main path: stay quiet
        // here; pressing Search will surface any real problem.
        if (request === suggestionRequest) hideSuggestions();
      }
    }, 400);
  });

  // Keyboard: arrows move, Enter picks the highlighted place,
  // Escape closes the list.
  input.addEventListener("keydown", (event) => {
    if (suggestionPlaces.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveSuggestion(
        Math.min(activeSuggestion + 1, suggestionPlaces.length - 1)
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveSuggestion(Math.max(activeSuggestion - 1, -1));
    } else if (event.key === "Enter" && activeSuggestion >= 0) {
      event.preventDefault();
      loadPlace(suggestionPlaces[activeSuggestion]);
    } else if (event.key === "Escape") {
      hideSuggestions();
    }
  });

  // Close when focus leaves the search area entirely.
  document
    .querySelector(".search-wrap")
    .addEventListener("focusout", (event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) {
        // Small delay so a mousedown pick can complete first.
        setTimeout(hideSuggestions, 120);
      }
    });
}

// Search form: read the input, guard against empty searches, load.
document.getElementById("search-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const input = document.getElementById("city-input");
  const name = input.value.trim();

  if (!name) {
    showError("Type a town, village or city first — for example, “Molyko, Buea”.");
    input.focus();
    return;
  }

  // A highlighted suggestion wins over re-searching the typed text.
  if (activeSuggestion >= 0 && suggestionPlaces[activeSuggestion]) {
    loadPlace(suggestionPlaces[activeSuggestion]);
    return;
  }

  loadCity(name);
});

// Sky preview buttons work from the first paint, even while the
// first weather request is still loading.
wireSkyPreview();

// Suggestions dropdown: towns and villages appear as the user types.
wireSuggestions();

// First paint: load Buea, Cameroon so reviewers see live data
// immediately instead of an empty page.
loadCity("Buea");

// Exposed for testing and for Clinton to explore in the console.
window.SkyCast = {
  searchCity,
  searchPlaces,
  searchOpenMeteo,
  searchPhoton,
  loadPlace,
  renderSuggestions,
  fetchWeather,
  renderCurrentWeather,
  renderForecast,
  getWeatherInfo,
  loadCity,
  setTheme,
  wireSkyPreview,
  startLiveClock,
  formatClockNow,
};
