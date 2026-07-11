import type { ReactNode } from "react";

import { Header } from "@/components/layout/header";
import { SideNav } from "@/components/layout/side-nav";
import type { UserRole } from "@/components/layout/nav-items";

type AppShellProps = {
  role: UserRole;
  userName: string;
  children: ReactNode;
};

/**
 * SC-02〜SC-12 等、ログイン後の画面で共通利用するレイアウト土台。
 * role は本来セッション情報から取得する想定(認証未実装のため呼び出し側から受け取る)。
 */
function AppShell({ role, userName, children }: AppShellProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header userName={userName} />
      <div className="flex flex-1">
        <SideNav role={role} />
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}

export { AppShell };
