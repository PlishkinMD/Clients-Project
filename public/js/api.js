const cache = new Map()

export async function searchPlants(query, signal) {
  const term = query.trim().toLowerCase()
  if (cache.has(term)) return cache.get(term)

  const response = await fetch('/api/plants?q=' + encodeURIComponent(term), { signal })
  if (!response.ok) throw new Error('HTTP ' + response.status)
  const data = await response.json()
  if (!Array.isArray(data) || !data.every(p =>
    Number.isInteger(p.id) && p.id >= 0 && p.id <= 8 &&
    typeof p.name === 'string' && typeof p.latin === 'string' &&
    Number.isInteger(p.days) && p.days > 0 && p.days <= 90
  )) throw new Error('Неверные данные каталога')

  if (cache.size >= 30) cache.delete(cache.keys().next().value)
  cache.set(term, data)
  return data
}
