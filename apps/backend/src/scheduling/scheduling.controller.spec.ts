import { SchedulingController } from './scheduling.controller'

describe('SchedulingController authorization', () => {
  const repo: any = {
    searchByEmail: jest.fn(), searchByUserAndDate: jest.fn(), searchByProfessionalAndDate: jest.fn(),
    searchById: jest.fn(), delete: jest.fn(), create: jest.fn(),
  }
  const controller = new SchedulingController(repo)
  const client: any = { id: 1, email: 'one@example.com', isBarber: false }
  const barber: any = { id: 9, email: 'barber@example.com', isBarber: true, professionalId: 2 }

  beforeEach(() => jest.clearAllMocks())

  it('restricts user and email lookups to the caller', () => {
    expect(() => controller.searchByEmail('other@example.com', client)).toThrow()
    expect(() => controller.searchByUserAndDate('2', '2035-01-01', client)).toThrow()
    controller.searchByEmail(client.email, client)
    controller.searchByUserAndDate('1', '2035-01-01', client)
    expect(repo.searchByEmail).toHaveBeenCalledTimes(1)
    expect(repo.searchByUserAndDate).toHaveBeenCalledTimes(1)
  })

  it('allows a barber to access only the linked professional', () => {
    expect(() => controller.searchByProfessionalAndDate('9', '2035-01-01', barber)).toThrow()
    expect(() => controller.searchByProfessionalAndDate('2', '2035-01-01', client)).toThrow()
    controller.searchByProfessionalAndDate('2', '2035-01-01', barber)
    expect(repo.searchByProfessionalAndDate).toHaveBeenCalledTimes(1)
  })

  it('only allows the owner or associated barber to cancel', async () => {
    repo.searchById.mockResolvedValue({ user: { id: 1 }, professional: { id: 2 } })
    await expect(controller.delete('4', { ...client, id: 3 })).rejects.toThrow()
    await controller.delete('4', client)
    await controller.delete('4', barber)
    expect(repo.delete).toHaveBeenCalledTimes(2)
  })

  it('does not create for another user', () => {
    expect(() => controller.create({ user: { id: 2 } } as any, client)).toThrow()
    expect(repo.create).not.toHaveBeenCalled()
  })
})
