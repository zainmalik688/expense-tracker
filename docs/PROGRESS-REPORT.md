# Progress Report: Personal Expense Tracker (PWA)

This is the only progress record for the project. Add only verified work. Keep personal data (names, emails, real amounts, device details, file paths on your PC) out of it.

Labels used: **Done + tested** · **Done, not tested** · **Placeholder** (file exists, no code) · **Planned**.

---

## 1. Status summary

| Phase | What | Status |
|---|---|---|
| — | Proposal (`PROPOSAL.md`) | Done; all 16 questions answered (every recommendation accepted, `docs/DECISIONS.md`) |
| — | Project files and folders (scaffold) | Done: config files written, source files are placeholders |
| (a) | Allocation module + unit tests | **Done + tested** (124 tests pass; mutation check 17/17 caught) |
| (b) | Screens + IndexedDB + PIN + backup | Planned |
| (c) | Goals | Planned |
| (d) | PWA + Vercel deploy | Planned |
| (e) | Chatbot + serverless function | Planned |

Deployed: nothing yet.

---

## 2. Log

### 2026-12-07: Proposal

- Wrote `PROPOSAL.md`: requirements, exact allocation rules, worked examples, edge cases, security and privacy rules, stack, architecture, data model, AI summary and prompt, phases, test list, risks and 16 questions.
- Checked free tiers on the web (Vercel Hobby, Gemini, Groq). Recorded the date and sources in the proposal §4.1.

### 2026-12-07: Project scaffold

**Config files with real content:**

| File | What it does |
|---|---|
| `.gitignore` | Keeps secrets, backups and build output out of Git |
| `.env.example` | Placeholder names for the server secrets (tracked) |
| `.env` | Empty local secrets file for `vercel dev` (gitignored, never commit) |
| `.gitattributes` | LF line endings for every text file |
| `.editorconfig` | 2-space indent, UTF-8, LF |
| `.nvmrc` | Node 24 |
| `package.json` | Name and scripts only. **No dependencies yet**: they are added with `npm install` in each phase, so the versions are real |
| `vercel.json` | Security headers and CSP from the proposal §5.2; `no-store` for `/api/*` |
| `public/robots.txt` | Asks search engines not to list the app |
| `public/icon.svg` | A simple app icon. The PNG icons Android needs come in Phase (d) |

**Placeholder files (a description header only, no logic):** 58 files covering `index.html`, `vite.config.js`, `api/` (5), `src/` (39) and `tests/` (12). Each header says its purpose, what it will contain, and which phase writes it.

**Not created yet, and why:**

- `package-lock.json` and `node_modules/`: created by `npm install` in Phase (a).
- PNG icons (192, 512, maskable): generated from `icon.svg` in Phase (d).
- Test data in `tests/fixtures/`: depends on the backup format decided in Phase (b).
- `LICENSE`: not needed for a private personal project unless you publish the code.

**Tested:** nothing runs yet. `npm test` and `npm run dev` will fail until Phase (a)/(b) installs the tools.

### 2026-12-07: Decisions

- The user accepted every recommended answer (Q1–Q16). Key effects on the code: whole rupees; 6-digit PIN with encryption; medicine shortfall re-spread by the formula (no separate carry); the new medicine cycle starts the day after purchase; Savings may go negative; the corrected safe-to-spend formula; Groq first, Gemini fallback; goal names never sent to the AI; no stored chat history.
- Phase (a) started on the user's go-ahead the same day.

### 2026-12-07: Phase (a), money rules (Done + tested)

**Built (pure JavaScript, no React, storage, network or clock):**

