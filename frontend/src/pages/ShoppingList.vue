<template>
  <div class="page">
    <PageHeading icon="bag">购物清单<template #action><button v-if="merged.length" class="clear-btn" @click="clearAll">清空</button></template></PageHeading>

    <div v-if="!merged.length" class="empty-state">
      <router-link to="/fridge">去我的冰箱匹配食谱，添加缺少的食材 ›</router-link>
    </div>

    <template v-else>
      <div class="progress">
        已购 <strong>{{ checkedCount }}</strong> / {{ merged.length }} 项
      </div>
      <ul class="shop-list">
        <li
          v-for="item in merged"
          :key="item.id"
          class="shop-item"
          :class="{ done: item.checked }"
        >
          <button class="check" @click="toggle(item.ids)">{{ item.checked ? '✓' : '○' }}</button>
          <span class="shop-name">{{ item.name }}</span>
          <span class="shop-qty" v-if="hasQuantity(item)">
            {{ item.quantity }}{{ item.unit }}
          </span>
          <span class="shop-qty" v-else>适量</span>
          <button class="del" @click="remove(item.ids)">✕</button>
        </li>
      </ul>
    </template>
  </div>
</template>

<script setup>
import PageHeading from '../components/PageHeading.vue'
import { ref, computed, onMounted } from 'vue'
import {
  getShoppingList,
  removeFromShoppingList,
  toggleShoppingItem,
  clearShoppingList,
} from '../utils/storage'
import { mergeShoppingItems, hasQuantity } from '../utils/shopping'

const list = ref([])

onMounted(() => {
  list.value = getShoppingList()
})

const merged = computed(() => mergeShoppingItems(list.value))

const checkedCount = computed(() => merged.value.filter((i) => i.checked).length)

function toggle(id) {
  toggleShoppingItem(id)
  list.value = getShoppingList()
}

function remove(id) {
  removeFromShoppingList(id)
  list.value = getShoppingList()
}

function clearAll() {
  if (confirm('确定清空购物清单吗？')) {
    clearShoppingList()
    list.value = getShoppingList()
  }
}

</script>

<style scoped>
.clear-btn {
  color: var(--text-secondary);
  font-size: 13px;
  padding: 6px 10px;
}
.clear-btn:active {
  color: var(--danger);
}
.progress {
  background:var(--primary-light);padding:12px;border-radius:10px;
  color: var(--text-secondary);
  font-size: 13px;
  margin-bottom: 12px;
}
.progress strong {
  color: var(--primary);
  font-size: 15px;
}
.shop-list {
  list-style: none;
  background: var(--surface);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-card);
  overflow: hidden;
}
.shop-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  font-size: 15px;
  border-bottom: 1px solid var(--border);
  transition: background 0.1s;
}
.shop-item:last-child {
  border-bottom: none;
}
.shop-item.done .shop-name {
  color: var(--text-tertiary);
  text-decoration: line-through;
}
.check {
  font-size: 20px;
  color: var(--primary);
  line-height: 1;
}
.shop-name {
  font-weight: 500;
  flex: 1;
}
.shop-qty {
  color: var(--text-secondary);
  font-size: 14px;
}
.del {
  color: var(--text-tertiary);
  font-size: 15px;
}
.del:active {
  color: var(--danger);
}
</style>
