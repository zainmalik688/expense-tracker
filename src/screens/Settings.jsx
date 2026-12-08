// Settings: money settings (from today forward), PIN and auto-lock, backup and
// import, and deleting all data.
import { useState } from "react";
import { useApp } from "../state/AppState.jsx";
import { formatDay } from "../core/dates.js";
import { isValidPin } from "../core/validate.js";
import { WrongSecretError } from "../storage/crypto.js";
import { AUTO_LOCK_CHOICES } from "../storage/backupSchema.js";
import { MAX_BACKUP_BYTES, PASSPHRASE_MIN, backupFileName, downloadFile, exportBackup, readBackup } from "../storage/backup.js";
import { SettingsFields, readSettings, toTextValues } from "./Setup.jsx";
import { button, buttonDanger, buttonQuiet, card, input, label } from "../components/ui.js";

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

function Section({ title, children }) {
  return (
    <section className={`${card} space-y-4`}>
      <h2 className="text-lg font-extrabold">{title}</h2>
      {children}
    </section>
  );
}

function MoneySettings() {
  const { view, changeSettings } = useApp();
  const wasNew = view.newRules;
  const [values, setValues] = useState(toTextValues(view.settings));
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");

  async function save(e) {
    e.preventDefault();
    const result = readSettings(values);
    setErrors(result.errors ?? {});
    if (!result.settings) return;
    const saved = await changeSettings(result.settings);
    if (!saved.ok) return setMessage(saved.error);
    setMessage(
      wasNew
        ? "Saved. The new values apply from now; past entries keep the old ones."
        : "Saved. The new money rules are on from now; past entries keep their old split.",
    );
  }

  return (
    <Section title="Money settings">
      <form onSubmit={save} className="space-y-4" noValidate>
        <SettingsFields values={values} setValues={setValues} errors={errors} />
        {message && <p className="text-sm text-forest">{message}</p>}
        <button type="submit" className={button}>
          Save settings
        </button>
      </form>
    </Section>
  );
}

function PinField({ id, text, value, onChange }) {
  return (
    <div>
      <label htmlFor={id} className={label}>
        {text}
      </label>
      <input
        id={id}
        type="password"
        inputMode="numeric"
        autoComplete="off"
        maxLength={6}
        className={input}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))}
      />
    </div>
  );
}

function Security() {
  const { data, updatePrefs, changePin, lock } = useApp();
  const [pins, setPins] = useState({ old: "", next: "", again: "" });
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function savePin(e) {
    e.preventDefault();
    if (!isValidPin(pins.next)) return setMessage("The new PIN must be 6 digits.");
    if (pins.next !== pins.again) return setMessage("The new PINs do not match.");
    setBusy(true);
    try {
      await changePin(pins.old, pins.next);
      setPins({ old: "", next: "", again: "" });
      setMessage("PIN changed.");
    } catch (error) {
      setMessage(error instanceof WrongSecretError ? "The current PIN is wrong." : "Could not change the PIN.");
    }
    setBusy(false);
  }

  return (
    <Section title="Security">
      <div>
        <label htmlFor="auto-lock" className={label}>
          Lock after this long in the background
        </label>
        <p className="mb-2 text-xs text-muted">
          Refreshing or reopening the app within this time does not ask for the PIN. Tap "Lock now" to lock at once.
        </p>
        <select
          id="auto-lock"
          className={input}
          value={data.prefs.autoLockSeconds}
          onChange={(e) => updatePrefs({ autoLockSeconds: Number(e.target.value) })}
        >
          {AUTO_LOCK_CHOICES.map((s) => (
            <option key={s} value={s}>
              {s / 60} minute{s === 60 ? "" : "s"}
            </option>
          ))}
        </select>
      </div>
      <form onSubmit={savePin} className="space-y-3" noValidate>
        <PinField id="pin-old" text="Current PIN" value={pins.old} onChange={(v) => setPins({ ...pins, old: v })} />
        <PinField id="pin-new" text="New 6-digit PIN" value={pins.next} onChange={(v) => setPins({ ...pins, next: v })} />
        <PinField id="pin-again" text="New PIN again" value={pins.again} onChange={(v) => setPins({ ...pins, again: v })} />
        {message && <p className="text-sm text-ink">{message}</p>}
        <button type="submit" className={buttonQuiet} disabled={busy}>
          {busy ? "Changing…" : "Change PIN"}
        </button>
      </form>
      <p className="text-xs text-muted">
        Your data is encrypted with a key protected by your PIN. A 6-digit PIN can still be guessed by someone who
        copies this phone's browser storage and has a lot of computing time, so keep backups and keep the phone locked.
      </p>
      <button type="button" className={buttonQuiet} onClick={lock}>
        Lock now
      </button>
    </Section>
  );
}