| File | What it does |
|---|---|
| `src/core/money.js` | Whole-rupee input parsing (commas allowed; decimals, signs, 0 and over Rs 1 crore rejected) and lakh formatting (`Rs 1,00,000`, `−Rs 500`) |
| `src/core/dates.js` | Pakistan date of a moment, day arithmetic, purchase dates (days 29–31 become the month's last day) |
| `src/core/medicine.js` | Days left (minimum 1) and the daily share, rounded up, with no separate carry (Q3) |
| `src/core/allocate.js` | Splits one income: medicine → food → outing top-up → savings, with exact shortfalls |
| `src/core/replay.js` | Rebuilds everything from the event log: day by day, midnight food sweep, fixed daily medicine share, spending rules, negative Savings, settings from their date forward |
| `src/core/averages.js` | 7/30-day income and net-savings averages over completed days; `null` under 7 days |
| `src/core/safeToSpend.js` | The corrected formula (Q7) |
| `src/core/goals.js` | Ordered goals, progress, ETA states |
| `src/core/summary.js` | The numbers-only chat summary (PROPOSAL §8.3) |
| `src/core/validate.js` | Settings ranges, event checks, entry dates (30 days back), 6-digit PIN |
| `src/core/view.js` | New file: one call that returns everything the screens need |

`vite.config.js` now holds the Vitest settings. `package.json` gained one dev dependency: `vitest` (^5.1.2, `npm audit`: 0 vulnerabilities).

**Rules decided while coding (inside the approved decisions, no new question needed):**

- The first medicine cycle ends at the first purchase date **after** the setup day (setting up on the purchase day assumes this month's medicine is already bought).
- Food paid from Savings counts as that day's food money, so income later the same day does not fund food beyond the daily budget again.
- Buying a finished goal (`goal_bought`) leaves Savings but is not counted in the savings average (it is not a change in the saving rate).
- A food spend is flagged red only when it is above the safe-to-spend amount at that moment.
- A purchase-day change applies from the next day (today's share is already fixed).

**Tests:** 124 tests in 10 files (`tests/core/`: money, dates, medicine, allocate, replay, averages, safe-to-spend, goals, summary, validate) and a fake-data helper. `npm test`: **124/124 pass** (about 2 s).

**Mutation check:** a script broke 17 rules one at a time in a scratch copy of the project (for example rounding medicine down, food before medicine, the original safe-to-spend bug, no midnight sweep, goal names in the summary, the wrong time zone). The tests caught **17/17** (the first run caught 16; see difficulty 7).

**Not covered yet:** screens, storage and the chat (later phases). `tests/storage` and `tests/api` are still placeholders, so Vitest only runs `tests/core` for now.

---

## 3. Difficulties faced (problem, cause, fix)

| # | Date | Problem | Cause | Fix |
|---|---|---|---|---|
| 1 | 2026-12-07 | Free-tier limits for Gemini, Groq and Vercel disagreed between sources | Providers change limits often; Google no longer publishes one fixed table | Recorded the ranges and sources with the date; must re-check each dashboard before Phase (e) |
| 2 | 2026-12-07 | The spec's medicine "carry to tomorrow" would count unpaid money twice | The share formula already includes the missing money | Two correct options written up; user to choose (Q3) |
| 3 | 2026-12-07 | The spec's safe-to-spend formula could allow spending above the food budget | It capped at the full budget, not the budget left today | Corrected formula proposed (Q7) |
| 4 | 2026-12-07 | Recomputing the medicine share after each entry would under-collect | The balance rises after the first entry of the day | The target is fixed at the start of each day |
| 5 | 2026-12-07 | Function tests placed inside `api/` would be deployed as functions | Vercel deploys every file in `api/` except `_`-prefixed ones | Tests live in `tests/api/`; helpers in `api/_lib/` |
| 6 | 2026-12-07 | The proposal's goal ETA formula was wrong | `left ÷ average` ignores that earlier goals must fill first | Code uses (this goal + all earlier goals − savings) ÷ average; proposal §3.11 corrected; a test checks it |
| 7 | 2026-12-07 | The mutation check first caught only 16 of 17 broken rules | The "bought medicine" test bought after the day's share was already paid, so stopping collection made no difference | Added a test that buys before any money is collected; now 17/17 |
| 8 | 2026-12-07 | Vitest failed on the placeholder test files | A test file with no tests counts as a failure | Vitest runs only `tests/core` until `tests/storage` (b) and `tests/api` (e) are written |
| 9 | 2026-12-07 | A replay test failed on its first run | The test moved an income to a time before the setup on the same day | Fixed the test (the income now sits between the setup and the later entry) |
| 10 | 2026-12-07 | The placeholder files could not be overwritten directly | The editor refuses to overwrite a file it has not read | Deleted the Phase (a) placeholders, then wrote the real files |
| 11 | 2026-12-07 | A local-only working file was named in `.gitignore` and in two docs, which are committed | Ignoring a file in `.gitignore` writes its name into the repository | Removed the names. Root Markdown files are now ignored by a pattern (`/*.md`, except README and PROPOSAL), which names no file; `.git/info/exclude` is kept as a second guard |

---

## 4. Known limits

- A short PIN (even 6 digits) can be guessed offline by a skilled attacker who copies the phone's browser storage, even with encryption (proposal §5.4).
- Clearing Chrome's site data deletes everything; only backups protect against it.
- The chat rate limit is approximate on serverless.
