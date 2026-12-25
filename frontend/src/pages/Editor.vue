<template>
  <main class="page tools">
    <PageHeading icon="note">{{ editing ? '编辑配方' : '新建配方' }}</PageHeading>
    <form @submit.prevent="save">
      <section>
        <input v-model.trim="draft.title" required placeholder="配方名称">
        <select v-model="draft.subcategory_id" required>
          <option value="">选择分类</option>
          <optgroup v-for="cat in cats" :label="cat.name" :key="cat.id">
            <option v-for="s in cat.children" :value="s.id" :key="s.id">{{ s.name }}</option>
          </optgroup>
        </select>
      </section>
      <section>
        <h3>一份原方的食材</h3>
        <div class="split" v-for="(i,n) in draft.ingredients" :key="n">
          <input v-model.trim="i.name" placeholder="名称" required>
          <input v-model.number="i.quantity" type="number" step="any" min="0.001" max="1000000" placeholder="用量" required>
          <select v-model="i.unit"><option v-for="u in units" :key="u">{{ u }}</option></select>
          <button type="button" :disabled="draft.ingredients.length===1" @click="draft.ingredients.splice(n,1)">删除</button>
        </div>
        <button type="button" @click="draft.ingredients.push(empty())">＋ 添加食材</button>
      </section>
      <section>
        <h3>制作步骤</h3>
        <div class="split" v-for="(_,n) in draft.steps" :key="n">
          {{ n+1 }}<textarea v-model.trim="draft.steps[n]" required placeholder="操作、温度和时间"></textarea>
          <button type="button" :disabled="draft.steps.length===1" @click="draft.steps.splice(n,1)">删除</button>
        </div>
        <button type="button" @click="draft.steps.push('')">＋ 添加步骤</button>
      </section>
      <button class="btn-primary">保存配方</button>
      <button type="button" @click="router.back()">取消</button>
    </form>
  </main>
</template>
<script setup>
import PageHeading from '../components/PageHeading.vue'
import { ref, onMounted } from 'vue'
import { useRoute,useRouter } from 'vue-router'
import { custom,uid } from '../utils/kitchen'
import { units } from '../utils/pantry'
import { loadData } from '../utils/api'
const router=useRouter(), route=useRoute(), cats=ref([])
const empty=()=>({ name:'',quantity:'',unit:'克',scalable:true })
const editing=custom.value.find(r=>r.id===route.query.edit)
const source=editing || JSON.parse(sessionStorage.getItem('recipe-copy') || 'null')
const draft=ref(source || {title:'',subcategory_id:'',ingredients:[empty()],steps:['']})
if (source) draft.value=JSON.parse(JSON.stringify(source))
sessionStorage.removeItem('recipe-copy')
onMounted(async()=>{cats.value=(await loadData()).categories})
function save(){
  const r=draft.value
  if (!r.title || r.steps.some(s=>!s) || r.ingredients.some(i=>!i.name || !(i.quantity>0))) return alert('请补全配方')
  const cat=cats.value.find(c=>c.children.some(s=>s.id===r.subcategory_id))
  if(!cat) return
  const id=editing?.id || 'mine-'+uid()
  const ingredients=r.ingredients.map(({name,quantity,unit})=>({name,quantity,unit,scalable:true}))
  custom.value=[{id,title:r.title,category_id:cat.id,subcategory_id:r.subcategory_id,ingredients,
    steps:r.steps,base_quantity:{type:'batch',value:1,unit:'份原方'}},...custom.value.filter(i=>i.id!==id)]
  router.replace('/recipe/'+id)
}
</script>
