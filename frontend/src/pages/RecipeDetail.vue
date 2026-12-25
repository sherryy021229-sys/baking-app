<template>
  <template v-if="recipe">
      <Toolbox :recipe="recipe" :actual="shortages.actual" :items="scaledIngredients" :swaps="swaps"
        :weight="eggWeight" :valid="adjustment.valid" :factor="adjustment.settings.factor"
        @replace="replaceItem" @reset="swaps={}" @update="adjustment=$event"/>
  <div class="page" v-show="!route.query.tool">
    <!-- 封面 -->
    <button class="back" @click="goBack">← 返回</button>

    <div class="body">
      <h1 class="title">{{ recipe.title }}</h1>
      <span v-if="recipe.machine" class="machine">（{{ recipe.machine }}）按原方步骤判断</span>
      <p class="level"><b>{{ recipe.difficulty.label }} · {{ recipe.difficulty.level }}/5</b>　{{ recipe.difficulty.reason }}</p>
      <div class="meta">
        <span class="cooked">{{ recipe.ingredients.length }} 种食材 · {{ recipe.steps.length }} 步</span>
        <RecipeSource v-if="recipe.id.startsWith('corpus-')" :recipe="recipe"/>
        <a v-else-if="recipe.source_url" :href="recipe.source_url" target="_blank" class="src">来源 ↗</a>
      </div>

      <div class="recipe-actions">
        <Energy :items="shortages.actual" :egg-weight="eggWeight" :outputs="adjustment.settings.outputs"/>
        <button class="launch" @click="openTools()"><b>烘焙工具箱</b><span>换算、替代与成本 ›</span></button>
      </div>

      <p v-if="adjustment.settings.factor!==1 || adjustment.settings.cut" class="level">
        {{ adjustment.valid ? '本次用量 × '+ Number(adjustment.settings.factor.toFixed(3))+' · 减糖 '+adjustment.settings.cut+'%' : '请在工具箱补全参数，当前显示原方。' }}
      </p>
      <div class="tools split">
        <button class="btn-primary" :disabled="!adjustment.valid && !sessions[recipe.id]" @click="begin()">{{ sessions[recipe.id] ? '继续上次制作' : '开始制作' }}</button>
        <button @click="copyRecipe" :disabled="!adjustment.valid">另存配方</button>
        <router-link v-if="recipe.id.startsWith('mine-')" :to="'/editor?edit='+recipe.id">编辑</router-link>
      </div>
      <p v-if="sessions[recipe.id]" class="cooked">继续制作会使用上次保存的用量。要用新配方，请先结束上次制作。</p>
      <section class="card">
        <router-link to="/fridge" class="src">管理冰箱 ›</router-link>
        <h3 class="block-title">还缺什么</h3>
        <label v-if="scaledIngredients.some(i=>/^(室温鸡蛋|鸡蛋|全蛋|蛋|全蛋液|鸡蛋液|蛋液)$/.test(i.name))" class="cooked">每个鸡蛋去壳约
          <input class="num" type="number" min="1" max="200" v-model.number="weight"> 克（默认 50）</label>
        <Shortages editable :result="shortages" :recipe-id="recipe.id" @choose="choose"/>
      </section>
      <section class="card">
        <h3 class="block-title">食材</h3>
        <ul class="ings">
          <li v-for="(ing, idx) in shortages.actual" :key="idx" class="ing-row">
            <div class="ing-main">
              <span class="ing-name">{{ ing.name }}</span>
              <span class="ing-amount">
                {{ formatQty(ing.quantity) }}{{ ing.unit }}
                <em v-if="!ing.scalable" class="tip-text">按原方</em>
              </span>
            </div>
            <div v-if="previews[idx]?.text" class="ing-sub">
              <span>{{ previews[idx].text }}</span>
              <button class="swap-link" @click="openTools(previews[idx].source)">替代详情 ›</button>
            </div>
          </li>
        </ul>
      </section>

      <!-- 步骤 -->
      <section class="card">
        <h3 class="block-title">步骤（原方）</h3>
        <p v-if="adjustment.settings.factor !== 1 || adjustment.settings.cut" class="cooked">步骤中的数字保留原文，食材用量请以上方换算结果为准。</p>
        <ol class="steps">
          <li v-for="(s, i) in recipe.steps" :key="i">
            <span class="step-num">{{ i + 1 }}</span>
            <StepText class="step-text" :parts="annotated[i]"/>
          </li>
        </ol>
      </section>

      <button class="btn-primary record-btn" @click="begin(true)" :disabled="!adjustment.valid">记录本次制作</button>
      <button class="shop-btn" @click="buyAll">忽略库存，购买全部食材</button>
      <button class="fav-btn" :class="{ active: isFav }" @click="toggleFav">
        {{ isFav ? '已加入想做清单' : '♡ 想做' }}
      </button>
    </div>
  </div>
  </template>
  <div v-else class="tip">加载中…</div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { loadData, getRecipeById } from '../utils/api'
