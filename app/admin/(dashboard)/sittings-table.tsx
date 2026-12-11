"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { formatDateLong, formatKronur, mealTypeLabel } from "@/lib/format";
import { archiveSittings } from "@/app/actions/admin-sittings";
import { ToggleStatusButton, DeleteSittingButton } from "./sitting-actions";
import type { Sitting } from "@/lib/generated/prisma/client";

type Row = { sitting: Sitting; booked: number; available: number };

export function SittingsTable({ rows }: { rows: Row[] }) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [isPending, startTransition] = useTransition();

  const allSelected = rows.length > 0 && selected.size === rows.length;

  function toggleAll() {
    setSelected(allSelected ? new Set() : new Set(rows.map((r) => r.sitting.id)));
  }

  function toggleOne(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const selectedIds = useMemo(() => Array.from(selected), [selected]);

  function archiveSelected() {
    if (
      confirm(
        `Setja ${selectedIds.length} æfingu/æfingar í skjalasafn? Þær hverfa úr þessum lista en gögnin varðveitast og þú færð skjal með öllum bókunum úr þeim.`
      )
    ) {
      startTransition(() => archiveSittings(selectedIds));
    }
  }

  return (
    <div className="mt-8">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted">{selected.size > 0 ? `${selected.size} valin(ar)` : "Velja æfingar til að setja í skjalasafn"}</p>
        <button
          type="button"
          disabled={selected.size === 0 || isPending}
          onClick={archiveSelected}
          className="rounded-full border border-line px-5 py-2.5 text-sm font-medium text-ink hover:border-gold disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isPending ? "Vinnur..." : "Setja valdar í skjalasafn og sækja skjal"}
        </button>
      </div>

      <div className="mt-4 overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-line text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-5 py-3 font-medium">
                <input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label="Velja allar" />
              </th>
              <th className="px-5 py-3 font-medium">Æfing</th>
              <th className="px-5 py-3 font-medium">Dagsetning</th>
              <th className="px-5 py-3 font-medium">Máltíð</th>
              <th className="px-5 py-3 font-medium">Verð</th>
              <th className="px-5 py-3 font-medium">Sæti</th>
              <th className="px-5 py-3 font-medium">Staða</th>
              <th className="px-5 py-3 font-medium"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map(({ sitting, booked, available }) => (
              <tr key={sitting.id} className="hover:bg-cream-muted/60">
                <td className="px-5 py-4">
                  <input
                    type="checkbox"
                    checked={selected.has(sitting.id)}
                    onChange={() => toggleOne(sitting.id)}
                    aria-label={`Velja ${sitting.title}`}
                  />
                </td>
                <td className="px-5 py-4">
                  <Link href={`/admin/aefingar/${sitting.id}`} className="font-medium text-ink hover:underline">
                    {sitting.title}
                  </Link>
                </td>
                <td className="px-5 py-4 text-muted">{formatDateLong(sitting.date)}</td>
                <td className="px-5 py-4 text-muted">{mealTypeLabel(sitting.mealType)}</td>
                <td className="px-5 py-4 text-muted">{formatKronur(sitting.pricePerSeat)}</td>
                <td className="px-5 py-4 text-muted">
                  {booked} / {sitting.maxSeats}
                  <span className="ml-1 text-xs">({available} laus)</span>
                </td>
                <td className="px-5 py-4">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                      sitting.status === "OPEN" ? "bg-green-100 text-green-800" : "bg-zinc-100 text-zinc-600"
                    }`}
                  >
                    {sitting.status === "OPEN" ? "Opið" : "Lokað"}
                  </span>
                </td>
                <td className="px-5 py-4 text-right">
                  <div className="flex items-center justify-end gap-3 text-xs">
                    <ToggleStatusButton sittingId={sitting.id} status={sitting.status} />
                    <DeleteSittingButton sittingId={sitting.id} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
