<template>
  <div class="gaps">
    <div v-for="s in result.suggestions" :key="s.id" class="swap" :class="{risk:s.option.risk}">
      <b>{{ s.option.risk ? '需确认' : s.option.egg ? '估算换算' : '默认可替代' }}</b>
      · {{ s.need.name }} {{ s.need.quantity }}{{ s.need.unit }} → {{ (s.option.parts || [s.option]).map(p=>p.name+' '+p.quantity+p.unit).join(' + ') }}
      <small>{{ s.option.note }}</small>
      <button v-if="editable" @click="$emit('choose',s.id,!s.applied)">{{ s.applied ? '改用原方' : '确认使用库存' }}</button>
      <router-link v-else :to="'/recipe/'+recipeId">{{ s.applied ? '已采用 · 可改回' : '去详情确认' }} ›</router-link>
    </div>
    <strong v-if="result.ready">食材齐了，可以直接做</strong>
    <p v-for="i in result.missing" :key="key(i)">
      {{ i.name }} <small v-if="i.have">已有 {{ i.have }}{{ i.unit }}</small>
      <b>还需 {{ i.quantity }}{{ i.unit }}</b>
    </p>
    <div v-for="i in result.uncertain" :key="key(i)" class="check">
      请核对 {{ i.name }} · 需 {{ i.quantity || '' }}{{ i.unit }}
      <span v-if="i.have">，已有 {{ i.have }}{{ i.unit }}</span>
      <span v-for="other in i.other" :key="other.unit">，库存 {{ other.quantity }}{{ other.unit }}</span>
    </div>
    <button v-if="result.missing.length || listed" @click="add">{{ added ? '已更新清单' : result.missing.length ? '只买缺少的 ' + result.missing.length + ' 种' : '移除此配方的待购项' }}</button>
    <router-link v-if="added" to="/shopping">查看清单 ›</router-link>
    <small v-if="result.uncertain.length">待核对项不会自动加入清单</small>
  </div>
</template>
<script setup>
import { ref, watch } from 'vue'
import { key } from '../utils/pantry'
import { addToShoppingList, getShoppingList } from '../utils/storage'
defineEmits(['choose'])
const props = defineProps({ result: Object, recipeId: String, editable:Boolean })
const added = ref(false)
const listed = ref(getShoppingList().some(i => i.recipeId === props.recipeId && !i.checked))
watch(() => props.result, () => { added.value = false })
function add() {
  addToShoppingList(props.result.missing, props.recipeId)
  listed.value = props.result.missing.length > 0
  added.value = true
}
</script>
<style scoped>
.swap {padding:10px 12px;margin-bottom:8px;border-radius:10px;background:var(--primary-light)}
.swap.risk {background:#fffbd9;border-left:3px solid var(--lemon)}
.gaps {font-size:16px;line-height:1.75;margin-top:10px}
strong {color:var(--primary)}
p {display:flex;gap:6px;align-items:center;padding:4px 0;border-bottom:1px solid var(--border)}
b {margin-left:auto;font-weight:500;color:var(--primary)}
small {display:block;color:var(--text-secondary);font-size:15px;line-height:1.7;margin:5px 0}
.check {color:var(--warning);margin:6px 0}
button,a {color:var(--primary);font-size:14px;font-weight:600}
button {background:var(--primary-light);border-radius:10px;padding:10px;margin:10px 12px 4px 0}
</style>
