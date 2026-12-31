/*
  ShopStack — Datheon Task 4 (Step 3: the real engine)

  Two arrays run the whole shop, the same pattern as Task 2 and Task 3:
    products = []   everything the API gave us (rendered as cards)
    cart     = []   { id, qty } lines the customer chose (saved locally)

  Flow: fetchProducts() -> renderProducts() -> addToCart() ->
        renderCart() -> calculateTotal() -> checkout confirmation.
*/

// ----- Constants: money rules live in ONE place -----
const API_URL = "https://fakestoreapi.com/products";
const TAX_RATE = 0.075;            // 7.5% tax
const SHIPPING_FEE = 9.99;         // flat shipping…
const FREE_SHIPPING_FROM = 200;    // …free at $200 subtotal or more
const CART_KEY = "shopstack-cart";
const CACHE_KEY = "shopstack-products-cache";

// ----- State -----
let products = [];                 // all products from the API
let cart = loadCart();             // restored from localStorage
let activeCategory = "all";
let searchText = "";
let sortMode = "featured";
let quickViewId = null;

// ----- Element shortcuts -----
const grid = document.getElementById("product-grid");
const statusBox = document.getElementById("status-box");
const resultCount = document.getElementById("result-count");
const drawer = document.getElementById("cart-drawer");
const overlay = document.getElementById("overlay");
const drawerItems = document.getElementById("drawer-items");
const checkoutModal = document.getElementById("checkout-modal");
const quickModal = document.getElementById("quick-modal");
const toast = document.getElementById("toast");

// ----- Money formatting: 109.95 -> "$109.95" -----
function formatPrice(amount) {
  return "$" + amount.toFixed(2);
}

// Round money to cents so 0.1 + 0.2 style float errors never show.
function roundMoney(amount) {
  return Math.round(amount * 100) / 100;
}

// ============================================================
//  PRODUCTS: fetch, filter, render
// ============================================================

// Ask FakeStoreAPI for the catalogue. If the network fails but we
// have a cached copy from an earlier visit, use that and say so.
// If there is no cache either, show an honest error with Retry —
// we never silently invent products.
async function fetchProducts() {
  showStatus("loading", "Loading products…");
  try {
    const response = await fetch(API_URL);
    if (!response.ok) throw new Error("API answered " + response.status);
    products = await response.json();
    localStorage.setItem(CACHE_KEY, JSON.stringify(products));
    hideStatus();
  } catch (error) {
    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) {
      products = JSON.parse(cached);
      showStatus("notice", "You appear to be offline — showing the catalogue saved from your last visit.");
    } else {
      products = [];
      showStatus("error", "We could not load products. Check your connection and try again.", true);
    }
  }
  renderProducts();
  renderCart(); // cart lines need product data to display
}

// The products the customer should SEE right now:
// category filter + search text + sort order applied to a copy.
function getVisibleProducts() {
  let visible = products.filter((product) => {
    const inCategory = activeCategory === "all" || product.category === activeCategory;
    const haystack = (product.title + " " + product.category).toLowerCase();
    return inCategory && haystack.includes(searchText);
  });
  if (sortMode === "price-low") visible.sort((a, b) => a.price - b.price);
  if (sortMode === "price-high") visible.sort((a, b) => b.price - a.price);
  if (sortMode === "rating") visible.sort((a, b) => b.rating.rate - a.rating.rate);
  return visible;
}

// Build one card per visible product. Every API string is inserted
// with textContent, so product data can never inject HTML.
function renderProducts() {
  const visible = getVisibleProducts();
  grid.replaceChildren();

  resultCount.textContent = products.length === 0
    ? ""
    : "Showing " + visible.length + " of " + products.length + " products";

  if (visible.length === 0 && products.length > 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    const text = document.createElement("p");
    text.textContent = "No products match your search.";
    const clear = document.createElement("button");
    clear.type = "button";
    clear.className = "add-button";
    clear.textContent = "Clear search and filters";
    clear.addEventListener("click", clearFilters);
    empty.append(text, clear);
    grid.appendChild(empty);
    return;
  }

  visible.forEach((product) => grid.appendChild(buildCard(product)));
}

