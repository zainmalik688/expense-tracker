# Testing

A screen is never "done" just because it shows up. Each phase is tested with the automatic tests **and** on the real Android phone. Record results in `PROGRESS-REPORT.md`.

## Automatic tests

```bash
npm test
```

| File | Phase | Covers |
|---|---|---|
| `tests/core/*.test.js` | (a) ✅ | All money rules, PROPOSAL §10 #1–#28, plus date labels: **133 tests, all passing** (2026-12-07) |
| `tests/storage/*.test.js` | (b) ✅ | Encryption round trip, wrong PIN, PIN change, key not exportable, nothing readable in IndexedDB, swapped records refused, backup import checks (good file, bad schema, decimals, `__proto__`, over 5 MB, duplicates, future dates, encrypted backups): **37 tests, all passing** (2026-12-07; 3 added in Phase c for goals) |
| `tests/api/chat.test.js` | (e) | The chat function's checks and fallback |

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

### Phase (d)
- [ ] "Add to Home screen" works; the app opens full screen.
- [ ] Airplane mode: the app opens and all screens work (except Chat). (Checked locally in headless Chrome on 2026-12-07; the phone check is still to do.)
- [ ] `curl -I` on the site shows every header from `vercel.json`.
- [ ] DevTools Network tab: no request to any other domain.
- [ ] No CSP errors in the console.

### Phase (e)
- [ ] Wrong passcode → error message, no AI call.
- [ ] The 15 test questions (English + Roman Urdu): numbers copied exactly, "I don't have that number" when missing, never advises using medicine money, ignores a prompt-injection attempt.
- [ ] The request in DevTools contains only `question` and the numbers summary.
- [ ] Vercel function logs contain no question, summary or reply text.
- [ ] With a broken key: the friendly fallback message shows.
