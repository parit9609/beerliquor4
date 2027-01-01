---
name: beerliquor-change-workflow
description: >-
  Beer & Liquor Store default workflow before and after coding: open only the files for
  the area being changed (pricing, stock, orders, points, admin, auth, UI), then run a
  finite consistency checklist (server-vs-browser pricing, API contract, access rules,
  stored data, env, Spanish text). Use whenever implementing, fixing or reviewing
  anything in this repo that touches backend/app.py, backend/store.py, seed.json or
  frontend/js, even when the user just says "add X to the store", "change the price
  rule", "fix checkout" or "add an admin page".
---

# Beer & Liquor Store change workflow

## Intent

Stay **precise** and **token-efficient**: open the few files that own the change, not the whole repo, then run a **bounded** consistency pass. The app is small (about 2,800 lines) but has rules split across server and browser, and those are what break.

This skill holds the store's own rules. How to code comes from the `agent-skills` plugin: load the skills for your step from the table in `CLAUDE.md`.

## How the app fits together

| Layer | Where | Notes |
| --- | --- | --- |
| API routes, sign-in, input checks | `backend/app.py` | Pydantic models validate every body. Admin routes take `X-Admin-Token` (`admin_tx`); customer routes take `Authorization: Bearer` (`need_customer`). |
| Money, stock, orders, points, DB | `backend/store.py` | `quote()`, `unit()`, `pts_val()`, `tier_of()`, `place_order()`, `advance()`, `cancel()`, `credit()`. Order statuses are in `FLOW`. |
| Demo data | `backend/seed.json` | Loaded only when the DB is new or reset. |
| Tests | `backend/test_app.py` | Uses a temp DB with `SIMULATE_POS=0`. |
| Browser state and API calls | `frontend/js/core.js` | `S` mirrors `/api/state`. `api()` and `act()` call the server. `quote()` and `unit()` are a **preview** of the server's math. |
| Website / app / admin | `frontend/js/store.js`, `mobile.js`, `admin.js` | Three views of the same `S`. |
| Routing, events, polling | `frontend/js/main.js` | `poll()` reloads `/api/state` every 5 s and redraws. |
| Spanish, day/night | `frontend/js/i18n.js` | `ES` map from English text to Spanish. |
| Run, settings, tests | `README.md` | Settings table and "Before going live" list. |

## Routing: what to open first

Pick the **minimal** set of rows that apply:

- **Prices, deals, tax, fees, tips** → `store.py` `quote()` / `unit()` / `deal_off()` + `core.js` `quote()` / `unit()` / `dealOff()`.
- **Points, tiers, rewards** → `store.py` `pts_val()` / `tier_of()` / `credit()` / `cancel()` + `core.js` `ptsVal()` / `tierOf()` + `mobile.js` rewards screen + `admin.js` rewards and customers.
- **Checkout, orders, order statuses** → `app.py` `OrderIn` + `new_order()` + `store.py` `place_order()` / `FLOW` / `advance()` + `store.js` checkout + `core.js` `custStatus()`.
- **Admin portal actions** → the matching `/api/admin/...` route in `app.py` + `admin.js`.
- **Sign-in, sessions, sign-up** → `app.py` `Login` / `Signup` / `login()` + `store.py` `hash_pw()` / `new_session()` / `who()`.
- **Products, inventory, photos, colors** → `app.py` `ProductIn` / `HEX` + `bottle.js` (drawing) + `admin.js` inventory.
- **Stock and POS** → `store.py` `pos_tick()` / `pos_sync()` + `SIMULATE_POS` in `app.py`.
- **Store settings, hours, delivery zips, shipping** → `app.py` `SettingsIn` / `Delivery` / `Shipping` + `core.js` `slots()` / `isOpen()`.
- **Pure look and feel** → `style.css` + the one view file. Skip the checklist rows that do not apply.

## Security check before writing code (required)

Do this **before the first edit**, for every change, using the project's `security-audit` skill (Cloudflare) in **guidance mode** (no audit files, no full audit). Read [its SKILL.md](../security-audit/SKILL.md) by path, not by skill name, because a personal copy with the same name would load instead:

1. Read [THREAT-MODEL.md](../../../THREAT-MODEL.md) and find the surfaces (S1–S4) and invariants (I1–I15, G1–G2) that the planned change touches.
2. Open only the attack-class notes that fit, listed in `ATTACK-CLASSES.md`. Usually: `WEB-PROTOCOL-AND-AUTH.md` (sign-in, sessions, admin routes, CORS), `CLIENT-SIDE.md` (anything rendered with `innerHTML`), `DATA-ISOLATION-AND-LIFECYCLE.md` (who sees which orders, points, personal data), `RESOURCE-EXHAUSTION-AND-AVAILABILITY.md` (new lists, uploads, loops).
3. Write a **security plan** in the reply, before any code, at most 5 lines: surfaces and invariants touched, who can reach the new code (guest, customer, admin), the risks, and the checks the code will include (model limits, `admin_tx`, `esc`, ownership check, server-side math).
4. If the change would break an invariant or add a risk you cannot control, stop and tell the user before writing code.