import RecipeSource from '../components/RecipeSource.vue'
import Toolbox from '../components/Toolbox.vue'
import Energy from '../components/Energy.vue'
import { sessions, start } from '../utils/kitchen'
import { isFavorite, toggleFavorite, addToShoppingList } from '../utils/storage'
import { available, readStock } from '../utils/pantry'
import StepText from '../components/StepText.vue'
import Shortages from '../components/Shortages.vue'

import { findSubstitution,resolve,alternatives } from '../utils/substitutions'

const route = useRoute()
const router = useRouter()
const recipe = ref(null)
import { firstTerms } from '../utils/terms'
const annotated = computed(()=>firstTerms(recipe.value.steps))
const isFav = ref(false)

const adjustment = ref({settings:{},ingredients:[],valid:false})
const scaledIngredients = computed(()=>adjustment.value.ingredients)

onMounted(async () => {
  const data = await loadData()
  recipe.value=getRecipeById(data,route.params.id)
  if (recipe.value) isFav.value = isFavorite(recipe.value.id)
})

function goBack() {
  router.back()
}

function toggleFav() {
  if (!recipe.value) return
  isFav.value = toggleFavorite(recipe.value.id)
}

const inventory = available(readStock())
function buyAll() {
  addToShoppingList(shortages.value.actual.map(i=>i.stock||i), recipe.value.id)
  router.push('/shopping')
}
const decisions = ref({})
const weight = ref(50)
function choose(id,on) {
  decisions.value[id]=on
}
const swaps=ref({})
const eggWeight=computed(()=>weight.value>=1 && weight.value<=200 ? weight.value : 50)
function replaceItem(index,name){
  if(swaps.value[index]===name) delete swaps.value[index]
  else swaps.value[index]=name
  decisions.value={}
}
const chosenIngredients=computed(()=>scaledIngredients.value.flatMap((i,n)=>{
  if(!swaps.value[n]) return i
  const choice=alternatives(i,recipe.value,eggWeight.value).find(o=>o.name===swaps.value[n])
  if(!choice) return i
  return (choice.parts || [choice]).map(({name,unit,quantity},part)=>({
    name,unit,quantity,scalable:true,original:i.name,note:part===0?choice.note:'',manual:true
  }))
}))
const shortages = computed(() => resolve(recipe.value,chosenIngredients.value,inventory,decisions.value,eggWeight.value))

const previews=computed(()=>shortages.value.actual.map(i=>{
  const source=i.original ? scaledIngredients.value.find(x=>x.name===i.original) : i
  if(!source) return
  if(i.original) return {source,text:'原方用料 · '+i.original}
  const options=alternatives(i,recipe.value,eggWeight.value).filter(o=>!o.egg)
  const tip=findSubstitution(i.name,i.unit,i.quantity,eggWeight.value)
  if(!options.length) return tip ? {source,text:tip.split('。')[0]} : null
  const first=options[0]
  const names=first.parts ? first.parts.map(p=>p.name+' '+p.quantity+p.unit).join(' + ') :
    options.slice(0,2).map(o=>o.name).join('、')+(options.length>2?'等':'')
  return {source,text:(first.risk?'可试用':'可用')+names+(first.risk?'，先确认用途':'')}
}))
function openTools(item) {
  const index=scaledIngredients.value.indexOf(item)
  router.push({path:route.path,query:index>=0?{tool:'swap',item:index}:{tool:'scale'}})
}
function formatQty(q) {
  if (!q || q === 0) return ''
  return q
}

function begin(finish=false) {
  const r=recipe.value
  if (!sessions.value[r.id]) start(r,shortages.value.actual,adjustment.value.settings)
  router.push('/make/'+r.id+(finish===true?'?finish=1':''))
}
function copyRecipe() {
  sessionStorage.setItem('recipe-copy',JSON.stringify({...recipe.value,ingredients:shortages.value.actual}))
  router.push('/editor')
}
</script>

<style scoped>
.body .tools.split {margin:12px 0 20px;gap:16px}
.body .tools.split .btn-primary {flex:1;font-size:16px}
.body .card > .src:first-child {float:right;padding:0}
.level {color:var(--text-secondary);margin-top:10px;font-size:15px;line-height:1.8;text-wrap:pretty}
.level b {color:var(--primary-dark);white-space:nowrap;background:linear-gradient(transparent 65%,var(--mint) 65%)}

