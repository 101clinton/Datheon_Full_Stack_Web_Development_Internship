/*
  ShopStack — Datheon Task 4 (Step 3: the real engine)

  Two arrays run the whole shop, the same pattern as Task 2 and Task 3:
    products = []   everything the API gave us (rendered as cards)
    cart     = []   { id, qty, variant } lines the customer chose
                    (saved locally; same product in two colours is
                    two lines, because the variant is part of the key)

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
let quickVariant = null;           // selected colour/finish in quick view

// ----- Colour variants (quick view) -----
// The catalogue has ONE photo per product (there is only one
// backpack in FakeStoreAPI), so the 4 choices are simulated the way
// a real store's variant picker works, using CSS colour filters on
// that one photo. Clothing gets colours; jewelery and electronics
// get finishes, where a full colour change would look wrong.
const COLOUR_VARIANTS = [
  { name: "Original", filter: "none" },
  { name: "Midnight", filter: "grayscale(0.85) brightness(0.72) contrast(1.15)" },
  { name: "Olive",    filter: "hue-rotate(195deg) saturate(0.72) brightness(0.94)" },
  { name: "Burgundy", filter: "hue-rotate(118deg) saturate(0.85) brightness(0.9)" }
];
const FINISH_VARIANTS = [
  { name: "Original",  filter: "none" },
  { name: "Graphite",  filter: "grayscale(0.9) brightness(0.82) contrast(1.12)" },
  { name: "Rose Gold", filter: "hue-rotate(-28deg) saturate(1.25) brightness(1.04)" },
  { name: "Antique",   filter: "sepia(0.55) saturate(0.85) brightness(0.96)" }
];

// Which variant set (and label) a product uses.
function getVariantSet(product) {
  const isClothing = product.category.includes("clothing");
  return {
    label: isClothing ? "Colour" : "Finish",
    variants: isClothing ? COLOUR_VARIANTS : FINISH_VARIANTS
  };
}

// The CSS filter for a saved cart line, so the drawer thumbnail
// shows the colour the customer actually chose.
function variantFilter(product, variantName) {
  const match = getVariantSet(product).variants
    .find((variant) => variant.name === variantName);
  return match ? match.filter : "none";
}

// ----- Element shortcuts -----
const grid = document.getElementById("product-grid");
const statusBox = document.getElementById("status-box");
const resultCount = document.getElementById("result-count");
const gridTitle = document.getElementById("grid-title");
const searchInput = document.getElementById("search-input");
const searchClear = document.getElementById("search-clear");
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
  let visible = getVisibleProducts();

  // Search trap rescue: if a category chip + search text together
  // hide everything, but the search alone DOES match products
  // (e.g. Jewelery chip active, customer searches "backpack"),
  // drop back to All so the customer sees their result instead
  // of a misleading empty grid.
  if (searchText && activeCategory !== "all" && visible.length === 0 &&
      products.some((product) =>
        (product.title + " " + product.category).toLowerCase().includes(searchText))) {
    setCategory("all");
    visible = getVisibleProducts();
  }

  grid.replaceChildren();

  // Make the state of the grid obvious: while searching, the
  // heading and count name the query and the number of matches.
  gridTitle.textContent = searchText ? "Search results" : "Featured products";
  if (products.length === 0) {
    resultCount.textContent = "";
  } else if (searchText) {
    resultCount.textContent = visible.length === 0
      ? "No results for \u201C" + searchText + "\u201D"
      : visible.length + (visible.length === 1 ? " result" : " results") +
        " for \u201C" + searchText + "\u201D";
  } else {
    resultCount.textContent =
      "Showing " + visible.length + " of " + products.length + " products";
  }

  if (visible.length === 0 && products.length > 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    const text = document.createElement("p");
    text.textContent = searchText
      ? "No products match \u201C" + searchText + "\u201D. Try another word, or clear the search."
      : "No products match your search.";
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
  searchInput.value = "";
  searchClear.hidden = true;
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
// Migration: carts saved before variants existed are { id, qty }
// with no variant — those lines become the Original variant.
function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY));
    if (!Array.isArray(saved)) return [];
    return saved
      .filter((line) => line && typeof line.id === "number" && line.qty > 0)
      .map((line) => ({
        id: line.id,
        qty: line.qty,
        variant: line.variant || "Original"
      }));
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

// Add one unit. The cart key is product + variant: the same
// backpack in Olive and in Original are two separate lines, while
// adding Olive twice just raises that line's quantity. Called from
// a card (no variant given) it defaults to Original.
function addToCart(id, variant) {
  const variantName = variant || "Original";
  const line = cart.find((item) => item.id === id && item.variant === variantName);
  if (line) line.qty += 1;
  else cart.push({ id: id, qty: 1, variant: variantName });
  saveCart();
  renderCart();
  const product = findProduct(id);
  showToast("Added to cart: " + (product ? product.title : "item") +
    " (" + variantName + ")");
}

function removeFromCart(id, variant) {
  const variantName = variant || "Original";
  cart = cart.filter((item) => !(item.id === id && item.variant === variantName));
  saveCart();
  renderCart();
}

// Change quantity by +1 / -1. Minus at quantity 1 removes the line.
function updateQuantity(id, delta, variant) {
  const variantName = variant || "Original";
  const line = cart.find((item) => item.id === id && item.variant === variantName);
  if (!line) return;
  line.qty += delta;
  if (line.qty <= 0) {
    removeFromCart(id, variantName);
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
  // Thumbnail wears the chosen colour, matching the quick view.
  img.style.filter = variantFilter(product, line.variant);
  thumb.appendChild(img);

  const info = document.createElement("div");
  info.className = "drawer-item-info";
  const title = document.createElement("p");
  title.className = "drawer-item-title";
  title.textContent = product.title;
  const variantLine = document.createElement("p");
  variantLine.className = "drawer-item-variant";
  variantLine.textContent =
    getVariantSet(product).label + ": " + line.variant;
  const priceLine = document.createElement("p");
  priceLine.className = "drawer-item-price";
  priceLine.textContent = formatPrice(product.price) + " × " + line.qty +
    " = " + formatPrice(product.price * line.qty);

  const qty = document.createElement("div");
  qty.className = "qty";
  const minus = document.createElement("button");
  minus.type = "button";
  minus.textContent = "−";
  minus.setAttribute("aria-label",
    "Decrease quantity of " + product.title + " (" + line.variant + ")");
  minus.addEventListener("click", () => updateQuantity(product.id, -1, line.variant));
  const amount = document.createElement("span");
  amount.textContent = line.qty;
  const plus = document.createElement("button");
  plus.type = "button";
  plus.textContent = "+";
  plus.setAttribute("aria-label",
    "Increase quantity of " + product.title + " (" + line.variant + ")");
  plus.addEventListener("click", () => updateQuantity(product.id, 1, line.variant));
  qty.append(minus, amount, plus);

  info.append(title, variantLine, priceLine, qty);

  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "remove-button";
  remove.textContent = "Remove";
  remove.addEventListener("click", () => removeFromCart(product.id, line.variant));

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

// Fill the quick view with one product, plus its related row.
// Called from a card, and again when a related tile is clicked —
// so switching products is just calling this with the new id.
function openQuickView(id) {
  const product = findProduct(id);
  if (!product) return;
  quickViewId = id;
  // Every product opens on its Original colour/finish.
  quickVariant = getVariantSet(product).variants[0];
  document.getElementById("quick-image").src = product.image;
  document.getElementById("quick-image").alt = product.title;
  renderVariants(product);
  applyQuickImage();
  document.getElementById("quick-category").textContent = titleCase(product.category);
  document.getElementById("quick-title").textContent = product.title;
  document.getElementById("quick-rating").textContent =
    starText(product.rating.rate) + " " + product.rating.rate.toFixed(1) +
    " (" + product.rating.count + " reviews)";
  document.getElementById("quick-desc").textContent = product.description;
  document.getElementById("quick-price").textContent = formatPrice(product.price);
  renderRelated(product);
  quickModal.hidden = false;
  // The modal scrolls internally; a new product starts at the top.
  quickModal.querySelector(".quick-card").scrollTop = 0;
}

// Apply the selected colour/finish to the main photo. The image
// always stays in its normal front framing, contained in the frame.
function applyQuickImage() {
  const img = document.getElementById("quick-image");
  img.style.filter = quickVariant.filter;
  img.style.transform = "none";
  img.style.transformOrigin = "50% 50%";
}

// Draw the 4 colour/finish choices. Each tile shows the product
// photo in that variant, so the customer chooses between four
// backpacks, not between four abstract swatches.
function renderVariants(product) {
  const set = getVariantSet(product);
  document.getElementById("quick-variants-title").textContent =
    "Choose " + set.label.toLowerCase() + " — 4 options";
  document.getElementById("quick-variant-selected").textContent =
    "Selected: " + quickVariant.name;

  const row = document.getElementById("quick-variants");
  row.replaceChildren();
  set.variants.forEach((variant) => {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = "variant-tile" + (variant === quickVariant ? " is-selected" : "");
    tile.setAttribute("aria-pressed", String(variant === quickVariant));
    tile.setAttribute("aria-label",
      set.label + " " + variant.name + " — " + product.title);

    const media = document.createElement("span");
    media.className = "variant-media";
    const img = document.createElement("img");
    img.src = product.image;
    img.alt = "";
    img.loading = "lazy";
    img.style.filter = variant.filter;
    media.appendChild(img);

    const label = document.createElement("span");
    label.className = "variant-label";
    label.textContent = variant.name;

    tile.append(media, label);
    tile.addEventListener("click", () => {
      quickVariant = variant;
      applyQuickImage();
      renderVariants(product); // refresh highlight + "Selected:" line
    });
    row.appendChild(tile);
  });
}

// Related = same category first (best rated first), never the
// product itself. Small categories (jewelery and men's clothing
// have only 4 products, so only 3 others) are topped up with the
// best-rated products from other categories, so the row always
// offers at least 4 choices.
function getRelatedProducts(product, count) {
  const others = products.filter((item) => item.id !== product.id);
  const byRating = (a, b) => b.rating.rate - a.rating.rate;
  const sameCategory = others
    .filter((item) => item.category === product.category).sort(byRating);
  const otherCategories = others
    .filter((item) => item.category !== product.category).sort(byRating);
  return sameCategory.concat(otherCategories).slice(0, count || 4);
}

// Draw the "You may also like" tiles. Each tile is a real <button>,
// so it works with mouse, touch and keyboard alike.
function renderRelated(product) {
  const row = document.getElementById("quick-related");
  row.replaceChildren();
  getRelatedProducts(product, 4).forEach((item) => {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = "related-tile";
    tile.setAttribute("aria-label",
      "View " + item.title + ", " + formatPrice(item.price));

    const media = document.createElement("span");
    media.className = "related-media";
    const img = document.createElement("img");
    img.src = item.image;
    img.alt = "";
    img.loading = "lazy";
    media.appendChild(img);

    const title = document.createElement("span");
    title.className = "related-title";
    title.textContent = item.title;

    const price = document.createElement("span");
    price.className = "related-price";
    price.textContent = formatPrice(item.price);

    tile.append(media, title, price);
    tile.addEventListener("click", () => {
      openQuickView(item.id);
      // The clicked tile is rebuilt, so move keyboard focus to the
      // new product's title instead of losing it.
      document.getElementById("quick-title").focus({ preventScroll: true });
    });
    row.appendChild(tile);
  });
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
  // The chosen colour goes into the cart with the product.
  if (quickViewId !== null) addToCart(quickViewId, quickVariant.name);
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

// Bring the results into view. The search box lives in the sticky
// navbar at the very top, but the product grid sits below the hero
// — without this scroll, typing filtered the grid far below the
// fold and the customer saw "no result" (Clinton's bug report).
// scroll-margin-top on #collection keeps the heading clear of the
// sticky navbar. Only scroll when the grid is actually below the
// fold, so refining a search while already looking at the results
// does not yank the page around.
function scrollToResults() {
  const collection = document.getElementById("collection");
  const navbarHeight = document.querySelector(".navbar").offsetHeight;
  if (collection.getBoundingClientRect().top > navbarHeight + 24) {
    collection.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

// Live search: filter as the customer types, no submit needed,
// then scroll the matching products into view once typing pauses.
let searchScrollTimer = null;
searchInput.addEventListener("input", (event) => {
  searchText = event.target.value.trim().toLowerCase();
  searchClear.hidden = event.target.value.length === 0;
  renderProducts();
  clearTimeout(searchScrollTimer);
  if (searchText) {
    searchScrollTimer = setTimeout(scrollToResults, 350);
  }
});
document.getElementById("search-form").addEventListener("submit", (event) => {
  event.preventDefault();
  clearTimeout(searchScrollTimer);
  document.getElementById("collection")
    .scrollIntoView({ behavior: "smooth", block: "start" });
});
// The ✕ in the search box: clear the query, show everything again.
searchClear.addEventListener("click", () => {
  searchText = "";
  searchInput.value = "";
  searchClear.hidden = true;
  renderProducts();
  searchInput.focus();
});

document.getElementById("sort-select").addEventListener("change", (event) => {
  sortMode = event.target.value;
  renderProducts();
});

// ----- Start: show saved cart badge immediately, then load products -----
renderCart();
fetchProducts();