## Consistency checklist (finite)

Answer **pass**, **fail** (with fix), or **N/A** (one-line reason) for each:

1. **Server decides** — Price, stock, points and age checks are worked out in `store.py`. The browser never sends a price or a points total that the server trusts.
2. **Preview matches** — If server math changed, `core.js` changed the same way, rounding included (`r2` in both). Otherwise the cart shows one total and the order charges another.
3. **API contract** — New or changed body fields exist in the Pydantic model **and** in the frontend call. New `/api/state` keys are added to `S` in `core.js`. Guests and customers still see only their own orders (`state()`), and hidden products stay hidden from non-admins.
4. **Access** — Every `/api/admin/...` route except login and logout calls `admin_tx`. New admin routes are added to `test_admin_routes_need_admin_token`.
5. **Input at the boundary** — Strings that reach HTML or SVG are escaped (`esc` in the browser) or restricted (like `HEX`). Numbers have bounds in the model.
6. **Stored data** — Data is JSON in a `doc` column and there are no migrations. Code reading a new field uses a default (`.get(...)`), so an existing `store.db` still works. Seed changes need **Admin → Settings → Reset demo data** or deleting `backend/store.db`.
7. **Settings and env** — A new env var is read at the top of `app.py` and added to the README Settings table.
8. **All three views and Spanish** — The change shows in every view that uses the data (website, app, admin). New visible English text has an `ES` entry in `i18n.js`.

## After coding

1. **Test:** new server logic (money, stock, points, access or input checks) needs a test in `backend/test_app.py`, written before the code and seen failing (`agent-skills:test-driven-development`). Then run:
   ```powershell
   cd backend; .venv\Scripts\python -m pytest -q
   ```
2. **Smoke-test on the running servers.** Check first with `netstat -ano | findstr ":8001 :3000"`, since they are usually already running. `uvicorn --reload` picks up backend edits. The frontend only needs a hard refresh (Ctrl+F5).
   ```powershell
   curl.exe -s -o NUL -w "%{http_code}" http://localhost:8001/api/state
   curl.exe -s -o NUL -w "%{http_code}" http://localhost:3000/
   ```
   If they are not running, start them as the README says (backend on 8001, `python -m http.server 3000 -d frontend`).
3. **Security review of the change:** when it touches S1, S2 or S4, or renders new server text in S3, run `security-audit` in **diff review mode** on the uncommitted work ([DIFF-REVIEW.md](../security-audit/DIFF-REVIEW.md)). Keep the output outside the repo:
   ```bash
   OUT="$TEMP/bls-review"; node .claude/skills/security-audit/diff-review/build-packet.cjs --base HEAD --head WORKTREE --no-merge-base --out "$OUT/review-packet.md" --meta "$OUT/review-meta.json"
   ```
   Then follow DIFF-REVIEW.md steps 2–3 (review the packet yourself with read-only tools, or through the helper inside `/orchestrate`, then `diff-review/gate.cjs`). Do not pass `--fail-on never`, even while `THREAT-MODEL.md` has `(assumed)` marks. Fix every blocking finding, or get the user to accept it. If the change adds a surface or invariant, update `THREAT-MODEL.md`.
4. **Code review:** review the diff with `agent-skills:code-review-and-quality`. Inside `/orchestrate`, the helpers do this.
5. **README:** update the Files table, Settings table, "What is still simulated" or "Before going live" when the change affects them. Otherwise say **README: no change** in the reply.

## Handoff snippet (include in the reply)

```text
Files read: [...]
Skills: <agent-skills loaded>
Security plan: <surfaces/invariants touched> · diff review: <clean | N findings fixed | not needed — why>
Checklist: [1 server decides: pass|fail|N/A — note; 2 ...; 8 ...]
Tests: <N passed> (new: <test name> | none — why)
Smoke: API <code>, site <code>
README: <section updated | no change>
```

## Done criteria

- A security plan was written before the first edit.
- The `agent-skills` skills for each step were loaded.
- Only the files for the affected area were opened.
- All 8 checklist rows were answered, each N/A with a reason.
- pytest passes, and new server logic has a test.
- Both servers answer 200 after the change.
- The README matches the change.
