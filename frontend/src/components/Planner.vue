<template>
  <div class="tools">
    <section>
      <h3>调整配方</h3>
      <div class="split">
        <select v-model="plan.mode" aria-label="换算方式">
          <option>份数</option><option>成品个数</option><option>食材余量</option><option>模具</option>
        </select>
        <input v-if="plan.mode==='份数'" v-model.number="plan.batch" type="number" min="0.01" step="any" aria-label="份数">
        <span v-if="plan.mode==='份数'">倍原方</span>
      </div>
      <div v-if="plan.mode==='成品个数'" class="split">
        <label>原方个数<input type="number" min="1" v-model.number="plan.originalCount"></label>
        <label>目标个数<input type="number" min="1" v-model.number="plan.targetCount"></label>
      </div>
      <template v-if="plan.mode==='食材余量'">
        <select v-model.number="plan.index" @change="plan.amount=''">
          <option v-for="(i,n) in choices" :key="n" :value="n">{{ i.name }} · 原方 {{ i.quantity }}{{ i.unit }}</option>
        </select>
        <div class="split">
          <input type="number" v-model.number="plan.amount" placeholder="可用量" min="0" step="any">
          <span>{{ chosen.unit }}</span>
          <button v-if="stockAmount" @click="plan.amount=stockAmount">用库存 {{ stockAmount }}</button>
        </div>
        <small v-if="!stockAmount">可输入实际余量，取之不尽或无同单位库存时无法自动反推。</small>
      </template>
      <template v-if="plan.mode==='模具'">
        <small>长度单位保持一致，圆模填直径。等高时按面积比，不等高按体积比，原模具按一个计算。</small>
        <div v-for="(m,n) in plan.molds" :key="n">
          <label>{{ n ? '目标模具' : '原方模具' }}</label>
          <div class="split">
            <select v-model="m.shape"><option>圆</option><option>方</option></select>
            <input type="number" v-model.number="m.width" :placeholder="m.shape==='圆'?'直径':'长'" aria-label="直径或长">
            <input v-if="m.shape==='方'" type="number" v-model.number="m.depth" placeholder="宽">
            <input type="number" v-model.number="m.height" placeholder="高" aria-label="高度">
          </div>
        </div>
        <label>目标模具数量<input type="number" min="1" v-model.number="plan.count"></label>
      </template>
      <template v-if="sugars.length">
        <div class="split"><label>减糖 {{ plan.cut }}%</label><input type="range" min="0" max="80" step="5" v-model.number="plan.cut"></div>
        <label v-for="s in sugars" :key="s"><input type="checkbox" v-model="plan.sugars" :value="s"> {{ s }}　</label>
        <template v-if="plan.cut && valid">
          <small v-for="i in sugarChanges" :key="i.name">{{ i.name }} · {{ i.before }} → {{ i.quantity }}{{ i.unit }}</small>
          <small v-for="i in sugarTotals" :key="i.unit">合计 {{ i.quantity }}{{ i.unit }}</small>
          <small>减糖可能影响打发、组织与上色。用于反推的糖以减糖后的比例计算。</small>
        </template>
      </template>
      <p v-if="valid">换算系数 × {{ factor.toFixed(3) }}</p>
      <p v-else>请填入有效的正数。当前仍显示原方。</p>
    </section>
    <section>
      <details>
        <summary>制作成本 · {{ estimate.missing.length ? '已计价部分' : '合计' }} ¥{{ estimate.total.toFixed(2) }}</summary>
        <small>按包装净含量与价格计算，单价保存在本机。未填价格的食材不计入。</small>
        <div v-for="(i,n) in priced" :key="n" class="price-row">
          <b>{{ i.name }} · {{ i.quantity }}{{ i.unit }}</b>
          <span v-if="prices[priceKey(i)].amount>0 && prices[priceKey(i)].yuan!=='' && prices[priceKey(i)].yuan>=0">
            ¥{{ (i.quantity*prices[priceKey(i)].yuan/prices[priceKey(i)].amount).toFixed(2) }}
          </span>
          <div class="split">
            <label>每包（{{ i.unit }}）<input type="number" min="0" step="any" v-model.number="prices[priceKey(i)].amount" placeholder="净含量"></label>
            <label>价格（元）<input type="number" min="0" step="any" v-model.number="prices[priceKey(i)].yuan" placeholder="每包价格"></label>
          </div>
        </div>
        <small v-if="estimate.missing.length">未计价 · {{ estimate.missing.join('、') }}</small>
        <label>包装与能耗（元）<input type="number" min="0" step="any" v-model.number="plan.extra"></label>
        <div class="split">成品数<input type="number" min="1" v-model.number="plan.outputs">
          <b v-if="plan.outputs>0">每个 ¥{{ (estimate.total/plan.outputs).toFixed(2) }}</b></div>
      </details>
    </section>
  </div>
