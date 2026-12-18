// Run only against the disposable local database created for this integration test.
require('ts-node/register')
require('tsconfig-paths/register')
require('reflect-metadata')

const assert = require('node:assert/strict')
const crypto = require('node:crypto')
const request = require('supertest')
const jwt = require('jsonwebtoken')
const { NestFactory } = require('@nestjs/core')
const { PrismaClient } = require('@prisma/client')
const { AppModule } = require('../src/app.module')
const { ErrorFilter } = require('../src/error.filter')

async function main() {
  const databaseUrl = new URL(process.env.DATABASE_URL || '')
  assert.equal(databaseUrl.hostname, '127.0.0.1', 'Use a local disposable database')
  assert.equal(databaseUrl.pathname, '/blade_test', 'Use the dedicated blade_test database')
  assert.equal(databaseUrl.username, 'blade_test', 'Use the dedicated test role')
  assert.ok(process.env.JWT_SECRET, 'Set a test-only JWT_SECRET')

  const prisma = new PrismaClient()
  const app = await NestFactory.create(AppModule, { logger: false })
  app.useGlobalFilters(new ErrorFilter())
  await app.init()

  const api = request(app.getHttpServer())
  const marker = crypto.randomBytes(6).toString('hex')
  const password = 'Test-Password-123!'
  const email1 = `client1-${marker}@example.com`
  const email2 = `client2-${marker}@example.com`
  const signup = (email, extra = {}) => api.post('/user/sign-up').send({
    name: 'Test Client', email, phone: '11999999999', password, ...extra,
  })
  const login = async (email, pass) => {
    const response = await api.post('/user/sign-in').send({ email, password: pass }).expect(201)
    return response.text.replace(/^"|"$/g, '')
  }
  const auth = (token) => `Bearer ${token}`

  try {
    await signup(email1).expect(201)
    await signup(email2).expect(201)
    const token1 = await login(email1, password)
    const token2 = await login(email2, password)
    const barberToken = await login('jhonny@barbersblade.app', '#Senha123')
    const user1 = jwt.decode(token1)
    const user2 = jwt.decode(token2)
    const barber = jwt.decode(barberToken)
    assert.equal(barber.professionalId, 1)

    // A forged ID and barber role must not alter the existing demo account.
    await signup(`attacker-${marker}@example.com`, { id: barber.id, isBarber: true, professionalId: 1 }).expect(201)
    const originalBarber = await prisma.user.findUnique({ where: { id: barber.id } })
    assert.equal(originalBarber.email, 'jhonny@barbersblade.app')
    assert.equal(originalBarber.isBarber, true)
    const attacker = await prisma.user.findUnique({ where: { email: `attacker-${marker}@example.com` } })
    assert.equal(attacker.isBarber, false)
    assert.equal(attacker.professionalId, null)
    console.log('PASS registration, login, and forged registration fields')

    const day = new Date(Date.UTC(2090, 0, 1) + crypto.randomInt(20000) * 86400000).toISOString().slice(0, 10)
    const booking = (userId, date) => ({ user: { id: userId }, professional: { id: 1 }, services: [{ id: 1 }], date })
    const start = `${day}T10:00:00.000Z`
    await api.get('/scheduling/busy-times/1/' + day).set('Authorization', auth(token1)).expect(200)
    await api.post('/scheduling').set('Authorization', auth(token1)).send(booking(user1.id, start)).expect(201)
    await api.post('/scheduling').set('Authorization', auth(token2)).send(booking(user2.id, `${day}T10:30:00.000Z`)).expect(409)
    await api.post('/scheduling').set('Authorization', auth(token2)).send(booking(user2.id, `${day}T10:45:00.000Z`)).expect(201)
    const busy = await api.get('/scheduling/busy-times/1/' + day).set('Authorization', auth(token1)).expect(200)
    assert.equal(busy.body.length, 6)
    console.log('PASS booking, overlap, adjacent booking, and busy times')

    const own = await api.get(`/scheduling/user/${user1.id}/${day}`).set('Authorization', auth(token1)).expect(200)
    assert.equal(own.body.length, 1)
    assert.equal(Object.hasOwn(own.body[0].user, 'password'), false)
    const scheduleId = own.body[0].id
    await api.get(`/scheduling/user/${user1.id}/${day}`).set('Authorization', auth(token2)).expect(403)
    await api.get(`/scheduling/${email1}`).set('Authorization', auth(token2)).expect(403)
    await api.get(`/scheduling/professional/1/${day}`).set('Authorization', auth(token1)).expect(403)
    await api.get(`/scheduling/professional/2/${day}`).set('Authorization', auth(barberToken)).expect(403)
    const barberView = await api.get(`/scheduling/professional/1/${day}`).set('Authorization', auth(barberToken)).expect(200)
    assert.equal(barberView.body.length, 2)
    assert.ok(barberView.body.every((item) => !Object.hasOwn(item.user, 'password')))
    await api.delete(`/scheduling/${scheduleId}`).set('Authorization', auth(token2)).expect(403)
    await api.delete(`/scheduling/${scheduleId}`).set('Authorization', auth(barberToken)).expect(200)
    await api.delete(`/scheduling/${scheduleId}`).set('Authorization', auth(token1)).expect(404)
    const own2 = await api.get(`/scheduling/user/${user2.id}/${day}`).set('Authorization', auth(token2)).expect(200)
    assert.equal(own2.body.length, 1)
    await api.delete(`/scheduling/${own2.body[0].id}`).set('Authorization', auth(token2)).expect(200)
    await api.post('/scheduling').set('Authorization', auth(token1)).send(booking(user2.id, `${day}T12:00:00.000Z`)).expect(401)
    await api.get(`/scheduling/user/${user1.id}/${day}`).expect(401)
    console.log('PASS authorization, safe responses, and barber cancellation')

    const raceStart = `${day}T14:00:00.000Z`
    const responses = await Promise.all(Array.from({ length: 8 }, (_, i) => {
      const token = i % 2 ? token1 : token2
      const user = i % 2 ? user1 : user2
      return api.post('/scheduling').set('Authorization', auth(token)).send(booking(user.id, raceStart))
    }))
    const statuses = responses.map((response) => response.status).sort()
    assert.deepEqual(statuses, [201, 409, 409, 409, 409, 409, 409, 409])
    const created = await prisma.schedule.count({ where: { professionalId: 1, date: new Date(raceStart) } })
    assert.equal(created, 1)
    console.log('PASS concurrency: one success, seven conflicts, one database record')
  } finally {
    await app.close()
    await prisma.$disconnect()
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
