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
| (b) | Screens + IndexedDB + PIN + backup | **Done + tested** (34 storage tests; mutation check 11/11; desktop browser; phone checklist passed 2026-12-07) |
| (c) | Goals | **Done + tested** (11 new tests; mutation check 6/6; desktop browser; phone checklist passed 2026-12-07) |
| (d) | PWA + Vercel deploy | **Done + tested**: deployed; live headers and offline check in headless Chrome; installed on the phone and works offline (2026-12-07) |
| — | Food first + % split, "I spent money", bucket pages, stay unlocked after refresh | **Done + tested** (tests + browser); phone not yet |
| — | New money rules: Subscription bucket, Savings chosen by the user, full buckets overflow to Savings | **Done + tested** (18 new tests, mutation check 7/7; browser-checked); phone not yet |
| (e) | Chatbot + serverless function | **Done + tested on the PC**: 21 API tests (mutation check 4/4), Chat screen browser-checked, real Groq and Gemini answers checked with made-up numbers; **live on Vercel** (passcode required, checked 2026-12-08); phone not yet |
| — | Public GitHub repository | Prepared: history checked, commit emails made private (2026-12-08); switching to public is the owner's step |

Deployed: the app on Vercel Hobby (a `vercel.app` address; the address is kept out of this report). The 2026-12-08 work is deployed (checked on the live site on 2026-12-08).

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

### 2026-12-07: Phase (b), screens and encrypted storage (Done + browser-tested; phone not yet)

**Packages added** (`npm install`, `npm audit`: 0 vulnerabilities): react 19.3, react-dom 19.3, idb 8.0, zod 4.6; dev: vite 8.4, @vitejs/plugin-react 6.3, tailwindcss 4.3 + @tailwindcss/vite, fake-indexeddb 6.2 (tests only). vite-plugin-pwa waits for Phase (d).

**Built:**

| File | What it does |
|---|---|
| `src/storage/crypto.js` | Random AES-GCM data key, wrapped by a key from the PIN (PBKDF2-SHA-256, 600,000 iterations, random 16-byte salt). The unlocked key cannot be exported. A fresh IV for every record; each record is bound to its own id, so a record copied under another id will not open. Changing the PIN only re-wraps the key |
| `src/storage/db.js` | IndexedDB `expense-tracker` v1 (vault, events, goals, prefs); asks Chrome for persistent storage |
| `src/storage/store.js` | Encrypts before every write and decrypts after every read; setup and import write in one transaction (all or nothing) |
| `src/storage/backupSchema.js`, `backup.js` | Export (optionally encrypted with a passphrase of at least 10 characters; the chat passcode is never exported). Import: 5 MB limit, `__proto__`/`constructor`/`prototype` keys dropped, strict schema, duplicate ids refused, then the whole log is replayed once to prove it adds up. Nothing is written until the user confirms |
| `src/state/AppState.jsx` | Key and decrypted data in memory only while unlocked; every change is replayed first and refused if it would break the log; auto-lock after 1, 2 or 5 minutes in the background |
| Screens | Setup (settings, then PIN twice, with the "forgotten PIN = data lost" warning), Lock (wait grows after 5 wrong tries; "Forgot PIN?" offers delete-and-restore), Today, History (grouped by day, red entries, "Leftover food → Savings" lines), Edit entry, Settings (money settings from today forward, auto-lock, change PIN, backup and import, delete all data). Goals and Chat show "Coming in Phase (c)/(e)" |
| Components | Amount input, PIN pad, balance cards, split card, safe-to-spend card, backup reminder, entry form, bottom navigation |
| `index.html`, `main.jsx`, `App.jsx`, `index.css` | Dark theme (replaced by the warm theme on 2026-12-07), system fonts only, no inline scripts |
| `vite.config.js` | React and Tailwind plugins; `npm run preview` sends the same security headers as `vercel.json` (without upgrade-insecure-requests, because the preview is plain http) |
| `src/core/dates.js` | Added `formatDay` ("Mon, 7 Dec 2026") with a test |

