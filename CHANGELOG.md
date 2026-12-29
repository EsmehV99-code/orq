# Changelog

What you will notice in each release, in plain words, written for the person who uses the skill.

## 1.5.0 — 2026-12-29 — comments get read before the merge, and fewer warnings for nothing

**What you have to do:** update. As a plugin, two commands and in this order: `claude plugin marketplace update orq`, then `claude plugin update orq@orq`. By hand, `git pull` and `/orq-install`. Nothing changes in how you write briefs or receipts.

### New

- **Before a `gh pr merge`, the comments nobody has read are shown.** The first time, the command is stopped and the AI gets them: who, when and what they say. If one asks to wait, it does not merge and tells you; if not, it runs the same command again and it goes through. A comment that arrives or is edited later stops it again. Bots do not stop it, unless they ask for changes. On your screen there is one single line. It needs `gh`; without it, it stops once, says why, and then lets it through. What it does not see (the button on the web, `gh api …/merge`) is in `references/control-phase-1-and-2.md`.
- **A `review` in which Codex opened nothing no longer counts.** If every command it tried was refused, it says "Codex DID NOT REVIEW", does not approve, even if its last line says "NO OPEN FINDINGS", and does not spend the round. On Windows, the prompt now always tells Codex to use `cmd.exe` if its PowerShell fails.
- **Typing `/orq` outside a repository says that nothing is being watched.** It used to keep quiet.

### Fixed

- **"has findings: YES" with a verdict that gave no opinion.** `VERDICT: NOT ISSUED` now comes out as UNKNOWN.
- **Writing a brief warned about any dirty tree.** It now warns only if what is uncommitted is on that brief's own list, and names the files.
- **"PRs: I COULD NOT CHECK THEM" blamed three things at once.** It now says which one it was: there is no `gh`, it took too long, or the error it answered with.
- **Whoever took over the command was told about old merges.** They start with a clean list of PRs, and what the pulse says in their terminal is not repeated afterwards.
- **The search for orphan hook processes could never finish on a loaded Windows machine.** It has 30 seconds instead of 3, and if it still fails it says so once, not every 5 minutes.
- **A terminal that already handed over the command** no longer shows up as a full terminal.
- **"State claim with NO receipt"** no longer fires on "workspace" nor on an unticked box (`- [ ] …`).

## 1.4.0 — 2026-12-29 — what you see before the merge leaves a trace

**What you have to do:** update. As a plugin, two commands and in this order: `claude plugin marketplace update orq`, then `claude plugin update orq@orq`. By hand, `git pull` and `/orq-install`. From now on every new brief says the case of its F3 rule: `Case: visible`, `Case: functionality` or `Case: nothing visible`. If it is missing, `validate --brief` tells you what to write. Briefs already handed out keep working: their receipts are asked for nothing new.

### New

- **A lane can no longer deliver without saying what you were shown.** `validate` only looked at whether rule F3 (the owner sees it before the merge) was written in the brief. Now the brief picks one of the three cases, and a READY receipt carries the proof of that one: the path of the before/after, which has to exist on disk; the tab left open on your screen and the clicks that lead to it; or what changes underneath. If the line is missing, is another case's or still has the template's gap, `validate --receipt` rejects it and gives the exact form. It looks at whether the proof is there, not at what it shows: you open that.
- **The brief template asks for a real database.** A lane that touches an endpoint, a worker, a migration or a service with a database runs its integration suite against a real, disposable one before saying READY, and its receipt says which. It is written in the template; `validate` does not check it.
- **A short guide for writing an issue,** at the end of `references/recon.md`: facts apart from assumptions, duplicates looked for first, open decisions left open, and the minimum tests.

### Fixed

- **`validate --brief` could seem hung** if a line of F1, F2 or F3 carried a very long run of spaces: with 200,000 in a row it took more than 40 seconds. It now answers at once.

## 1.3.1 — 2026-12-28 — `review` asks Codex for a model it accepts

