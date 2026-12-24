import { isPlant } from './garden.js'

export const key = 'listva.garden.v1'

export function load() {
  const data = JSON.parse(localStorage.getItem(key) ?? '[]')
  if (!Array.isArray(data) || !data.every(isPlant) || new Set(data.map(p => p.id)).size !== data.length) {
    throw new Error('Повреждены данные коллекции')
  }
  return data
}

export function save(plants) {
  localStorage.setItem(key, JSON.stringify(plants))
}
