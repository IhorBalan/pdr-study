/** Смужка прогресу: зелене — вивчено, червоне — помилки (бачили, але остання відповідь неправильна) */
export function ProgressBar({ learned, seen, total, className = "h-2" }: { learned: number; seen: number; total: number; className?: string }) {
  const w = (n: number) => `${total ? (n / total) * 100 : 0}%`;
  return (
    <div className={`flex overflow-hidden rounded-full bg-slate-200 ${className}`}>
      <div className="bg-green-600" style={{ width: w(learned) }} />
      <div className="bg-red-400" style={{ width: w(seen - learned) }} />
    </div>
  );
}
