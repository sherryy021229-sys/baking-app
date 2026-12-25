const aliases = new Map([
  ['棉白糖','绵白糖'], ['细沙糖','细砂糖'], ['细白砂糖','细砂糖'], ['幼砂糖','细砂糖'],
  ['蛋','鸡蛋'], ['室温鸡蛋','鸡蛋'],
  ['低粉', '低筋面粉'], ['低筋粉', '低筋面粉'], ['高粉', '高筋面粉'],
  ['高筋粉', '高筋面粉'], ['中筋粉', '中筋面粉'], ['中粉', '中筋面粉'],
  ['清水', '水'], ['全蛋', '鸡蛋'], ['蛋清', '蛋白'], ['全蛋液', '鸡蛋液'],
  ['纯牛奶', '牛奶'], ['白糖', '白砂糖'], ['全麦粉', '全麦面粉'],
])
const measures = new Map([
  ['kg', ['克', 1000]], ['千克', ['克', 1000]], ['公斤', ['克', 1000]],
  ['g', ['克', 1]], ['ml', ['毫升', 1]], ['l', ['毫升', 1000]], ['升', ['毫升', 1000]],
])
export const units = ['克','个','毫升','千克','升','片','颗','只','枚','茶匙','汤匙','勺','小匙','大匙']
export const round = n => Number(n.toFixed(6))
export function normalize(item) {
  const raw = item.name.trim()
  let name = aliases.get(raw) || raw
  let [unit, factor] = measures.get(item.unit.toLowerCase()) || [item.unit, 1]
  if (unit === '克' && ['蛋液','鸡蛋液'].includes(name)) name='鸡蛋'
  if (name === '鸡蛋' && ['枚','只','颗'].includes(unit)) unit = '个'
  return { ...item, name, unit, quantity: round(item.quantity * factor) }
}

export const key = item => JSON.stringify([item.name, item.unit])
export function totals(items) {
  const amounts = new Map()
  for (const raw of items) {
    const item = normalize(raw)
    const id = key(item)
    const previous = amounts.get(id)
    if (previous) {
      previous.quantity = round(previous.quantity + item.quantity)
      if (item.unlimited) previous.unlimited = true
    }
    else amounts.set(id, item)
  }
  return amounts
}

export function today() {
  const now = new Date()
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0,10)
}
export function available(stock, date = today()) {
  return totals(stock.filter(i => !i.expiry || i.expiry >= date))
}

export function match(ingredients, inventory) {
  const needs = totals(ingredients.map(i=>i.stock || i))
  const missing = [], uncertain = []
  for (const [id, need] of needs) {
    if (unlimited(inventory, need)) continue
    const have = inventory.get(id)?.quantity || 0
    const gap = round(need.quantity - have)
    if (need.quantity > 0 && gap <= 0) continue
    const other = [...inventory.values()].filter(i => i.name === need.name && i.unit !== need.unit)
    if (other.length || !need.quantity) {
      uncertain.push({ ...need, have, other })
    } else {
      missing.push({ ...need, have, quantity: gap })
    }
  }
  const count = missing.length + uncertain.length
  return { missing, uncertain, count, total: needs.size, ready: needs.size > 0 && !count }
}

export function unlimited(inventory, item) {
  return [...inventory.values()].some(i => i.unlimited && i.name === item.name)
}

export function expiring(stock, date = today()) {
  return stock.filter(i => i.expiry && i.expiry >= date && Date.parse(i.expiry) - Date.parse(date) <= 3 * 86400000)
}

export function consume(stock, ingredients, date = today()) {
  const inventory = available(stock, date)
  const needs = totals(ingredients.map(i=>i.stock || i))
  const used = []
  const next = [...stock].sort((a,b) => (a.expiry || '9999').localeCompare(b.expiry || '9999'))
    .flatMap(batch => {
      const item = normalize(batch)
      const need = needs.get(key(item))
      if (!need?.quantity || unlimited(inventory, item) || (batch.expiry && batch.expiry < date)) return [batch]
      const take = Math.min(item.quantity, need.quantity)
      need.quantity = round(need.quantity - take)
      used.push({ name:item.name, quantity:take, unit:item.unit })
      const quantity = round((item.quantity - take) / normalize({...batch, quantity:1}).quantity)
      return quantity > 0 ? [{...batch, quantity}] : []
    })
  return { next, used }
}

const storageKey = 'baking-pantry-v1'
export function readStock() {
  return JSON.parse(localStorage.getItem(storageKey) || '[]')
}
export function saveStock(stock) {
  localStorage.setItem(storageKey, JSON.stringify(stock))
}
