"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";
import { getNavItemsForRole, type UserRole } from "@/components/layout/nav-items";

type SideNavProps = {
  role: UserRole;
  className?: string;
};

function SideNav({ role, className }: SideNavProps) {
  const pathname = usePathname();
  const items = getNavItemsForRole(role);

  return (
    <nav
      aria-label="メインナビゲーション"
      className={cn(
        "flex w-56 shrink-0 flex-col gap-1 border-r border-border bg-sidebar p-3 text-sidebar-foreground",
        className
      )}
    >
      {items.map((item) => {
        const isActive =
          pathname === item.href || pathname?.startsWith(`${item.href}/`);
        const Icon = item.icon;

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              isActive
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            )}
          >
            <Icon className="size-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export { SideNav };
