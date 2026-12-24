export function today() {
  const now = new Date()
  const local = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  return new Date(local).toISOString().slice(0, 10)
}

export function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value)
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(value)
}

export function nextDate(plant) {
  const date = new Date(plant.history.at(-1))
  date.setUTCDate(date.getUTCDate() + plant.days)
  return date.toISOString().slice(0, 10)
}

export function validate({ name, days, last }, now = today()) {
  if (!name.trim() || name.length > 40) return 'Введите название длиной от 1 до 40 символов.'
  if (!Number.isInteger(days) || days < 1 || days > 90) return 'Укажите целое число дней от 1 до 90.'
  if (!validDate(last) || last < '1900-01-01' || last > now) {
    return 'Выберите дату с 1 января 1900 года по сегодняшний день.'
  }
  return ''
}

export function water(plant, date = today()) {
  if (plant.history.at(-1) >= date) return plant
  return { ...plant, history: [...plant.history, date] }
}

export function isPlant(p) {
  return p && typeof p.id === 'string' && typeof p.name === 'string'
    && Number.isInteger(p.species) && p.species >= 0 && p.species <= 8
    && Number.isInteger(p.days) && p.days >= 1 && p.days <= 90
    && p.name.trim().length > 0 && p.name.length <= 40
    && Array.isArray(p.history) && p.history.length > 0
    && p.history.every((d, i) => validDate(d) && (!i || d > p.history[i - 1]))
}
