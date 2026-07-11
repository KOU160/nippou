"use client";

import { useState } from "react";

import { AppShell } from "@/components/layout/app-shell";
import type { UserRole } from "@/components/layout/nav-items";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { DatePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

const ROLE_LABEL: Record<UserRole, string> = {
  sales_person: "営業担当者",
  manager: "上長",
  admin: "管理者",
};

const SAMPLE_REPORTS = [
  { date: "2026-07-10", status: "承認済み", visits: 3 },
  { date: "2026-07-09", status: "提出済み", visits: 2 },
  { date: "2026-07-08", status: "差戻し", visits: 1 },
];

export default function Home() {
  const [role, setRole] = useState<UserRole>("sales_person");
  const [date, setDate] = useState<Date>();

  return (
    <>
      <div className="flex items-center gap-2 border-b border-border bg-muted/30 px-4 py-2 text-sm">
        <span className="text-muted-foreground">プレビュー用ロール切替:</span>
        <Select value={role} onValueChange={(value) => setRole(value as UserRole)}>
          <SelectTrigger size="sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(ROLE_LABEL) as UserRole[]).map((r) => (
              <SelectItem key={r} value={r}>
                {ROLE_LABEL[r]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <AppShell role={role} userName={`テスト${ROLE_LABEL[role]}`}>
        <div className="flex flex-col gap-8">
          <section>
            <h1 className="mb-3 text-lg font-semibold">
              共通UIコンポーネント基盤
            </h1>
            <p className="text-sm text-muted-foreground">
              shadcn/ui を導入し、各画面実装で共通利用する基本コンポーネントとレイアウト部品を用意しました。
            </p>
          </section>

          <section className="flex flex-wrap items-center gap-2">
            <Button>Default</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="destructive">Destructive</Button>
          </section>

          <section className="grid max-w-md gap-3">
            <Input placeholder="顧客名で検索" />
            <Textarea placeholder="Problem / Plan を入力" />
            <DatePicker value={date} onChange={setDate} placeholder="訪問日を選択" />
          </section>

          <section className="flex flex-wrap gap-2">
            <Badge>下書き</Badge>
            <Badge variant="secondary">提出済み</Badge>
            <Badge variant="destructive">差戻し</Badge>
          </section>

          <section>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>日付</TableHead>
                  <TableHead>ステータス</TableHead>
                  <TableHead>訪問件数</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {SAMPLE_REPORTS.map((report) => (
                  <TableRow key={report.date}>
                    <TableCell>{report.date}</TableCell>
                    <TableCell>{report.status}</TableCell>
                    <TableCell>{report.visits}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </section>

          <section>
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline">差戻しダイアログを開く</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>日報を差戻しますか?</DialogTitle>
                  <DialogDescription>
                    理由コメントは任意です(100文字以内)。
                  </DialogDescription>
                </DialogHeader>
                <Textarea placeholder="差戻し理由(任意)" />
                <DialogFooter>
                  <Button variant="outline">キャンセル</Button>
                  <Button>差戻す</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </section>
        </div>
      </AppShell>
    </>
  );
}
