// Big-button PIN pad used by Setup and Lock.
import { useEffect, useState } from "react";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"];

export default function PinPad({ length = 6, onComplete, disabled = false }) {
  const [pin, setPin] = useState("");

  // Each tap builds on the latest value, so fast taps are never lost.
  function press(key) {
    if (disabled) return;
    setPin((p) => (key === "⌫" ? p.slice(0, -1) : (p + key).slice(0, length)));
  }

  useEffect(() => {
    if (pin.length === length) {
      setPin("");
      onComplete(pin);
    }
  }, [pin, length, onComplete]);

  return (
    <div className="mx-auto w-full max-w-xs">
      <div className="mb-6 flex justify-center gap-3" aria-label={`${pin.length} of ${length} digits entered`}>
        {Array.from({ length }, (_, i) => (
          <span
            key={i}
            className={`h-4 w-4 rounded-full ${i < pin.length ? "bg-terra" : "border-2 border-muted/50"}`}
          />
        ))}
      </div>
      <div className="grid grid-cols-3 gap-3">
        {KEYS.map((key, i) =>
          key === "" ? (
            <span key={i} />
          ) : (
            <button
              key={i}
              type="button"
              disabled={disabled}
              onClick={() => press(key)}
              aria-label={key === "⌫" ? "Delete last digit" : key}
              className={`h-16 rounded-[20px] text-2xl font-bold active:bg-pill disabled:opacity-40 ${key === "⌫" ? "" : "bg-cream"}`}
            >
              {key}
            </button>
          ),
        )}
      </div>
    </div>
  );
}
