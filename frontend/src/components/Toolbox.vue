<template>
  <main v-show="route.query.tool" class="tools toolbox">
    <div class="sheet">
      <header>
        <button @click="close">‹ 返回食谱</button><strong>烘焙工具箱</strong>
        <h2>{{ recipe.title }}</h2>
        <nav><button v-for="name in tabs" :key="name" :aria-pressed="tab===name" @click="tab=name">{{ name }}</button></nav>
      </header>
      <p v-if="tab==='换算'">调整会同步到当前食谱，原始配方保留。</p>
      <div v-show="tab==='换算'">
        <Planner ref="planner" :recipe="recipe" :actual="actual" @update="$emit('update',$event)"/>
      </div>
      <section v-if="tab==='替代'">
        <h3 aria-live="polite">{{ item?.name }} · {{ plans.length ? '有 '+plans.length+' 个替代方案' : '暂无替代方案' }}</h3>
        <select v-model="index" aria-label="替代食材">
          <option v-for="(i,n) in items" :value="n" :key="n">{{ i.name }} · {{ i.quantity }}{{ i.unit }}</option>
        </select>
        <p v-if="sharedNote">{{ sharedNote }}</p>
        <ol>
          
          <li v-for="(o,n) in plans" :key="o.name" class="option">
            <b>{{ n+1 }}. {{ (o.parts || [o]).map(i=>i.name+' '+i.quantity+i.unit).join(' + ') }}</b>
            <p v-if="!sharedNote"><strong v-if="o.risk">注意 · </strong>{{ o.note }}</p>
            <button :disabled="!valid" @click="$emit('replace',index,o.name)">{{ swaps[index]===o.name?'已采用 · 撤销':'本次使用' }}</button>
          </li>
        </ol>
        <p v-if="egg">用量换算 · 约 {{ egg.quantity }}{{ egg.unit }}{{ egg.name }}。{{ egg.note }}</p>
        <p v-else-if="!plans.length">{{ tip || '建议保留原方用料。' }}</p>
      </section>
      <section v-if="tab==='油脂'">
        <h3>等脂肪用量参考</h3>
        <select v-model="fatIndex" aria-label="配方中的油脂" v-if="fats.length">
          <option v-for="(i,n) in fats" :key="n" :value="n">{{ i.name }} {{ i.quantity }} 克</option>
        </select>
        <select v-model="butter" aria-label="换算方向"><option :value="true">黄油换植物油</option><option :value="false">植物油换黄油</option></select>
        <div class="split"><label>原料重量（克）<input type="number" min="0" v-model.number="grams"></label>
          <label>黄油脂肪（%）<input type="number" min="1" max="100" v-model.number="percent"></label></div>
        <template v-if="fat">
          <output>约需{{ butter?'植物油':'黄油' }} {{ fat.amount }} 克</output>
          <p>非脂肪成分约{{ butter?'减少':'增加' }} {{ fat.difference }} 克，含水和乳固体，不能把差额全当水补。</p>
        </template>
        <p v-else>请输入正数，脂肪含量不能超过 100%。</p>
        <p>植物油按 100% 脂肪估算，黄油看包装。需要打发、起酥或定形时不建议换，所以这里不自动改配方。</p>
      </section>
      <section v-if="tab==='粉比'">
        <h3>烘焙百分比</h3>
        <p>勾选作为基准的面粉。它们的总重量就是 100%。</p>
        <label v-for="(i,n) in amounts" :key="n" class="line">
          <span><input type="checkbox" v-model="flours" :value="n" :disabled="i.unit!=='克'"> {{ i.name }}</span>
          <b>{{ i.quantity }}{{ i.unit }}</b>
          <span>{{ flour && i.unit==='克'?display(100*i.quantity/flour)+'%':'—' }}</span>
        </label>
        <p v-if="!flour">没有可用的总粉重。以个数或体积计的原料不参与百分比。</p>
        <template v-else>
          <output>当前总粉重 {{ display(flour) }} 克</output>
          <label>目标总粉重（克）<input v-model.number="target" type="number" min="0"></label>
          <div v-if="target>0">
            <div v-for="(i,n) in actual" :key="n" class="line">{{ i.name }}<b>{{ display(i.quantity*target/flour) }}{{ i.unit }}</b></div>
            <button :disabled="!valid" @click="planner.setFactor(factor*target/flour);target='';tab='换算'">按这个倍数调整配方</button>
          </div>
        </template>
      </section>
      <section v-if="tab==='换算'">
        <h3>本次用量</h3>
        <div v-for="(i,n) in actual" :key="n" class="line"><span>{{ i.name }}</span><b>{{ i.quantity }}{{ i.unit }}</b></div>
        <button v-if="Object.keys(swaps).length" @click="$emit('reset')">撤销手动替代</button>
        <button class="btn-primary" @click="close">返回{{ recipe.title }}</button>
      </section>
    </div>
  </main>