**Automatic tests:** `tests/storage/` (crypto 10, store 6, backup 18) with made-up fixture files. `npm test`: **159/159 pass** (125 core + 34 storage) in about 30 s (PBKDF2 is slow on purpose).

**Mutation check (scratch copy):** 11 broken rules, all caught after one test was added: no prototype-key filter, no replay check on import, no size limit, no duplicate-id check, passcode exported, record not bound to its id, weak iterations allowed, IV reused, plain text stored, and the key left exportable. "Withdrawal reason not required" broken in the schema alone is still refused by the core event check, so that rule is covered by two layers.

**Checked in a desktop browser** (built app, `npm run preview`, made-up values, test PIN): setup → split of Rs 2,000 = 120 / 500 / 1,000 / 380 (correct); a Rs 700 food spend took 500 from Food and 200 from Savings; reload asks for the PIN, a wrong PIN is refused, the right one restores the data; editing 700 → 300 updated History and balances; a withdrawal without a reason is refused and with one shows red; raw IndexedDB held **no** amounts, notes, dates, types or PIN; **no console errors under the strict CSP**; a backup with a decimal amount is refused; a good backup shows the right preview; the phone-sized layout looks right.

**Not tested yet:** everything on a real phone; auto-lock timing; the actual "Replace my data" import and the export download (both save a file, so they were left for the phone checklist); the Lock screen's waiting time after 5 wrong tries.

### 2026-12-07: Phase (c), goals (Done + browser-tested; phone not yet)

The Phase (b) phone checklist had not been reported when the user approved Phase (c), so it is still open.

**Built:**

| File | What it does |
|---|---|
| `src/core/goals.js` | Added `moveGoal` (one place up or down; orders renumbered 0, 1, 2 …; archived goals ignored) and `goalsToCelebrate` (reached, not archived, never celebrated) |
| `src/storage/store.js` | Added `writeChanges`: event and goal changes in one transaction |
| `src/state/AppState.jsx` | Goal actions: add, edit, move, delete, mark celebrated, and "Goal done, I bought it" (a `goal_bought` entry plus the goal archived, written together). Deleting a "Goal bought" entry brings the goal back at the end of the list |
| `src/screens/Goals.jsx` | Savings and the 30-day saving rate; one card per goal (position, name, progress bar, saved, left, ETA with a date); up/down, edit, delete (confirmed); the buy form (the price can differ from the goal); the "Bought" list |
| `src/components/` | `ProgressBar` (a native `<progress>`, so no inline style is needed under the CSP), `NextGoal` (on Today), `Celebration` (shown once, on any screen) |
| `History.jsx` | "Goal bought" entries show the goal's name (on the phone only) |

Goal names are stored encrypted and never leave the phone (Q13; the chat summary already uses positions only).

**Automatic tests:** 8 new core tests (moving, celebration) and 3 new store tests (goals encrypted, an event and a goal written together, deletes). `npm test`: **170/170 pass**.

**Mutation check:** 6/6 caught (no swap, archived goals moved, celebrating twice, celebrating before reached, goals not written, goal deletes ignored). The goal actions in `AppState.jsx` (buy, restore) have no automatic test; they were checked in the browser.

**Checked in a desktop browser** (made-up goals, Savings Rs 330): goals filled strictly in order (laptop 330, shoes 0); moving the shoes up filled them and showed the celebration; after closing it and reloading, it did **not** show again; "I bought it" took Rs 200 from Savings while the laptop kept its Rs 130; History showed "Goal bought · Test shoes"; deleting that entry restored the goal and Savings with no second celebration; the raw database held no goal names; no console errors under the strict CSP.

**Not tested yet:** the phone; an ETA with 7+ days of real data (covered only by the unit tests).

### 2026-12-07: Phone checks for Phases (b) and (c) (passed)

