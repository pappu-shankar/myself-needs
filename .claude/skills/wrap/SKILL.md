---
name: wrap
description: Close out a working session by recording what happened, what is unfinished and what comes next, so work can resume with a clear head. Use at the end of a session or before clearing context.
---

# wrap

1. **Facts first.** `git status --short`, `git log --oneline` for this session, unpushed commits.
2. **Session log.** Add one entry at the top of `docs/process/session-log.md`: date, branch, what changed and why (three lines at most), what was verified and how, what is unfinished, and the single next step. Keep the file to the 20 newest entries; move older ones to `docs/process/session-log-archive.md`.
3. **Current feature.** Update `docs/process/current-feature.md` status and open questions.
4. **Findings.** Anything you noticed but did not fix goes in `docs/process/findings.md` with a new ID.
5. **Say plainly** what is not committed, not pushed, not verified, or failing. Do not commit or push as part of wrapping unless asked.
