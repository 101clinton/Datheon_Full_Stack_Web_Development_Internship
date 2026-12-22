# TaskFlow — Productivity App

**Datheon Full Stack Web Development Internship · Task 2**  
Built by **Clinton Likuka**

TaskFlow is a responsive productivity application for creating, organising, editing, completing and deleting tasks. It runs entirely in the browser with vanilla HTML, CSS and JavaScript — no framework, no build step and no server.

> Screenshot: add a screenshot of the running app here before final submission.

## Features mapped to the brief

- [x] **Create** tasks with a title, category, due date and priority
- [x] **Read** tasks in a clear responsive list with total, active and completed counts
- [x] **Update** any task through an edit dialog
- [x] **Delete** individual tasks, with a confirmation prompt
- [x] Categories: **Work**, **Personal** and **Study**
- [x] Due dates, including **Due today** and **Overdue** badges
- [x] Mark tasks complete or active again, with a completion animation
- [x] Status filters: **All**, **Active** and **Completed**
- [x] Category filter and quick search
- [x] Drag-and-drop reordering, plus ↑ ↓ buttons for touch and keyboard users
- [x] Clear all completed tasks
- [x] Instant persistence with the browser `localStorage` API
- [x] Mobile-first responsive layout
- [x] Light and dark themes
- [x] Empty states for an empty list, no search matches and empty filters

Three sample tasks appear only on the first visit so the interface can be reviewed immediately. They can be edited or deleted like normal tasks and are not recreated after deletion.

## How to run

### Option 1 — open the file

Open `index.html` in a modern browser.

### Option 2 — Live Server

Open the project folder in VS Code, then start **Live Server** from `index.html`. This is the recommended way to review it because it behaves like a normally hosted page.

No installation or build command is required.

## Project structure

```text
Task-2-Productivity-App/
├── index.html          # Semantic page structure and forms
├── css/
│   └── styles.css      # Responsive layout, themes and animations
├── js/
│   └── script.js       # State, CRUD, filtering, drag-and-drop, storage
├── README.md           # Project documentation
└── WALKTHROUGH.md      # Plain-English explanation for review
```

## How it works

All tasks live in one JavaScript state array:

```js
let tasks = [];
```

Every change follows the same pattern:

1. Update the `tasks` array.
2. Call `saveToLocalStorage()`.
3. Call `renderTasks()` to redraw the visible list.

`saveToLocalStorage()` converts the array to JSON and stores it under the key `taskflow.tasks.v1`. On page load, `loadFromLocalStorage()` reads and parses that JSON, so tasks survive reloads and browser restarts on the same browser and device.

Filtering and searching do not delete data. They create a temporary visible list from the full `tasks` array, which is why clearing a search immediately brings tasks back.

## Technologies

- HTML5
- CSS3 — Grid, Flexbox, custom properties and transitions
- JavaScript ES6+
- DOM manipulation
- `localStorage` API
- HTML5 drag-and-drop

## Notes

- Data is stored locally in the browser; it is not sent to a server and does not sync between devices.
- User-entered titles are rendered with `textContent`, so HTML typed into a task is shown as text instead of being executed.
- Clearing the browser's site data will remove the saved tasks.
