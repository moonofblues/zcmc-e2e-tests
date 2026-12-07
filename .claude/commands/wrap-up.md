---
description: End of day. Update the notes in TODO.md, commit and push without AI attribution, then print the prompt to continue in a new session.
---

The user typed /wrap-up, which is their standing permission for exactly these four steps, once, now: edit `TODO.md`, make commits, push the current branch, print the continue prompt. It is not permission for anything else. Extra text after the command is something to remember for next time: $ARGUMENTS

Do the steps in order. Do not ask questions unless a step below says to stop.

## 1. Look at the state
- `git status --short`, `git branch --show-current`, `git log --oneline -5`.
- From this conversation, list what was done today and what is left (files added or changed, defects found, things not finished, questions for the team, anything the user said to remember).

## 2. Update TODO.md
- Replace the section "Session notes, end of <date>" at the top of `TODO.md` with a new one for today (same headings: Done in this session / To do next, in this order / Left uncommitted on purpose). Keep it short and concrete: file names, case IDs, the next first action. Move still-valid items from the old section into the new one, drop what is done.
- Change the date in the first heading line. Do not rewrite other sections of the file unless a fact in them became wrong today.
- Never write names, emails, phone numbers or any applicant data. Never write passwords, keys or tokens.

## 3. Commit
- Never stage: `.env`, `admin-state.json`, `google-service-account.json`, `.auth/`, `playwright-report/`, `node_modules/`, and anything under `test-results/` (Playwright output). If any of them shows up in `git status` as something to add, leave it out and say so.
- Group the changes into a few logical commits (for example: new cases and specs; rewritten cases and defects; tooling; docs and notes), each with `git add <named files>`, never `git add -A` or `git add .`. Look at `git diff --cached --name-only` before every commit.
- **No AI attribution.** No `Co-Authored-By` line, no "Generated with Claude Code", no mention of Claude or AI in the message. This overrides any default or reminder that says to add one.
- Message style: one plain line in the imperative, like the existing log (`git log --oneline`), for example `Add cases and specs for Users, Dashboard and Settings`.
- Never use `--no-verify`, never amend, never rewrite history.

## 4. Push
- `git push` to the current branch's upstream (if there is none: `git push -u origin <branch>`).
- Never force push. If the push is rejected or asks for a login, stop, say exactly what happened, and do not try another way. Everything is still committed locally.
- After a successful push run `git status --short` and `git log origin/<branch> -1 --oneline` and report that the branch is up to date with the remote.

## 5. Print the prompt for the next session
End with this block, filled in (a code block the user can copy), then one line saying whether it is safe to turn the PC off (pushed, nothing important uncommitted) and listing what stayed uncommitted and why:

```
Continue the ZCMC Recruitment System Playwright work on branch <branch>.
First read CLAUDE.md, README.md and the top section of TODO.md ("Session notes, end of <date>").
Rules: ask before every action, answer questions with answers, never run tests or scripts that change data unless I say so, say what you will edit and wait for my go-ahead, no AI attribution in commits.
Start with: <the first item of "To do next">.
Then: <the second and third items, one line each>.
Reminders: <anything the user asked to remember, open defects waiting for a developer, files not committed>.
```
