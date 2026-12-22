'use strict';

/* ============================================================
   CONFIG — contact form delivery.
   The form sends messages directly to my email through
   Web3Forms (https://web3forms.com), a fast form-to-email
   service for static sites. The access key is a public
   alias for my inbox, not a secret password.
   ============================================================ */
const CONFIG = {
  web3formsAccessKey: '48bc4c6b-9abd-4b7a-882f-42d986313020',
  contactEmail: 'hebrewclinton5@gmail.com',
};

document.documentElement.classList.add('js');

/* ---------------- Featured projects (real repositories) ---------------- */
const PROJECTS = [
  {
    title: 'Clintonify AI',
    image: 'https://101clinton.github.io/developer-portfolio/assets/images/clintonify-ai.jpg',
    imageAlt: 'Screenshot of the Clintonify AI chat interface',
    tags: ['TypeScript', 'Python', 'Front end + back end'],
    summary: 'An AI web app split into two repositories: a TypeScript front end and a separate Python back end.',
    learned: 'This was my first project built as two halves that have to talk to each other, rather than one folder of pages. It taught me to think about where the interface ends and the server begins, and to keep each side in its own repository with its own setup.',
    links: [
      { label: 'Front end', url: 'https://github.com/101clinton/Clintonify-AI-Frontend' },
      { label: 'Back end', url: 'https://github.com/101clinton/Clintonify-AI-BACKEND' },
    ],
  },
  {
    title: 'AI Agency Site',
    image: 'https://101clinton.github.io/developer-portfolio/assets/images/ai-agency-site.jpg',
    imageAlt: 'Screenshot of the AI Agency Site homepage',
    tags: ['JavaScript', 'Responsive layout'],
    summary: 'A marketing website for an AI agency concept, built as a JavaScript project with its own build setup.',
    learned: 'Agency sites live or die on first impressions, so this one was practice in hierarchy: a strong hero, clear sections, and calls to action that stay obvious on a phone as well as a desktop.',
    links: [{ label: 'GitHub repo', url: 'https://github.com/101clinton/Agency--AI-site' }],
  },
  {
    title: 'Voting Poll App',
    image: 'https://101clinton.github.io/developer-portfolio/assets/images/voting-poll-app.jpg',
    imageAlt: 'Screenshot of the Voting Poll App results chart',
    tags: ['JavaScript', 'State & UI updates'],
    summary: 'A polling app where visitors cast a vote and see the results update.',
    learned: 'Small app, core lesson: keeping data and the screen in sync. Every vote has to update the counts, the percentages and the bars together, without the page ever showing stale numbers.',
    links: [{ label: 'GitHub repo', url: 'https://github.com/101clinton/Voting-Poll-App' }],
  },
  {
    title: 'Food Recipe App',
    image: 'https://101clinton.github.io/developer-portfolio/assets/images/food-recipe-app.jpg',
    imageAlt: 'Screenshot of the Food Recipe App search page',
    tags: ['HTML', 'CSS', 'JavaScript'],
    summary: 'A recipe browsing app built with plain HTML, CSS and JavaScript — no framework.',
    learned: 'Building without a framework shows you what the framework was doing for you: rendering lists by hand, wiring up events, and styling cards that still look good when the content length changes.',
    links: [{ label: 'GitHub repo', url: 'https://github.com/101clinton/Clinton-s-Food-recipee-app' }],
  },
];

/* Render the project cards from the data above, so the cards and
   the modal can never disagree with each other. */
const grid = document.querySelector('#projects-grid');
grid.innerHTML = PROJECTS.map((project, i) => `
  <article class="project-card reveal">
    <div class="project-media"><img src="${project.image}" alt="${project.imageAlt}" width="800" height="500" loading="lazy"></div>
    <p class="project-index">${String(i + 1).padStart(2, '0')}</p>
    <h3>${project.title}</h3>
    <p class="project-summary">${project.summary}</p>
    <ul class="tags">${project.tags.map((tag) => `<li>${tag}</li>`).join('')}</ul>
    <div class="project-links">
      <button class="btn btn-ghost" type="button" data-project="${i}">Details</button>
      <a class="btn btn-ghost" href="${project.links[0].url}" target="_blank" rel="noopener noreferrer">Code ↗</a>
    </div>
  </article>`).join('');

/* ---------------- Project modal ---------------- */
const modal = document.querySelector('#project-modal');
let lastFocused = null;

