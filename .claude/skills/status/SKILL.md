---
name: status
description: Read-only status of the repo and the active work, ending in one recommended next action. Use when asked where things stand, what is next, or at the start of a session.
---

# status

Read-only. Change nothing.

1. `git branch --show-current`, `git status --short`, and `git log --oneline origin/<branch>..HEAD` to see what is unpushed.
2. `docs/process/current-feature.md` for the active feature and its status.
3. `docs/process/findings.md`: list the open P0 and P1 items first.
4. `ROADMAP.md` and `docs/roadmap/redesign.md` for phase status.
5. The latest entry in `docs/process/session-log.md`.

Report in this order, briefly:

- **Where the branch is:** name, unpushed commits, uncommitted files.
- **Active feature:** goal and status, or "none".
- **Open problems:** P0 and P1 first, with IDs.
- **Recommended next action:** exactly one, concrete, with the reason.

Do not run builds or tests unless asked. Do not edit files.
