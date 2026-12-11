"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { inviteAdmin, type InviteAdminState } from "@/app/actions/admin-users";

const initialState: InviteAdminState = { status: "idle" };

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-full bg-ink px-6 py-2.5 text-sm font-medium text-cream hover:bg-gold-dark disabled:opacity-50"
    >
      {pending ? "Sendi boð..." : "Senda boð"}
    </button>
  );
}

export function InviteAdminForm() {
  const [state, formAction] = useActionState(inviteAdmin, initialState);

  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3">
      <div>
        <label htmlFor="invite-email" className="block text-xs text-muted">
          Netfang
        </label>
        <input
          id="invite-email"
          name="email"
          type="email"
          required
          placeholder="t.d. tolvudeild@mk.is"
          className="mt-1 w-64 rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-gold"
        />
      </div>
      <SubmitButton />
      {state.status === "error" && state.message && <p className="text-sm text-red-600">{state.message}</p>}
      {state.status === "success" && state.message && <p className="text-sm text-green-700">{state.message}</p>}
    </form>
  );
}