**What you have to do:** update. As a plugin, two commands and in this order: `claude plugin marketplace update orq`, then `claude plugin update orq@orq`. By hand, `git pull` and `/orq-install`. Then look at the briefs you had already written: where one says `review --model gpt-5.6-sol`, change it to `--model gpt-6-sol`, or delete the option and the default is used.

### Fixed

- **`review` asked for a model Codex no longer accepts with a ChatGPT account.** The default was `gpt-5.6-sol`, and Codex now answers that it is "not supported when using Codex with a ChatGPT account", so the round did not run. The default is now `gpt-6-sol`. If you use Codex with another kind of account, set the model you want in `ORQ_REVIEW_MODEL`.
- **In a very big repo, `review` could leave git locked.** It runs `git diff HEAD` before and after the round, and that locks the index to save the new dates; cut at 3 seconds, it left `index.lock` behind and your next `git add` failed with "Unable to create index.lock: File exists" until somebody deleted that file by hand. It no longer takes that lock. 1.3.0 had fixed the same thing in the hook, but not here.

## 1.3.0 — 2026-12-28 — the proof of a receipt is run by the machine

**What you have to do:** update. As a plugin, two commands and in this order: `claude plugin marketplace update orq`, then `claude plugin update orq@orq`. By hand, `git pull` and `/orq-install`. From now on every new brief carries one more line: the order to run its gate with `prove.js` (it is in `references/brief-template.md`), or `prove — does not apply: <reason>`. Briefs already handed out keep working: they only get a warning.

### New

- **A typed "42 OK" is no longer enough.** `validate` looked at whether the proof was *written* in the receipt, not at whether it had *run*. Now the lane runs its final gate with `scripts/prove.js`, which notes the code it exited with and which code it proved, and `validate --receipt` rejects a READY with no trace, with the gate in red, proved in another folder, or whose code changed afterwards. Committing what was already proved is not a change. It is not a signature: whoever wants to forge the trace can.
- **`prove.js` does not run a gate that would lie.** `npm test | tail`, `npm test; echo EXIT=$?` or `npm test || true` exit with the code of the last thing, so a red suite looks green, also inside a `bash -c "…"`. It says so and runs nothing. On Windows without Git Bash, the same with single quotes (`cmd` does not understand them).
- **A brief is checked against more.** `validate --brief` demands the owner's three fixed rules (F1 reproduce before fixing, F2 test data only through the screens, F3 the owner sees it before the merge; or "does not apply" with its reason) and the sections `review --brief` reads: before, a brief passed and then `review` answered "INCOMPLETE BRIEF" with the lane already working.
- **A new warning, `global_resource`:** a lane shuts down Docker or WSL for the whole machine, not only its own. It warns, it does not block. What it does not see is in its row of `references/control-phase-1-and-2.md`.
- **The model's window is yours to set:** `model_window_tokens` in `orchestrator.config.json` (1,000,000 by default). With a 200k model the percentages on the board and in the warnings were wrong.
- **`install.js --check` says which programs are missing** (`node` and `git` are needed; `gh` and `codex` are optional) and what stops working without each. It installs none of them. The README explains it in "What you need".
- **`review` asks for property-based tests** when the change touches money, states or permissions.

### Fixed

