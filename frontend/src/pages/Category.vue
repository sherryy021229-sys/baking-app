<template>
  <div class="page">
    <div v-if="loading" class="tip">加载中…</div>
    <div v-else-if="!cat" class="tip">分类不存在</div>
    <template v-else>
      <PageHeading icon="book">{{ cat.name }}</PageHeading>
      <label>难度
        <select v-model="level" aria-label="按难度筛选">
          <option :value="0">全部难度</option>
          <option v-for="(name,n) in levels" :key="name" :value="n+1">{{ n+1 }}/5 · {{ name }}</option>
        </select>
      </label>
      <label v-if="cat.id==='bread'">设备
        <select v-model="machine" aria-label="面包机筛选">
          <option value="">全部</option><option value="no">无需面包机</option><option value="yes">需要面包机</option>
        </select>
      </label>
      <div class="sub-tabs">
        <button :class="{active:!activeSub}" @click="activeSub=''">全部 · {{ pool.length }}</button>
        <button
          v-for="c in cat.children"
          :key="c.id"
          :class="{ active: c.id === activeSub }"
          @click="activeSub = c.id"
        >
          {{ c.name }} · {{ counts[c.id] || 0 }}
        </button>
      </div>
      <div class="recipe-grid">
        <RecipeCard v-for="r in list.slice(0,limit)" :key="r.id" :recipe="r" />
      </div>
      <div v-if="!list.length" class="empty-state">
        <p>这个组合暂无配方，换个难度或种类试试。</p>
        <button @click="activeSub='';level=0;machine=''">清除筛选</button>
      </div>
      <button class="more" v-if="list.length>limit" @click="limit+=24">查看更多 · {{ limit }}/{{ list.length }}</button>
    </template>
  </div>
</template>

<script setup>
import PageHeading from '../components/PageHeading.vue'
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import RecipeCard from '../components/RecipeCard.vue'
import { loadData } from '../utils/api'
import { levels } from '../utils/difficulty'

const route = useRoute()
const loading = ref(true)
const data = ref(null)
const activeSub = ref('')
const level=ref(0), limit=ref(24)
const machine=ref('')
watch([level,activeSub,machine],()=>{limit.value=24})
const pool=computed(()=>(data.value?.recipes || []).filter(r=>r.category_id===route.params.id &&
  (!level.value || r.difficulty.level===level.value) &&
  (!machine.value || (r.machine==='需要面包机')===(machine.value==='yes'))))
const counts = computed(() => {
  const totals = {}
  for (const r of pool.value) {
    totals[r.subcategory_id] = (totals[r.subcategory_id] || 0) + 1
  }
  return totals
})

const cat = computed(() => {
  if (!data.value) return null
  return data.value.categories.find((c) => c.id === route.params.id) || null
})


const list = computed(() => {
  return activeSub.value ? pool.value.filter(r=>r.subcategory_id===activeSub.value) : pool.value
})

onMounted(async () => {
  data.value = await loadData()
  loading.value = false
})
</script>

<style scoped>
select,.more {background:white;color:var(--primary);padding:10px;border:1px solid var(--border);border-radius:10px;margin:0 0 12px 6px}
.more {width:100%;margin:16px 0}
.sub-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
}
.sub-tabs button {
  padding: 9px 12px;
  border-radius: 18px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text-secondary);
  font-size: 14px;
  transition: all 0.15s;
}
.sub-tabs button.active {
  background: var(--mint);
  border-color: transparent;
  color: var(--primary-dark);
  font-weight: 600;
  box-shadow: var(--shadow-float);
}
.recipe-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
</style>
