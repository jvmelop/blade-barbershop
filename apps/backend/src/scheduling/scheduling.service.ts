import { BadRequestException, ConflictException, Injectable } from '@nestjs/common'
import { Schedule, SchedulingRepository } from '@barbers-blade/core'
import { Prisma } from '@prisma/client'
import { PrismaService } from 'src/db/prisma.service'
import { hasOverlap } from './overlap'

const safeUser = { 
  id: true, 
  name: true, 
  email: true, 
  phone: true, 
  isBarber: true 
} as const

const scheduleDetails = {
  services: true,
  professional: true, 
  user: { select: safeUser } 
} as const

const SLOT_DURATION_MS = 15 * 60_000

type BookingRequest = { professionalId: number; serviceIds: number[]; date: Date; userId: number | undefined }

@Injectable()
export class SchedulingService implements SchedulingRepository {
  constructor(private readonly prismaService: PrismaService) {}

  // Check availability and create the booking in the same transaction.
  async create(scheduling: Schedule): Promise<void> {
    const booking = this.parseBooking(scheduling)

    await this.prismaService.$transaction(async (tx) => {
      // Keep the availability check and insert serialized across API instances.
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(142047, ${booking.professionalId}::integer)::text`
      const end = await this.getBookingEnd(tx, booking)
      await this.ensureAvailable(tx, booking.professionalId, booking.date, end)
      await this.saveBooking(tx, booking)
    })
  }

  // Validate and prepare the data needed to create a booking.
  private parseBooking(scheduling: Schedule): BookingRequest {
    const professionalId = scheduling?.professional?.id
    const serviceIds = Array.isArray(scheduling?.services) ? scheduling.services.map((service) => service?.id) : []
    const date = new Date(scheduling?.date)
    const invalidProfessional = !Number.isInteger(professionalId) || professionalId < 1
    const invalidServices = !serviceIds.length || serviceIds.some((id) => !Number.isInteger(id) || id < 1)
    const duplicateServices = new Set(serviceIds).size !== serviceIds.length
    const invalidDate = !scheduling?.date || Number.isNaN(date.getTime())

    if (invalidProfessional || invalidServices || duplicateServices || invalidDate) {
      throw new BadRequestException('Invalid scheduling data')
    }

    return { professionalId, serviceIds, date, userId: scheduling.user.id }
  }

  // Calculate the end time using service durations from the database.
  private async getBookingEnd(tx: Prisma.TransactionClient, booking: BookingRequest): Promise<Date> {
    const professional = await tx.professional.findUnique({ where: { id: booking.professionalId } })
    const services = await tx.service.findMany({ where: { id: { in: booking.serviceIds } } })

    if (!professional || services.length !== booking.serviceIds.length || services.some((service) => service.slots <= 0)) {
      throw new BadRequestException('Invalid professional or services')
    }

    const totalSlots = services.reduce((sum, service) => sum + service.slots, 0)
    return new Date(booking.date.getTime() + totalSlots * SLOT_DURATION_MS)
  }

  // Reject the requested time if it overlaps another booking.
  private async ensureAvailable(tx: Prisma.TransactionClient, professionalId: number, start: Date, end: Date): Promise<void> {
    const existing = await tx.schedule.findMany({
      where: { professionalId, date: { lt: end } },
      include: { services: true },
    })
    if (hasOverlap(start, end, existing)) {
      throw new ConflictException('This time is no longer available')
    }
  }

  // Save the booking and its user, professional, and service relations.
  private async saveBooking(tx: Prisma.TransactionClient, booking: BookingRequest): Promise<void> {
    await tx.schedule.create({
      data: {
        date: booking.date,
        user: { connect: { id: booking.userId } },
        professional: { connect: { id: booking.professionalId } },
        services: { connect: booking.serviceIds.map((id) => ({ id })) },
      },
    })
  }

  async searchByEmail(email: string): Promise<Schedule[]> {
    return this.prismaService.schedule.findMany({
      where: {
        user: {
          email,
        },
        date: {
          gte: new Date(),
        },
      },
      include: scheduleDetails,
      orderBy: {
        date: 'desc',
      },
    })
  }

  async searchByProfessionalAndDate(professionalId: number, date: Date): Promise<Schedule[]> {
    return this.prismaService.schedule.findMany({
      where: {
        professionalId,
        date: this.dayRange(date),
      },
      include: scheduleDetails,
    })
  }

  async searchByUserAndDate(userId: number, date: Date): Promise<Schedule[]> {
    return this.prismaService.schedule.findMany({
      where: {
        userId,
        date: this.dayRange(date),
      },
      include: scheduleDetails,
    })
  }

  // Define the start and end of the day for schedule queries.
  private dayRange(date: Date) {
    const year = date.getFullYear()
    const month = date.getUTCMonth()
    const day = date.getUTCDate()
    return { gte: new Date(year, month, day, 0, 0, 0), lte: new Date(year, month, day, 23, 59, 59) }
  }

  async delete(id: number): Promise<void> {
    await this.prismaService.schedule.delete({
      where: {
        id: id,
      },
      include: {
        services: true,
      },
    })
  }

  async searchById(id: number): Promise<Schedule | null> {
    return this.prismaService.schedule.findUnique({
      where: {
        id: id,
      },
      include: scheduleDetails,
    })
  }
}
