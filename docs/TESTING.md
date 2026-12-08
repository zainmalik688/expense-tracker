# Testing

A screen is never "done" just because it shows up. Each phase is tested with the automatic tests **and** on the real Android phone. Record results in `PROGRESS-REPORT.md`.

## Automatic tests

```bash
npm test
```

| File | Phase | Covers |
|---|---|---|
| `tests/core/*.test.js` | (a) ✅ | All money rules, PROPOSAL §10 #1–#28, plus date labels, the food-first split and the new money rules: **162 tests, all passing** (2026-12-08) |
| `tests/storage/*.test.js` | (b) ✅ | Encryption round trip, wrong PIN, PIN change, key not exportable, nothing readable in IndexedDB, swapped records refused, backup import checks (good file, bad schema, decimals, `__proto__`, over 5 MB, duplicates, future dates, encrypted backups, staying unlocked after a refresh: **41 tests, all passing** (2026-12-08) |
| `tests/api/chat.test.js` | (e) ✅ | The chat function's checks, fallback and settings for reasoning models: **21 tests, all passing** (2026-12-08) |

## Manual checks on the phone

### Phase (b): passed on the phone (2026-12-07)
- [x] Setup with the default values; PIN set and confirmed.
- [x] Three income entries in one day; each split card is correct.
- [x] Spend from each bucket, including Other (red) and more than a bucket holds.
- [x] Emergency withdrawal refuses an empty reason.
- [x] Edit and delete a past entry; balances update.
- [x] Close Chrome and reopen: data is still there and the PIN is asked.
- [x] Wrong PIN does not unlock.
- [x] After more than 2 minutes in another app, the PIN is asked again.
- [x] In Chrome DevTools → Application → IndexedDB: no readable amounts or notes.
- [x] Export (plain and encrypted), clear the site data, import: everything is back.
- [x] Import a damaged file: nothing changes.

### Phase (c): passed on the phone (2026-12-07)
- [x] Three goals fill in order; reordering changes which fills first.
- [x] The celebration shows once.
- [x] ETA says "Not enough data yet" with under 7 days.
- [x] "Goal done, I bought it": the price leaves Savings and the next goal keeps its progress.
- [x] Deleting the "Goal bought" entry in History brings the goal back.

### Phase (d): passed on the phone (2026-12-07)
- [x] "Add to Home screen" works; the app opens full screen.
- [x] Airplane mode: the app opens and works offline (user's report and screenshot, 2026-12-07).
- [x] `curl -I` on the site shows every header from `vercel.json` (checked on the live site 2026-12-07; `/sw.js` no-cache, `/api/chat` 503 no-store).
- [x] No request to any other domain (live site, headless Chrome, 2026-12-07).
- [x] No CSP errors in the console (live site, headless Chrome, 2026-12-07).

### Usability fixes (2026-12-07)
- [ ] Typing an income shows "If you add Rs …, it goes to:" with Medicine, Food, Outing Fund and Savings before saving.
- [ ] After adding, "Today's income … went to:" stays on Today (also after closing and reopening).
- [ ] "Undo last income" asks first, then removes it and the balances go back.
- [ ] History says "Tap an entry to change it or delete it"; tapping a row opens Edit, where "Delete this entry" works.

### 2026-12-08 changes
- [ ] Typing Rs 1,300 with the defaults previews Food 300, Medicine 300, Outing 200, Savings 500.
- [ ] Settings shows the Medicine and Outing % boxes and "Savings gets the rest"; changing them changes the next income.
- [ ] "I spent money": choosing Outing and typing more than it holds warns that the extra comes from Savings; Save cuts it from Outing.
- [ ] Tapping each bucket opens its page; tapping an entry there opens Edit, where Delete works.
- [ ] Refreshing or reopening the app within the auto-lock time does not ask for the PIN; after Lock, or after the auto-lock time in the background, it does.

### New money rules (2026-12-08)
- [ ] With old data, Today shows "New money rules are ready"; saving Settings → Money settings switches them on and the notice goes away. Earlier incomes keep their split.
- [ ] Settings shows Subscription cost, Subscription payment day, and Medicine / Subscription / Outing % with "Recommended for Savings: the rest".
- [ ] Typing an income shows "Recommended for Savings: Rs X" and asks how much to save; Add income refuses an empty box; "Save all" and "Save nothing" fill it.
- [ ] Rs 1,300 saving 200 gives Food 300, Medicine 250, Subscription 250, Outing 300, Savings 200.
- [ ] When a bucket is full its card says "Full: goal completed" and the preview says the extra went to Savings.
- [ ] "I spent money" → Subscription with a chosen date; spending more than a bucket holds makes it negative (red) and leaves Savings alone.
- [ ] The next morning, yesterday's unspent food is still in Food.

### Phase (e)
- [x] The live `/api/chat` refuses a request without the passcode with 401, so the Vercel values are set (2026-12-08).
- [ ] The chat passcode is saved in Settings; Chat shows the sample questions.
- [ ] Wrong passcode → error message, no AI call.
- [ ] The 15 test questions (English + Roman Urdu): numbers copied exactly, "I don't have that number" when missing, never advises using medicine money, ignores a prompt-injection attempt.
- [ ] The request in DevTools contains only `question` and the numbers summary.
- [ ] Vercel function logs contain no question, summary or reply text.
- [ ] With a broken key: the friendly fallback message shows.

### Public repository (2026-12-08)
- [x] No `.env` or local-only file is tracked or was ever committed.
- [x] No API key (`gsk_`, `AIza`) in any commit.
- [x] Every commit uses GitHub's private `noreply` email; GitHub blocks pushes that expose the personal one.
- [x] Dependabot alerts on; the 4 moderate advisories are in build tools only (`npm audit --omit=dev`: 0).
- [ ] The repository is switched to public.
- [ ] Secret Protection and Push protection are on (Settings → Advanced Security).
- [ ] In a private window, the repository shows only the expected files and no personal email.
