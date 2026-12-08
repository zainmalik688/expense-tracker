<div align="center">

# 💰 Expense Tracker

### *Earn. Split. Save.*

**A private, offline-first money app for Android that splits each day's income into<br/>Food, Medicine, Subscription, Outing and Savings, and tracks savings goals in order.**

![React](https://img.shields.io/badge/React-UI-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-build-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-styling-06B6D4?logo=tailwindcss&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-offline-5A0FC8?logo=pwa&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-224_tests-6E9F18?logo=vitest&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-Hobby_(free)-000000?logo=vercel&logoColor=white)
![Currency](https://img.shields.io/badge/Currency-PKR_only-01411C)

Personal project · Pakistan (Asia/Karachi) · Rs 0 to run, no credit card

</div>

---

## 📖 Table of contents

1. [What is it?](#-what-is-it)
2. [Project status](#-project-status)
3. [System architecture](#-system-architecture)
4. [How one income is split](#-how-one-income-is-split)
5. [A day in the app](#-a-day-in-the-app)
6. [Event log and replay](#-event-log-and-replay)
7. [Savings goals](#-savings-goals)
8. [AI chat](#-ai-chat)
9. [Data model](#-data-model)
10. [Project tree](#-project-tree)
11. [Tech stack](#-tech-stack)
12. [Privacy and security](#-privacy-and-security)
13. [Getting started](#-getting-started)
14. [Roadmap](#-roadmap)
15. [Documents](#-documents)

---

## 💡 What is it?

You type in what you earn each day, and the app splits it into five **buckets**, always in the same order:

1. 🍲 **Food**: first, up to the daily food budget (default Rs 300). Leftover food stays in Food.
2. 💊 **Medicine**: a share of the rest (default 25%) for the monthly medicine purchase, never above its monthly cost.
3. 📅 **Subscription**: a share (default 25%) for the monthly subscription, never above its cost. You pay it with "I spent money" on the day you pay.
4. 🎉 **Outing Fund**: a share (default 15%), never above its cap (default Rs 1,000).
5. 🏦 **Savings**: the app **recommends** a share (default 35%) and you type how much you really save; the unsaved part goes to Outing. Money a full bucket cannot take goes to Savings. Savings fills your goals in order.

Spending more than a bucket holds makes that bucket negative (red); Savings is never used to cover it.

It shows one honest number, **"safe to spend today"**, keeps an editable history, and has a small **AI chat** that explains your numbers in English or Roman Urdu.

> [!IMPORTANT]
> **Your data stays on your phone, encrypted.** There are no accounts, no server database, no analytics and no trackers. The only thing that ever leaves the phone is the AI chat request, and it carries **numbers only**: never notes, withdrawal reasons or goal names.

---

## 📊 Project status

> [!NOTE]
> The app is **in development**. This README describes the **complete target app** from `PROPOSAL.md`, and every part is labelled with its real status. Nothing marked ⬜ has been built yet.

| Legend | Meaning |
|:---:|---|
| ✅ | Implemented **and verified** by tests |
| 🟡 | Partially implemented |
| ⬜ | Planned (file may exist as a placeholder, no code) |

| Area | Status | Details |
|---|:---:|---|
| Proposal and decisions | ✅ | `PROPOSAL.md`; all 16 open questions answered (`docs/DECISIONS.md`) |
| Project files and folders | ✅ | Config, security headers, docs; later-phase source files are placeholders |
| **Phase (a): money rules** | ✅ | Pure module `src/core/`: allocation, medicine cycle, midnight sweep, event replay, safe-to-spend, averages, goals, chat summary. **125 unit tests pass** (124 in Phase a, 1 date-label test added in b); a mutation check broke 17 rules one at a time and the tests caught all 17 |
| Phase (b): screens, encrypted storage, PIN, backup | ✅ | **34 storage tests pass** (mutation check 11/11); checked in a desktop browser under the real security headers; **phone checklist passed** |
| Phase (c): goals screen | ✅ | Built: add, edit, reorder, delete, progress bars, ETA, one-time celebration, "Goal done, I bought it". 11 new tests (mutation check 6/6), a desktop browser check and the **phone checklist passed** |
| Phase (d): installable PWA + Vercel deploy | ✅ | **Deployed on Vercel.** Live security headers checked; works offline (headless Chrome and on the phone: installed to the home screen, opens in airplane mode) |
| Warm theme (peach, cream, bucket colours, icon tiles) | ✅ | Browser-checked at phone size, no CSP errors; seen on the phone |
| Easier Today and History | 🟡 | Live split preview while typing income, today's split always shown, "Undo last income", History edit hint. Browser-checked; phone check pending |
| Food first, then % split (user decision) | ✅ | Food up to the daily budget, then Medicine / Outing / Savings by % (default 30/20/50, set in Settings). Tests rewritten; mutation check 6/6 |
| "I spent money" + a page per bucket | 🟡 | Pick Food, Medicine, Outing or Savings and the money is cut from it; each bucket page lists money in and out with edit and delete. Browser-checked; phone check pending |
| Stay unlocked after a refresh | 🟡 | Until the auto-lock time or Lock (user decision). 4 storage tests; browser-checked; phone check pending |
| New money rules: Subscription bucket, Savings chosen by you (user decision) | 🟡 | Food first, then Medicine 25 / Subscription 25 / Outing 15 / Savings 35 (editable). You type how much of the recommended Savings to save; the rest goes to Outing. Full buckets send their extra to Savings; leftover food stays; overspending makes that bucket negative. Past entries keep their old split. 18 new tests (mutation check 7/7); browser-checked; phone check pending |
| Phase (e): AI chat + serverless function | 🟡 | `/api/chat` with Groq → Gemini fallback, **21 tests** (mutation check 4/4), Chat screen and passcode in Settings. **Live on Vercel** (a request without the passcode is refused with 401, checked 2026-12-08). Real answers checked on the PC with made-up numbers (Groq 6/6); phone check pending |
| Public GitHub repository | 🟡 | Checked first: no keys or `.env` anywhere in the history, and every commit email replaced with GitHub's private address. Switching to public and turning on secret scanning are the owner's steps |

---

## 🧱 System architecture

```mermaid
flowchart TB
    subgraph PHONE["📱 Android phone · Chrome · installed PWA"]
        direction TB
        UI["🖥️ Screens (React)<br/>Today · History · Goals · Chat · Settings"]
        STATE["🧠 App state<br/>in memory, only while unlocked"]
        CORE["🧮 src/core (pure)<br/>replay · allocation · medicine<br/>safe-to-spend · averages · goals · summary"]
        STORE["🔐 src/storage<br/>IndexedDB + WebCrypto<br/>everything encrypted at rest"]
        SW["⚙️ Service worker<br/>offline app files · never caches /api"]
        UI --> STATE --> CORE
        STATE <--> STORE
    end

    subgraph VERCEL["▲ Vercel Hobby (free)"]
        direction TB
        STATIC["📦 Static app files<br/>strict CSP + security headers"]
        FN["🔌 /api/chat<br/>POST only · ≤ 8 KB · passcode (constant time)<br/>rate limit · strict schema · logs nothing from the body"]
    end

    GROQ["⚡ Groq (free)<br/>primary"]
    GEM["✨ Gemini (free)<br/>fallback"]

    STATIC -->|"first visit, then offline"| SW
    UI -->|"Chat only: numbers + question"| FN
    FN --> GROQ
    FN -.->|"if Groq fails"| GEM

    classDef done fill:#16a34a,stroke:#14532d,color:#ffffff
    classDef partial fill:#f59e0b,stroke:#92400e,color:#111111
    classDef planned fill:#475569,stroke:#1e293b,color:#ffffff
    class CORE,STATE,STORE done
    class STATIC,UI partial
    class SW,FN,GROQ,GEM planned
```

<sub>🟩 implemented · 🟧 partial · ⬛ planned</sub>

---

## ➗ How one income is split

```mermaid
flowchart TB
    IN(["Income entry<br/>e.g. Rs 1,300"]) --> F{"Food budget<br/>still open today?"}
    F -->|"yes"| FS["🍲 Food gets up to the daily budget"]
    F -->|"no"| R
    FS --> R["What is left is shared by %<br/>(set in Settings, default 25 / 25 / 15 / 35)"]
    R --> MS["💊 Medicine % (up to the monthly cost)"]
    R --> SUB["📅 Subscription % (up to its monthly cost)"]
    R --> OS["🎉 Outing % (up to its cap)"]
    R --> REC["🏦 Recommended for Savings"]
    REC --> ASK{"You type how much<br/>to put in Savings"}
    ASK -->|"saved"| S["🏦 Savings"]
    ASK -->|"not saved"| OS
    MS -->|"full: extra"| S
    SUB -->|"full: extra"| S
    OS -->|"full: extra"| S

    classDef done fill:#16a34a,stroke:#14532d,color:#ffffff
    classDef rule fill:#7c3aed,stroke:#4c1d95,color:#ffffff
    class IN,FS,R,MS,SUB,OS,REC,S done
    class F,ASK rule
```

Worked example (new rules, 2026-12-08: food Rs 300; Medicine 25%, Subscription 25%, Outing 15%, Savings 35%; nothing full yet):

| Income | You save | 🍲 Food | 💊 Medicine | 📅 Subscription | 🎉 Outing | 🏦 Savings | Note |
|---:|---:|---:|---:|---:|---:|---:|---|
| Rs 1,300 | 200 of 350 | 300 | 250 | 250 | 300 | 200 | the unsaved 150 went to Outing |
| Rs 1,300 | 0 of 350 | 300 | 250 | 250 | 500 | 0 | — |
| Rs 200 | — | 200 | 0 | 0 | 0 | 0 | 🔴 Food short by Rs 100 |

When Medicine, Subscription or Outing is full, the app shows **"Full: goal completed"** and its extra goes to Savings. Leftover food stays in Food overnight. Spending more than a bucket holds makes that bucket negative (red); Savings is never used for it. Entries made before you switch the new rules on (by saving Settings) keep the old split (30 / 20 / 50, Savings filled automatically).

---

## 🌙 A day in the app

```mermaid
sequenceDiagram
    autonumber
    actor U as You
    participant A as App
    participant C as Core (pure)

    Note over C: 00:00 Pakistan time
    C->>C: leftover food → Savings
    C->>C: fix today's medicine share
    U->>A: enter income Rs 300
    A->>C: replay all events
    C-->>A: split 120 / 180 / 0 / 0 + "Food short by Rs 320"
    U->>A: enter income Rs 1,500
    C-->>A: split 0 / 320 / 400 / 780 (continues where it stopped)
    U->>A: spend Rs 250 on Food (note stays on the phone)
    A-->>U: balances + safe to spend today
    U->>A: "Bought medicine" on the purchase day
    C->>C: next cycle starts tomorrow
```

**Safe to spend today** = the smaller of *(food budget left today)* and *(food balance + what your 30-day average income covers after the medicine share, never more than your Savings)*. With fewer than 7 days of history, only today's food money counts. Medicine money is never counted.

---

## 🔁 Event log and replay

The app **never stores balances**. It stores a list of events (setup, settings changes, income, spending, deposits, withdrawals, medicine bought, goal bought) and **replays** them from the start every time.

```mermaid
flowchart LR
    EV[("🗂️ Encrypted event log<br/>on the phone")] --> SORT["Sort by date,<br/>time, sequence"]
    SORT --> LOOP["For every day from setup to today:<br/>start day → apply its events → midnight sweep (old rules only)"]
    LOOP --> OUT["Balances · today's split · shortfalls<br/>safe to spend · averages · goal progress"]
    EDIT["✏️ Edit or delete<br/>any past entry"] --> EV

    classDef done fill:#16a34a,stroke:#14532d,color:#ffffff
    classDef partial fill:#f59e0b,stroke:#92400e,color:#111111
    classDef planned fill:#475569,stroke:#1e293b,color:#ffffff
    class SORT,LOOP,OUT,EV,EDIT done
```

- Editing or deleting a past entry fixes every later number automatically.
- Days when the app was closed are still closed one by one.
- A settings change applies from that day forward and never rewrites the past.
- Overspending a bucket takes the extra from Savings (flagged red). Savings may go below zero and is repaid by later income.

---

## 🎯 Savings goals

Goals are filled **strictly in order**. Each shows a progress bar, the amount left and an ETA from your 30-day average daily savings.

| Goal | Amount | Saved | Left | ETA (Rs 620/day) |
|---|---:|---:|---:|---|
| 1 | Rs 20,000 | Rs 5,980 | Rs 14,020 | 23 days |
| 2 | Rs 50,000 | Rs 0 | Rs 50,000 | 104 days (goal 1 first) |

With under 7 days of data the ETA says **"Not enough data yet"**; with no saving it says **"Not reachable at the current rate"**. A "Goal done, I bought it" button records the purchase and archives the goal.

---

## 🤖 AI chat

```mermaid
sequenceDiagram
    autonumber
    actor U as You
    participant A as App (phone)
    participant F as /api/chat (Vercel)
    participant G as Groq
    participant M as Gemini

    U->>A: "Kya main aaj bahar kha sakta hoon?"
    A->>A: build summary (numbers only, goals by position)
    A->>F: question + summary + passcode header
    F->>F: method · size · passcode · rate limit · schema
    F->>G: system prompt + summary + question
    alt Groq answers
        G-->>F: 2–4 sentences
    else Groq fails
        F->>M: same request once
        M-->>F: reply
    end
    F-->>A: reply (nothing logged from the body)
    A-->>U: reply + "Numbers come from your app"
```

The AI is told to **copy numbers only from the summary**, never calculate, say *"I don't have that number"* when something is missing, reply in 2–4 sentences, never suggest using medicine money, and reply in English or Roman Urdu as you wrote. If both providers are down, the app shows a friendly fallback; your numbers are always on screen without the AI.

---

## 💾 Data model

IndexedDB database `expense-tracker` on the phone. Every value except the vault metadata is **AES-GCM encrypted**.

```mermaid
erDiagram
    vault ||--o{ events : "data key unlocks"
    vault ||--o{ goals : "data key unlocks"
    vault ||--|| prefs : "data key unlocks"

    vault {
        string key PK "main"
        bytes salt "PBKDF2 salt"
        int iterations "600,000"
        bytes wrappedKey "data key, wrapped by the PIN key"
    }
    events {
        string id PK "random UUID"
        bytes iv
        bytes data "encrypted: date, time, type, amount, bucket, note, reason, settings"
    }
    goals {
        string id PK
        bytes iv
        bytes data "encrypted: name, amount, order, archived"
    }
    prefs {
        string key PK "main"
        bytes iv
        bytes data "encrypted: last backup date, chat passcode, auto-lock"
    }
```

---

## 🌳 Project tree

```text
expense-tracker/
├── 📄 PROPOSAL.md                       ✅ the full plan (rules, security, phases)
├── 📄 README.md                         you are here
├── 📚 docs/
│   ├── PROGRESS-REPORT.md               ✅ progress record + difficulties faced
│   ├── DECISIONS.md                     ✅ answers to the 16 questions
│   └── TESTING.md                       ✅ automatic tests + phone checklists
├── 🧮 src/core/                         ✅ Phase (a): pure money rules (no React, storage, network or clock)
│   ├── money.js                         ✅ whole rupees, lakh formatting
│   ├── dates.js                         ✅ Pakistan dates, purchase dates (short months)
│   ├── medicine.js                      ✅ daily share, days left
│   ├── allocate.js                      ✅ food first, then % of the rest
│   ├── replay.js                        ✅ event log → balances, old or new rules, spending rules
│   ├── averages.js                      ✅ 7/30-day income and savings averages
│   ├── safeToSpend.js                   ✅ corrected safe-to-spend formula
│   ├── goals.js                         ✅ ordered goals, progress, ETA
│   ├── summary.js                       ✅ numbers-only chat summary
│   ├── validate.js                      ✅ settings, events, entry dates, PIN
│   └── view.js                          ✅ everything the screens need, in one call
├── 🔐 src/storage/                      ✅ Phase (b): IndexedDB, AES-GCM encryption, backup
├── 🖥️ src/screens/ · src/components/    🟡 Setup, Lock, Today, History, Edit, Settings (b), Goals (c) ✅; "I spent money", bucket pages, Chat 🟡 (browser-checked)
├── 🧠 src/state/ · src/chat/            🟡 app state (b), stays unlocked after refresh; chat client (e)
├── 🔌 api/chat.js · api/_lib/           🟡 Phase (e): the one serverless function (tested; live on Vercel)
├── 🧪 tests/
│   ├── core/                            ✅ 162 tests (11 files) + helpers
│   ├── storage/                         ✅ 41 tests: encryption, store, goals, backup import, refresh session
│   ├── api/                             ✅ 21 tests: /api/chat checks, fallback, no logging
│   └── fixtures/                        ✅ made-up backup files
├── 🌐 public/                           ✅ icons (SVG, PNG, maskable, apple-touch, favicon), robots.txt
├── ▲ vercel.json                        ✅ security headers (checked on the live site)
├── ⚙️ vite.config.js · package.json     ✅ React, Tailwind, PWA (manifest + service worker), Vitest; preview uses the Vercel headers
├── 🔑 .env.example                      ✅ placeholder secret names (real .env never committed)
└── 🙈 .gitignore · .gitattributes · .editorconfig · .nvmrc   ✅
```

---

## 🧰 Tech stack

| Layer | Technology | Why |
|---|---|---|
| UI | React + Vite | Simple, fast dev server |
| Styling | Tailwind CSS | Compiled into one local file, no CDN |
| Offline / install | vite-plugin-pwa (Workbox) | Service worker + manifest |
| Storage | IndexedDB (`idb`) | Works offline, holds years of entries |
| Encryption | WebCrypto: PBKDF2 + AES-GCM | Built into the browser, no library |
| Validation | zod | Import files and chat requests |
| Tests | Vitest | Same config as Vite |
| Dates and money | Built-in `Intl` | Pakistan time and lakh grouping for free |
| Hosting | Vercel Hobby | Free static hosting + one function |
| AI | Groq (primary), Gemini (fallback) | Free tiers, no card |

---

## 🔒 Privacy and security

| Area | Measure | Status |
|---|---|:---:|
| Where data lives | On the phone only; no accounts, no server database | ✅ |
| Encryption at rest | AES-GCM data key, wrapped with a key from the 6-digit PIN (PBKDF2, 600,000 iterations) | ✅ tested |
| PIN honesty | A short PIN can be guessed offline by someone who copies the storage; forgotten PIN = data lost without a backup | ✅ documented |
| Trackers | No analytics, ads, error-reporting services, third-party fonts or CDNs | ✅ (by design, checked in d) |
| Headers | Strict CSP (`connect-src 'self'`), no-referrer, nosniff, frame blocking | ✅ checked on the live site |
| AI requests | Numbers only; never notes, reasons or goal names (tested) | ✅ tested |
| Chat function | Passcode in constant time, rate limit, 8 KB limit, strict schema, no body logging | ✅ tested; live |
| Secrets | Only in Vercel environment variables; `.env` gitignored; nothing secret in the app bundle | ✅ |
| Backups | Weekly reminder; optional passphrase encryption; imports validated | ✅ tested |
| Money maths | Whole rupees only, no floats (tested) | ✅ |
| Source code | Holds no keys and no personal data; commit emails use GitHub's private address; Dependabot alerts on. Its 4 moderate advisories are in build tools only (`npm audit --omit=dev`: 0) | ✅ |
| Licence | No licence file: the code can be read, but all rights stay with the owner | ✅ by choice |

---

## 🚀 Getting started

### Prerequisites

Node.js 24 and npm.

### Tests (Phase a)

```bash
npm install
npm test        # runs the 224 tests
```

### App (from Phase b)

```bash
npm run dev               # local dev server
npm run dev -- --host     # on the phone only via USB + adb reverse (encryption needs localhost or https)
npm run build && npm run preview   # the built app with the same security headers as Vercel
```

---

## 🚦 Roadmap

```mermaid
flowchart LR
    P0["✅ Proposal<br/>rules · security · decisions"]
    PA["✅ (a) Money rules<br/>pure module · 125 tests"]
    PB["✅ (b) Screens<br/>IndexedDB · encryption · PIN · backup"]
    PC["✅ (c) Goals screen<br/>progress · ETA · celebration"]
    PD["✅ (d) PWA + deploy<br/>offline · headers · Vercel"]
    PE["🟡 (e) AI chat<br/>live · phone check pending"]
    P0 --> PA --> PB --> PC --> PD --> PE

    classDef done fill:#16a34a,stroke:#14532d,color:#ffffff
    classDef partial fill:#f59e0b,stroke:#92400e,color:#111111
    classDef planned fill:#475569,stroke:#1e293b,color:#ffffff
    class P0,PA,PB,PC,PD done
    class PE partial
```

Each phase ends with tests, a progress-report entry and the user's review before the next one starts.

---

## 📚 Documents

| File | What it is |
|---|---|
| [`PROPOSAL.md`](PROPOSAL.md) | The full plan: rules, worked examples, security, stack, phases |
| [`docs/DECISIONS.md`](docs/DECISIONS.md) | Answers to the 16 open questions |
| [`docs/PROGRESS-REPORT.md`](docs/PROGRESS-REPORT.md) | What is done and tested, plus the difficulties faced |
| [`docs/TESTING.md`](docs/TESTING.md) | Automatic tests and phone checklists |

---

<div align="center">

**Expense Tracker** · Personal project · Pakistan<br/>
<sub>Progress and test evidence: <a href="docs/PROGRESS-REPORT.md">docs/PROGRESS-REPORT.md</a></sub>

</div>
