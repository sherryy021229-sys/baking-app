import { normalize, key, round } from './pantry.js'

export function mergeShoppingItems(items) {
  const groups = new Map()
  for (const raw of items) {
    const item = normalize(raw)
    const id = key(item) + Boolean(item.checked)
    if (!groups.has(id)) groups.set(id, { ...item, ids: [], quantity: 0 })
    const group = groups.get(id)
    group.quantity = round(group.quantity + item.quantity)
    group.ids.push(item.id)
  }
  return [...groups.values()]
}

export function hasQuantity(item) {
  return item.quantity && item.quantity > 0
}
