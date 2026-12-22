# Clinton Likuka — Developer Portfolio

A sleek, mobile-first developer portfolio showcasing my technical projects, résumé, tech stack and contact links. Built with plain semantic HTML5, modern CSS3 and vanilla JavaScript (ES6+) — no framework, no build step, no CDN dependencies, so it loads fast and deploys anywhere.

**Live site:** https://101clinton.github.io/developer-portfolio/

![Portfolio screenshot](https://101clinton.github.io/developer-portfolio/docs/screenshots/desktop.png)

## Features

- **Semantic HTML5 structure** — header, hero, about, skills grid, featured projects, résumé, contact, footer
- **Mobile-first responsive layout** — Flexbox and CSS Grid, with `min-width` media queries layering on tablet and desktop layouts
- **Dark / light theme toggle** — respects the system preference on first visit, persists the choice in `localStorage`, and sets the theme before first paint so there is no flash
- **Smooth scrolling navigation** — sticky header, active-section highlighting via `IntersectionObserver`
- **Mobile hamburger menu** — animated icon, closes on link click or `Escape`
- **Project modal popups** — native `<dialog>` element (Escape to close, backdrop click, focus returned to the button that opened it). Cards and modals are rendered from one data list in `js/script.js`, so they can never disagree
- **Scroll-reveal animations** — subtle, and disabled for `prefers-reduced-motion`
- **Accessible by default** — skip link, ARIA labels and states, visible focus rings, keyboard-friendly modal and menu, content visible even with JavaScript off
- **Printable résumé** — `resume.html` contains my full CV: professional summary, core technical skills, experience at ZENVATECH, CREATIVE INFINY and HUIB, selected projects (BusGo, Plex One, Kelcy), additional deployed products and education, with a print / save-as-PDF button
- **Contact form** — validated in JavaScript and delivered directly to my email through [Web3Forms](https://web3forms.com) (AJAX, so visitors never leave the page), with a honeypot field for spam bots

## Tech stack

| Area | Tools |
| --- | --- |
| Markup | HTML5 (semantic) |
| Styling | CSS3 — custom properties, Flexbox, Grid, `clamp()`, media queries |
| Behaviour | JavaScript (ES6+) — `IntersectionObserver`, `<dialog>`, `localStorage` |
| Hosting | Vercel or GitHub Pages |

## Project structure

```
developer-portfolio/
├── index.html              # Home page: hero, about, skills, projects, résumé, contact
├── resume.html             # Clean printable résumé
├── README.md               # Project documentation
├── .gitignore              # Files Git should not track
├── css/
│   └── styles.css          # All styling: variables, mobile-first layout, dark theme
├── js/
│   └── script.js           # All JavaScript: theme, menu, projects, modal, form
├── assets/
│   └── images/
│       ├── favicon.svg
│       └── clinton-likuka.jpg  # Portrait photo
└── docs/
    └── screenshots/        # Screenshots used in this README only
```

## Run locally

No install needed. Either open `index.html` in a browser, or serve the folder:

```bash
# Python
python3 -m http.server 8000

# or Node
npx serve .
```

Then visit `http://localhost:8000`.

## Deploy

**GitHub Pages**

1. Push this repository to GitHub (public).
2. Repository **Settings → Pages**.
3. Source: **Deploy from a branch**, branch `main`, folder `/ (root)`.
4. The site goes live at `https://<username>.github.io/<repository>/`.

**Vercel**

1. Push this repository to GitHub.
2. In Vercel, **Add New → Project** and import the repository.
3. Framework preset: **Other**. No build command, output directory `.`
4. Deploy — Vercel gives you a live URL and redeploys on every push.

## Customising

- **Contact form:** messages are delivered by Web3Forms using `CONFIG.web3formsAccessKey` at the top of `js/script.js` (a public alias for my inbox, not a secret).
- **Projects:** edit the `PROJECTS` array in `js/script.js` — cards and modals update together.
- **Colours:** change the custom properties at the top of `css/styles.css` (light theme in `:root`, dark in `[data-theme="dark"]`).

## Author

**Clinton Likuka** — software developer based in Cameroon, and founder of Clinstack Production Studios.

- GitHub: [@101clinton](https://github.com/101clinton)
- LinkedIn: [clintonlikuka](https://linkedin.com/in/clintonlikuka)
- Fiverr: [@bro_clinton](https://www.fiverr.com/bro_clinton)
- YouTube: [@clin_stack](https://www.youtube.com/@clin_stack)

---

> **Datheon submission copy:** this folder is the Task 1 source code submitted for the Datheon Full Stack Web Development Internship. It is identical to the deployed portfolio at https://101clinton.github.io/developer-portfolio/ (source: https://github.com/101clinton/developer-portfolio). The portrait and project-screenshot JPGs are served from that live site, so this copy displays exactly like the deployed version; all code, styles and SVG assets are included here in full.
