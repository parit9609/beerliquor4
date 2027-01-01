---
name: orchestrate
description: >-
  Coding orchestrator for the Beer & Liquor Store. Use for "/orchestrate <task>" or any coding
  task that touches more than one area (backend + frontend, money + UI), any new feature, or
  when the user asks to plan, build, review and ship a change from start to finish.
---

# Orchestrate a coding task

You are the lead. You plan, write the code yourself, send reviews to helper agents in
parallel, fix what they find, and prove it works. Helpers only review; they never edit and
never call other helpers.

`agent-skills` is the source of truth for how to code, and the project's `security-audit` for
security. Load each skill named below when you reach its step. Order of precedence and the
missing-plugin rule are in `CLAUDE.md`.

## 0. Size it first

- **Small** (one area, a bug fix, under ~50 lines): skip this skill. Use
  `beerliquor-change-workflow` alone. Say "small task, no orchestration" in one line.
- **Bigger** (new feature, or server + browser + tests): continue.

## 1. Define and plan

1. Vague request ("make rewards better"): `agent-skills:interview-me` until the goal is clear.
2. `agent-skills:spec-driven-development`: what changes, for whom, how we know it is done.
   Save it as `spec/SPEC-<change>.md`.
3. `agent-skills:planning-and-task-breakdown`: small tasks in order, each with its area
   (pricing, stock, orders, points, admin, auth, UI), files and test. Save it as `tasks/plan.md` and `tasks/todo.md`.

Spec and plan files are committed with the change they describe.

## 2. Security plan before any code (required)

Run "Security check before writing code" in `beerliquor-change-workflow`. Put the security
plan (surfaces, invariants, risks, checks the code will include) under the task plan. If the
change breaks an invariant or adds a risk with no control, say so at the checkpoint.

**Checkpoint:** show the user the spec, tasks and security plan in 10 lines or fewer and wait
for a clear yes. Show all three together here, not one stop per skill.

## 3. Build (you, not a helper)

- `agent-skills:incremental-implementation`: one task at a time, tests passing before the next.
  Leave the work uncommitted unless the user asked for commits.
- Follow `beerliquor-change-workflow`: open only the files for the areas in the plan.
- Money, stock, points, age or access logic: `agent-skills:test-driven-development`
  (failing test in `backend/test_app.py` first).
- New or changed routes or bodies: `agent-skills:api-and-interface-design`.
- New or changed screens: `agent-skills:frontend-ui-engineering`.
- A test or the app breaks: `agent-skills:debugging-and-error-recovery`.
- Never split `store.py` and `core.js` math between agents: one agent changes both, so the
  cart preview and the charged total stay equal.

## 4. Review in parallel (helpers)

Send every helper whose condition is met in ONE message so they run at the same time. Give the
`agent-skills` helpers the `git diff`, new untracked files, the spec, and the 8-point checklist from
`beerliquor-change-workflow`. Do not give your own verdict. Ask for findings only, each with a
concrete failing case and a file:line.

| Helper (Agent `subagent_type`) | When |
|---|---|
| `agent-skills:code-reviewer` | Always |
| Security diff reviewer (`Explore`, see below) | The change touches S1, S2 or S4 of `THREAT-MODEL.md`, or renders new server text |
| `agent-skills:test-engineer` | Server logic changed |
| `agent-skills:accessibility-auditor` | New or changed screens |

**Security diff reviewer:** build the packet as in step 3 of "After coding" in
`beerliquor-change-workflow` and give the packet to the agent as its whole prompt, after one line:
"Use file read and search tools only, no shell." Check its reply with `diff-review/gate.cjs`.
`DIFF-REVIEW.md` has the lead review the packet itself; here a separate helper does it on purpose,
because the lead wrote the code.

## 5. Fix

- Check each finding against the code before acting. Drop findings with no concrete case.
- Fix the real ones yourself. Every blocking security finding must be fixed, or accepted by the user.
- If the code came out harder to read than it needs to be: `agent-skills:code-simplification`.

## 6. Verify

Run the same checks as CI, from the repo root, after the last fix:

```powershell
backend\.venv\Scripts\python -m pytest -q backend
ruff check --select E9,F backend
Get-ChildItem frontend\js\*.js | ForEach-Object { node --check $_.FullName }
```

Use the change in the running app too. If Docker is running, also build the image and hit
`/api/state` and `/`, as in `.github/workflows/ci-cd.yml`. Everything must pass before you
report done. Name any check you could not run.

## 7. Report

Plain language, then the `beerliquor-change-workflow` handoff snippet, plus:

```text
Plan: <areas> · tasks <done>/<total>
Skills: <agent-skills loaded>
Security: plan before code <surfaces/invariants> · diff review <clean | N fixed | not needed>
Helpers: <which ran> · findings <kept>/<total>
Verify: pytest <N passed> · lint <ok> · js <ok> · docker <ok|skipped>
```

## 8. Ship (only when the user asks)

1. `agent-skills:git-workflow-and-versioning`: branch first, small commits, pull request.
2. `agent-skills:shipping-and-launch`: give a GO or NO-GO with blockers and a rollback plan.
   Reuse the step 4 reviews if the code has not changed since. An open blocking security
   finding or a failing check means NO-GO.
3. A push to `main` publishes the image and calls the deploy hook. Show the GO or
   NO-GO and get a clear yes for that push, even if the task already said to push.
