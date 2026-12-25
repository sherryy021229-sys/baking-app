<template>
  <main class="page tools" v-if="job">
    <div class="split"><router-link :to="'/recipe/'+job.recipeId">‹ 配方</router-link>
      <button @click="awake ? release() : keepAwake()">{{ awake ? '关闭常亮' : '保持常亮' }}</button>
    </div>
    <PageHeading icon="timer">{{ job.title }}</PageHeading>
    <section>
      <div class="split"><b>第 {{ job.index+1 }} / {{ job.steps.length }} 步</b><small>已完成 {{ job.checked.length }} 步</small></div>
      <progress :value="job.checked.length" :max="job.steps.length"></progress>
      <p class="instruction"><StepText :parts="annotated[job.index]"/></p>
      <label><input type="checkbox" v-model="job.checked" :value="job.index"> 本步已完成</label>
      <div class="split">
        <button :disabled="!job.index" @click="job.index--">上一步</button>
        <button class="btn-primary" @click="advance">{{ job.index+1 === job.steps.length ? '完成并记录' : '完成，下一步' }}</button>
      </div>
    </section>
    <section>
      <h3>本次用量</h3>
      <small>步骤保留原文，称量请以本表为准。</small>
      <div v-for="(i,n) in job.ingredients" :key="n" class="split" :class="{focus:job.steps[job.index].includes(i.name) || (i.original && job.steps[job.index].includes(i.original))}">
        <span>{{ i.name }}<small v-if="i.note">{{ i.original }} → {{ i.note }}</small></span><b>{{ i.quantity }}{{ i.unit }}</b>
      </div>
    </section>
    <section>
      <h3>计时器</h3>
      <form class="split" @submit.prevent="addTimer">
        <input aria-label="计时名称" placeholder="如预热" v-model.trim="label">
        <input aria-label="分钟" type="number" min="0.01" max="1440" step="any" v-model.number="minutes" placeholder="分钟" required>
        <button>开始计时</button>
      </form>
      <div class="split" v-for="(timer,i) in job.timers" :key="timer.id">
        <span>{{ timer.label }}</span>
        <b>{{ remaining(timer) ? clock(remaining(timer)) : '时间到' }}</b>
        <button v-if="remaining(timer)" @click="toggle(timer)">{{ timer.end ? '暂停' : '继续' }}</button>
        <button @click="job.timers.splice(i,1)">移除</button>
      </div>
      <small>页面打开时提醒。切到后台或锁屏可能延迟，返回后按截止时间更新。</small>
    </section>
    <button @click="finish=true">直接记录结果</button>
    <button @click="discard">放弃本次制作</button>
    <dialog ref="modal" @cancel="finish=false">
      <form @submit.prevent="complete">
        <h2>本次烘焙</h2>
        <div class="split">
          <select v-model="job.result"><option>成功</option><option>待改进</option><option>失败</option></select>
          <label>评分 <select v-model="job.rating"><option v-for="s in 5" :key="s" :value="s">{{ s }} 星</option></select></label>
        </div>
        <div class="split">
          <input v-model="job.temperature" placeholder="上火 / 下火 ℃">
          <input type="number" min="0" v-model="job.duration" placeholder="烘烤分钟">
        </div>
        <div class="split">
          <input v-model="job.look" placeholder="外观">
          <input v-model="job.taste" placeholder="口感">
        </div>
        <textarea v-model="job.notes" placeholder="问题、下次改进"></textarea>
        <label><input type="checkbox" v-model="deduct"> 按本次用量扣减冰箱库存</label>
        <p v-if="deduct">{{ preview.used.map(i=>i.name+' '+i.quantity+i.unit).join('、') || '没有可扣减的库存' }}</p>
        <small>先扣临期批次，最多扣至零。过期、取之不尽和无法换算的库存不扣。保存将结束本次所有计时。</small>
        <div class="split"><button type="button" @click="finish=false">取消</button><button class="btn-primary">保存记录</button></div>
      </form>
    </dialog>
  </main>
  <main class="page" v-else><router-link to="/">本次制作已结束，返回首页</router-link></main>
</template>

<script setup>
import PageHeading from '../components/PageHeading.vue'
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import StepText from '../components/StepText.vue'
import { sessions, remaining, uid, cost } from '../utils/kitchen'
import { consume, readStock, saveStock, today } from '../utils/pantry'
import { saveRecord, getRecords } from '../utils/storage'
const route = useRoute(), router = useRouter()
const job = computed(() => sessions.value[route.params.id])
import { firstTerms } from '../utils/terms'
const annotated = computed(()=>firstTerms(job.value.steps))
const label = ref(''), minutes = ref(''), awake = ref(false), finish = ref(false)
const modal = ref(null), deduct = ref(true), preview = ref({used:[]})
let lock
async function keepAwake() {
  try {
    lock = await navigator.wakeLock.request('screen')
    awake.value = true
    lock.addEventListener('release', () => { awake.value = false })
  } catch { alert('当前环境无法开启屏幕常亮') }
}
function release() { lock?.release() }
onUnmounted(release)
function advance() {
  const j = job.value
  if (!j.checked.includes(j.index)) j.checked.push(j.index)
  if (j.index+1 < j.steps.length) j.index++
  else finish.value = true
}
function clock(s) { return Math.floor(s/60)+':'+String(s%60).padStart(2,'0') }
function addTimer() {
  job.value.timers.push({id:uid(),label:label.value || '第'+(job.value.index+1)+'步',end:Date.now()+Math.round(minutes.value*60000)})
  minutes.value = label.value = ''
}
function toggle(t) {
  if (t.end) { t.left=remaining(t); t.end=null }
  else t.end=Date.now()+t.left*1000
}
watch(finish, open => {
  if (!open) return modal.value.close()
  preview.value = consume(readStock(),job.value.ingredients)
  modal.value.showModal()
})
onMounted(()=>{ if (job.value && route.query.finish) finish.value=true })
function discard() {
  if (!confirm('放弃制作和计时？不会扣库存。')) return
  delete sessions.value[route.params.id]
  router.replace('/')
}
function complete() {
  const j = job.value
  if (!j || getRecords().some(r=>r.id===j.id)) return
  const stock = readStock()
  const {next,used} = consume(stock,j.ingredients)
  if (deduct.value && JSON.stringify(next)!==JSON.stringify(preview.value.next)) {
    preview.value={next,used}
    return alert('库存已更新，请重新确认')
  }
  try {
    if (deduct.value) saveStock(next)
    saveRecord({id:j.id,recipe_id:j.recipeId,recipe_title:j.title,date:today(),
      result:j.result, rating:j.rating, temperature:j.temperature, duration:j.duration,
      notes:j.notes, ingredients:j.ingredients, steps:j.steps, settings:j.settings,
      look:j.look,taste:j.taste,cost:cost(j.ingredients,j.settings.extra), used:deduct.value ? used : []})
  } catch {
    if (deduct.value) saveStock(stock)
    return alert('保存失败，请检查浏览器存储空间')
  }
  delete sessions.value[j.recipeId]
  router.replace('/records')
}
</script>
<style scoped>
.instruction {font-size:22px;line-height:1.8;margin:20px 0;white-space:pre-wrap}
progress {width:100%;accent-color:var(--primary)}
.focus {color:var(--primary-dark);background:var(--primary-light);padding:8px;border-radius:8px}
dialog {margin:auto;border:0;border-radius:18px;padding:20px;width:min(92%,460px);color:inherit}
dialog::backdrop {background:#20170c77}
</style>