function buildCard(product) {
  const card = document.createElement("article");
  card.className = "card";

  // Media: real API image on white, category badge on top.
  const media = document.createElement("div");
  media.className = "card-media has-image";
  const badge = document.createElement("span");
  // Highly rated + many reviews earns the Best seller badge.
  const isBest = product.rating.rate >= 4.5 && product.rating.count >= 300;
  badge.className = "card-badge" + (isBest ? " is-best" : "");
  badge.textContent = isBest ? "Best seller" : titleCase(product.category);
  const img = document.createElement("img");
  img.src = product.image;
  img.alt = product.title;
  img.loading = "lazy";
  media.append(badge, img);
  media.addEventListener("click", () => openQuickView(product.id));

  const body = document.createElement("div");
  body.className = "card-body";

  const category = document.createElement("p");
  category.className = "card-category";
  category.textContent = titleCase(product.category);

  const title = document.createElement("h2");
  title.className = "card-title";
  title.textContent = product.title;
  title.addEventListener("click", () => openQuickView(product.id));

  const rating = document.createElement("p");
  rating.className = "card-rating";
  rating.setAttribute("aria-label",
    "Rated " + product.rating.rate + " out of 5 from " + product.rating.count + " reviews");
  const stars = document.createElement("span");
  stars.className = "stars";
  stars.textContent = starText(product.rating.rate);
  rating.append(stars, document.createTextNode(
    " " + product.rating.rate.toFixed(1) + " "));
  const count = document.createElement("span");
  count.className = "rating-count";
  count.textContent = "(" + product.rating.count + ")";
  rating.appendChild(count);

  const foot = document.createElement("div");
  foot.className = "card-foot";
  const price = document.createElement("span");
  price.className = "price";
  price.textContent = formatPrice(product.price);
  const add = document.createElement("button");
  add.type = "button";
  add.className = "add-button";
  add.textContent = "Add to cart";
  add.addEventListener("click", () => addToCart(product.id));
  foot.append(price, add);

  body.append(category, title, rating, foot);
  card.append(media, body);
  return card;
}

// 4.6 -> "★★★★★", 3.9 -> "★★★★☆" (round to nearest whole star)
function starText(rate) {
  const full = Math.round(rate);
  return "★".repeat(full) + "☆".repeat(5 - full);
}

