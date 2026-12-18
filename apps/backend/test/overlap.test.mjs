import { test } from 'node:test'
import assert from 'node:assert/strict'
import { hasOverlap } from '../src/scheduling/overlap.ts'

const start = new Date('2035-04-10T10:00:00Z')
const end = new Date('2035-04-10T10:30:00Z')
const booking = (date, ...slots) => ({ date: new Date(date), services: slots.map((slot) => ({ slots: slot })) })

test('detects overlap on either side and sums service durations', () => {
  assert.equal(hasOverlap(start, end, [booking('2035-04-10T09:30:00Z', 1, 2)]), true)
  assert.equal(hasOverlap(start, end, [booking('2035-04-10T10:15:00Z', 1)]), true)
  assert.equal(hasOverlap(start, end, [booking('2035-04-10T10:00:00Z', 2)]), true)
})

test('permits adjacent intervals and empty schedules', () => {
  assert.equal(hasOverlap(start, end, [booking('2035-04-10T09:30:00Z', 2)]), false)
  assert.equal(hasOverlap(start, end, [booking('2035-04-10T10:30:00Z', 1)]), false)
  assert.equal(hasOverlap(start, end, []), false)
})
