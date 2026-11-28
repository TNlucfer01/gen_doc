"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const SETTINGS_TABS = [
  { label: "Company & branding", href: "/settings" },
  { label: "Custom fields", href: "/settings/fields" },
  { label: "Checklist template", href: "/settings/checklist" },
  { label: "Timeline template", href: "/settings/timeline" },
];

export default function SettingsLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Settings</h1>
        <p className="mt-1 text-sm text-zinc-600">
          Configure company branding, placeholder fields, and onboarding defaults.
        </p>
      </div>
      <nav
        aria-label="Settings sections"
        className="flex flex-wrap gap-2 border-b border-border pb-3"
      >
        {SETTINGS_TABS.map((tab) => {
          const active = pathname === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                active
                  ? "bg-zinc-900 text-white"
                  : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900",
              )}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>
      {children}
    </div>
  );
}
