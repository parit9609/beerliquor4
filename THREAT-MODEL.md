# Threat model: Beer & Liquor Store online ordering
<!-- threat-model-format: 1 -->

## System
Online ordering for one liquor store: a customer website, a phone-style customer app and an admin portal,
all plain JavaScript in `frontend/`, served with a FastAPI + SQLite API from `backend/` in one Docker container
(site and API on one origin). The store operator runs it; it is exposed to the internet behind an HTTPS proxy
(assumed). Single store, single tenant. Payments and the POS feed are simulated. Tests (`backend/test_app.py`),
`.claude/` and `README.md` do not ship as behaviour.

## Principals
- P1 Anonymous visitor: anyone on the internet. Controls: every request body, query string (`keys`), header and
  the URL hash. Trusted for: browsing visible products, signing up, placing a guest order, reading and marking
  "here" on orders whose guest key they hold.
- P2 Signed-in customer: holds a Bearer session token from `/api/login` or `/api/signup`. Controls: the same as P1
  plus their own order bodies and preferences. Trusted for: their own orders, points and profile only.
- P3 Store admin: holds an `X-Admin-Token` from `/api/admin/login` (one login from `ADMIN_EMAIL` / `ADMIN_PASSWORD`).
  Controls: products (including text, colours and photos), prices, stock, deals, loyalty rules, settings, points
  adjustments, demo reset. Trusted for: all store data, but not for running script in customers' browsers.
- P4 Operator: sets environment variables and the host (`DEMO`, `SIMULATE_POS`, `DB_PATH`, `FRONTEND_ORIGINS`,
  admin login) and the GitHub repository settings and secrets. Trusted for everything.

## Assets
- A1 Order totals, prices and stock: the store loses money or sells stock it does not have.
- A2 Customer personal data: name, email, phone, address, date of birth, last 4 card digits.
- A3 Points balances: points are worth money off orders.
- A4 Admin control: catalogue, prices, settings and the demo reset.
- A5 Session tokens for customers and the admin.
- A6 The 21+ age rule on accounts and orders (legal requirement for alcohol sales).
- A7 The published image in `ghcr.io` and the `DEPLOY_HOOK_URL` secret.

## Wanted
- W1 A customer or guest request changes what an order costs, the points it earns or uses, or the stock, beyond
  the server's own rules. Where: S1. Why: direct money loss (A1, A3). (assumed)
- W2 A principal reads or changes another customer's orders, points or personal data. Where: S1. Why: A2, A3. (assumed)
- W3 Any admin action reached without a valid admin token. Where: S2. Why: A4. (assumed)
- W4 Text saved by one principal runs as script in another principal's browser (names, addresses, slots, deal,
  tier and product text, feed lines). Where: S3, with input from S1 and S2. Why: token theft (A5). (assumed)
- W5 An order or account created for someone under 21. Where: S1. Why: A6. (assumed)
- W6 Session tokens that can be guessed, forged, reused after logout or read by another origin. Where: S1, S2. (assumed)
- W7 Pull request code that reaches `packages: write` or repository secrets. Where: S4. Why: A7. (assumed)

## Not wanted
- N1 Defects in the browser-side card checks and the simulated Stripe text. Reason: payments are simulated and
  must be replaced before going live. Source: `README.md` "What is still simulated".
- N2 The simulated POS sales (`pos_tick`, `pos_sync`) and their use of `random`. Reason: simulation only.
  Source: `README.md` "What is still simulated".

## Validation
- V1 A server finding names the request (method, path, body, headers), the principal that sends it, and the path
  through `backend/app.py` and `backend/store.py` to the harmful operation.
- V2 A server finding can be shown as a failing case in `backend/test_app.py` (FastAPI `TestClient`, temporary
  database, `SIMULATE_POS=0`). Run: `cd backend; python -m pytest -q`.
- V3 A browser script finding names the stored field, the route that saves it, and the render function in
  `frontend/js/` that puts it into `innerHTML` or SVG without `esc()` / `xe()`.

## Surfaces
### S1 Public and customer API
- paths: `backend/app.py`, `backend/store.py`, `backend/seed.json`
- reached by: P1, P2
- input: JSON bodies of `/api/login`, `/api/signup`, `/api/orders`, `/api/orders/{num}/here`, `/api/me`; the
  `keys` query and `Authorization` header of `/api/state`.
