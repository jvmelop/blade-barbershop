type ExistingBooking = { date: Date; services: { slots: number }[] }

export function hasOverlap(start: Date, end: Date, bookings: ExistingBooking[]): boolean {
  return bookings.some((booking) => {
    const bookingEnd = booking.date.getTime() + booking.services.reduce((sum, service) => sum + service.slots, 0) * 15 * 60_000
    return booking.date.getTime() < end.getTime() && bookingEnd > start.getTime()
  })
}
