// Bottom navigation, reachable with one thumb.
export const TABS = ["Today", "History", "Goals", "Chat", "Settings"];

export default function BottomNav({ tab, onChange }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 border-t border-slate-800 bg-slate-950/95 pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto flex max-w-md">
        {TABS.map((name) => (
          <li key={name} className="flex-1">
            <button
              type="button"
              onClick={() => onChange(name)}
              aria-current={tab === name ? "page" : undefined}
              className={`w-full py-4 text-sm ${tab === name ? "font-semibold text-emerald-300" : "text-slate-400"}`}
            >
              {name}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
