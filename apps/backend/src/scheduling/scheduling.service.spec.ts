import { BadRequestException, ConflictException } from '@nestjs/common'
import { SchedulingService } from './scheduling.service'

describe('SchedulingService booking', () => {
  const start = new Date('2035-04-10T10:00:00.000Z')
  let tx: any
  let service: SchedulingService
  const request = () => ({
    date: start, user: { id: 7 }, professional: { id: 2 }, services: [{ id: 1 }],
  } as any)

  beforeEach(() => {
    tx = {
      $queryRaw: jest.fn().mockResolvedValue([]),
      professional: { findUnique: jest.fn().mockResolvedValue({ id: 2 }) },
      service: { findMany: jest.fn().mockResolvedValue([{ id: 1, slots: 2 }]) },
      schedule: { findMany: jest.fn().mockResolvedValue([]), create: jest.fn().mockResolvedValue({}) },
    }
    service = new SchedulingService({ $transaction: (fn: any) => fn(tx) } as any)
  })

  it('locks the professional and creates an available appointment', async () => {
    await service.create(request())
    expect(tx.$queryRaw).toHaveBeenCalledTimes(1)
    expect(tx.schedule.create).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['overlap from before', '2035-04-10T09:45:00.000Z', 2],
    ['overlap from after', '2035-04-10T10:15:00.000Z', 1],
    ['same start', '2035-04-10T10:00:00.000Z', 2],
  ])('rejects %s', async (_name, time, slots) => {
    tx.schedule.findMany.mockResolvedValue([{ date: new Date(time), services: [{ slots }] }])
    await expect(service.create(request())).rejects.toBeInstanceOf(ConflictException)
    expect(tx.schedule.create).not.toHaveBeenCalled()
  })

  it('allows an appointment ending exactly at the requested start', async () => {
    tx.schedule.findMany.mockResolvedValue([{ date: new Date('2035-04-10T09:30:00Z'), services: [{ slots: 2 }] }])
    await service.create(request())
    expect(tx.schedule.create).toHaveBeenCalledTimes(1)
  })

  it('rejects duplicate or unknown services', async () => {
    const duplicate = request()
    duplicate.services = [{ id: 1 }, { id: 1 }]
    await expect(service.create(duplicate)).rejects.toBeInstanceOf(BadRequestException)
    tx.service.findMany.mockResolvedValue([])
    await expect(service.create(request())).rejects.toBeInstanceOf(BadRequestException)
    expect(tx.schedule.create).not.toHaveBeenCalled()
  })

  it('selects public user fields when listing appointments', async () => {
    const findMany = jest.fn().mockResolvedValue([])
    const listing = new SchedulingService({ schedule: { findMany } } as any)
    await listing.searchByEmail('one@example.com')
    await listing.searchByUserAndDate(1, new Date('2035-04-10'))
    await listing.searchByProfessionalAndDate(2, new Date('2035-04-10'))
    for (const [query] of findMany.mock.calls) {
      expect(query.include.user.select).not.toHaveProperty('password')
      expect(query.include.user.select).toHaveProperty('id', true)
    }
  })
})
