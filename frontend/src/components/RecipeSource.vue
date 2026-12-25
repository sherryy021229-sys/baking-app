<template>
  <div class="source">
    <span>下厨房 · 未试做</span>
    <a v-if="links.original" :href="links.original" target="_blank" rel="noopener noreferrer">查看原食谱 ↗</a>
    <template v-else>
      <a v-if="saved" :href="saved" target="_blank" rel="noopener noreferrer">已存原链接 ↗</a>
      <a v-else :href="links.search" target="_blank" rel="noopener noreferrer">去下厨房搜索 ↗</a>
      <button @click="editing=!editing">{{ editing ? '收起' : saved ? '编辑链接' : '补原链接' }}</button>
      <a v-if="!saved && links.related" :href="links.related" target="_blank" rel="noopener noreferrer">作者相关配方（未核实）↗</a>
      <form v-if="editing" @submit.prevent="save">
        <label>核对用量和步骤后，粘贴下厨房食谱网址。仅保存在本浏览器。
          <input v-model.trim="draft" type="url" required placeholder="https://www.xiachufang.com/recipe/…" @input="error=''">
        </label>
        <p role="alert" v-if="error">{{ error }}</p>
        <button>保存链接</button>
        <button v-if="saved" type="button" @click="remove">移除链接</button>
      </form>
    </template>
  </div>
</template>
<script setup>
import { ref } from 'vue'
import { canonicalRecipeUrl, recipeLinks } from '../utils/recipeSource'
const { recipe } = defineProps({recipe:{type:Object,required:true}})
const links = recipeLinks(recipe)
const key = 'baking-source-' + recipe.id
const saved = ref(canonicalRecipeUrl(localStorage.getItem(key)))
const draft = ref(saved.value), editing = ref(false), error = ref('')
function save() {
  const url = canonicalRecipeUrl(draft.value)
  if (!url) return error.value = '请粘贴下厨房的单篇食谱链接。'
  localStorage.setItem(key,url)
  saved.value = draft.value = url
  editing.value = false
}
function remove() {
  localStorage.removeItem(key)
  saved.value = draft.value = error.value = ''
  editing.value = false
}
</script>
<style scoped>
.source {width:100%;display:flex;align-items:center;flex-wrap:wrap;gap:4px 14px;color:var(--text-secondary);font-size:14px}
a,button {color:var(--primary);font-size:inherit;padding:7px 0}
button {text-decoration:underline;text-underline-offset:3px}
form {width:100%;line-height:1.65}
input {display:block;width:100%;padding:10px;border:1px solid var(--border);border-radius:8px;margin-top:6px;font-size:16px}
form button {margin-right:20px}
p {color:var(--danger)}
</style>
