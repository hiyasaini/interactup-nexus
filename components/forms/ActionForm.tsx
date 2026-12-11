"use client";

import { useActionState } from "react";
import type { FormState } from "@/lib/actions/member";

/** Small wrapper for server-action forms with an inline, accessible status message. */
export function ActionForm({
  action, children, submit, className = "", variant = "primary",
}: {
  action: (s: FormState, fd: FormData) => Promise<FormState>;
  children?: React.ReactNode;
  submit: string;
  className?: string;
  variant?: "primary" | "ghost" | "cyan";
}) {
  const [state, run, pending] = useActionState(action, null);
  return (
    <form action={run} className={className}>
      {children}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button className={`btn ${variant === "ghost" ? "btn-ghost" : variant === "cyan" ? "btn-cyan" : "btn-primary"} !py-2 !text-sm`} disabled={pending}>{pending ? "Working…" : submit}</button>
        {state && <span role={state.ok ? "status" : "alert"} className={`text-sm ${state.ok ? "text-cyan" : "text-[#ff9b8a]"}`}>{state.message}</span>}
      </div>
    </form>
  );
}
