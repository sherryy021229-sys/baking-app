import { ref, watch } from 'vue'
import { normalize, key } from './pantry.js'

export function stored(name, initial) {
  const id = 'baking-' + name + '-v1'
  const value = ref(JSON.parse(localStorage.getItem(id) || 'null') ?? initial)
  watch(value, v => localStorage.setItem(id, JSON.stringify(v)), {deep:true, flush:'sync'})
  return value
}

export const sessions = stored('sessions', {})
export const custom = stored('custom', [])
export const prices = stored('prices', {})
export const now = ref(Date.now())
export const uid = () => crypto.randomUUID?.() || Date.now() + '-' + Math.random().toString(36).slice(2)

export function start(recipe, ingredients, settings) {
  sessions.value[recipe.id] = {
    id: uid(), recipeId:recipe.id, title:recipe.title, ingredients, settings,
    steps:recipe.steps, index:0, checked:[], timers:[], started: Date.now(),
    notes:'', result:'成功', temperature:'', duration:'', rating:5
  }
}

export function remaining(timer) {
  return timer.end ? Math.max(0, Math.ceil((timer.end - now.value)/1000)) : timer.left
}

export function priceKey(i) {
  return key(normalize(i))
}

export function cost(ingredients, extra = 0) {
  let total = Math.max(0, Number(extra) || 0)
  const missing = []
  for (const raw of ingredients) {
    const item = raw.stock || raw
    const price = prices.value[priceKey(item)]
    if (!price || !(price.amount > 0) || !(price.yuan >= 0) || price.yuan === '') {
      missing.push(item.name)
    } else {
      total += normalize(item).quantity / price.amount * price.yuan
    }
  }
  return { total, missing }
}