.recipe-actions {background:var(--surface);box-shadow:var(--shadow-card);border-radius:var(--radius-md);padding:0 16px}
.recipe-actions .energy {padding:14px 0;margin:0}
.body .meta .cooked {color:var(--text-secondary);font-size:14px}
.launch {display:flex;flex-wrap:wrap;gap:6px;justify-content:space-between;align-items:center;text-align:left;width:100%;padding:15px 0;border-top:1px solid var(--border);color:var(--primary);font-size:15px}
.launch span {font-size:14px;color:var(--text-secondary)}
.body .card .ing-sub,.body .card .src,.body .cooked {font-size:15px;color:var(--primary);line-height:1.7}
.body .card .src {padding:5px 0;text-decoration:underline;text-underline-offset:4px}
.body .block-title {font-size:18px}
.body .ings li,.body .step-text {font-size:17px;line-height:1.85;white-space:pre-line;overflow-wrap:anywhere}
.body .ing-amount {color:var(--text)}
.body .meta {flex-wrap:wrap}

.back { color: var(--primary); font-weight: 600; padding: 6px 0; }
.body {
  padding-top: 16px;
}
.title {
  font-size: 26px;
  overflow-wrap:anywhere;
  font-weight: 800;
  line-height: 1.4;
  letter-spacing: -0.3px;
}
.meta {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 10px 0 16px;
}
.cooked {
  color: var(--text-secondary);
  font-size: 13px;
}
.src {
  margin-left: auto;
  color: var(--primary);
  font-size: 13px;
}
.card {
  background: var(--surface);
  border-radius: var(--radius-md);
  padding: 16px;
  margin-bottom: 14px;
  box-shadow: var(--shadow-card);
}
.block-title {
  font-size: 15px;
  font-weight: 700;
  margin-bottom: 12px;
}
.scale-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  flex-wrap: wrap;
}
.scale-label {
  color: var(--text-secondary);
}
.scale-arrow {
  color: var(--primary);
  font-weight: 700;
}
.num {
  width: 72px;
  padding: 8px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  font-size: 15px;
  text-align: center;
  color: var(--text);
}
.num:focus {
  outline: none;
  border-color: var(--primary);
}
.scale-unit {
  color: var(--text-secondary);
}
.scale-info {
  color: var(--text-secondary);
  font-size: 13px;
  margin-top: 10px;
}
.scale-info strong {
  color: var(--primary);
  font-size: 15px;
}
.ings {
  list-style: none;
}
.ings li {
  display: flex;
  flex-direction: column;
  padding: 9px 0;
  font-size: 14px;
  border-bottom: 1px dashed var(--border);
}
.ings li:last-child {
  border-bottom: none;
}
.ing-main {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.ing-name {
  font-weight: 500;
}
.ing-amount {
  color: var(--text-secondary);
  font-weight: 600;
}
.body .card .ing-sub{display:flex;align-items:center;flex-wrap:wrap;gap:4px 12px;color:var(--text-secondary);margin-top:5px}
.ing-sub span{flex:1 1 160px}
.swap-link{font-size:15px;color:var(--primary);background:var(--primary-light);border-radius:10px;padding:8px 10px}
.ings .ing-main{font-size:17px;gap:12px}
.ings li.ing-row{padding:14px 0}
.tip-text {
  color: var(--text-tertiary);
  font-style: normal;
  font-size: 12px;
  font-weight: 400;
}
.steps {
  list-style: none;
}
.steps li {
  display: flex;
  gap: 10px;
  margin-bottom: 12px;
}
.step-num {
  flex-shrink: 0;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--primary-light);
  color: var(--primary);
  font-size: 12px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}
.step-text {
  line-height: 1.6;
  font-size: 14px;
}
.record-btn {
  width: 100%;
  margin-top: 4px;
}
.fav-btn {
  width: 100%;
  margin-top: 10px;
  padding: 12px;
  border-radius: var(--radius-md);
  border: 1.5px solid var(--border);
  background: var(--surface);
  color: var(--text-secondary);
  font-size: 15px;
  font-weight: 600;
  transition: all 0.15s;
}
.fav-btn.active {
  border-color: var(--primary);
  color: var(--primary);
  background: var(--primary-light);
}
.shop-btn {
  width: 100%;
  margin-top: 10px;
  padding: 12px;
  border-radius: var(--radius-md);
  border: 1.5px solid var(--primary);
  background: var(--surface);
  color: var(--primary);
  font-size: 15px;
  font-weight: 600;
  transition: all 0.15s;
}
.shop-btn:active {
  background: var(--primary-light);
}
</style>
