import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { bookingReferenceCode, formatDateShort, mealTypeLabel } from "@/lib/format";

export const dynamic = "force-dynamic";

function csvEscape(value: string) {
  // Forðumst "formula injection": ef gildi byrjar á =, +, -, @ (eða tab/CR)
  // getur Excel/Sheets túlkað það sem formúlu þegar skráin er opnuð. Forskeytum
  // með ' svo innihaldið sé alltaf lesið sem hreinn texti.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  if (/[",\n;]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export async function GET(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sittingId = request.nextUrl.searchParams.get("sittingId");
  const sittingIdsParam = request.nextUrl.searchParams.get("sittingIds");
  const sittingIds = sittingIdsParam ? sittingIdsParam.split(",").filter(Boolean) : null;

  const bookings = await prisma.booking.findMany({
    where: sittingIds ? { sittingId: { in: sittingIds } } : sittingId ? { sittingId } : undefined,
    include: { sitting: true },
    orderBy: [{ sitting: { date: "asc" } }, { createdAt: "asc" }],
  });

  const header = [
    "Æfing",
    "Dagsetning",
    "Máltíð",
    "Nafn",
    "Netfang",
    "Sími",
    "Fjöldi",
    "Staða",
    "Greitt",
    "Tilvísun",
    "Athugasemd",
    "Bókað",
  ];

  const rows = bookings.map((b) =>
    [
      b.sitting.title,
      formatDateShort(b.sitting.date),
      mealTypeLabel(b.sitting.mealType),
      b.name,
      b.email,
      b.phone,
      String(b.partySize),
      b.status === "CONFIRMED" ? "Staðfest" : "Afbókað",
      b.isPaid ? "Já" : "Nei",
      bookingReferenceCode(b.sitting, b),
      b.notes ?? "",
      b.createdAt.toISOString(),
    ]
      .map(csvEscape)
      .join(",")
  );

  const csv = [header.join(","), ...rows].join("\n");
  const filename = sittingIds ? "bokanir-skjalasafn.csv" : sittingId ? `bokanir-${sittingId}.csv` : "bokanir-allar.csv";

  return new NextResponse(`﻿${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
