# Datheon Full Stack Web Development Internship

**Clinton Likuka** — Full Stack Developer, Buea, Cameroon

This repository contains my completed tasks for the Datheon Full Stack Web Development Internship. The internship requires completing at least 2–3 of the 4 tasks — **this repository contains all 4 tasks, complete and ready for submission.** Each task is a complete, self-contained web application in its own folder, built with semantic HTML5, modern CSS3 and vanilla JavaScript (ES6+) — no framework, no build step, no server dependencies.

## Tasks

| # | Task | Status | Live demo |
| --- | --- | --- | --- |
| 1 | [Developer Portfolio](Task-1-Developer-Portfolio/) — responsive portfolio with dark/light theme, project modals, printable résumé and a working contact form | ✅ Complete | [101clinton.github.io/developer-portfolio](https://101clinton.github.io/developer-portfolio/) ([source repo](https://github.com/101clinton/developer-portfolio)) |
| 2 | [Productivity App (TaskFlow)](Task-2-Productivity-App/) — task CRUD with categories, due dates, filters, search, drag-and-drop reordering and `localStorage` persistence | ✅ Complete | Open `Task-2-Productivity-App/index.html` |
| 3 | [Weather App (SkyCast)](Task-3-Weather-App/) — live weather search for any city, current conditions with dynamic icons and sky themes, humidity/wind/pressure, 5-day forecast, loading and error states. Uses the free, keyless [Open-Meteo](https://open-meteo.com/) API so no secret key is exposed in this public repository | ✅ Complete | Open `Task-3-Weather-App/index.html` |
| 4 | [E-Commerce Store (ShopStack)](Task-4-E-Commerce-Store/) — live product catalog from FakeStoreAPI with search, category filtering, sorting, ratings/badges, a persistent slide-out cart drawer with quantity controls, tax/shipping/subtotal calculations and a simulated checkout confirmation | ✅ Complete | Open `Task-4-E-Commerce-Store/index.html` |

## Folder structure

```text
Datheon_Full_Stack_Web_Development_Internship/
├── README.md                        # This file
├── .gitignore
├── Task-1-Developer-Portfolio/
│   ├── index.html                   # Home: hero, about, skills, projects, résumé, contact
│   ├── resume.html                  # Clean printable résumé
│   ├── README.md
│   ├── css/styles.css
│   ├── js/script.js
│   └── assets/images/               # Favicon and tech-stack panels (SVG)
├── Task-2-Productivity-App/
│   ├── index.html                   # TaskFlow app
│   ├── README.md
│   ├── WALKTHROUGH.md               # How the app works, step by step
│   ├── css/styles.css
│   └── js/script.js
├── Task-3-Weather-App/
│   ├── index.html                   # SkyCast live weather app
│   ├── README.md
│   ├── WALKTHROUGH.md               # How the app works, step by step
│   ├── css/styles.css
│   └── js/script.js
└── Task-4-E-Commerce-Store/
    ├── index.html                   # ShopStack e-commerce store
    ├── README.md
    ├── WALKTHROUGH.md               # How the app works, step by step
    ├── css/styles.css
    └── js/script.js

## How to run

No installation or build step is needed for any task.

1. Clone this repository, or download it as a ZIP from GitHub.
2. Open a task folder and double-click `index.html` — or serve it with the VS Code **Live Server** extension for the best experience.
3. Task 1 is also deployed live: https://101clinton.github.io/developer-portfolio/

> Note on Task 1 images: the portrait and project-screenshot JPGs are served from the live portfolio site, so the copy in this repository displays exactly like the deployed version. All code, styles and SVG assets are included here in full.

## Tech used

- **HTML5** — semantic structure, accessible markup, native `<dialog>` modals
- **CSS3** — custom properties, Flexbox, Grid, mobile-first responsive design, transitions and animations, dark/light themes
- **JavaScript (ES6+)** — DOM manipulation, state management with plain arrays/objects, `localStorage` persistence, `IntersectionObserver`, event handling, drag-and-drop, `fetch` with async/await and try/catch (Open-Meteo API in Task 3, FakeStoreAPI in Task 4)

## Contact

- Portfolio: https://101clinton.github.io/developer-portfolio/
- GitHub: https://github.com/101clinton
- LinkedIn: https://www.linkedin.com/in/clintonlikuka
- Email: clintonlikuka@gmail.com
