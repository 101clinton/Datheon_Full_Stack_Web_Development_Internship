# ShopStack — Walkthrough (Task 4)

Plain-English notes so Clinton can explain and defend this app.

## The one idea

Two arrays run the whole shop:

- `products` — everything FakeStoreAPI gave us.
- `cart` — lines of `{ id, qty }`, what the customer chose.

The screen is always a drawing of those arrays. Change an array,
redraw. That is the same pattern as Task 2 (task list) and Task 3
(weather data) — Task 4 combines both skills.

## Step by step

1. **Load** — `fetchProducts()` asks `https://fakestoreapi.com/products`
   for 20 products. A spinner shows while waiting. If the network
   fails, we show the catalogue cached from the last visit, or an
   honest error with a Retry button. We never invent products.
2. **Render** — `renderProducts()` builds a card per product: real
   image, badge (Best seller when rating ≥ 4.5 with 300+ reviews,
   otherwise the category), stars, review count, price.
3. **Filter/search/sort** — category chips, the search box and the
   sort menu all narrow the same `products` array. They combine:
   Electronics + "SSD" shows only matching electronics.
4. **Add** — `addToCart(id)` adds a line, or raises the quantity if
   the product is already in the cart. One line per product, always.
   A small toast confirms, and the navbar badge counts total units.
5. **Cart drawer** — `renderCart()` redraws the drawer after every
   change: image, title, unit price × qty = line total, +/− buttons,
   Remove. Minus at quantity 1 removes the line.
6. **Maths** — `calculateTotal()` is the only place money is worked
   out: subtotal, 7.5% tax, $9.99 shipping (free at $200+), total.
   Money is rounded to cents so float errors never show.
7. **Persistence** — `saveCart()` writes the cart to `localStorage`
   after every change; `loadCart()` restores it on page load.
   Refresh, or come back tomorrow — the cart survives.
8. **Checkout** — simulated and labelled as such. It generates an
   order number, shows item count and the real total, then clears
   the cart on screen and in storage.

## Defendable decisions

- **Plain JavaScript, not React.** The brief allows either. Vanilla
  keeps all four tasks consistent, needs no build step, and a
  reviewer can open it instantly.
- **Cart stores only `{ id, qty }`, not whole products.** Prices and
  titles always come fresh from the product data, so the cart can
  never show a stale price.
- **textContent everywhere.** API text is never injected as HTML.
- **Free-shipping threshold** is stated in the utility bar, the
  drawer note, and the progress message — one rule, three places,
  all reading the same constant.

## Reviewer questions and short answers

1. *Where does the data come from?* — "FakeStoreAPI, fetched with
   async/await in `fetchProducts()`, with loading, error and
   offline-cache states."
2. *How does the cart survive a refresh?* — "The cart array is saved
   to localStorage after every change and restored on load."
3. *Show me the total calculation.* — "`calculateTotal()`: subtotal,
   7.5% tax, $9.99 shipping free from $200, total. One function,
   rounded to cents."
4. *What if the API is down?* — "Cached catalogue with a notice, or
   an error with Retry. The page never breaks or fakes products."
5. *Is checkout real?* — "Simulated, as the brief asks. It confirms
   the order with number and total, then clears the cart."

## 60-second demo order

1. Page loads: 20 products, "Showing 20 of 20".
2. Click **Electronics**, then search **SSD** — filters combine.
3. Clear, add the **backpack** and **two T-shirts** — badge says 3.
4. Open cart: subtotal $154.55, tax $11.59, shipping $9.99,
   total **$176.13**, "Add $45.45 more for free shipping."
5. Raise backpack quantity — shipping flips to **Free**.
6. Refresh the page — cart still there.
7. Checkout — order confirmed, cart empty, badge 0.
