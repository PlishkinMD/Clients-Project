import { nextDate, today } from './garden.js'

export const $ = selector => document.querySelector(selector)
const results = $('#results')
const format = new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
export const showDate = date => format.format(new Date(date))

export function element(tag, text, className) {
  const node = document.createElement(tag)
  if (text !== undefined) node.textContent = text
  if (className) node.className = className
  return node
}

export function button(text, action, style) {
  const node = element('button', text, style)
  node.addEventListener('click', action)
  return node
}

export function portrait(id) {
  const box = element('div', undefined, 'art tone' + id)
  const image = element('div', undefined, 'plant plant' + id)
  box.append(image)
  return box
}

export function message(text, label, action) {
  const box = element('div', undefined, 'empty')
  box.append(element('h2', text))
  if (label) box.append(button(label, action, 'primary'))
  results.replaceChildren(box)
}

function interval(days) {
  const suffix = new Intl.PluralRules('ru').select(days)
  if (days === 1) return 'Каждый день'
  return 'Раз в ' + days + ' ' + ({ one: 'день', few: 'дня', many: 'дней' })[suffix]
}

function card(id, name, subtitle) {
  const article = element('article')
  article.append(portrait(id), element('h2', name), element('p', subtitle))
  return article
}

export function catalog(items, add) {
  results.replaceChildren(...items.map(item => {
    const node = card(item.id, item.name, item.latin)
    const row = element('div', undefined, 'actions')
    row.append(element('span', interval(item.days)), button('＋ Добавить', () => add(item)))
    node.append(row)
    return node
  }))
}

export function collection(items, edit, toggle) {
  results.replaceChildren(...items.map(item => {
    const day = nextDate(item)
    const now = today()
    const done = item.history.at(-1) === now
    const node = card(item.species, item.name, interval(item.days))
    const label = day === now ? 'Полив сегодня' : (day < now ? 'Пропущен полив ' : 'Полив ') + showDate(day)
    const row = element('div', undefined, 'actions')
    row.append(button('Изменить', () => edit(item), 'link'),
      button(done ? 'Отменить полив' : 'Полито сегодня', () => toggle(item), done ? '' : 'primary'))
    row.lastChild.disabled = done && item.history.length === 1
    if (row.lastChild.disabled) row.lastChild.textContent = 'Уже полито'
    node.append(element('strong', label, day <= now ? 'due' : ''), row)
    return node
  }))
}

export function journal(items) {
  const entries = items.flatMap(p => p.history.map(date => ({ date, plant: p })))
  entries.sort((a, b) => b.date.localeCompare(a.date))
  const list = element('div', undefined, 'journal')
  let previous
  for (const { date, plant } of entries) {
    if (date !== previous) list.append(element('h2', showDate(date)))
    previous = date
    const row = element('div', undefined, 'entry')
    row.append(portrait(plant.species), element('b', plant.name), element('span', 'Полив'))
    list.append(row)
  }
  results.replaceChildren(list)
}