- **Updating the plugin takes two commands, and the README gave one.** `claude plugin update orq@orq` on its own answers "already at the latest version" and leaves you where you were; `claude plugin marketplace update orq` goes first.
- **On macOS a long output was cut at 8 KB** when it went through a pipe: a terminal could come back from compacting with half its handover sheet, with no warning. The programs no longer end with `process.exit()`.
- **`gh -R <this very repo>` was taken for another repository.** With the merge permit given, it warned all the same; and a glued `-Rother/repo` went by unseen. Now it is compared with the `origin`. What it does not look at: `GH_REPO=… gh pr …` and `gh pr merge <address>`.
- **The same repo opened through a link, by its short name (`RUNNER~1`) or with a lowercase drive letter was a different repo** for the edit brake, the handovers and the receipts. Paths are now compared by the folder they lead to.
- **Two hooks at once could lose a handover** when moving the ones kept in the old folder. Each file is now claimed by one of them first.
- **In a big repo, your `git add` could fail with "Unable to create index.lock: File exists".** The hook runs `git status` and cuts it at 3 seconds; cut halfway, it left the index locked until somebody deleted that file by hand. Its git no longer takes that lock.
- **`close` said "no receipt: T15" with the receipt in place** when it was named like its brief (`T15-table.md`). It now counts, and `evidence.js` archives it too.
- **`NOT GRANTED` says which ledger it looked in.** The owner's keystroke is noted in the repo where their session is; if the command ran from another one, the key was "lost" and nothing said why. The two permit commands now check it first.
- **The brief template gives commands that a lane can run:** they carried a path only the orchestrator could resolve. They now start with `<ORQ>`, which is filled in with the skill's folder.
- **The dashboard tells "no alerts" from "no data".** It said the ledger did not store them as soon as a day went by with nothing for the owner.
- **`evidence.js --where`** understands GitHub's answer for a private repo whose plan has no branch protection, instead of treating it as protected.
- **`validate` warns if you run it from a folder other than the receipt's**, and a code fence is only closed by a line with nothing behind it.

### Tests

- What could not be checked is said ("NOT CHECKED") or goes red; before, some skips counted as OK. The clocks hold with a loaded machine, and the loose red of `T22 (e)` on GitHub's Windows is fixed.
- The advice of which warning to turn into a brake first is withdrawn: with real use, the one recommended (`delivery_published`) fired on the wrong thing. "The gate on trial", in `references/control-phase-1-and-2.md`, says which one is being watched and with what data.

## 1.2.0 — 2026-10-14 — install it as a plugin, in one line

- **One-line install:** `/plugin install orq --marketplace EsmehV99-code/orq` (inside Claude Code), or from the shell `claude plugin marketplace add EsmehV99-code/orq` and `claude plugin install orq@orq`. No clone, no `settings.json` surgery: the 12 hooks travel inside the plugin, and `claude plugin update orq@orq` (after `claude plugin marketplace update orq`) brings the next version. The manual install (clone + `install.js`) still works exactly as before; pick one, not both.
- **Names with a prefix, as a plugin:** Claude Code namespaces everything a plugin brings, so the skill is `/orq:orq`, the commands `/orq:dashboard`, `/orq:orq-git-permit`, `/orq:orq-merge-permit`, `/orq:orq-batch-closed`, and the bundled skills `/orq:splittasks-windows` and `/orq:splittasks-macos`. The bare names also work unless a command of yours already uses them. The hook recognizes both spellings (a typed `/orq:orq` starts the orchestration; `/orq:orq-git-permit` grants the permit).
- **As a plugin, nothing of yours is overwritten and only 3 files are written:** the skill copies its 3 agents to `~/.claude/agents/` (a brief names `lane-lead` bare); the commands are served by the plugin itself and are not copied, and their `node` lines find the script in both installs (`$ORQ`). After `claude plugin uninstall orq@orq` those 3 agent files (with the mark) are what is left to remove by hand.
- **The two `/splittasks` variants are now named after their folder** (`splittasks-windows`, `splittasks-macos`): two skills of one plugin cannot share a name. Installed by hand nothing changes for you: the installer still copies the right one to `~/.claude/skills/splittasks/`, and the folder name is what `/splittasks` invokes. As a plugin nothing is copied: their launch scripts take `claude-trust-paths.sh` (and `close-lanes.ps1` on Windows) from the plugin's folder through the new `<SKILL_DIR>` placeholder, which falls back to `~/.claude/skills/splittasks/` when left unfilled.
- **A demo you can watch:** `docs/demo.gif` at the top of the README, recorded from the hook's real output: a receipt that claims "done" with no proof is rejected by `validate` before the orchestrator reads it, the same receipt with its proofs passes.
- **Measured, not claimed:** `docs/MEASURED.md` collects the numbers that exist, each with its source: what the hook costs an ordinary session per event (median 122–155 ms, p90 247–522 ms, nothing injected while no orchestration runs), what it caught in two real programs (8,619 events → 230 warnings; 2,415 → 74), what `validate` rejected or sent back, the warning noise before and after de-duplication, the one **uncontrolled** pair of runs with/without the reading gate (per launched lane: orchestrator context −70 %, **total tokens −4 %**: it is not proven cheaper) and that the skill was built with itself. The README says it in six lines, with a before/after in three. It also documents what happens with context windows smaller than 1M (the heights are absolute tokens; the `%` reads over the million).

