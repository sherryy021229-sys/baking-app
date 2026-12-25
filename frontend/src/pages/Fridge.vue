<template>
  <main class="page">
    <PageHeading icon="fridge">我的冰箱<template #action><router-link to="/shopping">购物清单 ›</router-link></template></PageHeading>
    <p v-if="soon.length" class="expired">今天至未来 3 天到期 · {{ soon.map(i => i.name + ' ' + i.expiry.slice(5)).join('、') }}</p>
    <section>
      <form @submit.prevent="save">
        <div class="fields">
          <input v-model.trim="form.name" list="foods" placeholder="食材名称" aria-label="食材名称" required maxlength="40">
          <datalist id="foods"><option v-for="name in names" :key="name" :value="name"/></datalist>
          <input :disabled="form.unlimited" v-model.number="form.quantity" type="number" min="0.001" max="1000000" step="any" placeholder="数量" aria-label="数量" required>
          <select :disabled="form.unlimited" v-model="form.unit" aria-label="单位"><option v-for="u in units" :key="u">{{ u }}</option></select>
        </div>
        <div class="quick">
          <button v-for="name in common" :key="name" type="button" @click="pick(name)">{{ name }}</button>
        </div>
        <label class="supply"><input type="checkbox" v-model="form.unlimited">取之不尽 · 无需填写库存量，制作后不扣减</label>
        <div class="row">
          <label>到期日（可选）<input type="date" v-model="form.expiry"></label>
          <button v-if="form.id" type="button" @click="form = blank()">取消</button>
          <button class="btn-primary" :disabled="!form.name">{{ form.id ? '保存' : '入库' }}</button>
        </div>
      </form>
      <p v-if="!stock.length">先录入家里已有的食材，面粉、糖和盐也算。</p>
      <div v-for="i in sorted" :key="i.id" class="line">
        <span>{{ i.name }}<small v-if="i.expiry" :class="{ expired: i.expiry < date }">{{ i.expiry < date ? '已过期，不参与匹配' : i.expiry + ' 到期' }}</small></span>
        <b>{{ i.unlimited ? '∞ 取之不尽' : i.quantity + i.unit }}</b>
        <button @click="edit(i)">编辑</button><button @click="remove(i)">删除</button>
      </div>
    </section>
    <header><h2>今天能做什么</h2><select v-model="category" aria-label="食谱分类">
      <option value="">全部分类</option><option v-for="c in data.categories" :key="c.id" :value="c.id">{{ c.name }}</option>
    </select></header>
    <input class="search" v-model.trim="query" placeholder="筛选食谱、分类或食材" aria-label="筛选食谱">
    <nav><button v-for="(label,i) in ['全部','可以做','差一种']" :key="label" :class="{active:filter===i}" @click="filter=i">{{ label }} {{ groups[i].length }}</button></nav>
    <p>按一份原方分别匹配。不同食谱共用同一份库存，清单不会预留或扣减库存。</p>
    <p v-if="error">{{ error }}</p>
    <p v-else-if="!groups[filter].length">暂无匹配，试试补充库存或切换筛选条件。</p>
    <section v-for="{recipe,result} in groups[filter].slice(0,limit)" :key="recipe.id">
      <small>{{ recipe.subcategoryName }} · {{ recipe.difficulty.label }} {{ recipe.difficulty.level }}/5 · 已备齐 {{ result.total-result.count }}/{{ result.total }} 种</small>
      <router-link class="title" :to="'/recipe/'+recipe.id">{{ recipe.title }} ›</router-link>
      <span v-if="recipe.machine" class="machine">（{{ recipe.machine }}）</span>
      <Shortages :recipe-id="recipe.id" :result="result"/>
    </section>
    <button class="more" v-if="groups[filter].length>limit" @click="limit+=10">查看更多</button>
  </main>
</template>
<script setup>
import PageHeading from '../components/PageHeading.vue'
import { computed, ref, shallowRef, onMounted, watch } from 'vue'
import { loadData, searchRecipes } from '../utils/api'
import { available, expiring, readStock, saveStock, today, units } from '../utils/pantry'
import { resolve } from '../utils/substitutions'
import Shortages from '../components/Shortages.vue'

