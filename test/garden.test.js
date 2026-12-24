import test from 'node:test'
import assert from 'node:assert/strict'
import { nextDate, validate, water, isPlant } from '../public/js/garden.js'

const plant = { name: 'Пилея', days: 7, id: 'a', species: 6, history: ['2026-12-27'] }

test('Переход в следующий год', () => {
  assert.equal(nextDate(plant), '2027-01-03')
})

test('Учитывается 29 февраля', () => {
  assert.equal(nextDate({ ...plant, history: ['2028-02-22'] }), '2028-02-29')
})

test('Срок отсчитывается от фактического полива', () => {
  const updated = water(plant, '2027-01-05')
  assert.equal(nextDate(updated), '2027-01-12')
  assert.equal(plant.history.length, 1)
})

test('Второй полив за день не дублирует запись', () => {
  assert.equal(water(plant, '2026-12-27').history.length, 1)
})

test('Проверка полей формы', () => {
  const data = { ...plant, last: '2026-02-15' }
  assert.equal(validate(data, '2026-02-16'), '')
  for (const change of [{ days: 0 }, { days: 91 }, { days: 1.5 }, { name: '  ' },
    { last: '2026-02-30' }, { last: '2026-03-01' }, { last: '' }]) {
    assert.ok(validate({ ...data, ...change }, '2026-02-16'))
  }
})

test('Повреждённая история отклоняется', () => {
  assert.ok(isPlant(plant))
  assert.ok(!isPlant({ ...plant, history: [] }))
  assert.ok(!isPlant({ ...plant, history: ['2026-01-02', '2026-01-01'] }))
})
