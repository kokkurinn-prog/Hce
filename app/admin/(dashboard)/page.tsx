import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { availableSeats, getBookedSeats } from "@/lib/sittings";
import { SittingsTable } from "./sittings-table";

export const dynamic = "force-dynamic";

export default async function AdminSittingsPage() {
  const sittings = await prisma.sitting.findMany({ where: { archivedAt: null }, orderBy: { date: "desc" } });
  const archivedCount = await prisma.sitting.count({ where: { archivedAt: { not: null } } });

  const rows = await Promise.all(
    sittings.map(async (sitting) => {
      const booked = await getBookedSeats(sitting.id);
      return { sitting, booked, available: availableSeats(sitting.maxSeats, booked) };
    })
  );

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl text-ink">Æfingar</h1>
        <div className="flex items-center gap-3">
          <Link href="/admin/aefingar/skjalasafn" className="text-sm text-muted hover:text-ink">
            Skjalasafn{archivedCount > 0 ? ` (${archivedCount})` : ""}
          </Link>
          <Link
            href="/admin/aefingar/ny"
            className="rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-cream hover:bg-gold-dark"
          >
            + Ný æfing
          </Link>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="mt-10 text-muted">Engin virk æfing — eldri æfingar gætu verið í skjalasafninu.</p>
      ) : (
        <SittingsTable rows={rows} />
      )}
    </div>
  );
}