</template>
<script setup>
import { reactive, computed, watch } from 'vue'
import { available,normalize,readStock,totals,key,unlimited,round } from '../utils/pantry'
import { prices,priceKey,cost } from '../utils/kitchen'
const props=defineProps({recipe:Object,actual:Array})
const emit=defineEmits(['update'])
const original=props.recipe.ingredients
const choices=[...totals(original).values()]
const stock=available(readStock())
const sugars=[...new Set(original.filter(i=>/糖$|糖粉/.test(i.name)).map(i=>i.name))]
const mold=()=>({shape:'圆',width:'',depth:'',height:1})
const plan=reactive({mode:'份数',batch:1,index:0,amount:'',molds:[mold(),mold()],count:1,cut:0,sugars:[...sugars]})
defineExpose({setFactor(value){plan.mode='份数';plan.batch=value}})
plan.outputs=1
plan.originalCount=1
plan.targetCount=1
watch(()=>[plan.mode,plan.targetCount],()=>{
  if(plan.mode==='成品个数') plan.outputs=plan.targetCount
})
plan.extra=0
const chosen=computed(()=>choices[plan.index])
const stockAmount=computed(()=>unlimited(stock,chosen.value)?0:stock.get(key(chosen.value))?.quantity)
const ratio=i=>plan.sugars.some(s=>normalize({...i,name:s}).name===normalize(i).name)?1-plan.cut/100:1
function volume(m) {
  if (!(m.width>0 && m.height>0 && (m.shape==='圆'||m.depth>0))) return NaN
  return m.height*m.width*(m.shape==='圆'?Math.PI*m.width/4:m.depth)
}
const factor=computed(()=>{
  if(plan.mode==='成品个数') return [plan.originalCount,plan.targetCount].every(n=>Number.isInteger(n)&&n>0)?plan.targetCount/plan.originalCount:NaN
  if(plan.mode==='模具') return Number.isInteger(plan.count)?volume(plan.molds[1])*plan.count/volume(plan.molds[0]):NaN
  if(plan.mode==='食材余量') return plan.amount/(chosen.value.quantity*ratio(chosen.value))
  return plan.batch
})
const valid=computed(()=>Number.isFinite(factor.value)&&factor.value>0)
const adjusted=computed(()=>original.map(i=>({...i,quantity:valid.value && i.scalable ? round(i.quantity*factor.value*ratio(i)):i.quantity})))
const priced=computed(()=>[...totals(props.actual.map(i=>i.stock||i)).values()])
watch(priced,rows=>{
  for(const i of rows) prices.value[priceKey(i)] ??= {amount:'',yuan:''}
},{immediate:true,flush:'sync'})
const sugarChanges=computed(()=>adjusted.value.flatMap((i,n)=>sugars.includes(i.name)
  ? [{...i,before:round(original[n].quantity*factor.value)}] : []))
const sugarTotals=computed(()=>{
  const sums=new Map()
  for(const i of sugarChanges.value) {
    const {unit,quantity}=normalize(i)
    sums.set(unit,round((sums.get(unit)||0)+quantity))
  }
  return [...sums].map(([unit,quantity])=>({unit,quantity}))
})
const estimate=computed(()=>cost(priced.value,plan.extra))
watch([adjusted,plan,valid],()=>emit('update',{ingredients:adjusted.value,valid:valid.value,
  settings:JSON.parse(JSON.stringify({...plan,factor:factor.value}))}),{deep:true,immediate:true})
</script>
<style scoped>
.price-row {padding-top:14px;border-top:1px solid var(--border);margin:10px 0}
.price-row span {float:right;color:var(--primary)}
</style>
