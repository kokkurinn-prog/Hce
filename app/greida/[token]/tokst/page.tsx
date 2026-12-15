import { notFound } from "next/navigation";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { prisma } from "@/lib/prisma";
import { getCheckoutSessionStatus } from "@/lib/payments";
import { sendCardPaymentConfirmedEmail } from "@/lib/email";
import { getSettings, SETTINGS_KEYS } from "@/lib/settings";

export const dynamic = "force-dynamic";

// Gestur lendir hér þegar hann kemur til baka frá greiðslusíðu Teya eftir
// að hafa (líklega) lokið greiðslu. Vefkrókurinn (/api/payments/teya/webhook)
// er aðalleiðin til að fá staðfestingu, en hann getur borist aðeins seinna
// en síðuhleðslan sjálf — þess vegna er staðan einnig sótt beint hjá Teya
// hér sem öryggisnet, svo gesturinn þurfi ekki að bíða eða endurhlaða.
export default async function PaymentSuccessPage({ params }: PageProps<"/greida/[token]/tokst">) {
  const { token } = await params;

  let booking = await prisma.booking.findUnique({
    where: { cancelToken: token },
    include: { sitting: true },
  });
  if (!booking) notFound();

  if (!booking.isPaid && booking.cardPaymentRef) {
    try {
      const status = await getCheckoutSessionStatus(booking.cardPaymentRef);
      if (status.paymentStatus === "SUCCESS") {
        booking = await prisma.booking.update({
          where: { id: booking.id },
          data: { cardPaymentStatus: "PAID", isPaid: true },
          include: { sitting: true },
        });
        try {
          const settings = await getSettings();
          const organizerEmail = settings[SETTINGS_KEYS.organizerEmail];
          if (organizerEmail) {
            await sendCardPaymentConfirmedEmail(booking.sitting, booking, organizerEmail);
          }
        } catch (err) {
          console.error("[PaymentSuccessPage] villa við að senda greiðslutilkynningu:", err);
        }
      } else if (status.paymentStatus === "FAILED" || status.sessionStatus === "EXPIRED") {
        booking = await prisma.booking.update({
          where: { id: booking.id },
          data: { cardPaymentStatus: "FAILED" },
          include: { sitting: true },
        });
      }
    } catch (err) {
      console.error("[PaymentSuccessPage] villa við að sækja stöðu hjá Teya:", err);
    }
  }

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-xl px-6 py-16">
          <h1 className="font-display text-3xl text-ink">
            {booking.isPaid ? "Greiðsla móttekin" : "Greiðsla í vinnslu"}
          </h1>

          <div className="mt-6 rounded-2xl border border-line bg-white/60 p-6 text-sm text-muted">
            {booking.isPaid ? (
              <p>Takk fyrir — greiðslan þín hefur verið staðfest.</p>
            ) : booking.cardPaymentStatus === "FAILED" ? (
              <p>
                Greiðslan tókst því miður ekki.{" "}
                <Link href={`/greida/${token}`} className="text-gold-dark hover:underline">
                  Smelltu hér til að reyna aftur
                </Link>
                .
              </p>
            ) : (
              <p>
                Við erum að bíða eftir staðfestingu frá greiðslugáttinni. Þetta tekur yfirleitt aðeins
                nokkrar sekúndur — <Link href={`/greida/${token}/tokst`} className="text-gold-dark hover:underline">
                  smelltu hér til að athuga stöðuna aftur
                </Link>.
              </p>
            )}
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
