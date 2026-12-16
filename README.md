# Beer & Liquor Store — online ordering prototype

A clickable, end-to-end prototype for **Beer & Liquor Store**, 4622 Hypoluxo Road, Lake Worth Beach, FL 33463.

It has three connected parts that share the same live data:

- **Website** — live stock, categories, filters, product pages, cart, checkout (pickup, local delivery or Florida shipping), order tracking, accounts and a weekly ad page.
- **Customer app** — a phone-style app with home, shop, orders, rewards (points, tiers, in-store barcode) and account, with draggable sheets.
- **Admin portal** — dashboard, orders (pick list, ID check, complete or cancel), inventory with photo upload, deals with dates, rewards program rules, customers, reports and settings.

Also included: day and night modes (Champagne Gold palette), English and Spanish, and an age check on entry.

## Run it

No build step. Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Try the full loop

1. Sign in with a demo account (password `demo`) and place an order. The test card is `4242 4242 4242 4242`.
2. Open **Admin portal → Orders**, tick the pick list, mark it ready, check ID and complete it.
3. The customer's points update on the website and in the app.

## What is simulated

- **Payments:** Stripe checkout is simulated. `4000 0000 0000 0002` shows a decline.
- **POS:** the stock feed is simulated, with an in-store sale about every 20 seconds.
- **Storage:** data is saved only in the browser (localStorage). **Admin portal → Settings → Reset demo data** restores it.
- **Placeholders:** prices, phone and hours are samples. Bottle images are illustrations; upload real photos in **Admin portal → Inventory → Edit**.

## Files

| Path | What it does |
|---|---|
| `index.html` | Page shell for all three views |
| `css/style.css` | Styles, day/night themes |
| `js/data.js` | Product catalog and sample customers |
| `js/bottle.js` | Bottle and can illustrations (SVG) |
| `js/motion.js` | Spring animations and draggable sheets |
| `js/core.js` | Shared state, pricing, deals, points, orders |
| `js/store.js` | Website pages |
| `js/mobile.js` | Customer app |
| `js/admin.js` | Admin portal |
| `js/main.js` | Routing, events, live POS feed |
| `js/i18n.js` | Day/night mode and Spanish translation |

## Next steps for production

Real backend and database, Stripe Payment Element, a connection to the store's POS for stock and product photos, ID verification at checkout, SMS order updates, and native iOS/Android builds of the app.
