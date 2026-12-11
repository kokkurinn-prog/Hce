"use client";

import { useTransition } from "react";
import { removeAdmin } from "@/app/actions/admin-users";

export function RemoveAdminButton({ adminId }: { adminId: string }) {
  const [isPending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() => {
        if (confirm("Fjarlægja þennan aðgang að stjórnborði?")) {
          startTransition(() => removeAdmin(adminId));
        }
      }}
      className="text-red-700 hover:underline disabled:opacity-50"
    >
      Fjarlægja
    </button>
  );
}
