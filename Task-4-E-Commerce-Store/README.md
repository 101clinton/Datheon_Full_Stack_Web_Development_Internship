# ShopStack — E-Commerce Store (Datheon Task 4)

A modern e-commerce storefront by **Clinton Likuka**, built with plain
HTML, CSS Grid and vanilla JavaScript — no build tools, no framework.
Products come live from [FakeStoreAPI](https://fakestoreapi.com/products).

Deep emerald and warm sand, editorial serif headlines: a premium
department-store feel rather than a generic template.

## Features (brief checklist)

- [x] Products fetched from FakeStoreAPI (20 products, 4 categories)
- [x] Product cards with real image, badge, star rating + review count, price
- [x] Category filtering: Electronics, Jewelery, Men's / Women's Clothing
- [x] Live search by title or category, combined with the category filter; typing scrolls the matching products into view, the count names the query (e.g. `1 result for "backpack"`), and a ✕ clears the search
- [x] Sort by price (low/high) or rating, result count, empty state
- [x] Slide-out cart drawer with overlay, Escape to close
- [x] Cart badge counter on the navbar (total quantity)
- [x] `addToCart()` / `removeFromCart()` / `updateQuantity()` / `calculateTotal()`
- [x] Quantity +/− (minus at 1 removes the line), remove, line totals
- [x] Subtotal, 7.5% tax, $9.99 shipping — free at $200 subtotal or more
- [x] Cart persisted in `localStorage` (survives refresh)
- [x] Simulated checkout modal: order number, item count, total; cart clears
- [x] Product quick view with full description, plus a "You may also
      like" row of 4 related products (same category first, topped up
      from other categories) — clicking one switches the quick view
- [x] Colour variants in the quick view: choose from 4 options per
      product (Original / Midnight / Olive / Burgundy for clothing;
      Original / Graphite / Rose Gold / Antique finishes for jewelery
      and electronics). The catalogue has one photo per product, so
      variants are simulated with CSS colour filters on that photo. The chosen variant goes into the cart: the same product
      in two colours is two cart lines
- [x] Loading spinner, error state with Retry, offline catalogue cache
- [x] Responsive CSS Grid: 4 → 3 → 2 columns

## How it works

Two arrays run the shop:

```js
products = []  // everything the API gave us, rendered as cards
cart     = []  // { id, qty, variant } lines, saved in localStorage
```

`fetchProducts()` loads the catalogue, `renderProducts()` draws the
filtered/searched/sorted view, and every cart change re-renders the
drawer from the `cart` array, so screen and state never disagree.
All money maths lives in `calculateTotal()`:

```text
subtotal = Σ price × qty
tax      = 7.5% of subtotal
shipping = $9.99, free when subtotal ≥ $200, $0 when empty
total    = subtotal + tax + shipping
```

Example: backpack $109.95 + 2 × T-shirt $22.30 = subtotal $154.55,
tax $11.59, shipping $9.99, **total $176.13**.

API strings are inserted with `textContent`, never `innerHTML`, so
product data cannot inject HTML into the page.

## Structure

```text
Task-4-E-Commerce-Store/
├── index.html
├── css/styles.css
├── js/script.js
├── README.md
└── WALKTHROUGH.md
```

## Run it

Open `index.html` in a browser (internet needed for the product API),
or use VS Code Live Server. Add items, open the cart, change
quantities, refresh the page — the cart is still there. Checkout is
simulated: no payment is taken.
