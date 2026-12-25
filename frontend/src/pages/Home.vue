<template>
  <div class="page">
    <header class="hero">
      <div>
        <h1>烘焙小本本</h1>
        <router-link to="/search">搜索 {{ recipes.length }} 份食谱　→</router-link>
      </div>
      <svg viewBox="0 0 142 108" aria-hidden="true" width="124" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
        <ellipse cx="72" cy="92" rx="58" ry="8" fill="var(--lake)" stroke="none"/>
        <g transform="rotate(9 80 55)">
          <path fill="var(--lake)" d="M42 46C19 33 44 5 76 9c31-6 65 14 44 35v38q0 8-10 8H51Z"/>
          <path fill="white" d="M39 48C16 34 44 7 68 14c26-9 61 14 38 34v36q0 8-8 8H47q-8 0-8-8Z"/>
          <path d="M48 43q-9-13 9-17M106 49l14-5"/>
          <path fill="var(--lemon)" d="M55 50l24-9 12 18-25 10Z"/>
        </g>
        <path d="M17 19v14m-7-7h14m99 36v12m-6-6h12"/>
      </svg>
    </header>
    <details v-if="pending.length" class="pending">
      <summary>继续制作 <span>{{ pending.length }} 份</span></summary>
      <div class="jobs">
        <router-link v-for="j in pending" :key="j.id" :to="'/make/'+j.recipeId">
          <span>{{ j.title }}</span><small>第 {{ j.index+1 }} / {{ j.steps.length }} 步　›</small>
        </router-link>
      </div>
    </details>
    <router-link class="guide" to="/guide"><b>新手烘焙书</b><span>按难度和库存选练习　›</span></router-link>

    <router-link v-if="soon.length" class="resume" to="/fridge">3 天内到期 · {{ soon.map(i=>i.name).join('、') }} ›</router-link>
    <div v-if="loading" class="tip">加载中…</div>
    <div v-else-if="error" class="tip error">{{ error }}</div>
    <div v-else-if="!recipes.length" class="tip">暂时没有已发布的食谱。</div>
    <template v-else>
      <!-- 分类 -->
      <h2 class="section-title">分类</h2>
      <div class="cat-grid">
        <button
          v-for="cat in categories"
          :key="cat.id"
          class="cat-card"
          @click="goCategory(cat)"
        >
          <svg aria-hidden="true" viewBox="0 0 32 32"><path :d="icons[cat.id] || icons.cake"/></svg>
          <div class="cat-name">{{ cat.name }}</div>
          <div class="cat-count">{{ countByCategory(cat.id) }} 个</div>
        </button>
      </div>

      <template v-if="featured.length">
        <h2 class="section-title">食谱速览</h2>
        <div class="recipe-grid">
          <RecipeCard v-for="r in featured" :key="r.id" :recipe="r" />
        </div>
      </template>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import RecipeCard from '../components/RecipeCard.vue'
import { sessions } from '../utils/kitchen'
import { expiring,readStock } from '../utils/pantry'
const pending=computed(()=>Object.values(sessions.value))
const soon=expiring(readStock())
import { loadData, getRecipesByCategory } from '../utils/api'

const router = useRouter()
const loading = ref(true)
const error = ref('')
const categories = ref([])
const recipes = ref([])

onMounted(async () => {
  try {
    const data = await loadData()
    categories.value = data.categories
    recipes.value = data.recipes
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
})

const featured = computed(() => {
  const first = new Map()
  for (const recipe of recipes.value) {
    if (!first.has(recipe.category_id)) first.set(recipe.category_id, recipe)
  }
  return [...first.values()]
})

const icons = {
  cake:'M3 15l17-9 9 9v12H3ZM3 15h26M3 21q4-4 8 0t9 0t9 0M16 10V5',
  bread:'M6 15C-2 9 9 2 16 5c8-3 18 4 10 10v12H6ZM11 11l2-2m4 3 3-3',
  cookie:'M28 16A12 12 0 1 1 16 4q-1 5 5 5 0 6 7 7ZM10 13h1m5 9h1m3-5h1m-11 2h1',
  muffin:'M6 16Q0 9 10 9q6-11 12 0 10 0 4 7ZM6 16l3 11h14l3-11m-13 4 1 4m5-4-1 4',
  pie:'M3 16Q16-4 29 16ZM3 16l4 10h18l4-10M11 13l2-3m4 3 2-3',
  chinese:'M9 7q7-8 14 0 9 1 5 10 2 10-8 9-5 5-10 0-9 0-6-10Q0 8 9 7ZM16 10q9 6 0 12-9-6 0-12Zm-6 6h12'
}

function countByCategory(id) {
  return getRecipesByCategory({ recipes: recipes.value }, id).length
}

function goCategory(cat) {
  router.push({ name: 'category', params: { id: cat.id } })
}
</script>

<style scoped>
.pending {background:white;border-inline:1px solid var(--border);color:var(--primary-dark)}
.pending summary,.jobs a {display:flex;align-items:center;gap:10px;min-height:44px;padding:8px 6%;font-size:15px}
.pending summary {cursor:pointer;list-style:none;font-weight:600}
.pending summary::-webkit-details-marker {display:none}
.pending summary span,.jobs small {margin-left:auto;color:var(--text-secondary);font-size:14px;font-weight:400;white-space:nowrap}
.pending summary::after {content:'';width:7px;height:7px;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(45deg) translateY(-2px)}
.pending[open] summary::after {transform:rotate(225deg)}
.jobs {max-height:36vh;overflow:auto}
.jobs a {border-top:1px solid var(--border)}
.jobs a:hover {background:var(--primary-light)}
.jobs span {overflow:hidden;text-overflow:ellipsis;white-space:nowrap}

.resume,.guide,.hero {display:flex;align-items:center;justify-content:space-between;color:var(--primary-dark)}
.resume {padding:12px 0;font-size:15px}
.hero {background:var(--lemon);border-radius:18px 18px 0 0;padding:14px 4% 14px 6%}
.hero svg {width:38%}
h1 {font-size:clamp(23px,7vw,32px);letter-spacing:-.04em;margin-bottom:12px}
.hero a {font-size:15px;border-bottom:1px solid;padding-bottom:3px}
.guide {background:var(--mint);padding:15px 6%;border-radius:0 0 18px 18px;gap:6px;flex-wrap:wrap}
.guide span {font-size:14px}
.section-title {font-size:19px;margin:24px 0 12px}
.cat-grid {display:grid;grid-template-columns:repeat(3,1fr);background:white;border:1px solid var(--border);border-radius:14px;overflow:hidden}
.cat-card {padding:14px 0;display:grid;justify-items:center;gap:4px}
.cat-card:nth-child(n+4){border-top:1px solid var(--border)}
.cat-card:hover,.cat-card:focus-visible {background:var(--primary-light)}
.cat-card svg {width:32px;stroke:var(--primary-dark);stroke-width:1.8;stroke-linejoin:round;stroke-linecap:round;fill:var(--mint)}
.cat-card:nth-child(even) svg {fill:var(--lemon)}
.cat-name {font-size:16px;font-weight:600}
.cat-count {font-size:13px;color:var(--text-secondary)}
.recipe-grid {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
</style>