// The chat passcode is kept encrypted with the rest of your data on this phone. It is
// never put in a backup file and never built into the app.
function ChatPasscode() {
  const { data, updatePrefs } = useApp();
  const [value, setValue] = useState("");
  const [message, setMessage] = useState("");
  const saved = Boolean(data.prefs.chatPasscode);

  async function save(e) {
    e.preventDefault();
    if (value.trim().length < 20) return setMessage("The passcode is at least 20 characters long.");
    await updatePrefs({ chatPasscode: value.trim() });
    setValue("");
    setMessage("Saved on this phone.");
  }

  async function remove() {
    await updatePrefs({ chatPasscode: undefined }); // undefined is left out when saved
    setMessage("Removed from this phone.");
  }

  return (
    <Section title="Chat passcode">
      <p className="text-sm text-muted">
        {saved
          ? "A passcode is saved on this phone, so chat works."
          : "Type the passcode you set in Vercel (CHAT_PASSCODE) to turn chat on."}
      </p>
      <form onSubmit={save} className="space-y-3" noValidate>
        <label htmlFor="chat-passcode" className={label}>
          {saved ? "Replace the passcode" : "Passcode"}
        </label>
        <input
          id="chat-passcode"
          type="password"
          autoComplete="off"
          maxLength={200}
          className={input}
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        {message && <p className="text-sm text-ink">{message}</p>}
        <button type="submit" className={buttonQuiet}>
          Save passcode
        </button>
      </form>
      {saved && (
        <button type="button" className={buttonQuiet} onClick={remove}>
          Remove passcode
        </button>
      )}
      <p className="text-xs text-muted">Kept encrypted on this phone only. It is never put in a backup file.</p>
    </Section>
  );
}

