# Task 2 Walkthrough — How TaskFlow Works

Clinton, this is your plain-English guide to the app. Read it once, then try the actions in the browser while looking at `js/script.js`. The goal is that you can explain every part in your own words.

## 1. The big idea

The app has **one list of tasks** in JavaScript:

```js
let tasks = [];
```

That array is the single source of truth. The screen does not own the data — the array does. Every time something changes, the app does the same three steps:

1. Change the `tasks` array.
2. Save it with `saveToLocalStorage()`.
3. Redraw the screen with `renderTasks()`.

If you remember that pattern, you understand most of the project.

## 2. File structure

```text
Task-2-Productivity-App/
├── index.html
├── css/styles.css
├── js/script.js
├── README.md
└── WALKTHROUGH.md
```

- **`index.html`** contains the page structure: header, summary, add-task form, filters, task list and edit dialog.
- **`css/styles.css`** controls layout, colours, responsive behaviour, dark mode and animations.
- **`js/script.js`** contains the behaviour: state, CRUD, storage, filtering, search and drag-and-drop.

There is no framework and no server. Opening `index.html` is enough.

## 3. What one task looks like

Each task is a JavaScript object:

```js
{
  id: "unique-id",
  title: "Push the productivity app to GitHub",
  category: "Work",
  dueDate: "2026-12-23",
  priority: "Normal",
  completed: false,
  createdAt: 1234567890
}
```

- `id` identifies the task even if two tasks have the same title.
- `completed` is either `true` or `false`.
- `dueDate` is stored as `YYYY-MM-DD`, which makes date comparison simple.

## 4. CRUD, step by step

CRUD means **Create, Read, Update, Delete**.

### Create — `addTask()`

When the form is submitted:

1. JavaScript prevents the page from reloading with `event.preventDefault()`.
2. It checks that the title is not empty.
3. `addTask()` creates a task object.
4. `tasks.unshift(task)` puts it at the beginning of the array.
5. The app saves and re-renders.

### Read — `renderTasks()`

`renderTasks()` takes the tasks that match the current filters and builds one list item for each task. It also updates the Total, Active and Completed counts.

Task titles are inserted with `textContent`, not `innerHTML`. That is a safety choice: if somebody types HTML into a title, the browser displays it as text instead of running it.

### Update — `updateTask()`

Clicking **Edit** opens a dialog filled with that task's current values. Saving calls `updateTask()`, which uses `map()` to create a new array where only the matching task is changed.

In plain words: “Go through every task. If this is the one being edited, replace its details. Otherwise, leave it alone.”

### Delete — `deleteTask()`

Clicking **Delete** asks for confirmation, then `filter()` keeps every task except the deleted one. **Clear completed** uses the same idea to remove every task where `completed` is `true`.

### Complete — `toggleTask()`

Ticking the checkbox flips `completed` from `false` to `true`, or back again. A short CSS animation plays first so completing a task feels responsive instead of instant and flat.

## 5. Saving with localStorage

Two functions handle persistence:

```js
function saveToLocalStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}
```

`localStorage` can only store strings, so `JSON.stringify()` converts the array into a JSON string.

```js
function loadFromLocalStorage() {
  const savedTasks = localStorage.getItem(STORAGE_KEY);
  // ...
}
```

On startup, the app reads that string and converts it back with `JSON.parse()`.

Important detail: if `getItem()` returns `null`, this browser has never run the app, so three sample tasks are created. If it returns `"[]"`, the user deliberately deleted every task, so the samples are **not** recreated.

Because the data is in the browser, tasks survive reloads on the same browser and device. They do not sync to another phone or computer, and clearing site data removes them.

## 6. Filters and search

Three pieces of state control what is visible:

```js
let activeFilter = "all";
let activeCategory = "all";
let searchTerm = "";
```

`getVisibleTasks()` checks every task against:

- status: All, Active or Completed;
- category: All categories, Work, Personal or Study;
- search text in the title or category.

Filtering never changes or deletes the real `tasks` array. It only decides what `renderTasks()` displays. That is why clearing the search brings everything back.

## 7. Due dates and badges

The app compares the stored due date with today's date:

- before today and not completed → **Overdue**;
- equal to today → **Due today**;
- completed tasks do not show overdue warnings.

The date is formatted only for display. The stored value stays in the simple `YYYY-MM-DD` format.

## 8. Drag-and-drop and touch fallback

Each task item is draggable. When dragging starts, the app remembers that task's ID. Dropping it on another task calls `reorderTask()`, which removes it from its old position and inserts it at the target position, then saves the new order.

HTML5 drag-and-drop is weak on touch screens, so every task also has **↑** and **↓** buttons. They call `moveTask()` and produce the same saved result.

## 9. Responsive design and theme

The layout is mobile-first: controls stack on a phone and expand into columns on wider screens using CSS Grid. The theme button switches CSS variables between light and dark values and saves that choice in localStorage too.

## 10. Five likely reviewer questions

### 1. “Where is the data stored?”

> In the browser's localStorage, as JSON under the key `taskflow.tasks.v1`. There is no backend for this task, so the data persists on the same browser and device but does not sync between devices.

### 2. “How does CRUD work in your code?”

> All tasks live in one `tasks` array. `addTask()` creates an object and adds it, `renderTasks()` displays the list, `updateTask()` uses `map()` to change one task, and `deleteTask()` uses `filter()` to remove one. After each change I save the array and re-render.

### 3. “What happens when the page reloads?”

> On startup, `loadFromLocalStorage()` reads the saved JSON string, parses it back into the `tasks` array, and then `renderTasks()` displays it. That is why tasks survive a reload.

### 4. “How do filters and search work without losing tasks?”

> They do not modify the main array. `getVisibleTasks()` creates a temporary filtered view based on status, category and search text, and only that view is rendered.

### 5. “How did you handle reordering and mobile users?”

> Desktop users can drag tasks with HTML5 drag-and-drop. Because that is unreliable on touch screens, I also added up and down buttons. Both methods reorder the same array and save the new order to localStorage.

## 11. A good demo order

1. Add a task with a category and due date.
2. Edit its title or priority.
3. Search for part of its title.
4. Mark it complete and open the Completed filter.
5. Drag another task to a new position.
6. Reload the page and show that everything is still there.
7. Switch between light and dark themes.
