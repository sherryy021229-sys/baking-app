// 数据加载与查询工具：从 public/data 读取爬虫生成的 JSON

import { custom } from './kitchen'
import { difficulty } from './difficulty'
import { breadMachine } from './toolbox'
import { available, readStock } from './pantry'
import { resolve } from './substitutions'
const BASE = import.meta.env.BASE_URL

let _cache = null

// 一次性加载分类 + 食谱数据（带缓存）
export async function loadData() {
  if (_cache) return withCustom(_cache)
  const [catRes, recRes] = await Promise.all([
    fetch(`${BASE}data/categories.json`),
    fetch(`${BASE}data/recipes.json`),
  ])
  if (!catRes.ok || !recRes.ok) {
    throw new Error('数据加载失败，请先运行爬虫生成 data/*.json')
  }
  const cats = await catRes.json()
  const recs = await recRes.json()
  const local = import.meta.env.DEV ? await (await fetch('/local-text-recipes.json')).json() : []
  const published = recs.recipes || []
  const publishedIds = new Set(published.map(recipe => recipe.id))
  _cache = {
    categories: cats.categories || [],
    recipes: [...published, ...local.filter(recipe => !publishedIds.has(recipe.id))],
  }
  const labels = new Map(_cache.categories.flatMap(cat =>
    cat.children.map(sub => [sub.id, { categoryName: cat.name, subcategoryName: sub.name }])
  ))
  for (const recipe of _cache.recipes) Object.assign(recipe, labels.get(recipe.subcategory_id), {difficulty:difficulty(recipe)})
  return withCustom(_cache)
}

function withCustom(data) {
  const personal = custom.value.map(r => {
    const sub = getSubcategory(data,r.subcategory_id)
    return {...r, difficulty:difficulty(r), categoryName:sub?.parent.name, subcategoryName:sub?.name}
  })
  const inventory = available(readStock())
  const recipes = [...personal,...data.recipes].map(recipe => {
    let summary
    return {...recipe, machine:breadMachine(recipe), get supply() {
      if (!summary) {
        const result = resolve(recipe, recipe.ingredients, inventory)
        summary = { ready: result.ready, missing: result.missing.length,
          uncertain: result.uncertain.length, count: result.count,
          swapped: result.suggestions.some(s=>s.applied) }
      }
      return summary
    }}
  })
  return {...data,recipes}
}

// 按 id 查小类（附带父大类信息）
export function getSubcategory(data, subId) {
  for (const cat of data.categories) {
    for (const c of cat.children || []) {
      if (c.id === subId) return { ...c, parent: cat }
    }
  }
  return null
}

export function getRecipesBySubcategory(data, subId) {
  return data.recipes.filter((r) => r.subcategory_id === subId)
}

export function getRecipesByCategory(data, catId) {
  return data.recipes.filter((r) => r.category_id === catId)
}

export function getRecipeById(data, id) {
  return data.recipes.find((r) => r.id === id)
}

// 按 id 列表批量查询，保持传入顺序，用于收藏页映射
export function getRecipesByIds(data, ids) {
  const map = new Map(data.recipes.map((r) => [r.id, r]))
  return ids.map((id) => map.get(id)).filter(Boolean)
}

// 按标题 / 食材名搜索
export function searchRecipes(data, keyword) {
  const kw = keyword.trim().toLowerCase()
  if (!kw) return []
  return data.recipes.filter(
    (r) =>
      r.title.toLowerCase().includes(kw) ||
      r.categoryName?.includes(kw) ||
      r.subcategoryName?.includes(kw) ||
      (r.ingredients || []).some((i) => i.name.toLowerCase().includes(kw))
  )
}
