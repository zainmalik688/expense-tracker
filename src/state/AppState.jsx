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
import { moveGoal } from "../core/goals.js";
import { GOAL_NAME_MAX, goalSchema } from "../storage/backupSchema.js";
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

// The order for a new goal: after every active goal.
function nextOrder(goals) {
  return Math.max(-1, ...goals.filter((g) => !g.archivedAt).map((g) => g.order)) + 1;
}

function withoutArchive(goal) {
  const { archivedAt: _archivedAt, ...rest } = goal;
  return rest;
}

// Replaces goals by id and adds new ones.
function mergeGoals(goals, changed) {
  const byId = new Map(changed.map((g) => [g.id, g]));
  const kept = goals.map((g) => byId.get(g.id) ?? g);
  return [...kept, ...changed.filter((g) => !goals.some((old) => old.id === g.id))];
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

  // On start: no vault → setup. A saved session that has not run out → unlocked
  // without the PIN (a refresh is not a lock). Anything else → the PIN screen.
  useEffect(() => {
    async function start() {
      const vault = await store.getVault();
      if (!vault) return "setup";
      try {
        const key = await store.loadSession(Date.now());
        if (!key) return "locked";
        const loaded = await store.loadAll(key);
        keyRef.current = key;
        setData(loaded);
        return "unlocked";
      } catch {
        await store.clearSession().catch(() => {});
        return "locked";
      }
    }
    start()
      .then(setStatus)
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
    store.clearSession().catch(() => {});
    setData(null);
    setStatus((s) => (s === "unlocked" ? "locked" : s));
  }, []);

  // Auto-lock after the chosen time in the background. While the app is open the
  // saved session is renewed every 15 s, so a refresh keeps it unlocked; once the app
  // is hidden or closed, the session runs out after the auto-lock time.
  const autoLockSeconds = data?.prefs.autoLockSeconds;
  useEffect(() => {
    if (status !== "unlocked" || !autoLockSeconds) return undefined;
    const limit = autoLockSeconds * 1000;
    const key = keyRef.current;
    const renew = (from) => {
      if (keyRef.current === key) store.saveSession(key, from + limit).catch(() => {});
    };
    let hiddenAt = null;
    let timer = null;
    const onChange = () => {
      if (document.hidden) {
        hiddenAt = Date.now();
        renew(hiddenAt);
        timer = setTimeout(lock, limit);
      } else {
        clearTimeout(timer);
        if (hiddenAt !== null && Date.now() - hiddenAt >= limit) lock();
        else renew(Date.now());
        hiddenAt = null;
      }
    };
    renew(Date.now());
    const heartbeat = setInterval(() => {
      if (!document.hidden) renew(Date.now());
    }, 15_000);
    document.addEventListener("visibilitychange", onChange);
    return () => {
      clearTimeout(timer);
      clearInterval(heartbeat);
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

  // Deleting a "goal bought" entry also brings the goal back (at the end of the list).
  async function removeEntry(id) {
    const event = data.events.find((e) => e.id === id);
    const nextEvents = data.events.filter((e) => e.id !== id);
    const error = checkLog(nextEvents, today);
    if (error) return { ok: false, error };
    const bought = event?.type === "goal_bought" ? data.goals.find((g) => g.id === event.goalId) : null;
    const restored = bought?.archivedAt ? [{ ...withoutArchive(bought), order: nextOrder(data.goals) }] : [];
    await store.writeChanges(keyRef.current, { deleteEvents: [id], putGoals: restored });
    setData((d) => ({ ...d, events: nextEvents, goals: mergeGoals(d.goals, restored) }));
    return { ok: true };
  }

  // Validates and saves changed goals. Returns { ok } or { ok: false, error }.
  async function saveGoals(changed) {
    if (changed.some((goal) => !goalSchema.safeParse(goal).success)) {
      return { ok: false, error: `Give the goal a name (up to ${GOAL_NAME_MAX} characters) and an amount.` };
    }
    await store.writeChanges(keyRef.current, { putGoals: changed });
    setData((d) => ({ ...d, goals: mergeGoals(d.goals, changed) }));
    return { ok: true };
  }

  function addGoal({ name, amount }) {
    const goal = { id: crypto.randomUUID(), name: name.trim(), amount, order: nextOrder(data.goals), createdAt: Date.now() };
    return saveGoals([goal]);
  }

  function updateGoal(id, { name, amount }) {
    const goal = data.goals.find((g) => g.id === id);
    return saveGoals([{ ...goal, name: name.trim(), amount }]);
  }

  function moveGoalBy(id, direction) {
    return saveGoals(moveGoal(data.goals, id, direction));
  }

  function markCelebrated(id) {
    const goal = data.goals.find((g) => g.id === id);
    return saveGoals([{ ...goal, celebratedAt: Date.now() }]);
  }

  async function deleteGoal(id) {
    await store.writeChanges(keyRef.current, { deleteGoals: [id] });
    setData((d) => ({ ...d, goals: d.goals.filter((g) => g.id !== id) }));
  }

  // "Goal done, I bought it" (Q10): the money leaves Savings and the goal is archived,
  // so the goals after it keep their progress. Both are written together.
  async function buyGoal(id, amount) {
    const now = Date.now();
    const seq = Math.max(0, ...data.events.map((e) => e.seq)) + 1;
    const event = { id: crypto.randomUUID(), seq, at: now, type: "goal_bought", date: today, amount, goalId: id };
    const nextEvents = [...data.events, event];
    const problems = eventErrors(event);
    const error = problems.length > 0 ? problems[0] : checkLog(nextEvents, today);
    if (error) return { ok: false, error };
    const goal = { ...data.goals.find((g) => g.id === id), archivedAt: now };
    await store.writeChanges(keyRef.current, { putEvents: [event], putGoals: [goal] });
    setData((d) => ({ ...d, events: nextEvents, goals: mergeGoals(d.goals, [goal]) }));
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
    // A backup never holds the chat passcode, so the one on this phone is kept.
    const next = { ...imported, prefs: { ...imported.prefs, chatPasscode: data.prefs.chatPasscode } };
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
    addGoal,
    updateGoal,
    moveGoalBy,
    markCelebrated,
    deleteGoal,
    buyGoal,
  };
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
