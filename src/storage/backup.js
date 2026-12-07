// src/storage/backup.js
// STATUS: placeholder, no code yet. Written in Phase (b).
//
// PURPOSE: JSON export and import (PROPOSAL §5.6).
//
// WILL CONTAIN:
//   Export: versioned JSON; optional passphrase encryption (PBKDF2 + AES-GCM, passphrase ≥ 10 chars).
//   File name: expense-tracker-backup-YYYY-MM-DD.json (gitignored pattern).
//   Import: 5 MB limit, zod validation, __proto__/constructor keys dropped, preview + confirm,
//     auto-export of current data first, then replace (no merge).
