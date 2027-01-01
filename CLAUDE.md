# Beer & Liquor Store

## Skills are the source of truth

Load the matching skill before writing code and again before shipping it. Do not work from memory of a skill.

- **Coding:** the `agent-skills` plugin (`agent-skills@addy-agent-skills`, turned on in `.claude/settings.json`). If its skills are not in the skill list, stop and ask the user to run `/plugin install agent-skills@addy-agent-skills`.
- **Security:** the project copy of `security-audit`. Read `.claude/skills/security-audit/SKILL.md` by path. Do not load it by name: a personal skill with the same name wins and may be an older version without diff review mode. Use it with `THREAT-MODEL.md`.
- **This store's own rules:** `beerliquor-change-workflow`, for every change.
- **Running the work:** `/orchestrate`, for changes that touch more than one area.

| Step | Skill |
| --- | --- |
| Request is unclear | `agent-skills:interview-me` |
| New feature or significant change | `agent-skills:spec-driven-development`, then `agent-skills:planning-and-task-breakdown` |
| Before the first edit, always | `security-audit` guidance mode: write a short security plan |
| Code in more than one file | `agent-skills:incremental-implementation` |
| Logic or a bug fix | `agent-skills:test-driven-development` (failing test first) |
| Something broke | `agent-skills:debugging-and-error-recovery` |
| API routes or bodies | `agent-skills:api-and-interface-design` |
| Screens | `agent-skills:frontend-ui-engineering` |
| After the change | `agent-skills:code-review-and-quality`, plus `security-audit` diff review mode when it touches a surface in `THREAT-MODEL.md` |
| Commit, branch, pull request | `agent-skills:git-workflow-and-versioning` |
| Before a push to `main` or a deploy | `agent-skills:shipping-and-launch` |

For any other step, pick from `agent-skills:using-agent-skills`.

When instructions disagree, follow this order: the user, this file, `security-audit` and `THREAT-MODEL.md`, `beerliquor-change-workflow` and `orchestrate`, `agent-skills`, then any other plugin. Use other plugins (superpowers, ponytail, ui-ux-pro-max) only for a step that `agent-skills` does not cover.

"Quick", "tiny" or "in a hurry" means shorter write-ups. It does not drop the security plan, the tests, the security diff review or the `/orchestrate` checkpoint. Skip one of those only when the user names it, and say so in the report.

Commit, push or deploy only when the user asks, even where a skill says to commit each step. A push to `main` publishes the image and calls the deploy hook, so confirm that push after the checks pass, even if the task already asked for it.
