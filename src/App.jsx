// Top-level app: no vault → Setup, locked → Lock, unlocked → the main screens.
import { useState } from "react";
import { useApp } from "./state/AppState.jsx";
import Setup from "./screens/Setup.jsx";
import Lock from "./screens/Lock.jsx";
import Today from "./screens/Today.jsx";
import History from "./screens/History.jsx";
import EditEntry from "./screens/EditEntry.jsx";
import Settings from "./screens/Settings.jsx";
import Goals from "./screens/Goals.jsx";
import Celebration from "./components/Celebration.jsx";
import { goalsToCelebrate } from "./core/goals.js";
import BottomNav from "./components/BottomNav.jsx";
import { card } from "./components/ui.js";

function Planned({ title, phase, text }) {
  return (
    <div className="space-y-4">
      <h1 className="text-[26px] font-extrabold tracking-tight">{title}</h1>
      <div className={`${card} text-muted`}>
        <p className="font-semibold text-ink">Coming in Phase ({phase})</p>
        <p className="text-sm">{text}</p>
      </div>
    </div>
  );
}

export default function App() {
  const app = useApp();
  const [tab, setTab] = useState("Today");
  const [editingId, setEditingId] = useState(null);

  // Encryption only works on a secure address (https, or localhost). Without it the
  // app must not run at all, rather than fail at setup or store anything readable.
  if (!window.isSecureContext || !globalThis.crypto?.subtle) {
    return (
      <main className="mx-auto max-w-md p-4 pt-12">
        <div className="space-y-2 rounded-[22px] bg-mustard-soft p-4 text-ink">
          <p className="text-lg font-semibold">This address is not secure</p>
          <p className="text-sm">
            The app encrypts your data, and the browser only allows that on a secure (https) address or on
            localhost. Open the app from its https address instead.
          </p>
        </div>
      </main>
    );
  }
  if (app.status === "loading") return null;
  if (app.status === "setup") return <Setup onDone={app.setupAccount} />;
  if (app.status === "locked") {
    return (
      <Lock
        onUnlock={app.unlock}
        onWipe={() => {
          localStorage.removeItem("pinFailures");
          app.wipe();
        }}
      />
    );
  }

  let screen;
  if (app.view.error) {
    screen = <div className={`${card} text-danger`}>{app.view.error}</div>;
  } else if (editingId) {
    screen = <EditEntry id={editingId} onDone={() => setEditingId(null)} />;
  } else if (tab === "Today") {
    screen = <Today onOpenSettings={() => setTab("Settings")} onOpenGoals={() => setTab("Goals")} />;
  } else if (tab === "History") {
    screen = <History onEdit={setEditingId} />;
  } else if (tab === "Goals") {
    screen = <Goals />;
  } else if (tab === "Chat") {
    screen = <Planned title="Chat" phase="e" text="A small assistant that explains your numbers." />;
  } else {
    screen = <Settings />;
  }

  const celebrate = app.view.error ? null : goalsToCelebrate(app.data.goals, app.view.goals)[0];

  return (
    <>
      {celebrate && <Celebration name={celebrate.name} onClose={() => app.markCelebrated(celebrate.id)} />}
      <main className="mx-auto max-w-md p-4 pb-28">{screen}</main>
      <BottomNav
        tab={tab}
        onChange={(name) => {
          setEditingId(null);
          setTab(name);
        }}
      />
    </>
  );
}