function titleCase(text) {
  return text.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function clearFilters() {
  searchText = "";
  document.getElementById("search-input").value = "";
  setCategory("all");
  renderProducts();
}

// Status area above the grid: loading / offline notice / error+retry.
function showStatus(kind, message, withRetry) {
  statusBox.hidden = false;
  statusBox.className = "status-box is-" + kind;
  statusBox.replaceChildren();
  if (kind === "loading") {
    const spinner = document.createElement("span");
    spinner.className = "spinner";
    spinner.setAttribute("aria-hidden", "true");
    statusBox.appendChild(spinner);
  }
  const text = document.createElement("span");
  text.textContent = message;
  statusBox.appendChild(text);
  if (withRetry) {
    const retry = document.createElement("button");
    retry.type = "button";
    retry.className = "add-button";
    retry.textContent = "Retry";
    retry.addEventListener("click", fetchProducts);
    statusBox.appendChild(retry);
  }
}
function hideStatus() { statusBox.hidden = true; }

// ============================================================
//  CART: state, persistence, maths
// ============================================================

// Restore the cart so a refresh (or tomorrow) keeps it.
function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveCart() {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

function findProduct(id) {
  return products.find((product) => product.id === id);
}

// Add one unit. Already in cart? Quantity goes up instead of a
// duplicate line — one line per product, always.
function addToCart(id) {
  const line = cart.find((item) => item.id === id);
  if (line) line.qty += 1;
  else cart.push({ id: id, qty: 1 });
  saveCart();
  renderCart();
  const product = findProduct(id);
  showToast("Added to cart: " + (product ? product.title : "item"));
}

function removeFromCart(id) {
  cart = cart.filter((item) => item.id !== id);
  saveCart();
  renderCart();
}

// Change quantity by +1 / -1. Minus at quantity 1 removes the line.
function updateQuantity(id, delta) {
  const line = cart.find((item) => item.id === id);
  if (!line) return;
  line.qty += delta;
  if (line.qty <= 0) {
    removeFromCart(id);
    return;
  }
  saveCart();
  renderCart();
}

// THE maths, in one function a reviewer can audit:
//   subtotal = sum(price x qty)
//   tax      = 7.5% of subtotal
//   shipping = $9.99, free when subtotal reaches $200, $0 if empty
//   total    = subtotal + tax + shipping
function calculateTotal() {
  let subtotal = 0;
  let itemCount = 0;
  cart.forEach((line) => {
    const product = findProduct(line.id);
    if (!product) return; // product data not loaded yet
    subtotal += product.price * line.qty;
    itemCount += line.qty;
  });
  subtotal = roundMoney(subtotal);
  const tax = roundMoney(subtotal * TAX_RATE);
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING_FEE;
  const total = roundMoney(subtotal + tax + shipping);
  return { subtotal, tax, shipping, total, itemCount };
}

// Draw the drawer + badge from the cart array. Called after EVERY
// cart change, so screen and state can never disagree.
function renderCart() {
  const totals = calculateTotal();

  const badge = document.getElementById("cart-badge");
  badge.textContent = totals.itemCount;
  document.getElementById("cart-open")
    .setAttribute("aria-label", "Open cart, " + totals.itemCount + " items");

  drawerItems.replaceChildren();

  if (cart.length === 0) {
    const empty = document.createElement("div");
    empty.className = "cart-empty";
    const heading = document.createElement("p");
    heading.className = "cart-empty-title";
    heading.textContent = "Your cart is empty.";
    const sub = document.createElement("p");
    sub.textContent = "Add something from the collection to get started.";
    empty.append(heading, sub);
    drawerItems.appendChild(empty);
  } else {
    cart.forEach((line) => {
      const product = findProduct(line.id);
      if (product) drawerItems.appendChild(buildCartLine(product, line));
    });
  }

  document.getElementById("summary-subtotal").textContent = formatPrice(totals.subtotal);
  document.getElementById("summary-tax").textContent = formatPrice(totals.tax);
  document.getElementById("summary-shipping").textContent =
    totals.shipping === 0 && totals.subtotal > 0 ? "Free" : formatPrice(totals.shipping);
  document.getElementById("summary-total").textContent = formatPrice(totals.total);
  document.getElementById("checkout-open").disabled = cart.length === 0;

  // Free-shipping progress: encouragement, not pressure.
  const note = document.getElementById("free-shipping-note");
  if (totals.subtotal === 0) note.textContent = "";
  else if (totals.shipping === 0) note.textContent = "Your order ships free.";
  else note.textContent = "Add " + formatPrice(FREE_SHIPPING_FROM - totals.subtotal) +
    " more for free shipping.";
}

function buildCartLine(product, line) {
  const row = document.createElement("div");
  row.className = "drawer-item";

  const thumb = document.createElement("div");
  thumb.className = "drawer-thumb has-image";
  const img = document.createElement("img");
  img.src = product.image;
  img.alt = "";
  img.loading = "lazy";
  thumb.appendChild(img);

  const info = document.createElement("div");
  info.className = "drawer-item-info";
  const title = document.createElement("p");
  title.className = "drawer-item-title";
  title.textContent = product.title;
  const priceLine = document.createElement("p");
  priceLine.className = "drawer-item-price";
  priceLine.textContent = formatPrice(product.price) + " × " + line.qty +
    " = " + formatPrice(product.price * line.qty);

  const qty = document.createElement("div");
  qty.className = "qty";
  const minus = document.createElement("button");
  minus.type = "button";
  minus.textContent = "−";
  minus.setAttribute("aria-label", "Decrease quantity of " + product.title);
  minus.addEventListener("click", () => updateQuantity(product.id, -1));
  const amount = document.createElement("span");
  amount.textContent = line.qty;
  const plus = document.createElement("button");
  plus.type = "button";
  plus.textContent = "+";
  plus.setAttribute("aria-label", "Increase quantity of " + product.title);
  plus.addEventListener("click", () => updateQuantity(product.id, 1));
  qty.append(minus, amount, plus);

  info.append(title, priceLine, qty);

  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "remove-button";
  remove.textContent = "Remove";
  remove.addEventListener("click", () => removeFromCart(product.id));

  row.append(thumb, info, remove);
  return row;
}

// ============================================================
//  CHECKOUT: simulated, honest about it
// ============================================================

function checkout() {
  if (cart.length === 0) return;
  const totals = calculateTotal();
  document.getElementById("order-number").textContent =
    "#SS-" + new Date().getFullYear() + "-" +
    String(Math.floor(1000 + Math.random() * 9000));
  document.getElementById("order-items").textContent =
    totals.itemCount + (totals.itemCount === 1 ? " item" : " items");
  document.getElementById("order-total").textContent = formatPrice(totals.total);

  // Order placed: the cart starts fresh, on screen and in storage.
  cart = [];
  saveCart();
  renderCart();
  closeDrawer();
  checkoutModal.hidden = false;
}

// ============================================================
//  QUICK VIEW + TOAST (small extras, same data)
// ============================================================

function openQuickView(id) {
  const product = findProduct(id);
  if (!product) return;
  quickViewId = id;
  document.getElementById("quick-image").src = product.image;
  document.getElementById("quick-image").alt = product.title;
  document.getElementById("quick-category").textContent = titleCase(product.category);
  document.getElementById("quick-title").textContent = product.title;
  document.getElementById("quick-rating").textContent =
    starText(product.rating.rate) + " " + product.rating.rate.toFixed(1) +
    " (" + product.rating.count + " reviews)";
  document.getElementById("quick-desc").textContent = product.description;
  document.getElementById("quick-price").textContent = formatPrice(product.price);
  quickModal.hidden = false;
}

let toastTimer = null;
function showToast(message) {
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 2600);
}

// ============================================================
//  WIRING: buttons, search, filters, drawer, modals
// ============================================================

function openDrawer() {
  drawer.classList.add("is-open");
  drawer.setAttribute("aria-hidden", "false");
  overlay.hidden = false;
}
function closeDrawer() {
  drawer.classList.remove("is-open");
  drawer.setAttribute("aria-hidden", "true");
  overlay.hidden = true;
}

document.getElementById("cart-open").addEventListener("click", openDrawer);
document.getElementById("cart-close").addEventListener("click", closeDrawer);
overlay.addEventListener("click", closeDrawer);
document.getElementById("checkout-open").addEventListener("click", checkout);
document.getElementById("checkout-close").addEventListener("click", () => {
  checkoutModal.hidden = true;
});
checkoutModal.addEventListener("click", (event) => {
  if (event.target === checkoutModal) checkoutModal.hidden = true;
});
document.getElementById("quick-close").addEventListener("click", () => {
  quickModal.hidden = true;
});
quickModal.addEventListener("click", (event) => {
  if (event.target === quickModal) quickModal.hidden = true;
});
document.getElementById("quick-add").addEventListener("click", () => {
  if (quickViewId !== null) addToCart(quickViewId);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeDrawer();
    checkoutModal.hidden = true;
    quickModal.hidden = true;
  }
});

// Category chips: one active at a time, then re-render.
const filterChips = document.querySelectorAll(".filter-chip");
function setCategory(category) {
  activeCategory = category;
  filterChips.forEach((chip) => {
    const isActive = chip.dataset.category === category;
    chip.classList.toggle("is-active", isActive);
    chip.setAttribute("aria-pressed", String(isActive));
  });
}
filterChips.forEach((chip) => {
  chip.addEventListener("click", () => {
    setCategory(chip.dataset.category);
    renderProducts();
  });
});

// Live search: filter as the customer types, no submit needed.
document.getElementById("search-input").addEventListener("input", (event) => {
  searchText = event.target.value.trim().toLowerCase();
  renderProducts();
});
document.getElementById("search-form").addEventListener("submit", (event) => {
  event.preventDefault();
  document.getElementById("collection").scrollIntoView({ behavior: "smooth" });
});

document.getElementById("sort-select").addEventListener("change", (event) => {
  sortMode = event.target.value;
  renderProducts();
});

// ----- Start: show saved cart badge immediately, then load products -----
renderCart();
fetchProducts();
