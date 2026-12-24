import { searchPlants } from './api.js'
import { today, nextDate, validate, water } from './garden.js'
import { load, save, key } from './storage.js'
import { $, button, portrait, showDate, catalog, collection, journal, message } from './view.js'

const pages = {
  catalog: {
    title: 'Каталог растений',
    description: 'Выберите растение и подберите интервал полива под свои условия.',
    filters: ['Все', 'До 7 дней', '8–14 дней', 'От 15 дней'],
    sorts: ['По умолчанию', 'По названию', 'По интервалу']
  },
  garden: {
    title: 'Мои растения',
    description: 'Перед поливом проверьте влажность грунта.',
    filters: ['Все', 'Пора полить', 'На потом'],
    sorts: ['По дате полива', 'По названию', 'По интервалу']
  },
  journal: {
    title: 'Журнал полива',
    description: 'История поливов растений из вашей коллекции.'
  }
}

const form = $('form')
const dialog = $('dialog')
const search = $('input[type=search]')
const sort = $('select')
let plants = []
let page, current, request, debounce, notification
let items = []
let filter = 0
let locked = false

function restore() {
  try {
    plants = load()
    locked = false
    $('#warning').hidden = true
  } catch {
    locked = true
    $('#warning').hidden = false
    $('#warning').textContent = 'Не удалось прочитать коллекцию. Проверьте localStorage и обновите страницу. Запись отключена, чтобы сохранить прежние данные.'
  }
}

function commit(updated, text) {
  try {
    if (locked) throw new Error()
    save(updated)
  } catch {
    const target = dialog.open ? $('#error') : $('#warning')
    target.hidden = false
    target.textContent = 'Не удалось сохранить изменения. Проверьте доступ к хранилищу и свободное место.'
    return false
  }
  plants = updated
  $('#warning').hidden = true
  dialog.close()
  clearTimeout(notification)
  $('#notice').textContent = text
  notification = setTimeout(() => $('#notice').textContent = '', 2400)
  render()
  return true
}

function openForm(item) {
  current = item
  const editing = page === 'garden'
  $('.portrait').replaceChildren(portrait(editing ? item.species : item.id))
  $('#heading').textContent = editing ? 'Изменить растение' : 'Новое растение'
  $('#species').textContent = editing ? item.name : item.latin
  form.elements.title.value = item.name
  form.elements.days.value = item.days
  form.elements.last.value = form.elements.last.max = today()
  $('#dateLabel').hidden = editing
  $('#remove').hidden = !editing
  $('#error').textContent = ''
  $('button[type=submit]').textContent = editing ? 'Сохранить' : 'Добавить в коллекцию'
  dialog.showModal()
  form.elements.title.focus()
}

form.oninput = () => {
  $('#error').textContent = ''
}

form.onsubmit = event => {
  event.preventDefault()
  const name = form.elements.title.value.trim()
  const days = form.elements.days.valueAsNumber
  const last = form.elements.last.value
  const error = validate({ name, days, last })
  $('#error').textContent = error
  if (error) return

  if (page === 'garden') {
    commit(plants.map(p => p === current ? { ...p, name, days } : p), 'Изменения сохранены')
  } else {
    const plant = { id: crypto.randomUUID(), name, days, species: current.id, history: [last] }
    if (commit([...plants, plant], 'Растение добавлено')) location.hash = 'garden'
  }
}

$('#close').onclick = () => dialog.close()
$('#remove').onclick = () => {
  if (confirm('Удалить «' + current.name + '» вместе с историей полива?')) {
    commit(plants.filter(p => p !== current), 'Растение удалено')
  }
}

function toggle(item) {
  const undo = item.history.at(-1) === today()
  if (undo && item.history.length === 1) return
  const updated = undo ? { ...item, history: item.history.slice(0, -1) } : water(item)
  commit(plants.map(p => p === item ? updated : p), undo ? 'Отметка отменена' : 'Полив записан')
}

function matches(item) {
  if (page === 'catalog') {
    return !filter || filter === (item.days <= 7 ? 1 : item.days <= 14 ? 2 : 3)
  }
  const due = nextDate(item) <= today()
  return (!filter || filter === (due ? 1 : 2))
    && item.name.toLowerCase().includes(search.value.trim().toLowerCase())
}

function render() {
  $('#count').textContent = plants.length
  $('time').textContent = showDate(today())
  if (page !== 'catalog' && !plants.length) {
    message('В коллекции пока нет растений', 'Открыть каталог', () => location.hash = 'catalog')
    return
  }
  if (page === 'journal') return journal(plants)
  if (page === 'catalog' && !items) return

  const visible = (page === 'catalog' ? items : plants).filter(matches)
  if (sort.selectedIndex === 1) visible.sort((a, b) => a.name.localeCompare(b.name, 'ru'))
  else if (sort.selectedIndex === 2) visible.sort((a, b) => a.days - b.days)
  else if (page === 'garden') visible.sort((a, b) => nextDate(a).localeCompare(nextDate(b)))

  if (!visible.length) message('Ничего не найдено', 'Сбросить фильтры', navigate)
  else if (page === 'catalog') catalog(visible, openForm)
  else collection(visible, openForm, toggle)
}

async function fetchCatalog() {
  const controller = new AbortController()
  request = controller
  const timeout = setTimeout(() => controller.abort(), 6000)
  try {
    const data = await searchPlants(search.value, controller.signal)
    if (request !== controller) return
    items = data
    render()
  } catch {
    if (request === controller) message('Не удалось загрузить каталог', 'Повторить', refresh)
  } finally {
    clearTimeout(timeout)
  }
}

function refresh(delay = 0) {
  clearTimeout(debounce)
  request?.abort()
  request = null
  if (page !== 'catalog') return render()
  items = null
  render()
  message('Загружаем каталог…')
  debounce = setTimeout(fetchCatalog, delay)
}

function navigate() {
  dialog.close()
  page = location.hash.slice(1)
  if (!Object.hasOwn(pages, page)) page = plants.length ? 'garden' : 'catalog'
  const config = pages[page]
  $('h1').textContent = config.title
  $('#description').textContent = config.description
  for (const link of document.querySelectorAll('nav a')) {
    link.setAttribute('aria-current', link.hash === '#' + page ? 'page' : 'false')
  }
  search.value = ''
  filter = 0
  $('#searchBox').hidden = $('#tools').hidden = page === 'journal'
  sort.replaceChildren(...(config.sorts || []).map(label => new Option(label)))
  $('#filters').replaceChildren(...(config.filters || []).map((label, index) => {
    const control = button(label, () => {
      $('#filters').children[filter].setAttribute('aria-pressed', 'false')
      filter = index
      control.setAttribute('aria-pressed', 'true')
      render()
    })
    control.setAttribute('aria-pressed', String(index === filter))
    return control
  }))
  refresh()
  window.scrollTo(0, 0)
}

search.oninput = () => refresh(280)
sort.onchange = render
window.onhashchange = navigate
window.onstorage = event => {
  if (event.key === key || event.key === null) {
    dialog.close()
    restore()
    render()
  }
}
setInterval(() => {
  if ($('time').textContent !== showDate(today())) render()
}, 30000)

restore()
navigate()