## 1.1.0 — 2026-10-13 — `/splittasks` comes bundled

- `/splittasks` — splits a goal into parallel terminal workstreams, writes one handoff file per lane and opens the terminals itself · now ships inside orq, so one install gives you both.
- Two variants, one per system: `skills/splittasks-windows/` (Windows Terminal + Git Bash, tested on Windows) and `skills/splittasks-macos/` (Terminal.app through `osascript`, written on macOS by a collaborator, not re-tested for this release). The installer copies the one for your system to `~/.claude/skills/splittasks/`; `--check` looks at it; a file of yours there without the mark is never overwritten.
- Both variants launch every lane with `--permission-mode auto` — never `--dangerously-skip-permissions` — and never merge a PR with `--admin`: a skill cannot pre-authorize that on your behalf.
- The small helper that pre-trusts each lane's folder (`claude-trust-paths.sh`, so lanes do not stop at the "Do you trust the files in this folder?" dialog) now ships with the skill instead of being expected in `~/.claude/scripts/`.

## 1.0.0 — 2026-10-13 — First public release

### What you can type

- `/orq` — the skill itself: turns this terminal into the orchestrator and starts the orchestration in that repository.
- `/orq-install` — installs the skill into your Claude Code setup, or only checks it with `--check` · so you do not wire anything by hand.
- `/orq-git-permit` and `/orq-merge-permit` — give or take back the permission to commit, push and open pull requests, and the permission to merge · granted once per repository and per orchestration, only by you.
- `/orq-batch-closed` — closes a batch in one command: checks nothing is still alive, cleans what was merged, audits and stops the pulse · so closing is a checklist, not memory.
- `/dashboard` — a snapshot of the orchestration in your browser · so you can look without asking.

### What the skill does on its own

- Installs its agents and commands into your setup when it loads, and tells you it did.
- Warns about context memory and about autocompact, and never rewrites your autocompact setting · it warns, you decide.
- Brakes the orchestrator when it starts building instead of coordinating · its job is to verify and hand out work.
- Lets a new orchestrator take over command, permits and rules from the previous one · so a restart does not lose the thread.
- Warns when someone runs `git stash` in a shared repository · it can swallow a colleague's work.
- Measures the overlap between lanes itself instead of trusting a lane's word.
- Keeps "I checked" ([V]) and "someone told me" ([D]) apart, and flags a [V] written without opening anything.
- Flags a "zero results" that never passed its positive control · a zero is only a fact after its control.
- Flags a lane that goes silent without a STOPPED or DONE line · silence looks the same as progress.
- Ties every launched subagent to its brief and flags an edit outside the brief's scope.
- Does not call a red test yours until it is compared with the baseline.
- Refuses to close a program while lanes are still alive.
- Runs the Codex review (optional, if you have Codex CLI) in rounds and will not count a review that skipped something as a pass.
- Opens the terminal of a BIG lane itself.
- Copies each lane's evidence (tests, measurements, the reason behind each decision) into the repository · so the proof outlives the session.

### Installation

- One installer (`scripts/install.js`) merges the 12 hooks into your `settings.json`, with a backup copy first; running it twice duplicates nothing; a broken JSON stops it without touching anything.

### Platforms

Built and tested on Windows. macOS is supported in the code and simulated in the tests, but NOT TESTED ON macOS on a real machine yet.
