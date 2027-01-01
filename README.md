# Beer & Liquor Store — online ordering

Full-stack site for **Beer & Liquor Store**, 4622 Hypoluxo Road, Lake Worth Beach, FL 33463.

- **Website**: live stock, categories, filters, product pages, cart, checkout (pickup, local delivery or Florida shipping), order tracking, accounts and a weekly ad page.
- **Customer app**: a phone-style app with home, shop, orders, rewards (points, tiers, in-store barcode) and account.
- **Admin portal**: dashboard, orders (pick list, ID check, complete or cancel), inventory with photo upload, deals, rewards rules, customers, reports and settings.

The frontend is plain HTML, CSS and JavaScript served on **http://localhost:3000**. The backend is a Python API (FastAPI and SQLite) on **http://localhost:8001**. The backend decides prices, stock, points and who can see what. The browser only keeps the cart, your choices and your sign-in tokens.

## Run it locally

You need Python 3.11 or newer. Use two terminals.

**1. Backend (API on port 8001)**

```powershell
cd backend
python -m venv .venv
.venv\Scripts\activate            # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app:app --reload --port 8001
```

On first start it creates `backend/store.db` and loads the demo catalog, customers and a month of orders.

**2. Frontend (website on port 3000)**

```powershell
python -m http.server 3000 -d frontend
```

Open http://localhost:3000.

## Run with Docker

One container serves the website and the API on one port:

```powershell
docker build -t beerliquor .
docker run -p 8001:8001 -v bls-data:/data -e ADMIN_EMAIL=you@example.com -e ADMIN_PASSWORD=change-me beerliquor
```

Open http://localhost:8001. The database lives in the `bls-data` volume at `/data/store.db`. The container listens on `$PORT` when the host sets it (Render, Railway, Cloud Run), otherwise on 8001.

## Try the full loop

1. Sign in with a demo account (password `demo`) and place an order. On the website the test card is `4242 4242 4242 4242`. `4000 0000 0000 0002` shows a decline.
2. Open **Admin portal** and sign in with `admin@store.local` / `admin`. Go to **Orders**, open the order, tick the pick list, mark it ready, check ID and complete it.
3. The customer's points update on the website and in the app within a few seconds.

## Settings

The backend reads these environment variables:

| Variable | Default | What it does |
|---|---|---|
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | `admin@store.local` / `admin` | Admin portal sign-in. Change these before anyone else can reach the server. |
| `DEMO` | `1` | Shows the demo sign-in buttons. Set to `0` to hide them. |
| `SIMULATE_POS` | `1` | Simulates an in-store sale every 20 seconds. Set to `0` to stop stock from drifting down. |
| `DB_PATH` | `backend/store.db` | Where the SQLite database lives. |
| `FRONTEND_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000` | Sites allowed to call the API. |

To start over, use **Admin portal → Settings → Reset demo data**, or stop the backend and delete `backend/store.db`.

## Tests

```powershell
cd backend
.venv\Scripts\python -m pytest -q
pip install ruff; ruff check --select E9,F .   # the same lint CI runs
```

The tests cover server-side pricing, stock and age checks, points redeemed and credited, cancel refunds, sign-up rules, admin-only routes and product input checks.

## CI/CD

[.github/workflows/ci-cd.yml](.github/workflows/ci-cd.yml) runs on GitHub Actions:

| When | What runs |
|---|---|
| Every pull request and push to `main` | Backend lint (ruff) and tests (pytest), a syntax check of every frontend JS file, then a Docker build and a smoke test of the running container (`/api/state` and the home page). |
| Push to `main`, after all of that passes | Publishes the image to `ghcr.io/parit9609/beerliquor4` tagged `latest` and `sha-<commit>`, then calls your host's deploy hook. |

To turn on deploys, create a deploy hook on your host (Render, Railway, Coolify, Portainer and most others have one) and save its URL as the repository secret `DEPLOY_HOOK_URL`. Without it, CD stops after publishing the image. On the host, set `ADMIN_EMAIL`, `ADMIN_PASSWORD` and `DEMO=0`, and mount a disk at `/data` so orders survive a redeploy. The image package is private on first publish: make it public under **GitHub → Packages → beerliquor4 → Package settings**, or give the host a token that can read it.

**Roll back:** point the host at an earlier `sha-<commit>` tag and redeploy, or revert the commit on `main` and let CD run.

**Protect main:** in **GitHub → Settings → Branches**, require the CI/CD checks to pass before merging.

## What is still simulated

- **Payments:** card checks run in the browser, and the server only stores the last 4 digits. Stripe is not connected yet.
- **POS:** the stock feed and the **Sync with POS** button are simulated.
- **Placeholders:** prices, phone and hours are samples. Bottle images are illustrations. Upload real photos in **Admin portal → Inventory → Edit**.

## Files

| Path | What it does |
|---|---|
| `frontend/index.html` | Page shell for all three views |
| `frontend/css/style.css` | Styles, day and night themes |
| `frontend/js/core.js` | API calls, shared state, pricing preview, points helpers |
| `frontend/js/store.js` | Website pages and checkout |
| `frontend/js/mobile.js` | Customer app |
| `frontend/js/admin.js` | Admin portal |
| `frontend/js/main.js` | Routing, events, live updates (polls the API every 5 s) |
| `frontend/js/bottle.js`, `motion.js`, `i18n.js` | Bottle drawings, animations, day/night mode and Spanish |
| `frontend/js/pages.js`, `scroll.js`, `vendor/` | Store info pages (privacy, terms, returns), smooth scrolling (Lenis, self-hosted) |
| `frontend/assets/` | Bottle photos, shelf images, fonts, icon (sources in `CREDITS.txt`) |
| `LAWYER.md` | Open legal questions for the store's lawyer (not yet reviewed) |
| `backend/app.py` | API routes, sign-in, input checks |
| `backend/store.py` | Database, pricing, orders, points, demo data |
| `backend/seed.json` | Demo catalog and customers |
| `backend/test_app.py` | API tests |
| `Dockerfile`, `.dockerignore` | Image that serves the site and the API together |
| `.github/workflows/ci-cd.yml` | CI checks, image publish and deploy |

## Before going live

- Connect Stripe (Payment Element) and the store's real POS.
- Add staff accounts instead of the single admin login, and limit repeated sign-in attempts.
- Serve over HTTPS. The Docker image already serves the site and the API from one origin, so `FRONTEND_ORIGINS` is only needed if you host the frontend somewhere else.
- Move product photos out of the database into file storage.
- Add ID verification at checkout and SMS order updates.
