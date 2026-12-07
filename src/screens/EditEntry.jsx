// Edit or delete one past entry. Balances recompute by replaying the log.
import { useState } from "react";
import { useApp } from "../state/AppState.jsx";
import EntryForm from "../components/EntryForm.jsx";
import { buttonDanger } from "../components/ui.js";

export default function EditEntry({ id, onDone }) {
  const { data, today, updateEntry, removeEntry } = useApp();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const event = data.events.find((e) => e.id === id);
  if (!event) return null;

  async function remove() {
    const result = await removeEntry(id);
    if (result.ok) onDone();
    else setError(result.error);
  }

  return (
    <div className="space-y-6">
      <h1 className="text-[26px] font-extrabold tracking-tight">Edit entry</h1>
      <EntryForm
        initial={event}
        today={today}
        onCancel={onDone}
        onSubmit={async (fields) => {
          const result = await updateEntry({ id, seq: event.seq, at: event.at, ...fields });
          if (result.ok) onDone();
          return result;
        }}
      />
      {!confirming ? (
        <button type="button" className={buttonDanger} onClick={() => setConfirming(true)}>
          Delete this entry
        </button>
      ) : (
        <div className="space-y-2">
          <p className="text-sm text-ink">Delete it? Every later balance will be worked out again.</p>
          <button type="button" className={buttonDanger} onClick={remove}>
            Yes, delete
          </button>
        </div>
      )}
      {error && <p className="text-sm text-danger">{error}</p>}
    </div>
  );
}
