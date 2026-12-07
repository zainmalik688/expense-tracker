// In-memory app state while unlocked: the data key, the decrypted events, goals and
// prefs, and the replay result. Locking clears all of it from memory.
//
// Every change is checked first by replaying the whole log with the change applied.
// Only if that works is it encrypted and written, then the memory copy is updated.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { karachiDate } from "../core/dates.js";
import { eventErrors } from "../core/validate.js";
import { replay } from "../core/replay.js";
import { computeView } from "../core/view.js";
import { changePin as rewrapPin, unlockVault } from "../storage/crypto.js";
import { requestPersistentStorage } from "../storage/db.js";
import * as store from "../storage/store.js";

const AppContext = createContext(null);

export function useApp() {
  return useContext(AppContext);
}

// The Pakistan date, refreshed every 30 seconds and when the app comes back.
function useToday() {
  const [today, setToday] = useState(() => karachiDate(Date.now()));
  useEffect(() => {
    const refresh = () => setToday(karachiDate(Date.now()));
    const timer = setInterval(refresh, 30_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  return today;
}

// Returns null if the log is fine, or a message for the user.
function checkLog(events, today) {
  try {
    replay(events, today);
    return null;
  } catch {
    return "That change would make the entries inconsistent, so it was not saved.";
  }
}

export function AppProvider({ children }) {
  const [status, setStatus] = useState("loading"); // loading | setup | locked | unlocked
  const [data, setData] = useState(null); // { events, goals, prefs } while unlocked
  const keyRef = useRef(null);
  const today = useToday();

  useEffect(() => {
    store
      .getVault()
      .then((vault) => setStatus(vault ? "locked" : "setup"))
      .catch(() => setStatus("setup"));
  }, []);

  const view = useMemo(() => {
    if (!data) return null;
    try {
      return computeView(data.events, data.goals, today);
    } catch {
      return { error: "An entry is dated after today. Check that the phone's date is right." };
    }
  }, [data, today]);

  const lock = useCallback(() => {
    keyRef.current = null;
    setData(null);
    setStatus((s) => (s === "unlocked" ? "locked" : s));
  }, []);

  // Auto-lock after the chosen time in the background.
  const autoLockSeconds = data?.prefs.autoLockSeconds;
  useEffect(() => {
    if (status !== "unlocked" || !autoLockSeconds) return undefined;
    let hiddenAt = null;
    let timer = null;
    const onChange = () => {
      if (document.hidden) {
        hiddenAt = Date.now();
        timer = setTimeout(lock, autoLockSeconds * 1000);
      } else {
        clearTimeout(timer);
        if (hiddenAt !== null && Date.now() - hiddenAt >= autoLockSeconds * 1000) lock();
        hiddenAt = null;
      }
    };
    document.addEventListener("visibilitychange", onChange);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onChange);
    };
  }, [status, autoLockSeconds, lock]);

  async function setupAccount(pin, settings) {
    const now = Date.now();
    const setup = { id: crypto.randomUUID(), seq: 1, date: karachiDate(now), at: now, type: "setup", settings };
    const { key, ...loaded } = await store.createAccount(pin, setup);
    keyRef.current = key;
    setData(loaded);
    setStatus("unlocked");
    requestPersistentStorage().catch(() => {});
  }

  // Throws WrongSecretError for a wrong PIN.
  async function unlock(pin) {
    const key = await unlockVault(await store.getVault(), pin);
    const loaded = await store.loadAll(key);
    keyRef.current = key;
    setData(loaded);
    setStatus("unlocked");
    requestPersistentStorage().catch(() => {});
  }

  // Adds a new entry. Returns { ok: true, id } or { ok: false, error }.
  async function addEntry(fields) {
    const seq = Math.max(0, ...data.events.map((e) => e.seq)) + 1;
    const event = { id: crypto.randomUUID(), seq, at: Date.now(), ...fields };
    return saveEvent(event, [...data.events, event]);
  }

  async function updateEntry(event) {
    const edited = { ...event, editedAt: Date.now() };
    return saveEvent(edited, data.events.map((e) => (e.id === event.id ? edited : e)));
  }

  async function saveEvent(event, nextEvents) {
    const problems = eventErrors(event);
    const error = problems.length > 0 ? problems[0] : checkLog(nextEvents, today);
    if (error) return { ok: false, error };
    await store.putEvent(keyRef.current, event);
    setData((d) => ({ ...d, events: nextEvents }));
    return { ok: true, id: event.id };
  }

  async function removeEntry(id) {
    const nextEvents = data.events.filter((e) => e.id !== id);
    const error = checkLog(nextEvents, today);
    if (error) return { ok: false, error };
    await store.deleteEvent(id);
    setData((d) => ({ ...d, events: nextEvents }));
    return { ok: true };
  }

  // A settings change is an event dated today, so the past keeps the old values.
  function changeSettings(settings) {
    return addEntry({ type: "settings", date: today, settings });
  }

  async function updatePrefs(patch) {
    const prefs = { ...data.prefs, ...patch };
    await store.savePrefs(keyRef.current, prefs);
    setData((d) => ({ ...d, prefs }));
  }

  // Throws WrongSecretError if the current PIN is wrong.
  async function changePin(oldPin, newPin) {
    await store.saveVault(await rewrapPin(await store.getVault(), oldPin, newPin));
  }

  // Replaces everything with a checked backup (see storage/backup.js).
  async function replaceData(imported) {
    const next = { ...imported, prefs: { ...imported.prefs } };
    await store.replaceAll(keyRef.current, next);
    setData(next);
  }

  async function wipe() {
    await store.wipeAll();
    keyRef.current = null;
    setData(null);
    setStatus("setup");
  }

  const value = {
    status,
    today,
    data,
    view,
    setupAccount,
    unlock,
    lock,
    addEntry,
    updateEntry,
    removeEntry,
    changeSettings,
    updatePrefs,
    changePin,
    replaceData,
    wipe,
  };
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
