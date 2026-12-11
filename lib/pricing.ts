const TABLE_SIZE = 6;
const TABLE_DISCOUNT_RATE = 0.1;

export type PriceBreakdown = {
  subtotal: number;
  discount: number;
  total: number;
  fullTables: number;
};

/**
 * 10% afsláttur fyrir hvert heilt borð (6 manns) í bókuninni — stök sæti
 * sem mynda ekki heilt borð eru á fullu verði. T.d. 7 manns = 1 borð með
 * afslætti + 1 sæti á fullu verði.
 */
export function calculateBookingPrice(pricePerSeat: number, partySize: number): PriceBreakdown {
  const fullTables = Math.floor(partySize / TABLE_SIZE);
  const discountedSeats = fullTables * TABLE_SIZE;
  const subtotal = pricePerSeat * partySize;
  const discount = Math.round(pricePerSeat * discountedSeats * TABLE_DISCOUNT_RATE);
  return { subtotal, discount, total: subtotal - discount, fullTables };
}

export function tableDiscountLabel(fullTables: number) {
  const tableWord = fullTables === 1 ? "borði" : "borðum";
  return `Borðaafsláttur (10% af ${fullTables} ${tableWord})`;
}