</template>
<script setup>
import {ref,computed,watch} from 'vue'
import {useRoute,useRouter} from 'vue-router'
import Planner from './Planner.vue'
import {alternatives,findSubstitution} from '../utils/substitutions'
import {normalize} from '../utils/pantry'
import {fatSwap,display} from '../utils/toolbox'
const props=defineProps({recipe:Object,actual:Array,items:Array,swaps:Object,weight:Number,valid:Boolean,factor:Number})
defineEmits(['update','replace','reset'])
const tabs=['换算','替代','油脂','粉比']
const tab=ref(tabs[0]),index=ref(0),planner=ref(null)
const route=useRoute(),router=useRouter()
function close(){
  if (history.state?.back===route.path) router.back()
  else router.replace(route.path)
}
watch(()=>route.query.tool,tool=>{
  if (!tool) return
  index.value=Number(route.query.item)||0
  if(!props.recipe.ingredients[index.value]) index.value=0
  tab.value=tool==='swap'?'替代':'换算'
},{immediate:true,flush:'sync'})
watch(tab,()=>{if(route.query.tool) window.scrollTo(0,0)})
const item=computed(()=>props.items[index.value])
const tip=computed(()=>item.value && findSubstitution(item.value.name,item.value.unit,item.value.quantity,props.weight))
const choices=computed(()=>item.value ? alternatives(item.value,props.recipe,props.weight) : [])
const plans=computed(()=>choices.value.filter(o=>!o.egg))
const sharedNote=computed(()=>plans.value.length>1 && plans.value.every(o=>o.note===plans.value[0].note) ? plans.value[0].note : '')
const egg=computed(()=>choices.value.find(o=>o.egg))
const fats=computed(()=>props.actual.map(normalize).filter(i=>i.unit==='克' && /^(无盐黄油|黄油|软化黄油|玉米油|色拉油|葵花籽油|橄榄油|植物油)$/.test(i.name)))
const fatIndex=ref(0),butter=ref(true),grams=ref(100),percent=ref(82)
watch(()=>fats.value[fatIndex.value],i=>{
  if(i){butter.value=i.name.includes('黄油');grams.value=i.quantity}
},{immediate:true})
const fat=computed(()=>fatSwap(grams.value,percent.value,butter.value))
const amounts=computed(()=>props.actual.map(normalize))
const flours=ref([]),target=ref('')
watch(()=>amounts.value.map(i=>i.name+i.unit).join('|'),()=>{
  flours.value=amounts.value.flatMap((i,n)=>i.unit==='克' && /面粉$|黑麦粉|面包粉/.test(i.name)?[n]:[])
},{immediate:true})
const flour=computed(()=>amounts.value.reduce((s,i,n)=>s+(flours.value.includes(n)?i.quantity:0),0))
</script>
<style scoped>
ol{list-style:none;padding:0}
header strong{float:right;padding:10px 0;color:var(--primary)}
.option{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px}
.option b{font-size:17px;line-height:1.6;overflow-wrap:anywhere}
.option button{margin-left:auto}
.tools .option p{flex-basis:100%;margin:0}
.option:last-child{border:0;padding-bottom:0}
.option strong{color:var(--primary)}
.tools nav button[aria-pressed=true]{color:var(--primary-dark);font-weight:700;box-shadow:inset 0 -3px var(--lake)}
.toolbox {min-height:100dvh;padding-bottom:calc(24px + var(--safe-bottom))}
.sheet{padding:0 16px 12px}
header{position:sticky;top:0;background:var(--bg);padding:8px 0 0;z-index:2}
h2{font-size:23px;margin:6px 0 10px;color:var(--text);overflow-wrap:anywhere}
nav{border-bottom:1px solid var(--border)}
nav,.line{display:flex;align-items:center;gap:6px}
.tools nav button{flex:1;color:var(--text-secondary)}
.line,.option{padding:12px 0;border-bottom:1px solid var(--border);justify-content:space-between;font-size:16px}
.line span:first-child{flex:1;overflow-wrap:anywhere}
.option small{color:var(--primary)}
.option button{background:var(--mint);padding:10px 16px;border-radius:10px}
output{display:block;background:var(--primary-light);color:var(--primary);padding:14px;border-radius:12px;font-weight:bold;margin:12px 0}
.tools p{margin:10px 0;line-height:1.75}
label{display:block;min-width:0}
.btn-primary{margin-top:14px;width:100%;overflow-wrap:anywhere}
</style>
