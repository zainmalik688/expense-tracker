// Accessible progress bar. A native <progress> needs no inline style, so it is
// safe under the strict CSP (style-src 'self').
export default function ProgressBar({ value, max, label }) {
  return (
    <progress
      value={value}
      max={max}
      aria-label={label}
      className="h-3 w-full overflow-hidden rounded-full [&::-moz-progress-bar]:bg-emerald-400 [&::-webkit-progress-bar]:bg-slate-800 [&::-webkit-progress-value]:bg-emerald-400"
    />
  );
}
