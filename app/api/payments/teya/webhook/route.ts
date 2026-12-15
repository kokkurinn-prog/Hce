import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyWebhookSignature } from "@/lib/payments";
import { sendCardPaymentConfirmedEmail } from "@/lib/email";
import { getSettings, SETTINGS_KEYS } from "@/lib/settings";

export const dynamic = "force-dynamic";

/**
 * Móttökuslóð fyrir tilkynningu frá Teya um að greiðsla hafi tekist
 * ("payment.succeeded.v1"). Undirskriftin er staðfest með dreifilykli
 * Teya (sjá TEYA_WEBHOOK_PUBLIC_KEY) áður en nokkuð er lesið úr innihaldinu.
 */
export async function POST(request: NextRequest) {
  const signature = request.headers.get("x-teya-signature");
  const rawBody = await request.text();

  if (!verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const payload = JSON.parse(rawBody) as {
    event?: string;
    data?: { session_id?: string; status?: string };
  };

  const sessionId = payload.data?.session_id;
  const status = payload.data?.status;

  if (!sessionId) {
    return NextResponse.json({ error: "Vantar session_id" }, { status: 400 });
  }

  const booking = await prisma.booking.findFirst({
    where: { cardPaymentRef: sessionId },
    include: { sitting: true },
  });
  if (!booking) {
    return NextResponse.json({ error: "Fann enga bókun með þessa tilvísun" }, { status: 404 });
  }

  if (status === "SUCCESS") {
    await prisma.booking.update({
      where: { id: booking.id },
      data: { cardPaymentStatus: "PAID", isPaid: true },
    });

    try {
      const settings = await getSettings();
      const organizerEmail = settings[SETTINGS_KEYS.organizerEmail];
      if (organizerEmail) {
        await sendCardPaymentConfirmedEmail(booking.sitting, booking, organizerEmail);
      }
    } catch (err) {
      // Bókunin er þegar merkt greidd — tilkynningapóstur til fjármáladeildar
      // má ekki fella sjálfa vefkróks-staðfestinguna þó hann klikki.
      console.error("[webhook] villa við að senda greiðslutilkynningu:", err);
    }
  } else if (status === "FAILED") {
    await prisma.booking.update({
      where: { id: booking.id },
      data: { cardPaymentStatus: "FAILED" },
    });
  }

  return NextResponse.json({ ok: true });
}
