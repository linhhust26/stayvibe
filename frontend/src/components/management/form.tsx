"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import type { ManagementResult } from "@/app/management-actions";

const empty: ManagementResult = { message: "" };

export function OperationForm({ action, label, confirmText, children, className = "grid gap-3" }: {
  action: (state: ManagementResult, data: FormData) => Promise<ManagementResult>;
  label: string; confirmText?: string; children?: React.ReactNode; className?: string;
}) {
  const [state, submit, pending] = useActionState(action, empty);
  return <form action={submit} className={className} onSubmit={(event) => {
    if (confirmText && !window.confirm(confirmText)) event.preventDefault();
  }}>
    {children}
    <Button type="submit" size="sm" disabled={pending} className="justify-self-start">{pending ? "Đang lưu…" : label}</Button>
    {state.message && <div className={state.ok ? "text-sm text-emerald-700" : "text-sm text-rose-700"} role={state.ok ? "status" : "alert"}>
      <p>{state.message}</p>
      {Object.entries(state.errors ?? {}).map(([name, error]) => <p key={name}>{name}: {error}</p>)}
    </div>}
  </form>;
}
