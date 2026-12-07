import Link from "next/link";

const icon = (d: string) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden>
    <path d={d} />
  </svg>
);

const ITEMS = [
  { href: "/", label: "Головна", tab: "home", icon: icon("M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z") },
  {
    href: "/practice",
    label: "Тренування",
    tab: "practice",
    icon: icon("M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"),
  },
  {
    href: "/exam",
    label: "Іспит",
    tab: "exam",
    icon: icon("M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"),
  },
  {
    href: "/stats",
    label: "Статистика",
    tab: "stats",
    icon: icon("M4 20V10M10 20V4M16 20v-7M22 20H2"),
  },
  {
    href: "/settings",
    label: "Профіль",
    tab: "profile",
    icon: icon("M20 21a8 8 0 0 0-16 0M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10z"),
  },
] as const;

export type NavTab = (typeof ITEMS)[number]["tab"];

export function BottomNav({ active }: { active: NavTab }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <ul className="mx-auto flex max-w-md">
        {ITEMS.map((it) => {
          const on = it.tab === active;
          return (
            <li key={it.href} className="flex-1">
              <Link
                href={it.href}
                aria-current={on ? "page" : undefined}
                className={`flex h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                  on ? "text-blue-700" : "text-slate-500 active:text-slate-800"
                }`}
              >
                {it.icon}
                {it.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
