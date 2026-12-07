// Banner on Today when there is no backup from the last 7 days.
const WEEK_MS = 7 * 86_400_000;

export default function BackupReminder({ lastBackupAt, now, onOpen }) {
  if (lastBackupAt !== undefined && now - lastBackupAt < WEEK_MS) return null;
  return (
    <button
      type="button"
      onClick={onOpen}
      className="w-full rounded-2xl bg-amber-400/15 p-4 text-left text-amber-200"
    >
      <p className="font-semibold">{lastBackupAt === undefined ? "No backup yet" : "Last backup is over a week old"}</p>
      <p className="text-sm">Your data lives only on this phone. Tap to save a backup file.</p>
    </button>
  );
}
