# Decisions

Your answers to the proposal's questions (`PROPOSAL.md` §13). **2026-12-07: the user accepted every recommendation (★).** Phase (a) still needs its own go-ahead.

| # | Question | Recommended ★ | Your answer |
|---|---|---|---|
| Q1 | Whole rupees only (no paisa)? | Yes | Accepted (2026-12-07) |
| Q2 | PIN length and encryption | Encrypt with the PIN; 6 digits | Accepted (2026-12-07) |
| Q3 | Medicine shortfall | Option A: the formula re-spreads it | Accepted (2026-12-07) |
| Q4 | Medicine money ready by | The morning of the purchase day | Accepted (2026-12-07) |
| Q5 | After "Bought medicine", the new target starts | Tomorrow | Accepted (2026-12-07) |
| Q6 | Spending more than Savings holds | Allow negative Savings (red), repaid by later income | Accepted (2026-12-07) |
| Q7 | Safe-to-spend formula | The corrected formula in §3.9 | Accepted (2026-12-07) |
| Q8 | Outing cap lowered below the balance | The extra stays in the fund | Accepted (2026-12-07) |
| Q9 | Deposits count as income in averages? | No | Accepted (2026-12-07) |
| Q10 | "Goal done, I bought it" button? | Yes | Accepted (2026-12-07) |
| Q11 | Back-dated entries? | Yes, up to 30 days back | Accepted (2026-12-07) |
| Q12 | AI order | Groq first, Gemini fallback | Accepted (2026-12-07) |
| Q13 | Goal names sent to the AI? | Never | Accepted (2026-12-07) |
| Q14 | Auto-lock time | 2 minutes | Accepted (2026-12-07) |
| Q15 | Project name and folder | Keep `C:\dev\expense-tracker` | Accepted (2026-12-07) |
| Q16 | Chat history stored? | No | Accepted (2026-12-07) |

## Changes after a decision

Record any later change here (date, question, old answer, new answer, reason).

| Date | Question | Old answer | New answer | Reason |
|---|---|---|---|---|
| 2026-12-08 | Q6: spending more than a bucket holds | Allow negative Savings (red), repaid by later income | The bucket itself goes negative (red); Savings is never used. Entries from before the switch keep the old behaviour | Owner's decision with the new money rules |
| 2026-12-08 | (new) Where leftover food goes at midnight | Moves to Savings | Stays in Food | Owner's decision with the new money rules |
| 2026-12-08 | (new) GitHub repository visibility | Private | Public: code only, no keys and no money data | Owner's decision, after the history was checked and commit emails were made private |
