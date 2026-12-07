// PIN entry. After 5 wrong tries the pad waits longer each time. This only slows
// someone tapping on the screen; it does not stop an offline attack on copied storage.
import { useEffect, useState } from "react";
import { WrongSecretError } from "../storage/crypto.js";
import PinPad from "../components/PinPad.jsx";
import { IconTile } from "../components/icons.jsx";
import { buttonDanger, heroCard, input } from "../components/ui.js";

const FAILURES_KEY = "pinFailures"; // { count, until }; holds no data

function readFailures() {
  try {
    const saved = JSON.parse(localStorage.getItem(FAILURES_KEY));
    if (Number.isSafeInteger(saved?.count) && Number.isSafeInteger(saved?.until)) return saved;
  } catch {
    // ignore a damaged value
  }
  return { count: 0, until: 0 };
}

// 5 free tries, then 30 s, 60 s, 120 s … up to 1 hour.
export function waitAfter(count) {
  if (count < 5) return 0;
  return Math.min(3_600_000, 30_000 * 2 ** (count - 5));
}

export default function Lock({ onUnlock, onWipe }) {
  const [failures, setFailures] = useState(readFailures);
  const [now, setNow] = useState(Date.now());
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [forgot, setForgot] = useState(false);
  const [confirmText, setConfirmText] = useState("");

  const waitMs = Math.max(0, failures.until - now);
  useEffect(() => {
    if (waitMs <= 0) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [waitMs]);

  async function tryPin(pin) {
    setBusy(true);
    setMessage("");
    try {
      await onUnlock(pin);
      localStorage.removeItem(FAILURES_KEY);
    } catch (error) {
      if (error instanceof WrongSecretError) {
        const count = failures.count + 1;
        const next = { count, until: Date.now() + waitAfter(count) };
        localStorage.setItem(FAILURES_KEY, JSON.stringify(next));
        setFailures(next);
        setNow(Date.now());
        setMessage("Wrong PIN.");
      } else {
        setMessage("Could not open your data. Please try again.");
      }
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-6 p-4 pt-12">
      <div className={`${heroCard} flex flex-col items-center gap-3 text-center`}>
        <IconTile name="lock" tone="bg-terra text-cream" />
        <h1 className="text-2xl font-extrabold">Enter your PIN</h1>
        <p className="text-sm text-ink-muted">Your data stays locked on this phone</p>
      </div>
      {busy && <p className="text-center text-muted">Unlocking…</p>}
      {message && <p className="text-center text-danger">{message}</p>}
      {waitMs > 0 && (
        <p className="text-center font-semibold text-danger">Too many wrong tries. Wait {Math.ceil(waitMs / 1000)} seconds.</p>
      )}
      <PinPad onComplete={tryPin} disabled={busy || waitMs > 0} />

      <div className="pt-6 text-center">
        {!forgot ? (
          <button type="button" className="text-sm text-muted underline" onClick={() => setForgot(true)}>
            Forgot PIN?
          </button>
        ) : (
          <div className="space-y-3 text-left text-sm">
            <p className="text-ink">
              The PIN cannot be reset: your data is encrypted with it. You can delete everything on this phone, set
              up again and import a backup file if you have one.
            </p>
            <label htmlFor="wipe-confirm" className="block text-muted">
              Type DELETE to delete all data on this phone
            </label>
            <input id="wipe-confirm" className={input} value={confirmText} onChange={(e) => setConfirmText(e.target.value)} />
            <button type="button" className={buttonDanger} disabled={confirmText !== "DELETE"} onClick={onWipe}>
              Delete all data
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