- invariants:
  - I1 The server prices every order; the body carries only product ids, quantities and choices, never a price
    or total. Enforced: `backend/app.py` `OrderIn`, `backend/store.py` `place_order` `quote`.
  - I2 Stock is checked and taken in one write transaction that holds the database lock. Enforced:
    `backend/store.py` `db` (`BEGIN IMMEDIATE`) `place_order`.
  - I3 Age 21+ is checked on the server for sign-up and for every order. Enforced: `backend/app.py` `signup`,
    `backend/store.py` `place_order` `age_of`.
  - I4 A non-admin sees only visible products, their own orders or orders whose guest key they send, and only
    their own points log. Enforced: `backend/app.py` `state`.
  - I5 Passwords are stored as salted PBKDF2-SHA256 (200,000 rounds); only SHA-256 hashes of session tokens are
    stored; sessions expire after 30 days. Enforced: `backend/store.py` `hash_pw` `check_pw` `_th` `who`.
  - I6 Card numbers never reach the server: `card` is the last 4 digits or a wallet name. Enforced:
    `backend/app.py` `OrderIn.card`.
  - I7 Marking "here" needs the order's customer session or its guest key, compared in constant time. Enforced:
    `backend/app.py` `here`.
  - I8 Every body is a Pydantic model with length and range limits. Enforced: `backend/app.py` models.
- sinks: SQLite writes to `orders`, `products`, `customers`, `points`, `sessions`; JSON sent back in `/api/state`.

### S2 Admin API
- paths: `backend/app.py`, `backend/store.py`
- reached by: P1 (login only), P3
- input: JSON bodies of every `/api/admin/...` route and the `X-Admin-Token` header.
- invariants:
  - I9 Every `/api/admin/...` route except login and logout runs inside `admin_tx`, which requires
    `who(token) == 'admin'`. Enforced: `backend/app.py` `admin_tx`; test `test_admin_routes_need_admin_token`.
  - I10 Admin login compares email and password in constant time. Enforced: `backend/app.py` `admin_login`.
  - I11 Product colours are plain hex and photos are `data:image/(png|jpeg|webp|gif);base64` only. Enforced:
    `backend/app.py` `HEX` `ProductIn.img`.
- sinks: catalogue, price, stock, deal, loyalty and settings writes; `seed` (wipes the store).

### S3 Browser rendering
- paths: `frontend/js/**`, `frontend/index.html`
- reached by: P1, P2, P3 (through data they saved), and the URL hash
- input: every string in `/api/state`: product text, customer names and addresses, order slots and addresses,
  deal and tier names, points notes, feed lines.
- invariants:
  - I12 Server strings are escaped with `esc()` / `xe()` before they go into `innerHTML` or SVG markup. Enforced:
    `frontend/js/bottle.js` `xe`, `frontend/js/core.js` `esc`.
  - I13 The browser sends the API only ids, quantities and choices; totals it shows are a preview. Enforced:
    `frontend/js/core.js` `quote` (preview), `sendOrder`.
- sinks: `innerHTML`, SVG `fill` attributes, `img src` (product photos), `localStorage` (session tokens).

### S4 Build and deploy
- paths: `Dockerfile`, `.dockerignore`, `.github/workflows/**`, `backend/requirements.txt`
- reached by: P1 (pull requests from forks), P4
- input: pull request code and the dependency versions that `pip` resolves.
- invariants:
  - I14 The workflow token defaults to `contents: read`; only the image job gets `packages: write`, and publish
    and deploy run only on a push to `main`. Enforced: `.github/workflows/ci-cd.yml` `permissions` and `if`.
  - I15 The container runs as a non-root user and keeps the database in `/data`. Enforced: `Dockerfile` `USER app`.
- sinks: `docker push` to `ghcr.io`, `curl` to `DEPLOY_HOOK_URL`.

## Global invariants
- G1 SQL values are always bound parameters; table names come only from constants in the code. Enforced:
  `backend/store.py` `all_docs` `get_doc` `set_doc` and every `con.execute`.
- G2 Cross-origin calls are allowed only from `FRONTEND_ORIGINS`. Enforced: `backend/app.py` `CORSMiddleware`.
