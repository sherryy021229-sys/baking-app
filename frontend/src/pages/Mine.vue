<template>
  <div class="page">
    <PageHeading icon="user">我的烘焙小本本</PageHeading>

    <div class="menu">
      <router-link class="menu-item" to="/editor">＋ 新建配方</router-link>
      <router-link class="menu-item" v-for="r in custom" :key="r.id" :to="'/recipe/'+r.id">{{ r.title }} ›</router-link>
      <div class="menu-item" @click="go('/favorites')">
        <span class="menu-label">想做清单</span>
        <span class="menu-count" v-if="favCount">{{ favCount }}</span>
        <span class="menu-arrow">›</span>
      </div>
      <div class="menu-item" @click="go('/shopping')">
        <span class="menu-label">购物清单</span>
        <span class="menu-count" v-if="shopCount">{{ shopCount }}</span>
        <span class="menu-arrow">›</span>
      </div>
      <div class="menu-item" @click="go('/records')">
        <span class="menu-label">烘焙记录</span>
        <span class="menu-count" v-if="recordCount">{{ recordCount }}</span>
        <span class="menu-arrow">›</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import PageHeading from '../components/PageHeading.vue'
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { custom } from '../utils/kitchen'
import { getFavorites, getRecords, getShoppingList } from '../utils/storage'

const router = useRouter()
const favCount = ref(0)
const recordCount = ref(0)
const shopCount = ref(0)

onMounted(() => {
  favCount.value = getFavorites().length
  recordCount.value = getRecords().length
  shopCount.value = getShoppingList().length
})

function go(path) {
  router.push(path)
}
</script>

<style scoped>
.menu .menu-item:first-child {background:var(--primary-light);color:var(--primary-dark);font-weight:650}
.menu {
  background: var(--surface);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-card);
  overflow: hidden;
}
.menu-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  font-size: 15px;
  cursor: pointer;
  border-bottom: 1px solid var(--border);
  transition: background 0.1s;
}
.menu-item:last-child {
  border-bottom: none;
}
.menu-item:active {
  background: var(--primary-light);
}
.menu-icon {
  font-size: 20px;
}
.menu-label {
  font-weight: 500;
  flex: 1;
}
.menu-count {
  background: var(--primary-light);
  color: var(--primary);
  font-size: 12px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 10px;
}
.menu-arrow {
  color: var(--text-tertiary);
  font-size: 20px;
}
</style>
