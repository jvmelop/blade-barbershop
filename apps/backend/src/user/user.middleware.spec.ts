import { UserMiddleware } from './user.middleware'
import * as jwt from 'jsonwebtoken'

describe('UserMiddleware', () => {
  const previousSecret = process.env.JWT_SECRET
  const repo: any = { searchByEmail: jest.fn() }
  const middleware = new UserMiddleware(repo)
  const next = jest.fn()

  beforeEach(() => {
    process.env.JWT_SECRET = 'test-secret'
    jest.clearAllMocks()
  })
  afterAll(() => {
    if (previousSecret === undefined) delete process.env.JWT_SECRET
    else process.env.JWT_SECRET = previousSecret
  })

  it('rejects absent and invalid tokens', async () => {
    await expect(middleware.use({ headers: {} } as any, {} as any, next)).rejects.toMatchObject({ status: 401 })
    await expect(middleware.use({ headers: { authorization: 'Bearer invalid' } } as any, {} as any, next)).rejects.toMatchObject({ status: 401 })
    expect(next).not.toHaveBeenCalled()
  })

  it('loads the current user for a valid token', async () => {
    const user = { id: 1, email: 'one@example.com', professionalId: null }
    repo.searchByEmail.mockResolvedValue(user)
    const token = jwt.sign({ email: user.email }, 'test-secret')
    const request: any = { headers: { authorization: `Bearer ${token}` } }
    await middleware.use(request, {} as any, next)
    expect(request.user).toEqual(user)
    expect(next).toHaveBeenCalledTimes(1)
  })
})