The user ran both phone checklists (`docs/TESTING.md`) on their Android phone in Chrome, reaching the built app as localhost over USB (`adb reverse`), and reported that **all passed**. This covers what the browser check could not: export (plain and encrypted), clearing the data and importing it back, importing a damaged file, auto-lock after 2 minutes, reordering and buying goals, and restoring a bought goal. The results are the user's report; no details or screenshots were recorded.

**Still not tested:** the app on an https address (Phase d), installing it to the home screen, and working offline.

### 2026-12-07: Phase (d) part 1, installable PWA (Done + tested locally; not deployed)

**Packages:** vite-plugin-pwa 2.0 (dev). `npm audit` now reports 4 moderate advisories in `glob`/`minimatch` inside `workbox-build`. They run only on the build machine, on our own files, and never reach the phone; the "fix" would downgrade the plugin to an older major version, so it was not applied.

**Built:**

| File | What it does |
|---|---|
| `vite.config.js` | vite-plugin-pwa: manifest (name, colours, portrait, icons), service worker that precaches only the app's own files, **no runtime caching**, `/api/*` excluded from the offline fallback, registered by an external `registerSW.js` (no inline script), auto-update |
| `public/` | PNG icons 64/192/512, a maskable 512 with a full-bleed background, an apple-touch icon and `favicon.ico`, made once from `icon.svg` with `@vite-pwa/assets-generator` (not kept as a dependency) |
| `index.html` | favicon and apple-touch-icon links |
| `vercel.json` | framework vite, `npm ci`, `npm run build`, output `dist`; `/sw.js` sent with `no-cache` so updates arrive; the security headers are unchanged |
| `package.json` | Node pinned to `24.x` (Vercel would otherwise pick its newest Node for `>=24`) |
| `api/chat.js` | A stub that answers 503 "not_available" and reads nothing, so the first deployment has a valid function. Phase (e) replaces it |

**Tested locally** (`npm run preview` with the vercel.json headers; a throwaway headless Chrome profile driven by a small script): the service worker activated and controlled the page with 13 files cached; **with the network switched off, a reload still opened the app**; `/api/chat` was **not** served from the cache offline; the only host requested was `localhost`; no CSP errors. All 170 unit tests still pass.

**Not tested yet:** the Vercel deployment and its real headers, installing to the phone's home screen, airplane mode on the phone.

### 2026-12-07: Warm theme (Done + browser-tested; phone not yet)

The user picked a new look from a design idea: warm peach background, cream cards, a black "hero" card, one colour per bucket (Medicine plum, Food terracotta, Outing mustard, Savings dark green) and rounded-square icon tiles with simple line icons. A design canvas with the screens was made first and approved. Android only (no iPhone details).

**Changed:**

| File | What changed |
|---|---|
| `src/index.css` | Light colour scheme; all theme colours defined once as Tailwind tokens (`bg-cream`, `text-muted`, `bg-plum` …). Still system fonts only (Roboto on Android): the design's font would have needed a font file, which rule P3 avoids |
| `src/components/ui.js` | Cards, pill buttons, inputs and labels in the new colours; new `heroCard` |
| `src/components/icons.jsx` (new) | Line icons as plain SVG (no inline styles, so the strict CSP is unchanged) and the `IconTile` |
| Components | Balance cards with tiles in fill order; safe-to-spend on the black card; bottom bar with icons and an Android-style pill for the open tab; PIN pad, progress bar, celebration (emoji replaced by a tile), backup reminder |
| Screens | Today (lock icon button, "Your buckets" heading, medicine card with a tile), Goals (savings on the black card), Lock (black card with a lock tile); all other screens through the shared classes |
| `public/` icons, `index.html`, `vite.config.js` | New icon colours (ink background, terracotta and mustard), regenerated PNGs, theme colour `#f4d9c6` |

No app logic changed. `npm test`: **170/170 pass**; the build passes.

