import { UserService } from './user.service'

it('creates only allowed registration fields and ignores supplied id and role', async () => {
  const create = jest.fn().mockResolvedValue({})
  const service = new UserService({ user: { create } } as any)
  await service.save({ id: 12, name: 'A', email: 'a@example.com', phone: '11999999999', password: 'hash', isBarber: true, professionalId: 1 })
  expect(create).toHaveBeenCalledWith({ data: { name: 'A', email: 'a@example.com', phone: '11999999999', password: 'hash', isBarber: false } })
})
