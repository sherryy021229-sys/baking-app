// 打卡记录：存在浏览器 localStorage（个人自用，够用；换设备需导出/导入）

const KEY = 'baking-records-v1'

export function getRecords() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]')
  } catch {
    return []
  }
}

export function saveRecord(record) {
  const list = getRecords()
  const item = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    createdAt: new Date().toISOString(),
    ...record,
  }
  list.unshift(item)
  localStorage.setItem(KEY, JSON.stringify(list))
  return item
}

export function removeRecord(id) {
  const list = getRecords().filter((r) => r.id !== id)
  localStorage.setItem(KEY, JSON.stringify(list))
}

export function updateRecord(record) {
  localStorage.setItem(KEY, JSON.stringify(getRecords().map(r=>r.id===record.id ? record : r)))
}

export function getRecordsByDate(dateStr) {
  return getRecords().filter((r) => r.date === dateStr)
}

export function exportRecords() {
  const blob = new Blob([JSON.stringify(getRecords(), null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'baking-records.json'
  a.click()
  URL.revokeObjectURL(url)
}

// ============ 收藏（想做清单） ============

const FAV_KEY = 'baking-favorites-v1'

export function getFavorites() {
  try {
    return JSON.parse(localStorage.getItem(FAV_KEY) || '[]')
  } catch {
    return []
  }
}

export function isFavorite(recipeId) {
  return getFavorites().includes(recipeId)
}

export function toggleFavorite(recipeId) {
  const list = getFavorites()
  const idx = list.indexOf(recipeId)
  if (idx >= 0) {
    list.splice(idx, 1)
  } else {
    list.unshift(recipeId)
  }
  localStorage.setItem(FAV_KEY, JSON.stringify(list))
  return idx < 0 // 返回是否变为收藏状态
}

// ============ 购物清单 ============

const SHOP_KEY = 'baking-shopping-v1'

export function getShoppingList() {
  try {
    return JSON.parse(localStorage.getItem(SHOP_KEY) || '[]')
  } catch {
    return []
  }
}

// 加入食材（ingredients 为缩放后的食材数组）
export function addToShoppingList(ingredients, recipeId) {
  const list = getShoppingList().filter(i => !recipeId || i.recipeId !== recipeId || i.checked)
  for (const ing of ingredients) {
    list.push({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
      name: ing.name,
      recipeId,
      quantity: ing.quantity || 0,
      unit: ing.unit || '',
      scalable: !!ing.scalable,
      checked: false,
    })
  }
  localStorage.setItem(SHOP_KEY, JSON.stringify(list))
}

export function removeFromShoppingList(ids) {
  const group = new Set([ids].flat())
  const list = getShoppingList().filter((i) => !group.has(i.id))
  localStorage.setItem(SHOP_KEY, JSON.stringify(list))
}

export function toggleShoppingItem(ids) {
  const group = new Set([ids].flat())
  const list = getShoppingList().map((i) =>
    group.has(i.id) ? { ...i, checked: !i.checked } : i
  )
  localStorage.setItem(SHOP_KEY, JSON.stringify(list))
}

export function clearShoppingList() {
  localStorage.setItem(SHOP_KEY, JSON.stringify([]))
}
