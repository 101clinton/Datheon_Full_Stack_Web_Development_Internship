"use strict";

/*
  TaskFlow — Datheon Task 2
  ------------------------------------------------------------
  The whole app follows one simple pattern:
  1. Keep every task in one state array called `tasks`.
  2. Change that array when the user creates, edits, deletes,
     completes or reorders a task.
  3. Save the array to localStorage.
  4. Re-render the visible list from the array.

  Keeping one source of truth makes the code easier to explain
  and prevents the screen and saved data from disagreeing.
*/

const STORAGE_KEY = "taskflow.tasks.v1";
const THEME_KEY = "taskflow.theme";

// ---------- State ----------
let tasks = [];
let activeFilter = "all";       // all | active | completed
let activeCategory = "all";     // all | Work | Personal | Study
let searchTerm = "";
let draggedTaskId = null;

// ---------- Page elements ----------
const taskForm = document.querySelector("#task-form");
const titleInput = document.querySelector("#task-title");
const categoryInput = document.querySelector("#task-category");
const dueDateInput = document.querySelector("#task-due-date");
const priorityInput = document.querySelector("#task-priority");
const formMessage = document.querySelector("#form-message");
const taskList = document.querySelector("#task-list");
const emptyState = document.querySelector("#empty-state");
const emptyTitle = document.querySelector("#empty-title");
const emptyCopy = document.querySelector("#empty-copy");
const searchInput = document.querySelector("#task-search");
const categoryFilter = document.querySelector("#category-filter");
const filterButtons = document.querySelectorAll("[data-filter]");
const clearCompletedButton = document.querySelector("#clear-completed");
const themeToggle = document.querySelector("#theme-toggle");
const editDialog = document.querySelector("#edit-dialog");
const editForm = document.querySelector("#edit-form");

// ---------- Dates and sample data ----------
function dateOffset(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toDateInputValue(date);
}

function toDateInputValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function createId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function sampleTasks() {
  // Three deletable examples are seeded only on the very first visit,
  // so a reviewer immediately sees categories, dates and completion.
  return [
    {
      id: createId(),
      title: "Review the Datheon Task 2 requirements",
      category: "Study",
      dueDate: dateOffset(0),
      priority: "High",
      completed: false,
      createdAt: Date.now() - 3000,
    },
    {
      id: createId(),
      title: "Push the productivity app to GitHub",
      category: "Work",
      dueDate: dateOffset(1),
      priority: "Normal",
      completed: false,
      createdAt: Date.now() - 2000,
    },
    {
      id: createId(),
      title: "Plan tomorrow's top three priorities",
      category: "Personal",
      dueDate: dateOffset(-1),
      priority: "Low",
      completed: true,
      createdAt: Date.now() - 1000,
    },
  ];
}

// ---------- Persistence ----------
function saveToLocalStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function loadFromLocalStorage() {
  const savedTasks = localStorage.getItem(STORAGE_KEY);

  // null means this browser has never run the app before.
  // An empty array is different: the user deleted every task,
  // so we respect that and do not seed the samples again.
  if (savedTasks === null) {
    tasks = sampleTasks();
    saveToLocalStorage();
    return;
  }

  try {
    const parsedTasks = JSON.parse(savedTasks);
    tasks = Array.isArray(parsedTasks) ? parsedTasks : [];
  } catch {
    // Corrupted storage should never break the whole app.
    tasks = [];
  }
}

// ---------- CRUD operations ----------
function addTask({ title, category, dueDate, priority }) {
  const task = {
    id: createId(),
    title: title.trim(),
    category,
    dueDate,
    priority,
    completed: false,
    createdAt: Date.now(),
  };

  tasks.unshift(task); // newest task appears first
  saveToLocalStorage();
  renderTasks();
  return task;
}

function updateTask(id, changes) {
  tasks = tasks.map((task) =>
    task.id === id ? { ...task, ...changes, title: changes.title.trim() } : task
  );
  saveToLocalStorage();
  renderTasks();
}

function deleteTask(id) {
  tasks = tasks.filter((task) => task.id !== id);
  saveToLocalStorage();
  renderTasks();
}

function toggleTask(id) {
  tasks = tasks.map((task) =>
    task.id === id ? { ...task, completed: !task.completed } : task
  );
  saveToLocalStorage();
  renderTasks();
}

function clearCompletedTasks() {
  tasks = tasks.filter((task) => !task.completed);
  saveToLocalStorage();
  renderTasks();
}

