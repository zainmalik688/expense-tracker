// Shown once when a goal is reached. Closing it records that it was shown.
export default function Celebration({ name, onClose }) {
  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-black/70 p-6" role="dialog" aria-modal="true">
      <div className="w-full max-w-sm space-y-4 rounded-3xl bg-slate-900 p-6 text-center">
        <p className="text-5xl" aria-hidden="true">
          🎉
        </p>
        <p className="text-xl font-bold">Goal reached!</p>
        <p className="text-slate-300">
          You saved enough for <strong>{name}</strong>.
        </p>
        <button type="button" onClick={onClose} className="w-full rounded-xl bg-emerald-400 py-3 font-semibold text-slate-950">
          Nice
        </button>
      </div>
    </div>
  );
}
