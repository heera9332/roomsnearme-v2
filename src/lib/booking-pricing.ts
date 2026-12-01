/**
 * Shared rental stay pricing utilities used by Cart, Checkout, and Payload Ecommerce hooks.
 */
export function getBookingDays(
  checkIn?: string | Date | null,
  checkOut?: string | Date | null,
): number {
  if (!checkIn || !checkOut) return 1
  const d1 = new Date(checkIn)
  const d2 = new Date(checkOut)
  if (Number.isNaN(d1.getTime()) || Number.isNaN(d2.getTime())) return 1
  const diff = Math.ceil((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24))
  return diff > 0 ? diff : 1
}

export function getPerDayPrice(monthlyPrice: number): number {
  return Math.round((Number(monthlyPrice) || 0) / 30)
}

export function calculateRoomLineTotal({
  monthlyPrice,
  quantity = 1,
  checkInDate,
  checkOutDate,
}: {
  monthlyPrice: number
  quantity?: number
  checkInDate?: string | Date | null
  checkOutDate?: string | Date | null
}): number {
  const days = getBookingDays(checkInDate, checkOutDate)
  return getPerDayPrice(monthlyPrice) * days * Math.max(1, Number(quantity) || 1)
}
