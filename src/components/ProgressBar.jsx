// Accessible progress bar. A native <progress> needs no inline style, so it is
// safe under the strict CSP (style-src 'self').
export default function ProgressBar({ value, max, label }) {
  return (
    <progress
      value={value}
      max={max}
      aria-label={label}
      className="h-2 w-full overflow-hidden rounded-full bg-track [&::-moz-progress-bar]:bg-forest [&::-webkit-progress-bar]:bg-track [&::-webkit-progress-value]:bg-forest"
    />
  );
}
