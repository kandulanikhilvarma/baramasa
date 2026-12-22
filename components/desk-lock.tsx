"use client";

import { useActionState } from "react";
import { openDesk } from "@/app/desk-actions";

export function DeskLock() {
  const [state, action, busy] = useActionState(openDesk, null);
  return (
    <form action={action} className="max-w-sm">
      <label className="label" htmlFor="code">Desk code</label>
      <div className="flex gap-2"><input id="code" name="code" type="password" required autoComplete="current-password" className="field" aria-invalid={Boolean(state?.error)} /><button className="btn btn-dark" disabled={busy}>Unlock</button></div>
      <p role="alert" className="mt-2 font-semibold text-chilli">{state?.error}</p>
    </form>
  );
}
