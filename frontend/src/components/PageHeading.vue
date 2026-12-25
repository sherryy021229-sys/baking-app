<template>
  <header class="page-heading">
    <svg aria-hidden="true" viewBox="0 0 28 28"><path :d="symbols[icon]"/></svg>
    <h1><slot/></h1>
    <slot name="action"/>
  </header>
</template>

<script setup>
defineProps({icon:{type:String,required:true}})
const symbols = {
  fridge:'M6 11h16M10 7v1m0 6v3M8 3h12q2 0 2 2v18q0 2-2 2H8q-2 0-2-2V5q0-2 2-2Z',
  search:'M19 12a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM17 17l7 7',
  heart:'M14 24 5 15C-2 7 9 1 14 9c5-8 16-2 9 6Z',
  book:'M14 7Q9 3 3 5v17q6-2 11 2 5-4 11-2V5q-6-2-11 2v17',
  bag:'M5 9h18l1 15H4ZM10 12V8a4 4 0 0 1 8 0v4',
  timer:'M23 16a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM14 7V3m-3 0h6m-3 8v5l3 2m4-9 2-2',
  note:'M6 5h16v20H6ZM10 3v5m8-5v5m-8 5h8m-8 5h5',
  user:'M19 9a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM5 24a9 7 0 0 1 18 0Z'
}
</script>

<style scoped>
.page-heading {display:flex;align-items:center;gap:10px;padding:4px 0 14px;margin-bottom:18px;border-bottom:1px solid var(--border);color:var(--text)}
.page-heading svg {width:26px;height:26px;flex:none;stroke:var(--primary);stroke-width:1.9;stroke-linejoin:round;stroke-linecap:round;fill:none}
.page-heading h1 {flex:1;min-width:0;font-size:23px;line-height:1.4;overflow-wrap:anywhere;margin:0}
.page-heading :slotted(a),.page-heading :slotted(button) {font-size:15px;font-weight:600;color:var(--primary-dark);padding:8px 0}
</style>
