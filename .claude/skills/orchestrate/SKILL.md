---
name: orchestrate
description: >-
  Coding orchestrator for the Beer & Liquor Store. Use for "/orchestrate <task>" or any coding
  task that touches more than one area (backend + frontend, money + UI, a new feature). Runs
  plan -> build -> parallel review by helper agents -> fix -> verify, using the installed
  plugins (superpowers, agent-skills, ponytail, ui-ux-pro-max) and beerliquor-change-workflow.
---

# Orchestrate a coding task

You are the lead. You plan, write the code yourself, send reviews to helper agents in
parallel, fix what they find, and prove it works. Helpers only review; they never edit.

## 0. Size it first

- **Small** (one area, a bug fix, under ~50 lines): skip this skill. Use
  `beerliquor-change-workflow` alone. Say "small task, no orchestration" in one line.
- **Bigger** (new feature, or server + browser + tests): continue.

## 1. Understand

- Vague request ("make rewards better"): run `superpowers:brainstorming` until the goal is clear.
- Clear request: run `superpowers:writing-plans` for a short plan: which areas
  (pricing, stock, orders, points, admin, auth, UI), which files, which test.
- Show the plan in 5 lines or fewer and go on unless the user must decide something.

## 1b. Security check before any code (required)

- Run the "Security check before writing code" section of `beerliquor-change-workflow`:
  `security-audit` (Cloudflare) in guidance mode + `THREAT-MODEL.md`.
- Put the security plan (surfaces, invariants, risks, checks the code will include) under the plan.
- If the plan breaks an invariant or adds a risk with no control, stop and ask the user.

## 2. Build (you, not a helper)

- Follow `beerliquor-change-workflow`: open only the files for the areas in the plan.
- Money, stock, points, age or access logic: `superpowers:test-driven-development`
  (failing test in `backend/test_app.py` first).
- Look-and-feel work: `ui-ux-pro-max:ui-ux-pro-max`.
- Keep the smallest change: `ponytail:ponytail` rules.
- Never split `store.py` and `core.js` math between agents: one agent changes both, so the
  cart preview and the charged total stay equal.

## 3. Review in parallel (helpers)

Send these in ONE message so they run at the same time. Give each the `git diff`, the task,
and the 8-point checklist from `beerliquor-change-workflow`. Do not give your own verdict.

| Helper (Agent `subagent_type`) | When |
|---|---|
| `agent-skills:code-reviewer` | Always |
| `agent-skills:test-engineer` | Server logic changed |
| `agent-skills:accessibility-auditor` | New or changed screens |
| Security diff reviewer (see below) | The change touches S1, S2 or S4 of `THREAT-MODEL.md`, or renders new server text |

At most 3 helpers per run; pick by the table. Ask each for findings only, each with a
concrete failing case and a file:line.

**Security diff reviewer:** build the packet with `security-audit` diff review mode, as in step 3
of "After coding" in `beerliquor-change-workflow`, and give the packet to one read-only agent
(file read and search tools only) as its whole prompt. Check its reply with `diff-review/gate.cjs`.

## 4. Fix

- Check each finding against the code before acting (`superpowers:receiving-code-review`).
  Drop findings with no concrete case.
- Fix the real ones yourself. Optional last pass: `ponytail:ponytail-review` on the diff.

## 5. Verify

Run `superpowers:verification-before-completion` with the same commands CI runs:

```powershell
cd backend; .venv\Scripts\python -m pytest -q
ruff check --select E9,F backend
Get-ChildItem frontend\js\*.js | ForEach-Object { node --check $_.FullName }
```

If Docker is running, also build the image and hit `/api/state` and `/`, as in
`.github/workflows/ci-cd.yml`. Everything must pass before you report done.

## 6. Report

Plain language, then the `beerliquor-change-workflow` handoff snippet, plus:

```text
Plan: <areas>
Security: plan before code <surfaces/invariants> · diff review <clean | N fixed | not needed>
Helpers: <which ran> · findings <kept>/<total>
Verify: pytest <N passed> · lint <ok> · js <ok> · docker <ok|skipped>
```

Do not commit or push unless the user asks. When they do, branch first.
