import { format } from "date-fns";
import { is } from "date-fns/locale";

export function formatKronur(amount: number) {
  return new Intl.NumberFormat("is-IS", {
    style: "currency",
    currency: "ISK",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateLong(date: Date) {
  return format(date, "EEEE d. MMMM yyyy", { locale: is });
}

export function formatDateShort(date: Date) {
  return format(date, "d. MMM yyyy", { locale: is });
}

export function formatTime(date: Date) {
  return format(date, "HH:mm", { locale: is });
}

export function mealTypeLabel(mealType: "LUNCH" | "DINNER") {
  return mealType === "LUNCH" ? "Hádegisverður" : "Kvöldverður";
}

/**
 * Einkvæmt, mannlesanlegt tilvísunarnúmer fyrir eina bókun — til að
 * fjármáladeild sjái í bankayfirliti/greiðslugátt nákvæmlega hvaða bókun
 * tiltekin greiðsla tilheyrir, ekki bara hvaða æfing.
 */
export function bookingReferenceCode(sitting: { paymentReference?: string | null }, booking: { id: string }) {
  const prefix = sitting.paymentReference?.trim() || "MK";
  const suffix = booking.id.slice(-6).toUpperCase();
  return `${prefix}-${suffix}`;
}

export function cardPaymentStatusLabel(status: "NONE" | "PENDING" | "PAID" | "FAILED") {
  switch (status) {
    case "PENDING":
      return "kort: beðið";
    case "PAID":
      return "kort: greitt";
    case "FAILED":
      return "kort: mistókst";
    default:
      return null;
  }
}