function openProject(index, trigger) {
  const project = PROJECTS[index];
  lastFocused = trigger;
  document.querySelector('#modal-index').textContent =
    `Project ${String(index + 1).padStart(2, '0')} / ${String(PROJECTS.length).padStart(2, '0')}`;
  document.querySelector('#modal-title').textContent = project.title;
  const modalImage = document.querySelector('#modal-image');
  modalImage.src = project.image;
  modalImage.alt = project.imageAlt;
  document.querySelector('#modal-tags').innerHTML =
    project.tags.map((tag) => `<li>${tag}</li>`).join('');
  document.querySelector('#modal-description').textContent = project.summary;
  document.querySelector('#modal-learned').textContent = project.learned;
  document.querySelector('#modal-actions').innerHTML = project.links.map((link) =>
    `<a class="btn btn-primary" href="${link.url}" target="_blank" rel="noopener noreferrer">${link.label} ↗</a>`).join('');
  modal.showModal();
  document.querySelector('#modal-close').focus();
}

grid.addEventListener('click', (event) => {
  const button = event.target.closest('[data-project]');
  if (button) openProject(Number(button.dataset.project), button);
});
document.querySelector('#modal-close').addEventListener('click', () => modal.close());
/* Click on the backdrop (the dialog itself, outside its content) closes it.
   Escape is handled natively by <dialog>. */
modal.addEventListener('click', (event) => { if (event.target === modal) modal.close(); });
modal.addEventListener('close', () => { if (lastFocused) lastFocused.focus(); });

/* ---------------- Dark / light theme ----------------
   The initial theme is set by a tiny script in <head> (saved choice,
   otherwise the system preference) so the page never flashes. */
const themeToggle = document.querySelector('#theme-toggle');
function syncThemeButton() {
  const isDark = document.documentElement.dataset.theme === 'dark';
  themeToggle.setAttribute('aria-pressed', String(isDark));
  themeToggle.setAttribute('aria-label', isDark ? 'Switch to light theme' : 'Switch to dark theme');
}
themeToggle.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  localStorage.setItem('theme', next);
  syncThemeButton();
});
syncThemeButton();

/* ---------------- Mobile menu ---------------- */
const menuBtn = document.querySelector('#menu-btn');
const nav = document.querySelector('#site-nav');

function setMenu(open) {
  nav.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.addEventListener('click', (event) => { if (event.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
});

/* ---------------- Active nav link + scroll reveal ----------------
   One IntersectionObserver pattern, used twice. */
const navLinks = new Map(
  [...nav.querySelectorAll('a[href^="#"]')].map((a) => [a.hash.slice(1), a]),
);
const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    navLinks.forEach((link) => link.classList.remove('active'));
    navLinks.get(entry.target.id)?.classList.add('active');
  });
}, { rootMargin: '-40% 0px -55% 0px' });
navLinks.forEach((_, id) => {
  const section = document.getElementById(id);
  if (section) sectionObserver.observe(section);
});

const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) { entry.target.classList.add('in'); revealObserver.unobserve(entry.target); }
  });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));

/* ---------------- Contact form ---------------- */
const form = document.querySelector('#contact-form');
const status = document.querySelector('#form-status');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const name = form.elements.name.value.trim();
  const email = form.elements.email.value.trim();
  const message = form.elements.message.value.trim();
  const button = form.querySelector('button[type="submit"]');

  if (form.elements.botcheck.checked) return; // bot caught by the honeypot

  if (!name || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    status.textContent = 'Please add your name, a valid email and a message.';
    status.classList.add('error');
    return;
  }
  status.classList.remove('error');
  status.textContent = 'Sending your message…';
  button.disabled = true;

  try {
    const response = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        access_key: CONFIG.web3formsAccessKey,
        name,
        email,
        message,
        subject: `Portfolio message from ${name}`,
        from_name: 'Clinton Likuka Portfolio',
        replyto: email,
      }),
    });
    const result = await response.json().catch(() => ({}));

    if (response.ok && result.success) {
      form.reset();
      status.textContent = 'Thank you! Your message has been sent directly to my email. I will reply soon.';
    } else {
      throw new Error(result.message || 'Submission failed');
    }
  } catch (error) {
    status.classList.add('error');
    status.innerHTML = 'Sorry, the message could not be sent. Please email me directly at ' +
      `<a href="mailto:${CONFIG.contactEmail}">${CONFIG.contactEmail}</a>.`;
  } finally {
    button.disabled = false;
  }
});

document.querySelector('#year').textContent = new Date().getFullYear();
