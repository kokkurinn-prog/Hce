import { notFound } from "next/navigation";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { prisma } from "@/lib/prisma";
import { getCheckoutSessionStatus } from "@/lib/payments";
import { sendCardPaymentConfirmedEmail } from "@/lib/email";
import { getSettings, SETTINGS_KEYS } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function PaymentCancelledPage({ params }: PageProps<"/greida/[token]/hafnad">) {
  const { token } = await params;

  let booking = await prisma.booking.findUnique({
    where: { cancelToken: token },
    include: { sitting: true },
  });
  if (!booking) notFound();

  // Teya sendir ekki vefkrók fyrir mistekna/hætta-við greiðslu, bara
  // staðfesta — svo staðan er sótt beint hér til að halda skránni réttri
  // fyrir stjórnendur (sjá kortagreiðslustöðu í stjórnborðinu).
  if (booking.cardPaymentStatus === "PENDING" && booking.cardPaymentRef) {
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
          console.error("[PaymentCancelledPage] villa við að senda greiðslutilkynningu:", err);
        }
      } else if (status.paymentStatus === "FAILED" || status.sessionStatus === "EXPIRED") {
        booking = await prisma.booking.update({
          where: { id: booking.id },
          data: { cardPaymentStatus: "FAILED" },
          include: { sitting: true },
        });
      }
    } catch (err) {
      console.error("[PaymentCancelledPage] villa við að sækja stöðu hjá Teya:", err);
    }
  }

  if (booking.isPaid) {
    return (
      <>
        <SiteHeader />
        <main className="flex-1">
          <div className="mx-auto max-w-xl px-6 py-16">
            <h1 className="font-display text-3xl text-ink">Greiðsla móttekin</h1>
            <div className="mt-6 rounded-2xl border border-line bg-white/60 p-6 text-sm text-muted">
              <p>Takk fyrir — greiðslan þín hefur verið staðfest.</p>
            </div>
          </div>
        </main>
        <SiteFooter />
      </>
    );
  }

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-xl px-6 py-16">
          <h1 className="font-display text-3xl text-ink">Greiðsla tókst ekki</h1>

          <div className="mt-6 rounded-2xl border border-line bg-white/60 p-6 text-sm text-muted">
            <p>
              Greiðslan var ekki kláruð — annað hvort hættir þú við eða eitthvað fór úrskeiðis hjá
              greiðslugáttinni. Bókunin þín er ennþá skráð og engin sæti hafa tapast.
            </p>
            <p className="mt-4">
              <Link href={`/greida/${token}`} className="text-gold-dark hover:underline">
                Reyna aftur
              </Link>{" "}
              eða notaðu millifærsluleiðbeiningarnar sem fylgdu í tölvupóstinum.
            </p>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
