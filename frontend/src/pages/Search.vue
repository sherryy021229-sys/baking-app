<template>
  <div class="page">
    <PageHeading icon="search">搜索</PageHeading>
    <div class="search-box">
      
      <input
        v-model="kw"
        class="search-input"
        placeholder="输入食谱名或食材，如：戚风、鸡蛋"
      />
      <button v-if="kw" aria-label="清除搜索" class="clear" @click="kw = ''">✕</button>
    </div>
    <select v-model="level" aria-label="按难度筛选" class="level">
      <option :value="0">全部难度</option>
      <option v-for="(label,i) in levels" :key="label" :value="i+1">{{ i+1 }}/5 · {{ label }}</option>
    </select>
    <div v-if="kw || level" class="recipe-grid">
      <RecipeCard v-for="r in results.slice(0, limit)" :key="r.id" :recipe="r" />
    </div>
    <button v-if="results.length > limit" class="more" @click="limit += 24">
      继续查看（已显示 {{ limit }} / {{ results.length }}）
    </button>
    <div v-if="(kw || level) && !results.length" class="empty-state">
      <p>没有找到相关食谱</p>
    </div>
  </div>
</template>

<script setup>
import PageHeading from '../components/PageHeading.vue'
import { ref, computed, onMounted, watch } from 'vue'
import RecipeCard from '../components/RecipeCard.vue'
import { levels } from '../utils/difficulty'
const level=ref(0)
import { loadData, searchRecipes } from '../utils/api'

const kw = ref('')
const limit = ref(24)
watch([kw,level], () => { limit.value = 24 })
const data = ref(null)

onMounted(async () => {
  data.value = await loadData()
})

const results = computed(() => {
  if (!data.value) return []
  const rows = kw.value ? searchRecipes(data.value, kw.value) : level.value ? data.value.recipes : []
  return level.value ? rows.filter(r=>r.difficulty.level===level.value) : rows
})
</script>

<style scoped>
.level {padding:10px 12px;font-size:15px;border:none;border-radius:10px;background:var(--mint);color:var(--primary-dark);margin-bottom:14px}
.more { display: block; margin: 16px auto; color: var(--primary); padding: 12px; }
.search-box {
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 0 14px;
  margin-bottom: 16px;
  box-shadow: none;
}
.search-box:focus-within {
  border-color: var(--lake);box-shadow:0 0 0 3px var(--mint);
}
.search-icon {
  font-size: 16px;
}
.search-input {
  min-width:0;
  flex: 1;
  padding: 13px 0;
  border: none;
  font-size: 15px;
  background: transparent;
  color: var(--text);
}
.search-input:focus {
  outline: none;
}
.search-input::placeholder {
  color: var(--text-tertiary);
}
.clear {
  color: var(--text-tertiary);
  font-size: 16px;
}
.recipe-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
</style>