function moveTask(id, direction) {
  const index = tasks.findIndex((task) => task.id === id);
  const newIndex = index + direction;
  if (index < 0 || newIndex < 0 || newIndex >= tasks.length) return;

  const [task] = tasks.splice(index, 1);
  tasks.splice(newIndex, 0, task);
  saveToLocalStorage();
  renderTasks();
}

function reorderTask(draggedId, targetId) {
  if (!draggedId || draggedId === targetId) return;
  const fromIndex = tasks.findIndex((task) => task.id === draggedId);
  const toIndex = tasks.findIndex((task) => task.id === targetId);
  if (fromIndex < 0 || toIndex < 0) return;

  const [draggedTask] = tasks.splice(fromIndex, 1);
  tasks.splice(toIndex, 0, draggedTask);
  saveToLocalStorage();
  renderTasks();
}

// ---------- Filtering ----------
function getVisibleTasks() {
  const term = searchTerm.trim().toLowerCase();

  return tasks.filter((task) => {
    const matchesStatus =
      activeFilter === "all" ||
      (activeFilter === "active" && !task.completed) ||
      (activeFilter === "completed" && task.completed);

    const matchesCategory =
      activeCategory === "all" || task.category === activeCategory;

    const matchesSearch =
      term === "" ||
      task.title.toLowerCase().includes(term) ||
      task.category.toLowerCase().includes(term);

    return matchesStatus && matchesCategory && matchesSearch;
  });
}

// ---------- Rendering ----------
// User text is inserted with textContent, never innerHTML.
// That means a task title containing HTML is displayed as text,
// not executed as code.
function createBadge(text, className = "") {
  const badge = document.createElement("span");
  badge.className = `badge ${className}`.trim();
  badge.textContent = text;
  return badge;
}

function formatDueDate(dueDate) {
  if (!dueDate) return "No due date";
  const [year, month, day] = dueDate.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return `Due ${date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  })}`;
}

function dueState(task) {
  if (!task.dueDate || task.completed) return "";
  const today = toDateInputValue(new Date());
  if (task.dueDate < today) return "overdue";
  if (task.dueDate === today) return "today";
  return "";
}

function createTaskElement(task) {
  const item = document.createElement("li");
  item.className = `task-item${task.completed ? " is-completed" : ""}`;
  item.dataset.id = task.id;
  item.draggable = true;

  const checkbox = document.createElement("input");
  checkbox.className = "task-check";
  checkbox.type = "checkbox";
  checkbox.checked = task.completed;
  checkbox.setAttribute(
    "aria-label",
    `${task.completed ? "Mark active" : "Mark complete"}: ${task.title}`
  );
  checkbox.addEventListener("change", () => {
    // A short animation makes completion feel deliberate.
    item.classList.add("is-completing");
    window.setTimeout(() => toggleTask(task.id), 260);
  });

  const main = document.createElement("div");
  main.className = "task-main";

  const title = document.createElement("p");
  title.className = "task-title";
  title.textContent = task.title;

  const meta = document.createElement("div");
  meta.className = "task-meta";
  meta.append(createBadge(task.category, "badge-category"));
  meta.append(createBadge(formatDueDate(task.dueDate)));
  meta.append(
    createBadge(
      `${task.priority} priority`,
      task.priority === "High" ? "badge-high" : ""
    )
  );

  const state = dueState(task);
  if (state === "overdue") meta.append(createBadge("Overdue", "badge-overdue"));
  if (state === "today") meta.append(createBadge("Due today", "badge-today"));

  main.append(title, meta);

  const actions = document.createElement("div");
  actions.className = "task-actions";

  const moveUp = makeButton("↑", "Move task up", () => moveTask(task.id, -1));
  const moveDown = makeButton("↓", "Move task down", () => moveTask(task.id, 1));
  const edit = makeButton("Edit", `Edit ${task.title}`, () => openEditDialog(task));
  const remove = makeButton("Delete", `Delete ${task.title}`, () => {
    if (window.confirm(`Delete “${task.title}”?`)) deleteTask(task.id);
  });
  remove.classList.add("danger");

  actions.append(moveUp, moveDown, edit, remove);
  item.append(checkbox, main, actions);

  // HTML5 drag-and-drop reordering.
  item.addEventListener("dragstart", () => {
    draggedTaskId = task.id;
    item.classList.add("is-dragging");
  });
  item.addEventListener("dragend", () => {
    draggedTaskId = null;
    item.classList.remove("is-dragging");
  });
  item.addEventListener("dragover", (event) => event.preventDefault());
  item.addEventListener("drop", (event) => {
    event.preventDefault();
    reorderTask(draggedTaskId, task.id);
  });

  return item;
}