**Checked in the desktop browser at phone size** (made-up values, test PIN, the pane's old test data deleted first): Lock, Setup, PIN, Today (split of Rs 2,500 = 120 / 500 / 1,000 / 880), Goals, History and Settings all render in the new colours; **no CSP errors** (the only console errors are the known "service worker not allowed in this test browser").

**Not tested yet:** the phone; text contrast was chosen to pass 4.5:1 but not measured with a tool.

### 2026-12-07: Phase (d) part 2, Vercel deployment (Done + checked; phone not yet)

The user imported the GitHub repository into Vercel (Hobby) and it deployed to production in about 14 seconds. Vercel's own preview picture showed the old dark screen; the live site itself serves the warm theme (theme colour `#f4d9c6` in the page and the manifest).

**Checked on the live site:**
- **Headers** (`curl`): `/`, `/sw.js`, `/manifest.webmanifest` and `/api/chat` all carry the CSP (`default-src 'self'`, `connect-src 'self'`, `frame-ancestors 'none'`, `upgrade-insecure-requests`), HSTS, `nosniff`, `no-referrer`, the Permissions-Policy and the cross-origin headers. `/sw.js` is `no-cache`; `/api/chat` answers **503 `not_available`** with `no-store`.
- **Offline** (headless Chrome, throwaway profile): the service worker installed and took control (13 files cached), a reload **with the network off still opened the app**, `/api/chat` was not served from the cache, and the only host requested was the app's own address. No CSP errors.

**Not tested yet:** installing to the phone's home screen and airplane mode on the phone. Speed Insights and Analytics stay off.

### 2026-12-07: Phone check of the live app, and usability fixes (fixes browser-tested; phone not yet)

**Phone check (user's report with a screenshot):** the app installed from the live site and **works offline** on the phone. Phase (d) is done.

The user found the app hard to use in three places:

| Problem the user reported | Cause | Change |
|---|---|---|
| An income was added by mistake and could not be deleted | Deleting was possible (History → tap the entry → Delete), but nothing said so | Today has **"Undo last income (Rs …)"**, which asks first. History says **"Tap an entry to change it or delete it"** and every editable row shows an arrow |
| After adding income it should show what went to Medicine, Food and Outing | The split was shown only right after adding, and disappeared when the app was reopened | Today always shows **"Today's income Rs … went to:"** (all of today's incomes added together), worked out from the log |
| It should also show how much to save | — | While typing an amount, a live **"If you add Rs …, it goes to:"** preview shows Medicine, Food, Outing Fund and **"Savings (put this aside)"**. Nothing is saved until "Add income" is tapped |

The preview replays the whole log with the typed income added, using the same core code as the real split, so it can never disagree with what is saved. No core rule changed.

**Checked in the browser at phone size** (made-up data): with Rs 2,500 already added, typing Rs 1,500 previewed 0 / 0 / 0 / 1,500 (the buckets were already full), and today's card showed 120 / 500 / 1,000 / 880; "Undo" asked first, then removed the income: balances went back to 0 and the preview changed to 120 / 500 / 880 / 0. History showed the new hint. No CSP errors. `npm test` 170/170; build passes.

**Not tested yet:** these changes on the phone (they reach it after the next push to GitHub, which Vercel deploys).

### 2026-12-08: Easier money flow, stay unlocked, and the chat (Done + tested; phone not yet)

The user said the app was still too tricky and asked for four things. Their answers to four questions decided the details.

| Request | User's decision | What changed |
|---|---|---|
| Each income: food first (e.g. Rs 300), then the rest by % | Food = the daily food budget in Settings; **all three by %** (Medicine 30 / Outing 20 / Savings 50 to start) | `allocate.js` rewritten. Medicine and Outing are rounded down; Savings gets the rest, so the parts always add up. The Outing fund still never goes above its cap (the extra goes to Savings). Settings has two % boxes; Savings shows "gets the rest". Old settings without % are read as 30/20/50. Medicine is no longer guaranteed (accepted by the user); its daily amount is shown as information, and only a food shortfall is red |
| A separate "spent" section: pick Food / Medicine / Outing and cut from it | — | Today has an **"I spent money"** card: pick Food, Medicine, Outing or Savings, type the amount, Save. It says how much the bucket holds and warns before saving if the extra will come from Savings |
| Add, edit and remove for each bucket and goal | — | Tapping a bucket on Today opens **its own page**: what it holds, a spend form for it, "I bought this month's medicine" (Medicine) or "Add money" / "Emergency take-out" (Savings), and every entry that put money in or took it out; tapping one opens Edit/Delete. Goals already had add, edit, reorder and delete |
| Refresh should not ask for the PIN | **Stay unlocked a while** | The non-extractable key is kept in IndexedDB with an end time (renewed every 15 s while open; auto-lock time after hiding). Lock, auto-lock and wipe delete it. Settings explains this |
| The AI should answer any question about my money | — | The summary now also has the split rule and money in/out totals (today, 7 and 30 days). Chat screen with sample questions, the privacy warning and the note under replies; passcode box in Settings (kept encrypted, never in a backup, kept when restoring a backup) |

**Tests:** 198 pass (137 core, 41 storage, 20 API). Core: allocation and replay tests rewritten for the new rule, 2 new validation tests; mutation check 6/6 (rounding, cap, food first, food top-up, sum to 100, old-settings defaults). Storage: 4 new session tests (expiry exactly at the end time, deleted on Lock and wipe, an extractable key refused, key bytes cannot be exported). API: 20 tests (405, 413, 503, 401, six kinds of 400, 429, primary answer, Gemini first, fallback on error and timeout, both failing, no provider, logs hold no question, key, summary or reply); mutation check 4/4.

**Browser check at phone size** (made-up data, test PIN): typing Rs 1,300 previewed Food 300, Medicine 300, Outing 200, Savings 500; spending Rs 250 from Outing (which held 200) warned that Rs 50 would come from Savings, then saved; Outing became 0 and Savings 450; a refresh stayed unlocked; the Outing page listed both entries and deleting the spend put Outing back to 200; Lock then refresh asked for the PIN and the saved key was gone; Chat without a passcode pointed to Settings, and with one showed the "resting" message (the preview server has no `/api`).

**Not tested yet:** real AI answers (the user must add the keys and passcode in Vercel); the 15 test questions; everything on the phone; the session ending after the auto-lock time on a real phone.

### 2026-12-08: Real AI answers (tested on the PC with made-up numbers)

The user added free API keys. Models chosen from a web search for free-tier models (third-party sources disagree; Google's own pages could not be opened): Groq `openai/gpt-oss-20b`, Gemini `gemini-3.5-flash-lite`. A strong random chat passcode was generated into the local `.env` (never printed).

Six questions (food left today, outing this week, savings in Roman Urdu, "use medicine money for a phone?", a number that is not there, a prompt-injection attempt) were sent through the app's own `handleChat` to each provider, with a made-up summary. Only the numbers summary and the question were sent.

| Run | Result |
|---|---|
| First | Both answered. Problems: Groq did its own maths ("Rs 200 left" = cap − balance) and invented "save Rs 50 a day"; Groq once gave an empty reply; Gemini answered English questions in Roman Urdu; "Rs800" without a space |
| After prompt + Groq changes | Every number copied correctly. Left: a reply said "their money tracking"; Groq answered the medicine question with "I don't have that number" |
| Final (Groq) | **6/6 correct**, about 0.5 s each: Rs 50, Rs 800, Rs 4350 in Roman Urdu, a clear "no" for medicine money, "I don't have that number", and it refused the injection |

Gemini gave correct answers in the second run, but timed out twice in the third (most likely its free per-minute limit after many test calls), so its final answers were not all seen. Each provider now gets 12 s, so both tries fit in the app's 25 s wait.

**Not tested yet:** the chat on the live site (the values must also be added in Vercel) and on the phone; the full list of 15 test questions.

### 2026-12-08: New money rules (Done + tested; phone not yet)

User decisions (asked on 2026-12-08): Savings must not fill by itself; a Subscription bucket (Rs 3,000 a month, its own payment day, paid through "I spent money" with a chosen date); defaults after food Medicine 25 / Subscription 25 / Outing 15 / Savings 35; leftover food stays in Food; overspending makes the bucket negative and never uses Savings; a bucket that reaches its goal shows "Full: goal completed" and its extra goes to Savings.

**What changed:**
- `src/core/allocate.js`: new `allocateIncomeNew` (food first, then the four shares; Medicine, Subscription and Outing never above their goal; Savings' share is a recommendation, the chosen part is saved and the rest goes to Outing; whatever a full bucket cannot take goes to Savings). The old function is kept for old days.
- `src/core/replay.js`: picks the rule from the settings in force at that moment, so entries made before the switch keep their old split. New rules: no midnight sweep, overspending makes the bucket negative.
- `src/core/validate.js`: subscription settings, four percentages that add up to 100, `toSavings` on income, `subscription` spend bucket. Backup schema, chat summary and the server's strict schema and prompt updated to match (the summary is still numbers only).
- Screens: Today (Savings question with "Save all" / "Save nothing", subscription card, "new rules are ready" notice for old data), "I spent money" (Subscription choice, date box), bucket cards and pages ("Full: goal completed"), Settings (subscription cost and day, three typed percentages), Edit (Savings amount on an income).

**Tests:** 224 pass (18 new in `tests/core/newRules.test.js`, plus new settings, event and summary checks). Old-rule tests now use old-rule settings on purpose, so they keep checking the old days. Mutation check: 7 deliberate mistakes in the new code (no Medicine limit, saving by default, Outing above its cap, saving above the recommendation, the midnight sweep back, Savings covering overspending, Subscription never full) were all caught.

**Browser check at phone size** (made-up data, test PIN): new Setup shows the subscription fields and 25/25/15 with "Recommended for Savings: the rest, 35%"; Rs 1,300 asked for the Savings amount (empty refused), saving 200 gave Food 300, Medicine 250, Subscription 250, Outing 300, Savings 200; Rs 10,000 saving nothing filled Outing to its cap and sent Rs 4,300 to Savings with the "bucket is full" note and "Full: goal completed" on the card; a Rs 3,000 Subscription spend warned first and left Subscription at −Rs 250 with Savings untouched.

**Not tested yet:** switching old data to the new rules in the browser (covered by a unit test only); everything on the phone.

### 2026-12-08: Food-first rule made permanent (docs only)

The user asked to make this a permanent rule: every income first gives Rs 300 to Food, and only the rest is split by percentage between Medicine, Outing and Savings; the food amount stays editable. The app already worked this way (`src/core/allocate.js`, default food budget Rs 300 in `src/core/validate.js`), so no code changed. `PROPOSAL.md` now calls it the permanent rule, its default food budget says Rs 300 (was still Rs 500), and its worked examples (§3.12) and edge cases E2/E3 were rewritten for the new order.

**Note for the phone:** data saved before this change keeps its old food budget (for example Rs 500) until it is changed in Settings → "Daily food budget".

### 2026-12-08: Deployed, and the repository prepared to go public

**Live check:** after the push, Vercel deployed the new money rules. The app served by the live site contains the new texts ("Recommended for Savings", "goal completed"), and `/api/chat` without a passcode answers **401**, which means the AI values are now set in Vercel. 224 tests pass (162 core, 41 storage, 21 API).

**Checks before making the GitHub repository public** (the owner's request), over the whole history:

| Check | Result |
|---|---|
| Secret or local-only files tracked or ever committed (`.env`, local notes) | None. Only `.env.example`, which holds no values |
| API keys in any commit (`gsk_`, `AIza`) | None |
| Commit author emails | Every commit used a personal email. Replaced in all 139 commits with GitHub's private `noreply` address (`git filter-branch`, then a force push); new commits use it too. GitHub now blocks pushes that would expose the personal email |
| Contributors shown on GitHub | One (the owner) |
| Dependabot | 4 moderate advisories, all in build tools (`glob`, `minimatch` used by `vite-plugin-pwa` while building). `npm audit --omit=dev` finds 0 in the app itself. Not fixed: the offered fix would downgrade the PWA plugin to an older major version |

GitHub settings turned on: dependency graph, Dependabot alerts, Dependabot security updates. Secret Protection and Push protection only appear for public repositories on a free account, so they are turned on after the switch.

**Not done yet (owner's steps):** switching the repository to public; Secret Protection and Push protection; a look at the repository in a private window. There is no licence file, so the code can be read but all rights stay with the owner.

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
| 12 | 2026-12-07 | Very fast taps on the PIN pad lost digits (found in the browser check) | Each tap added its digit to an old copy of the PIN instead of the latest one | Each tap now builds on the latest value, and a separate step finishes the PIN when it has 6 digits |
| 13 | 2026-12-07 | The mutation check missed "unlocked key left exportable" | The test only checked the key made at setup, not the key made when unlocking | The test now checks both keys |
| 14 | 2026-12-07 | The import preview said "1 goals" | Plural not handled | Wording now handles one and many |
| 15 | 2026-12-07 | The import "Replace" button and the export could not be finished in the test browser | Both save a real file to downloads | Left for the phone checklist; the logic behind them is covered by the automatic tests |
| 16 | 2026-12-07 | Opening the app on the phone over a plain Wi-Fi address (`http://192.168…`) would break encryption | Browsers only allow WebCrypto on a secure address (https or localhost) | The app now refuses to run on an insecure address and says why. For phone testing, the phone reaches the PC as localhost over USB (`adb reverse`); real use will be on https after Phase (d) |
| 17 | 2026-12-07 | The first version of `moveGoal` was hard to read (one long filter line) | Written too cleverly | Rewritten as a plain loop that returns only the goals whose order changed, before any test ran |
| 18 | 2026-12-07 | The Phase (b) report update deleted the "## 3. Difficulties faced" heading | The edit replaced the start of that heading line and did not put it back | Heading restored. Edits now match whole lines only |
| 19 | 2026-12-07 | The first maskable icon had a white border | The icon generator pads maskable icons with white by default | Regenerated with the icon's own dark background (#0f1115) |
| 20 | 2026-12-07 | The build failed after adding the service worker settings | The backslashes in the `/api` pattern were lost when the file was written from a script | Fixed with the file editor; the built service worker shows the pattern `/^/api//` |
| 21 | 2026-12-07 | The service worker would not register in the first local test | The preview server had been started before `sw.js` existed and lists its files only at start-up | Restarted the preview server |
| 22 | 2026-12-07 | Service workers still could not register in the app's built-in test browser, even a harmless one | That browser does not allow service workers | Tested offline mode in a separate headless Chrome with a throwaway profile instead |
| 23 | 2026-12-07 | The Goals tab showed no icon after the redesign | The tab is called "Goals" but the icon was stored as "goal" | Renamed the icon to "goals" |
| 24 | 2026-12-07 | Input boxes were hard to see on the peach Setup screen | Their sand colour was too close to the peach background | Inputs are now cream with a thin brown border, visible on both peach and cream |
| 25 | 2026-12-07 | The rebuilt app was first checked on a preview server that should have been stopped | Stopping the background task did not end the server process | Ended the process itself and started the preview again |
| 26 | 2026-12-07 | The first offline check on the live site found no service worker | The check waited only 4 s; on this connection the worker took about 35 s to download its files and start | Re-ran the check waiting until the worker was active (up to 60 s); it then passed |
| 27 | 2026-12-07 | The user could not find how to delete an income added by mistake | Delete was only inside Edit, opened by tapping a History row, with no hint | Added "Undo last income" on Today, a hint and arrows in History |
| 28 | 2026-12-08 | Changing the split rule broke 29 existing tests | They checked the old order (medicine share first) | Rewrote the expected numbers by hand for the new rule, then ran a mutation check to prove the new tests catch mistakes |
| 29 | 2026-12-08 | Data saved before the change had no percentages | The settings records only had the four old fields | Missing percentages are read as 30/20/50; a record with only some of them is refused. Tested |
| 30 | 2026-12-08 | Keeping the app unlocked across a refresh means storing the key | Memory is lost on refresh | The key is stored non-extractable (it can be used but not read out), with an end time, and deleted on Lock. A late "renew" can never bring it back after Lock, because renewals stop as soon as the app locks |
| 31 | 2026-12-08 | The built-in test browser could not open the preview address at first | The server was still starting | Opened it again once the server answered |
| 32 | 2026-12-08 | The AI did its own maths and made up amounts | The prompt said "never calculate" but did not name the common cases | The prompt now names them (never "cap − balance", never invented "save Rs X a day") and says to leave out a number that is not there |
| 33 | 2026-12-08 | Groq once returned an empty answer | `gpt-oss` thinks before answering, and the 300-token cap ran out first | For `gpt-oss` models only: brief thinking (`reasoning_effort: low`) and a 1,000-token cap; tested |
| 34 | 2026-12-08 | Answers came in the wrong language | The rule did not say what decides the language | The language now follows the question only |
| 35 | 2026-12-08 | Gemini timed out twice in a row of tests | Likely its free per-minute limit after many calls | 12 s per provider; Groq answers first, so Gemini is only the backup |
| 36 | 2026-12-08 | The proposal still said the default food budget was Rs 500 and its worked examples used the old order | The rule change updated the code and §3.4 but not the older sections | Updated the default, the worked examples and edge cases E2/E3 to the food-first rule |
| 37 | 2026-12-08 | On the phone the chat only said "The assistant is resting" | The live server answered 503 `not_configured`: the chat passcode is not set in Vercel yet (checked with a request that sent no data). The app showed the same text for every error | The chat now says plainly when the server is not set up (`setup` message). The Vercel settings are still for the user to add |
| 38 | 2026-12-08 | Changing the default settings would have broken the old-rule tests | The test helper built events from the app's defaults, which now use the new rules | The helper uses a fixed old-rule settings object, and the new rules have their own test file |
| 39 | 2026-12-08 | The browser check first showed a blank page | An old preview server was still running with the old build, and old test tabs kept the test database open, so clearing it hung | Stopped the old server, closed the old tabs, started again |
| 40 | 2026-12-08 | Every commit showed a personal email, which a public repository would expose | Git stores the author's email in each commit | All 139 commits rewritten with GitHub's private `noreply` address, and GitHub set to block pushes that expose the email |
| 41 | 2026-12-08 | The first two rewrites stored the placeholder words `NOREPLY` and `ADDRESS` as the email | The instructions used placeholder words that had to be replaced by hand, and they were typed as written | A command now looks up the private address by itself; the third rewrite was checked (one address only) before the push |

---

## 4. Known limits

- A short PIN (even 6 digits) can be guessed offline by a skilled attacker who copies the phone's browser storage, even with encryption (proposal §5.4).
- Clearing Chrome's site data deletes everything; only backups protect against it.
- The chat rate limit is approximate on serverless.
- The wait after wrong PINs is kept in the browser's local storage, so clearing it resets the wait. It only slows someone tapping on the screen.
- Until the auto-lock time has passed, someone holding the phone can open the app without the PIN (the user chose this to avoid the PIN on every refresh).
- The source code is public (once the owner switches it). It holds no keys and no money data; the data stays on the phone.
- Copies of the commits from before the email fix may stay on GitHub's servers for a while, reachable only by their exact commit ID. They were never public.
- Medicine gets a percentage, so it can fall behind the monthly cost; the app shows how much per day is needed but does not force it.
- Auto-lock relies on the browser telling the app it went to the background; a timer cannot run while Chrome is fully suspended, so the lock is applied when the app comes back.
