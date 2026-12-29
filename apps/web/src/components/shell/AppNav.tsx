"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/icons/Icon";

// Only routes that exist (no phantom links). The navigation named "Primary" holds exactly these seven (T-01).
export const NAV: { href: string; label: string; icon: IconName; exact?: boolean }[] = [
  { href: "/app", label: "Overview", icon: "overview", exact: true },
  { href: "/app/traces", label: "Traces", icon: "traces" },
  { href: "/app/services", label: "Services", icon: "services" },
  { href: "/app/map", label: "Map", icon: "map" },
  { href: "/app/analytics", label: "Analytics", icon: "analytics" },
  { href: "/app/onboarding", label: "Onboarding", icon: "onboarding" },
  { href: "/app/settings", label: "Settings", icon: "settings" },
];

export const isCurrent = (path: string, item: (typeof NAV)[number]) => (item.exact ? path === item.href : path === item.href || path.startsWith(`${item.href}/`));

export function AppNav({ collapsed = false, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const path = usePathname();
  return (
    <ul className="m-0 flex list-none flex-col gap-1 p-0">
      {NAV.map((item) => {
        const current = isCurrent(path, item);
        return (
          <li key={item.href} className="group relative">
            <Link href={item.href} aria-current={current ? "page" : undefined} onClick={onNavigate}
              className={`flex min-h-10 items-center gap-3 rounded-control px-3 py-2 no-underline ${collapsed ? "justify-center px-0" : ""} ${current ? "bg-wash font-semibold text-ink shadow-[inset_3px_0_0_var(--tf-ink)]" : "text-ink-2 hover:bg-bench"}`}>
              <Icon name={item.icon} size={20} />
              <span className={collapsed ? "sr-only" : ""}>{item.label}</span>
            </Link>
            {collapsed && (
              <span aria-hidden="true" className="pointer-events-none absolute left-full top-1/2 z-[var(--tf-z-popover)] ml-2 hidden -translate-y-1/2 whitespace-nowrap rounded-control border border-rule bg-paper px-2 py-1 text-sm shadow-[var(--tf-shadow-overlay)] group-focus-within:block group-hover:block">{item.label}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