const data = shallowRef({ recipes: [], categories: [] })
const error = ref('')
onMounted(async () => {
  try { data.value = await loadData() } catch (e) { error.value = e.message }
})
const common = ['鸡蛋','低筋面粉','高筋面粉','黄油','细砂糖','牛奶','盐','酵母','水']
const names = computed(() => [...new Set(data.value.recipes.flatMap(r => r.ingredients.map(i => i.name)))])
const date = today()
const stock = ref(readStock())
const soon = computed(() => expiring(stock.value))
const sorted = computed(() => [...stock.value].sort((a,b) => (a.expiry || '9999').localeCompare(b.expiry || '9999')))
const blank = () => ({ name: '', quantity: '', unit: '克', expiry: '' })
const form = ref(blank())
function pick(name) {
  form.value.name = name
  form.value.unit = name === '鸡蛋' ? '个' : '克'
}
function commit(items) {
  saveStock(items)
  stock.value = items
  form.value = blank()
}
function save() {
  const i = form.value
  if (!i.name || (!i.unlimited && !(i.quantity > 0))) return
  if (i.unlimited) i.quantity = 0
  commit([...stock.value.filter(r => r.id !== i.id), { ...i, id: i.id || crypto.randomUUID?.() || String(Date.now()) }])
}
function edit(i) {
  form.value = { ...i }
  window.scrollTo(0,0)
}
function remove(i) {
  if (confirm('删除这批' + i.name + '？')) commit(stock.value.filter(r => r.id !== i.id))
}
const filter = ref(0), category = ref(''), query = ref(''), limit = ref(10)
watch([filter,category,query], () => { limit.value = 10 })
const inventory = computed(() => available(stock.value))
const groups = computed(() => {
  const recipes = query.value ? searchRecipes(data.value, query.value) : data.value.recipes
  const all = recipes.filter(r => !category.value || r.category_id === category.value)
    .map(recipe => ({recipe, result: resolve(recipe, recipe.ingredients, inventory.value)}))
    .sort(({result:a},{result:b}) => a.count - b.count || b.total - a.total)
  return [all, all.filter(r => r.result.ready), all.filter(r => r.result.count === 1 && r.result.missing.length)]
})
</script>
<style scoped>
.supply { display:flex; align-items:center; gap:8px; margin:12px 0; color:var(--primary) }
.supply input { accent-color:var(--primary); width:18px; height:18px }
header,.row,.line,nav,.quick {display:flex;align-items:center;gap:10px}
header,.row {justify-content:space-between}
header {margin-bottom:14px}
h1 {font-size:24px} h2 {font-size:19px}
a,button:where(:not(.btn-primary)) {color:var(--primary);font-size:14px}
.btn-primary:disabled {background:var(--border);color:var(--text-secondary);cursor:default}
section {background:white;border-radius:16px;padding:16px;margin-bottom:14px;box-shadow:var(--shadow-card)}
.fields {display:grid;grid-template-columns:1.5fr 1fr 78px;gap:6px}
input,select {min-width:0;border:1px solid var(--border);border-radius:10px;padding:10px;font:inherit;font-size:14px;background:white;color:inherit}
.search {width:100%}
.quick button {border:1px solid var(--border)}
.quick,nav {flex-wrap:wrap;margin:12px 0;gap:6px}
.quick button,nav button {padding:7px 10px;background:var(--bg);color:var(--text-secondary);border-radius:20px}
nav button {background:white;min-height:40px;flex:auto;border-radius:10px}
nav .active {background:var(--mint);color:var(--primary-dark);font-weight:700}
label,small,p {font-size:14px;color:var(--text-secondary);line-height:1.6}
label input,small {display:block}
.row {margin-bottom:12px}
.line {padding:10px 0;border-top:1px solid var(--border);font-size:14px;flex-wrap:wrap}
.line span {overflow-wrap:anywhere;max-width:45%}
b {margin-left:auto}
.expired {color:var(--danger)}
.title {display:block;font-weight:700;font-size:17px;color:var(--text);margin-top:4px}
p {margin:10px 0}
.more {width:100%;padding:12px}
</style>