function Backup() {
  const { data, today, updatePrefs, replaceData } = useApp();
  const [passphrase, setPassphrase] = useState("");
  const [exportMessage, setExportMessage] = useState("");
  const [fileText, setFileText] = useState(null);
  const [importPass, setImportPass] = useState("");
  const [checked, setChecked] = useState(null); // result of readBackup
  const [importMessage, setImportMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function saveBackup(pass) {
    const now = Date.now();
    const text = await exportBackup(data, now, pass);
    downloadFile(backupFileName(today), text);
    await updatePrefs({ lastBackupAt: now });
  }

  async function onExport() {
    if (passphrase !== "" && passphrase.length < PASSPHRASE_MIN) {
      setExportMessage(`Use at least ${PASSPHRASE_MIN} characters, or leave it empty.`);
      return;
    }
    setBusy(true);
    try {
      await saveBackup(passphrase);
      setExportMessage("Backup saved to your downloads.");
      setPassphrase("");
    } catch {
      setExportMessage("Could not save the backup.");
    }
    setBusy(false);
  }

  async function check(text, pass) {
    setBusy(true);
    const result = await readBackup(text, today, pass);
    setBusy(false);
    setChecked(result);
    setImportMessage(result.ok ? "" : result.error);
  }

  async function onFile(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    setChecked(null);
    setImportPass("");
    if (!file) return;
    if (file.size > MAX_BACKUP_BYTES) {
      setImportMessage("The file is larger than 5 MB.");
      return;
    }
    const text = await file.text();
    setFileText(text);
    await check(text, "");
  }

  async function onReplace() {
    setBusy(true);
    try {
      // Save the current data first, in case the import was a mistake.
      await saveBackup(checked.preview.encrypted ? importPass : "");
      await replaceData(checked.data);
      setImportMessage("Imported. Your previous data was saved to your downloads first.");
      setChecked(null);
      setFileText(null);
    } catch {
      setImportMessage("Import failed. Nothing was changed.");
    }
    setBusy(false);
  }

  return (
    <Section title="Backup">
      <p className="text-sm text-muted">
        Last backup: {data.prefs.lastBackupAt ? new Date(data.prefs.lastBackupAt).toLocaleString() : "never"}
      </p>
      <div>
        <label htmlFor="export-pass" className={label}>
          Backup passphrase (recommended, at least {PASSPHRASE_MIN} characters)
        </label>
        <input
          id="export-pass"
          type="password"
          autoComplete="new-password"
          className={input}
          value={passphrase}
          onChange={(e) => setPassphrase(e.target.value)}
        />
        <p className="mt-1 text-xs text-muted">
          Without a passphrase the file holds your entries and notes in plain text. With one, forget it and the file
          cannot be opened.
        </p>
      </div>
      {exportMessage && <p className="text-sm text-ink">{exportMessage}</p>}
      <button type="button" className={button} disabled={busy} onClick={onExport}>
        Save backup file
      </button>

      <hr className="border-line" />
      <div>
        <label htmlFor="import-file" className={label}>
          Import a backup (replaces everything on this phone)
        </label>
        <input id="import-file" type="file" accept="application/json,.json" className="text-sm" onChange={onFile} />
      </div>
      {checked?.needsPassphrase && (
        <div className="space-y-2">
          <label htmlFor="import-pass" className={label}>
            Backup passphrase
          </label>
          <input
            id="import-pass"
            type="password"
            autoComplete="off"
            className={input}
            value={importPass}
            onChange={(e) => setImportPass(e.target.value)}
          />
          <button type="button" className={buttonQuiet} disabled={busy} onClick={() => check(fileText, importPass)}>
            Open backup
          </button>
        </div>
      )}
      {importMessage && <p className="text-sm text-ink">{importMessage}</p>}
      {checked?.ok && (
        <div className="space-y-3 text-sm">
          <p>
            This backup has {plural(checked.preview.entries, "entry", "entries")} and{" "}
            {plural(checked.preview.goals, "goal", "goals")}, from{" "}
            {formatDay(checked.preview.from)} to {formatDay(checked.preview.to)}.
          </p>
          <p className="text-ink">
            Importing replaces all data on this phone. Your current data will be saved to a backup file first.
          </p>
          <button type="button" className={buttonDanger} disabled={busy} onClick={onReplace}>
            Replace my data with this backup
          </button>
        </div>
      )}
    </Section>
  );
}

function DangerZone() {
  const { wipe } = useApp();
  const [text, setText] = useState("");
  return (
    <Section title="Delete all data">
      <p className="text-sm text-muted">This deletes everything on this phone. It cannot be undone.</p>
      <label htmlFor="wipe-text" className={label}>
        Type DELETE to confirm
      </label>
      <input id="wipe-text" className={input} value={text} onChange={(e) => setText(e.target.value)} />
      <button
        type="button"
        className={buttonDanger}
        disabled={text !== "DELETE"}
        onClick={() => {
          localStorage.removeItem("pinFailures");
          wipe();
        }}
      >
        Delete all data
      </button>
    </Section>
  );
}

export default function Settings() {
  const { today } = useApp();
  return (
    <div className="space-y-4">
      <h1 className="text-[26px] font-extrabold tracking-tight">Settings</h1>
      <p className="text-sm text-muted">
        Today is {formatDay(today)} in Pakistan. If this is wrong, fix the phone's date and time.
      </p>
      <MoneySettings />
      <Security />
      <ChatPasscode />
      <Backup />
      <DangerZone />
    </div>
  );
}
