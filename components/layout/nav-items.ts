import type { LucideIcon } from "lucide-react";
import {
  Building2,
  ClipboardList,
  FileText,
  UserRoundCog,
  Users,
} from "lucide-react";

/**
 * docs/requirements.md 3章のロール定義に対応。
 * 上長(manager)は営業マスタ上のレコードであり、営業担当者としての日報も持ちうるため、
 * "sales_person" 向けメニューも常に見える対象となる。
 */
export type UserRole = "sales_person" | "manager" | "admin";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  /** この項目を表示するロール。省略時は全ロールに表示。 */
  roles?: UserRole[];
};

export const NAV_ITEMS: NavItem[] = [
  {
    label: "日報一覧",
    href: "/reports",
    icon: FileText,
  },
  {
    label: "部下日報一覧",
    href: "/reports/team",
    icon: ClipboardList,
    roles: ["manager"],
  },
  {
    label: "休職・休暇管理",
    href: "/absences",
    icon: Users,
    roles: ["manager", "admin"],
  },
  {
    label: "顧客マスタ",
    href: "/customers",
    icon: Building2,
    roles: ["admin"],
  },
  {
    label: "営業マスタ",
    href: "/sales-persons",
    icon: UserRoundCog,
    roles: ["admin"],
  },
];

export function getNavItemsForRole(role: UserRole): NavItem[] {
  return NAV_ITEMS.filter((item) => !item.roles || item.roles.includes(role));
}
