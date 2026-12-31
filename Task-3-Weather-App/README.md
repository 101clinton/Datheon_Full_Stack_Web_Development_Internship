# SkyCast — Live Weather App

**Datheon Full Stack Web Development Internship · Task 3**
Built by **Clinton Likuka**, Full Stack Developer, Buea, Cameroon.

Search any town, village or city in the world and see its live weather: temperature,
conditions with a dynamic icon, feels-like temperature, local time,
humidity, wind speed and direction, atmospheric pressure, sunrise and
sunset, and a 5-day forecast. The page background changes with the
sky — sunny, rainy, cloudy or night. Buea, Cameroon loads by default.

## Features, mapped to the brief

| Brief requirement | How SkyCast does it |
| --- | --- |
| Search any global city | Place search merges Open-Meteo geocoding (cities) with Photon/OpenStreetMap (small towns and villages), with a suggestions dropdown — e.g. Molyko, Mile 16 and Muea inside Buea all work |
| Current temperature | Hero card, rounded °C, plus feels-like |
| Conditions with dynamic icons | WMO weather code → label + inline SVG icon (sun, cloud, rain, snow, storm, fog, moon) |
| Humidity | Metric card with a plain-English note |
| Wind speed | Metric card, km/h plus compass direction |
| Atmospheric pressure | Metric card, sea-level pressure in hPa |
| 5-day forecast | 5 cards (Today + next 4 days): condition, high/low, rain chance |
| Loading spinner | Shown during every fetch; search button disabled meanwhile |
| Invalid city errors | Friendly "Place not found" message with guidance (add the city/country); previous weather stays visible |
| Dynamic background | Sunny / rainy / cloudy / night gradient from live condition + day/night |
| Async `fetch()` with try/catch | `async`/`await` throughout, network failures handled separately |
| Forecast cards with `Array.map()` | Parallel API arrays zipped, then mapped into card elements |
| Mobile responsive | Mobile-first layout, glass cards, tested at phone width |
| Bonus: sky preview | "See the sky change" panel under the forecast: Sunny / Rainy / Cloudy / Night buttons preview each sky instantly; the next city search returns the sky to live-weather control |

## Why Open-Meteo (and not OpenWeatherMap)?

The brief suggests OpenWeatherMap, which needs an **API key** —
effectively a password. This repository is public, so a key committed
here could be copied and abused by anyone.

[Open-Meteo](https://open-meteo.com/) is free and needs **no API key**,
while providing everything the brief asks for.

## How it works: place search, then weather

1. **Place search** — typed name → matching places with coordinates.
   Two free, keyless sources are merged and deduped, because no
   single one lists everywhere: Open-Meteo geocoding knows cities,
   while Photon (built on OpenStreetMap) knows small towns and
   villages. For example, Open-Meteo returns nothing for "Molyko",
   but Photon returns *Molyko, Buea, Southwest, Cameroon*.
   As the user types, matches appear in a suggestions dropdown
   (debounced, keyboard navigable) so the exact village can be
   picked. Businesses/landmarks from Photon are filtered out —
   only place-like results are kept.

   ```text
   https://geocoding-api.open-meteo.com/v1/search?name=Buea&count=5&language=en&format=json
   https://photon.komoot.io/api/?q=Molyko&limit=8&lang=en
   ```

2. **Forecast** — coordinates → current weather + 5-day forecast

   ```text
   https://api.open-meteo.com/v1/forecast?latitude=4.15&longitude=9.24
     &current=temperature_2m,relative_humidity_2m,apparent_temperature,
              is_day,weather_code,pressure_msl,wind_speed_10m,wind_direction_10m
     &daily=weather_code,temperature_2m_max,temperature_2m_min,
            precipitation_probability_max,sunrise,sunset
     &timezone=auto&forecast_days=5
   ```

`timezone=auto` makes every time local to the searched city.
`pressure_msl` is pressure adjusted to sea level, the standard
reported value (raw surface pressure in mountainous Buea reads
~920 hPa, which looks like an error).

The JavaScript is organised as small named functions a reviewer can
follow: `searchPlaces()` (merging `searchOpenMeteo()` and
`searchPhoton()`), `fetchWeather()`, `getWeatherInfo()`,
`renderCurrentWeather()`, `renderForecast()`, `showLoading()` /
`hideLoading()`, `showError()`, and `loadCity()` conducting the flow.
User and API text is inserted with `textContent`, never `innerHTML`,
so a city name can never inject markup into the page.

## Structure

```text
Task-3-Weather-App/
├── index.html      # Semantic page: header, search, current card,
│                   # metrics grid, 5-day forecast, footer
├── css/
│   └── styles.css  # Glass cards over a dynamic sky gradient;
│                   # .theme-sunny / .theme-rainy /
│                   # .theme-cloudy / .theme-night
├── js/
│   └── script.js   # Two Open-Meteo calls, rendering,
│                   # Array.map() forecast, loading/error states
├── README.md
└── WALKTHROUGH.md  # Plain-English explanation + reviewer Q&A
```

## How to run

No build step, no dependencies, no API key. Open `index.html` in a
browser (internet required for live data), or use the VS Code
**Live Server** extension.

Try: `Molyko`, `Mile 16`, `Muea`, `Buea`, `Douala`, `London`,
`Tokyo` — then try a made-up place
to see the error handling.

## Tech

HTML5 · CSS3 (custom properties, Grid, Flexbox, backdrop-filter) ·
JavaScript ES6+ (`async`/`await`, `fetch`, `Array.map()`) ·
Open-Meteo API · Photon/OpenStreetMap place search · Inline SVG icons

## Contact

- Portfolio: https://101clinton.github.io/developer-portfolio/
- GitHub: https://github.com/101clinton
- LinkedIn: https://www.linkedin.com/in/clintonlikuka
- Email: clintonlikuka@gmail.com

Weather data by [Open-Meteo](https://open-meteo.com/).
Place search by [Photon](https://photon.komoot.io/) / OpenStreetMap contributors.
