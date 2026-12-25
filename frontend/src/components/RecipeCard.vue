<template>
  <router-link :to="`/recipe/${recipe.id}`" class="recipe-card">
    <div class="info">
      <div class="tag">{{ recipe.subcategoryName }} · {{ recipe.difficulty.label }} {{ recipe.difficulty.level }}/5</div>
      <div class="title">{{ recipe.title }}</div>
      <div v-if="recipe.machine" class="machine">（{{ recipe.machine }}）</div>
      <div class="summary">{{ recipe.ingredients.slice(0, 3).map(i => i.name).join('、') }}</div>
      <div class="meta">{{ recipe.ingredients.length }} 种食材 · {{ recipe.steps.length }} 步</div>
      <div class="availability" :class="{ready:recipe.supply.ready}">
        <template v-if="recipe.supply.ready">✓ 食材齐全</template>
        <template v-else>
          <span v-if="recipe.supply.missing">缺 {{ recipe.supply.missing }} 种</span>
          <span v-if="recipe.supply.uncertain">{{ recipe.supply.uncertain }} 种待核对</span>
        </template>
        <span v-if="recipe.supply.swapped">含替代或估算</span>
      </div>
    </div>
  </router-link>
</template>

<script setup>
defineProps({
  recipe: { type: Object, required: true },
})

</script>

<style scoped>
.recipe-card {display:flex;background:var(--surface);border:1px solid var(--border);border-radius:12px;overflow-wrap:anywhere;min-width:0}
.recipe-card:hover {border-color:var(--lake)}
.info {width:100%;padding:14px;display:flex;flex-direction:column;align-items:flex-start}
.tag,.meta {font-size:13px;line-height:1.55;color:var(--text-tertiary)}
.tag {color:var(--primary)}
.title {font-size:17px;font-weight:650;line-height:1.5;margin-top:6px}
.title,.summary {display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.summary {font-size:14px;line-height:1.6;margin:6px 0 12px;color:var(--text-secondary)}
.meta {margin-top:auto}
.availability {display:flex;gap:4px 8px;flex-wrap:wrap;font-size:14px;font-weight:600;margin-top:10px;padding-top:10px;width:100%;border-top:1px solid var(--border);color:var(--text-secondary)}
.ready {color:var(--success);border-color:var(--lake)}
</style>