function makeButton(text, label, onClick) {
  const button = document.createElement("button");
  button.className = "small-button";
  button.type = "button";
  button.textContent = text;
  button.setAttribute("aria-label", label);
  button.addEventListener("click", onClick);
  return button;
}

function renderStats() {
  document.querySelector("#stat-total").textContent = tasks.length;
  document.querySelector("#stat-active").textContent =
    tasks.filter((task) => !task.completed).length;
  document.querySelector("#stat-completed").textContent =
    tasks.filter((task) => task.completed).length;
  clearCompletedButton.disabled = !tasks.some((task) => task.completed);
}

function renderTasks() {
  const visibleTasks = getVisibleTasks();
  taskList.replaceChildren(...visibleTasks.map(createTaskElement));
  renderStats();

  const isEmpty = visibleTasks.length === 0;
  emptyState.hidden = !isEmpty;
  taskList.hidden = isEmpty;

  if (tasks.length === 0) {
    emptyTitle.textContent = "No tasks here yet.";
    emptyCopy.textContent = "Add your first task above and it will appear here.";
  } else if (searchTerm.trim()) {
    emptyTitle.textContent = "No matching tasks.";
    emptyCopy.textContent = "Try a different search or clear the filters.";
  } else if (activeFilter === "completed") {
    emptyTitle.textContent = "Nothing completed yet.";
    emptyCopy.textContent = "Tick a task and it will move into this view.";
  } else {
    emptyTitle.textContent = "Nothing in this view.";
    emptyCopy.textContent = "Try another status or category filter.";
  }
}

// ---------- Create and edit forms ----------
function showMessage(message, isError = false) {
  formMessage.textContent = message;
  formMessage.classList.toggle("is-error", isError);
}

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = titleInput.value.trim();

  if (!title) {
    showMessage("Please enter a task title first.", true);
    titleInput.focus();
    return;
  }

  addTask({
    title,
    category: categoryInput.value,
    dueDate: dueDateInput.value,
    priority: priorityInput.value,
  });

  taskForm.reset();
  categoryInput.value = "Work";
  priorityInput.value = "Normal";
  showMessage("Task added and saved in your browser.");
  titleInput.focus();
});

function openEditDialog(task) {
  document.querySelector("#edit-id").value = task.id;
  document.querySelector("#edit-task-title").value = task.title;
  document.querySelector("#edit-category").value = task.category;
  document.querySelector("#edit-due-date").value = task.dueDate || "";
  document.querySelector("#edit-priority").value = task.priority;
  editDialog.showModal();
  document.querySelector("#edit-task-title").focus();
}

editForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const id = document.querySelector("#edit-id").value;
  const title = document.querySelector("#edit-task-title").value.trim();
  if (!title) return;

  updateTask(id, {
    title,
    category: document.querySelector("#edit-category").value,
    dueDate: document.querySelector("#edit-due-date").value,
    priority: document.querySelector("#edit-priority").value,
  });

  editDialog.close();
  showMessage("Task updated and saved.");
});

document.querySelector("#close-edit").addEventListener("click", () => editDialog.close());
document.querySelector("#cancel-edit").addEventListener("click", () => editDialog.close());

// ---------- Controls ----------
filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    filterButtons.forEach((item) =>
      item.classList.toggle("is-active", item === button)
    );
    renderTasks();
  });
});

searchInput.addEventListener("input", () => {
  searchTerm = searchInput.value;
  renderTasks();
});

categoryFilter.addEventListener("change", () => {
  activeCategory = categoryFilter.value;
  renderTasks();
});

clearCompletedButton.addEventListener("click", () => {
  if (window.confirm("Delete every completed task?")) clearCompletedTasks();
});

// ---------- Theme ----------
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem(THEME_KEY, theme);
  themeToggle.setAttribute(
    "aria-label",
    theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
  );
}

themeToggle.addEventListener("click", () => {
  const nextTheme =
    document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(nextTheme);
});

// ---------- Start the app ----------
applyTheme(localStorage.getItem(THEME_KEY) || "light");
loadFromLocalStorage();
renderTasks();
