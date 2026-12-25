<template>
  <div class="page">
    <PageHeading icon="heart">想做清单</PageHeading>
    <div v-if="loading" class="tip">加载中…</div>
    <div v-else-if="!list.length" class="empty-state">
      <p>还没有收藏的食谱</p>
      <router-link class="btn-primary" to="/search">去找食谱</router-link>
    </div>
    <div v-else class="recipe-grid">
      <RecipeCard v-for="r in list" :key="r.id" :recipe="r" />
    </div>
  </div>
</template>

<script setup>
import PageHeading from '../components/PageHeading.vue'
import { ref, onMounted } from 'vue'
import RecipeCard from '../components/RecipeCard.vue'
import { loadData, getRecipesByIds } from '../utils/api'
import { getFavorites } from '../utils/storage'

const loading = ref(true)
const list = ref([])

onMounted(async () => {
  const data = await loadData()
  list.value = getRecipesByIds(data, getFavorites())
  loading.value = false
})
</script>

<style scoped>
.recipe-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
</style>
