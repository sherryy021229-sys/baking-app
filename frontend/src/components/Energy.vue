<template>
  <details class="energy">
    <summary>{{ missing.length ? '已知食材热量' : '整份热量估算' }}<strong>{{ label(total) }}</strong></summary>
    <div class="line">
      <label>均分成 <input aria-label="热量均分个数" type="number" min="1" step="1" v-model.number="count"> 个</label>
      <b>每个 {{ count>0 && Number.isInteger(count) ? label(total/count) : '—' }}</b>
    </div>
    <p v-if="missing.length">未计入 {{ missing.map(i=>i.name).join('、') }}，可在下方补填。</p>
      <p>按包装补填千卡，改份量会自动换算。若包装写的是千焦，先除以 4.184。</p>
      <div v-for="(row,n) in rows" :key="n" class="entry">
        <div class="line"><span>{{ row.name }} · {{ row.quantity }}{{ row.unit }}</span>
          <b>{{ row.kcal===null?'未计入':Math.round(row.kcal)+' 千卡' }}</b></div>
        <label class="line"><span>每 {{ row.basis }} {{ row.base.unit }}（千卡）</span>
          <input type="number" min="0" step="any" :placeholder="row.placeholder" v-model.number="edits[row.code]">
        </label>
      </div>
      <button @click="edits={}">恢复估算值</button>
      <p>按常见原料粗估，不扣烘烤损耗。蛋白、蛋黄每个约 33、17 克，牛奶等每毫升约 1 克，植物油约 0.92 克。品牌和实际重量会影响结果。</p>
      <a href="https://fdc.nal.usda.gov/" target="_blank" rel="noopener">查阅 USDA 食品成分库 ↗</a>
  </details>
</template>
<script setup>
import {computed,ref,watch} from 'vue'
import {energy} from '../utils/calories'
import {normalize,key} from '../utils/pantry'
const props=defineProps({items:Array,eggWeight:Number,outputs:Number})
const edits=ref({}), count=ref(1)
watch(()=>props.outputs,n=>{count.value=n ?? 1},{immediate:true})
const rows=computed(()=>props.items.map(i=>{
  const base=normalize(i)
  const basis=['克','毫升'].includes(base.unit)?100:1
  const code=key(base)
  const v=edits.value[code]
  const estimate=energy({...base,quantity:basis},props.eggWeight)
  const placeholder=estimate===null?'待填写':String(Number(estimate.toFixed(1)))
  return {...i,base,basis,code,placeholder,kcal:Number.isFinite(v)&&v>=0?v*base.quantity/basis:energy(i,props.eggWeight)}
}))
const missing=computed(()=>rows.value.filter(i=>i.kcal===null))
const total=computed(()=>rows.value.reduce((s,i)=>s+(i.kcal??0),0))
function label(value){return missing.value.length===rows.value.length?'待补充':Math.round(value)+' 千卡'}
</script>
<style scoped>
.energy{padding:18px;border-radius:18px;background:#fff;margin:14px 0;color:var(--text-secondary);font-size:15px;line-height:1.65}
summary{display:flex;align-items:center;gap:10px;font-weight:600;list-style:none}
summary::-webkit-details-marker{display:none}
summary::after{content:'›';font-size:22px;line-height:1}
[open] summary::after{transform:rotate(90deg)}
strong{margin-left:auto;font-size:18px}
.line{justify-content:space-between;flex-wrap:wrap}
input{font:inherit;width:78px;padding:5px;border-radius:8px;border:1px solid var(--border);text-align:center}
summary,button,a{color:var(--primary);font-size:15px;cursor:pointer}
p{margin:10px 0}
.line{display:flex;align-items:center;gap:6px;margin:8px 0}
.line span{flex:1}
.entry{border-top:1px solid var(--border);padding:6px 0}
</style>
