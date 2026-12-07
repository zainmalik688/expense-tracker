// Shown once when a goal is reached. Closing it records that it was shown.
import { IconTile } from "./icons.jsx";
import { button } from "./ui.js";

export default function Celebration({ name, onClose }) {
  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-ink/70 p-6" role="dialog" aria-modal="true">
      <div className="flex w-full max-w-sm flex-col items-center space-y-4 rounded-[26px] bg-cream p-6 text-center">
        <IconTile name="check" tone="bg-forest text-cream" />
        <p className="text-xl font-extrabold">Goal reached!</p>
        <p className="text-muted">
          You saved enough for <strong className="text-ink">{name}</strong>.
        </p>
        <button type="button" onClick={onClose} className={button}>
          Nice
        </button>
      </div>
    </div>
  );
}
