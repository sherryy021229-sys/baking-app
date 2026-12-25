<template>
  <div class="app">
    <router-link class="alarm" v-for="j in alarms" :key="j.id" :to="'/make/'+j.recipeId">
      时间到 · {{ j.title }} · {{ j.timers.filter(t=>!remaining(t)).map(t=>t.label).join('、') }} ›
    </router-link>
    <router-view :key="$route.path" />
    <nav v-if="!$route.query.tool" class="tabbar">
      <router-link to="/" class="tab" exact-active-class="active">
        <svg aria-hidden="true" class="icon" viewBox="0 0 24 24"><path d="M3 10 12 3l9 7v11h-6v-7H9v7H3Z"/></svg>
        <span class="label">首页</span>
      </router-link>
      <router-link to="/search" class="tab" active-class="active">
        <svg aria-hidden="true" class="icon" viewBox="0 0 24 24"><path d="M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM15 15l6 6"/></svg>
        <span class="label">搜索</span>
      </router-link>
      <router-link to="/fridge" class="tab" active-class="active">
        <svg aria-hidden="true" class="icon" viewBox="0 0 24 24"><path d="M5 9h14M8 6v1m0 5v3M7 2h10q2 0 2 2v15q0 2-2 2H7q-2 0-2-2V4q0-2 2-2Z"/></svg>
        <span class="label">冰箱</span>
      </router-link>
      <router-link to="/favorites" class="tab" active-class="active">
        <svg aria-hidden="true" class="icon" viewBox="0 0 24 24"><path d="M12 21 4 13C-2 6 7 0 12 7c5-7 14-1 8 6Z"/></svg>
        <span class="label">想做</span>
      </router-link>
      <router-link to="/mine" class="tab" active-class="active">
        <svg aria-hidden="true" class="icon" viewBox="0 0 24 24"><path d="M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 7 0 0 1 16 0Z"/></svg>
        <span class="label">我的</span>
      </router-link>
    </nav>
  </div>
</template>

<script setup>
import { computed, onUnmounted } from 'vue'
import { sessions, now, remaining } from './utils/kitchen'
const tick = setInterval(() => { now.value=Date.now() },500)
onUnmounted(()=>clearInterval(tick))
const alarms = computed(()=>Object.values(sessions.value).filter(j=>j.timers.some(t=>!remaining(t))))
</script>

<style scoped>
.alarm {display:block;position:sticky;top:0;background:var(--danger);color:white;padding:12px;text-align:center;z-index:5}
.tabbar {
  position: fixed;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 100%;
  max-width: 640px;
  display: flex;
  background: rgba(255, 255, 255, 0.96);
  backdrop-filter: blur(12px);
  border-top: 1px solid var(--border);
  padding-bottom: var(--safe-bottom);
  z-index: 10;
}
.tab {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  padding: 8px 0 6px;
  color: var(--text-tertiary);
  text-decoration: none;
  transition: color 0.15s;
}
.icon {width:42px;height:28px;padding:3px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linejoin:round;stroke-linecap:round}
.label {font-size:13px}
.tab.active {color:var(--primary-dark);font-weight:700}
.tab.active .icon {background:var(--lemon);border-radius:16px}
</style>
