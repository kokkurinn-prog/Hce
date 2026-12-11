import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatDateLong, mealTypeLabel } from "@/lib/format";
import { getBookedSeats } from "@/lib/sittings";
import { DeleteSittingButton, UnarchiveSittingButton } from "../../sitting-actions";

export const dynamic = "force-dynamic";

export default async function SittingsArchivePage() {
  const sittings = await prisma.sitting.findMany({
    where: { archivedAt: { not: null } },
    orderBy: { date: "desc" },
  });

  const rows = await Promise.all(
    sittings.map(async (sitting) => ({ sitting, booked: await getBookedSeats(sitting.id) }))
  );

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl text-ink">Skjalasafn</h1>
          <p className="mt-1 text-sm text-muted">
            Eldri æfingar sem hafa verið teknar úr virka listanum. Gögnin eru áfram varðveitt hér — sækja má
            CSV fyrir hverja þeirra hvenær sem er.
          </p>
        </div>
        <Link href="/admin" className="text-sm text-muted hover:text-ink">
          ← Til æfinga
        </Link>
      </div>

      {rows.length === 0 ? (
        <p className="mt-10 text-muted">Skjalasafnið er tómt.</p>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-line text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-5 py-3 font-medium">Æfing</th>
                <th className="px-5 py-3 font-medium">Dagsetning</th>
                <th className="px-5 py-3 font-medium">Máltíð</th>
                <th className="px-5 py-3 font-medium">Bókanir</th>
                <th className="px-5 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map(({ sitting, booked }) => (
                <tr key={sitting.id}>
                  <td className="px-5 py-4 font-medium text-ink">{sitting.title}</td>
                  <td className="px-5 py-4 text-muted">{formatDateLong(sitting.date)}</td>
                  <td className="px-5 py-4 text-muted">{mealTypeLabel(sitting.mealType)}</td>
                  <td className="px-5 py-4 text-muted">{booked}</td>
                  <td className="px-5 py-4 text-right text-xs">
                    <div className="flex items-center justify-end gap-3">
                      <a
                        href={`/api/admin/bookings/export?sittingId=${sitting.id}`}
                        className="text-gold-dark hover:underline"
                      >
                        Sækja CSV
                      </a>
                      <UnarchiveSittingButton sittingId={sitting.id} />
                      <DeleteSittingButton sittingId={sitting.id} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
