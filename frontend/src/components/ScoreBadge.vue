<template>
  <span class="score-badge" :class="levelClass">
    <span class="star">★</span>{{ display }}
  </span>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  score: { type: Number, default: 0 },
})

const display = computed(() => (props.score ? props.score.toFixed(1) : '暂无'))

const levelClass = computed(() => {
  if (props.score >= 8) return 'high'
  if (props.score >= 6) return 'mid'
  return 'low'
})
</script>

<style scoped>
.score-badge {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 3px 8px;
  border-radius: 20px;
  font-weight: 700;
  font-size: 12px;
  line-height: 1.5;
  color: #fff;
  backdrop-filter: blur(4px);
}
.star {
  font-size: 13px;
}
.high {
  background: rgba(255, 122, 69, 0.92);
}
.mid {
  background: rgba(250, 173, 20, 0.92);
}
.low {
  background: rgba(138, 138, 138, 0.9);
}
</style>
