<template>
  <div class="page">
    <PageHeading icon="note">我的烘焙记录</PageHeading>
    <div class="summary-card">
      <div class="summary-num">{{ records.length }}</div>
      <div class="summary-label">累计烘焙次数</div>
      <button class="export-btn" @click="exportRecords">导出备份</button>
    </div>

    <div v-if="!records.length" class="empty-state">
      <p>还没有记录，去食谱详情页点「记录本次制作」吧</p>
    </div>
    <ul v-else class="record-list">
      <li v-for="r in records" :key="r.id" class="record-item tools">
        <div class="r-left">
          <div class="r-title">{{ r.recipe_title }}</div>
          <div class="r-date">{{ r.date }}</div>
          <details v-if="r.ingredients">
            <summary>{{ r.result }} · {{ r.rating }} 星 · 查看记录</summary>
            <p>{{ r.settings.mode }} × {{ Number(r.settings.factor.toFixed(3)) }} · 减糖 {{ r.settings.cut }}%</p>
            <p v-if="r.settings.mode==='模具'">{{ r.settings.molds.map(m=>m.shape+' '+[m.width,m.shape==='方'?m.depth:null,m.height].filter(Boolean).join('×')+'cm').join(' → ') }} · {{ r.settings.count }} 个</p>
            <p>{{ r.temperature ? r.temperature+'℃' : '' }} {{ r.duration ? r.duration+'分钟' : '' }}</p>
            <p>{{ r.ingredients.map(i=>i.name+i.quantity+i.unit).join('、') }}</p>
            <p>制作费用 ¥{{ r.cost.total.toFixed(2) }}{{ r.cost.missing.length ? '（部分未计价）' : '' }}</p>
            <input v-model="r.look" placeholder="外观">
            <input v-model="r.taste" placeholder="口感">
            <input v-model="r.temperature" placeholder="上火 / 下火 ℃">
            <input v-model="r.duration" type="number" placeholder="烘烤分钟">
            <p>实际扣减 · {{ r.used.map(i=>i.name+i.quantity+i.unit).join('、') || '无' }}</p>
            <textarea v-model="r.notes" placeholder="下次改进"></textarea>
            <button @click="update(r)">保存笔记</button>
            <button @click="repeat(r)">按这次用量复做</button>
          </details>
        </div>
        <button class="del" @click="remove(r.id)">删除</button>
      </li>
    </ul>
  </div>
</template>

<script setup>
import PageHeading from '../components/PageHeading.vue'
import { ref, onMounted } from 'vue'
import { getRecords, removeRecord, exportRecords, updateRecord } from '../utils/storage'
import { sessions,start } from '../utils/kitchen'
import { useRouter } from 'vue-router'
const router=useRouter()
function update(r) {
  updateRecord(r)
  alert('已保存')
}
function repeat(r) {
  if (sessions.value[r.recipe_id]) return alert('已有制作进度，请先从首页继续或结束它')
  start({id:r.recipe_id,title:r.recipe_title,steps:r.steps},r.ingredients,r.settings)
  router.push('/make/'+r.recipe_id)
}

const records = ref([])

onMounted(() => {
  records.value = getRecords()
})

function remove(id) {
  removeRecord(id)
  records.value = getRecords()
}
</script>

<style scoped>
.summary-card {
  background:var(--surface);box-shadow:var(--shadow-card);
  color: var(--primary-dark);
  border-radius: var(--radius-md);
  padding: 20px;
  margin-bottom: 16px;
  display: flex;
  align-items: center;
  gap: 12px;

}
.summary-num {
  font-size: 32px;
  font-weight: 800;
  line-height: 1;
}
.summary-label {
  font-size: 14px;
  opacity: 0.9;
}
.export-btn {
  margin-left: auto;
  padding: 8px 14px;
  border-radius: 20px;
  background: var(--primary-light);
  color: var(--primary);
  font-size: 13px;
  font-weight: 600;
}
.record-list {
  list-style: none;
}
.record-item {
  background: var(--surface);
  border-radius: var(--radius-md);
  padding: 14px 16px;
  margin-bottom: 10px;
  box-shadow: var(--shadow-card);
  display: flex;
  align-items: center;
  gap: 10px;
}
.r-title {
  font-weight: 600;
  font-size: 15px;
}
.r-left { min-width:0; overflow-wrap:anywhere }
.r-date {
  color: var(--text-tertiary);
  font-size: 13px;
  margin-top: 6px;
}
.del {
  margin-left: auto;
  color: var(--text-tertiary);
  font-size: 13px;
}
.del:active {
  color: var(--danger);
}
</style>
