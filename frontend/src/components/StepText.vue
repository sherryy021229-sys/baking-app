<template>
  <span v-bind="$attrs"><template v-for="({word,link},n) in parts" :key="n"><button
    v-if="link" type="button" class="term" @click="show(word)">{{ word }}</button><template v-else>{{ word }}</template></template>
  </span>
  <Teleport to="body">
    <dialog ref="dialog" @click.self="dialog.close()" aria-label="烘焙术语解释">
      <article v-if="current">
        <button class="close" @click="dialog.close()">关闭</button>
        <small>烘焙小词典</small>
        <h2>{{ current.name }}</h2>
        <p v-for="(line,n) in current.steps" :key="n"><b>{{ ['跟着做','看状态','卡住了'][n] }}</b>{{ line }}</p>
        <figure v-if="/手套膜|扩展阶段|出膜/.test(current.name)">
          <img src="../assets/dough-stages.png" alt="左侧面团厚且容易撕破，右侧薄膜能透出指影">
          <small>左边厚、容易破，右边能透出指影。AI 拉膜示意图</small>
        </figure>
        <figure v-if="current.stage !== undefined">
          <img src="../assets/egg-stages.png" alt="从左到右，粗大透明气泡、湿性弯钩、干性直尖">
          <figcaption><button v-for="(name,n) in stages" :key="name" :class="{on:current.stage===n}" @click="current=terms.get(name)">{{ name }}</button></figcaption>
          <small>蛋白打发 · AI 示意图，可点选比较</small>
        </figure>
      </article>
    </dialog>
  </Teleport>
</template>
<script setup>
import { ref } from 'vue'
import { terms } from '../utils/terms'
defineOptions({inheritAttrs:false})
defineProps({parts:Array})
const dialog=ref(null),current=ref(null)
const stages=['鱼眼泡','湿性发泡','干性发泡']
function show(word) {
  current.value=terms.get(word)
  dialog.value.showModal()
}
</script>
<style scoped>
button.term {display:inline;padding:0;color:var(--primary);font:inherit;text-decoration:underline dotted;text-underline-offset:4px}
dialog {margin:auto;border:0;border-radius:20px;width:min(94vw,560px);color:var(--text)}
dialog::backdrop {background:#27160880}
article {padding:22px}
small {color:var(--text-secondary);font-size:12px}
h2 {margin:8px 0}
p {font-size:17px;line-height:1.8}
p + p {margin-top:12px}
b {display:block;color:var(--primary);font-size:14px}
.close {float:right;padding:6px;color:var(--primary)}
img {display:block;width:100%;border-radius:10px;margin-top:16px}
figcaption {display:flex;margin:6px 0}
figcaption button {flex:1;padding:8px 0;color:var(--text-secondary)}
.on {background:var(--primary-light);border-radius:8px;font-weight:bold;color:var(--primary)}
</style>
