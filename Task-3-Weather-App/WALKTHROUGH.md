# SkyCast Walkthrough — Task 3 in plain English

For Clinton: read this, then you can explain the whole app to a
Datheon reviewer in your own words. Nothing here is memorisation —
it is just what the code actually does.

## The one-sentence version

The user types a city, the app asks Open-Meteo "where is that city?",
then asks "what is the weather there?", then draws the answer —
and recolours the whole page to match the sky.

## Step by step, what happens on a search

1. **You type "London" and press Search.**
   The form handler trims spaces. If the box is empty, it shows
   "Type a city name first" and stops. No wasted network call.

2. **Spinner on.** `showLoading()` shows the loading spinner and
   disables the Search button, so nobody can fire five searches
   at once. `hideLoading()` runs in a `finally` block, which means
   the spinner stops **no matter what happens** — success, wrong
   city, or no internet.

3. **Call 1 — `searchCity("London")`.**
   Weather APIs do not understand city names; they understand
   coordinates. So first we call the geocoding endpoint, which
   returns London's latitude, longitude, country and timezone.
   If the city does not exist, Open-Meteo returns no `results`,
   `searchCity` returns `null`, and the app shows
   "Place not found" — **while keeping the previous city's weather
   on screen**. A typo should never blank the page.

4. **Call 2 — `fetchWeather(latitude, longitude)`.**
   One request asks for everything: current temperature, humidity,
   feels-like, day-or-night, condition code, pressure, wind speed
   and direction, plus 5 days of forecast, sunrise and sunset.
   `timezone=auto` means all times come back in the searched
   city's own timezone, not the visitor's.

5. **Translating the condition — `getWeatherInfo(code, isDay)`.**
   The API does not send words like "rainy". It sends a WMO code:
   `0` clear, `2` partly cloudy, `61` light rain, `95`
   thunderstorm. This function turns one code into three things:
   the label ("Light rain"), the icon to draw, and the background
   theme. Rain and storms always get the rainy sky; dry weather
   follows the clock, so a clear night shows a moon and the
   night gradient.

6. **Drawing — `renderCurrentWeather()` and `renderForecast()`.**
   The big card and metric boxes are filled by id, always with
   `textContent`. That matters: text typed by a user or sent by
   an API is treated as plain text, never as HTML code, so it
   cannot break or inject anything into the page.
   The forecast arrives as parallel arrays (all the dates in one
   list, all the highs in another...). The first `Array.map()`
   zips them into one object per day; the second `Array.map()`
   turns each day into a card. Five cards: **Today plus the next
   four days**.

7. **The sky changes.** `setTheme()` swaps one class on `<body>`
   — `theme-sunny`, `theme-rainy`, `theme-cloudy` or
   `theme-night` — and CSS variables recolour the gradient,
   the sun/moon orb and the glass cards together.
   Bonus: the **"See the sky change"** panel under the forecast
   lets the user preview all four skies by hand (Sunny / Rainy /
   Cloudy / Night buttons). That is a manual override of the
   background only — the next successful city search hands the
   sky back to the live weather, and the highlighted button
   always matches the sky on screen because `setTheme()` syncs
   the buttons every time it runs.

8. **If the internet fails**, the `catch` block shows a different
   message ("Could not reach the weather service...") because
   "city not found" and "no connection" are different problems
   and deserve different words.

On first load the app searches **Buea, Cameroon** automatically,
so a reviewer sees live data immediately instead of an empty page.

## Decisions worth being able to defend

- **Open-Meteo, not OpenWeatherMap.** OpenWeatherMap needs an API
  key — a password. This repo is public; a committed key can be
  stolen and abused. Open-Meteo is free, needs no key, and
  supplies every measurement in the brief.
- **Sea-level pressure (`pressure_msl`).** Buea sits ~860 m up,
  so raw surface pressure reads ~920 hPa and looks broken.
  Sea-level-adjusted pressure (~1015 hPa) is the standard value
  weather services report, so that is what we show.
- **Local time is a live clock, not the API timestamp.** The API's
  `current.time` is when the weather was observed, rounded to
  15 minutes (like `10:15`), so showing it looks frozen. Instead
  `startLiveClock()` takes the city's timezone (e.g. `Africa/Douala`
  for Buea, `Europe/London` for London) and uses
  `Intl.DateTimeFormat` with that `timeZone`, updating every second
  with `setInterval`. Searching a new city clears the old interval
  and restarts in the new timezone — Tokyo shows Tokyo time, ticking.
  Sunrise/sunset times are still formatted by hand from the API's
  local-time strings so the browser never shifts them.
- **Previous data survives errors.** A failed search only adds an
  error box; it never clears good weather already on screen.


## Small towns and villages (Molyko, Mile 16, Muea)

Open-Meteo geocoding only lists larger places: searching "Molyko"
there returns no results at all, even though Molyko is a real
village/quarter inside Buea. So `searchPlaces()` asks a second
free, keyless source as well — **Photon**, built on OpenStreetMap,
where local people have mapped small villages. Photon returns
*Molyko, Buea, Southwest, Cameroon* with exact coordinates, and
the same for Mile 16 and Muea.

Both answers are merged, deduped, and exact name matches are put
first. Photon also returns businesses and landmarks (Molyko
Stadium, a hospital), so only place-like results are kept.
As the user types, matches appear in a suggestions dropdown
(debounced ~400 ms, arrow keys + Enter work), so the exact
village can be picked. If several different places match and
none is exact, the app asks the user to pick instead of guessing.
The error message only appears when **neither** source knows the
place, and it suggests adding the city or country, e.g.
"Molyko, Buea". One honest limit: a village nobody has mapped in
OpenStreetMap yet still will not be found — no search can invent
coordinates for it.

## Five questions a reviewer may ask — and short answers

1. **"Walk me through a search."**
   "Two calls. Geocoding turns the city name into coordinates,
   then the forecast endpoint returns current weather and five
   days of daily data for those coordinates. Then I render the
   hero card, the metrics, and the forecast cards, and switch
   the background theme from the condition code."

2. **"Why is there no API key in your code?"**
   "Deliberately. The brief suggested OpenWeatherMap, but its key
   would sit in a public repo where anyone could copy it.
   Open-Meteo needs no key and gives the same data, so there is
   no secret to leak."

3. **"How do you handle a city that doesn't exist?"**
   "The geocoding response has no results, so `searchCity`
   returns null and I show a friendly 'City not found' message.
   The previous weather stays visible. Network failures are
   caught separately with a different message, and the spinner
   always stops because `hideLoading` is in a `finally` block."

4. **"Where is `Array.map()` used?"**
   "In `renderForecast`. The API sends parallel arrays, so the
   first map zips them into day objects and the second map turns
   each day into a forecast card element."

5. **"How does the background know it is raining in Tokyo?"**
   "The API returns a WMO weather code and an is-day flag.
   `getWeatherInfo` maps the code to a theme — rain codes get
   the rainy gradient, clear codes at night get the night
   gradient — and `setTheme` swaps one class on the body."

## Demo order (60 seconds)

1. Open the page — Buea loads live by itself.
2. Search **London** or **Tokyo** — point at the local time
   changing and the sky matching the conditions.
3. Search a made-up city — error appears, weather stays.
4. Resize to phone width — layout stacks cleanly.
5. Open `js/script.js` — show the named functions in order.
