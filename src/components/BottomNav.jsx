// Bottom navigation, reachable with one thumb. Android style: the open tab's icon sits in a pill.
import { Icon } from "./icons.jsx";

export const TABS = ["Today", "History", "Goals", "Chat", "Settings"];

export default function BottomNav({ tab, onChange }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 rounded-t-3xl bg-cream pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto flex max-w-md px-2 pt-2 pb-3">
        {TABS.map((name) => {
          const open = tab === name;
          return (
            <li key={name} className="flex-1">
              <button
                type="button"
                onClick={() => onChange(name)}
                aria-current={open ? "page" : undefined}
                className={`flex w-full flex-col items-center gap-1 text-xs ${open ? "font-extrabold text-ink" : "font-semibold text-muted"}`}
              >
                <span className={`flex h-8 w-14 items-center justify-center rounded-full ${open ? "bg-pill" : ""}`}>
                  <Icon name={name.toLowerCase()} />
                </span>
                {name}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
