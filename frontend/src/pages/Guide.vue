<template>
  <main class="page">
    <router-link to="/">‹ 首页</router-link>
    <PageHeading icon="book">新手烘焙书</PageHeading>
    <header>
      <p>每级任选一道，做顺手后再升级。做过的配方可以反复练，随时换一道也行。</p>
      <progress :value="passed.size" max="5"></progress>
      <div>已练过 {{ passed.size }}/5 级 · 掌握 {{ mastered.length }} 份配方</div>
      <router-link to="/fridge">更新我的冰箱 ›</router-link>
    </header>
    <details>
      <summary>开烤前准备 · 难度怎么看？</summary>
      <p>先看完整步骤，确认模具尺寸，准备电子秤、刮刀和烤盘。按克称好材料，再按配方预热。第一次尽量使用原方，不同时减糖、换粉和换模具。</p>
      <p>五级难度是本站依据常见工艺和配方步骤的估计，不是统一行业评级。1 入门看称量，2 基础看手法，3 进阶看状态，4 挑战看多个环节的衔接，5 高难看精细控制。</p>
      <p>每课达到下面的观察目标后手动勾选。计时只作参考，按自己的烤箱记录调整。</p>
    </details>
    <nav aria-label="练习等级">
      <button v-for="(name,n) in levels" :key="name" :aria-pressed="stage===n" @click="stage=n">
        {{ passed.has(n+1)?'✓ ':'' }}{{ n+1 }}<br>{{ name }}
      </button>
    </nav>
    <article>
      <h2>{{ training[stage][0] }}</h2>
      <p>{{ training[stage][1] }}</p>
      <p><b>过关标准</b>　{{ training[stage][2] }}</p>
      <p><b>如果没成功</b>　{{ training[stage][3] }}</p>
    </article>
    <div class="filters">
      <select v-model="category" aria-label="练习种类">
        <option value="">全部种类</option>
        <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
      </select>
      <select v-model="supply" aria-label="按冰箱选">
        <option value="near">缺得少的优先</option>
        <option value="ready">食材齐全</option>
        <option value="one">只差一种</option>
        <option value="all">不限库存</option>
      </select>
    </div>
    <p>{{ rows.length }} 份可选 · 按一份原方计算，待核对项单独列出。</p>
    <p v-if="error">{{ error }}</p>
    <button v-else-if="!rows.length" @click="category='';supply='all'">暂无合适配方，查看本级全部</button>
    <article v-for="r in rows.slice(0,limit)" :key="r.id" class="lesson">
      <RecipeCard :recipe="r"/>
      <p>{{ r.difficulty.reason }}</p>
      <details v-if="notes.has(r.id)">
        <summary>专项练习 · {{ notes.get(r.id).skill }}</summary>
        <p>{{ notes.get(r.id).practice }}</p>
        <p>看这里 · {{ notes.get(r.id).check }}</p>
        <p>没做好 · {{ notes.get(r.id).fix }}</p>
      </details>
      <footer>
        <router-link :to="'/recipe/'+r.id">打开配方 ›</router-link>
        <label><input type="checkbox" v-model="done" :value="r.id"> 已掌握</label>
      </footer>
    </article>
    <button class="more" v-if="rows.length>limit" @click="limit+=10">再看 10 份</button>
    <details>
      <summary>替代技巧的参考资料</summary>
      <p v-for="[name,url] in sources" :key="url"><a :href="url" target="_blank" rel="noopener">King Arthur Baking · {{ name }} ↗</a></p>
    </details>
  </main>
</template>
<script setup>
import PageHeading from '../components/PageHeading.vue'
import {computed,ref,onMounted,watch,shallowRef} from 'vue'
import RecipeCard from '../components/RecipeCard.vue'
import {levels} from '../utils/difficulty'
import {stored} from '../utils/kitchen'
import {loadData} from '../utils/api'
const lessons=[
  [1264158,'红糖燕麦饼干','称量和分份','把一盘面团按重量均分，压成同样的厚度，观察最先上色的位置。','放凉后边缘酥脆，整盘颜色接近。','边焦中软时，先检查厚薄和烤箱热点。'],
  [13636,'蔓越莓饼干','软化和切片','黄油软到能按出浅坑，保持块状。果干切小，冷藏定形再切。','切面平整，烤后轮廓清楚。','切时散裂可稍回温，摊开过宽则下次延长冷藏。'],
  [31796,'玛芬蛋糕','控制面筋','先拌液体，最后加粉。看不到明显干粉就停，不追求丝滑。','内部松软，没有明显的大隧道。','发硬先检查加粉后是否搅拌太久。'],
  [1142715,'黄油曲奇','打发和裱花','观察黄油由深变浅、体积略增，先挤三朵对比大小。','花纹清晰，大小均匀。','挤不出先看黄油是否偏冷，纹路消失检查油脂是否融化。'],
  [326165,'原味磅蛋糕','乳化','蛋液分次加，前一次完全混匀再继续，观察面糊光泽。','面糊细腻，没有明显浮油。','出现油水分离，先暂停加蛋，检查材料温差。'],
  [18727,'基础贝果','揉面和发酵','记录揉面前后的手感，接缝捏紧，按配方控制煮面时间。','接缝没有裂开，切面紧实而有弹性。','表面皱缩时回看发酵和煮面时间。'],
  [67776,'薄荷戚风','蛋白霜和翻拌','练习区分鱼眼泡、弯钩和直尖。按配方打发，翻拌时从底部带起面糊。','切面气孔均匀，充分冷却后没有大幅塌陷。','底部密实先查消泡和混合，塌陷再检查是否烤透。'],
  [1341974,'瑞士卷','控制湿度和卷制','观察蛋糕片边缘的弹性，按步骤把握卷起时机。','切开有连续的卷纹，表皮不开大裂口。','开裂先看是否烤得太干或卷得过紧。'],
  [516201,'泡芙皮','烫面和判断稠度','烫面后按步骤降温，分次加蛋，观察刮刀提起时面糊的下垂形状。','外壳能立住，切开有空腔。','摊平先查蛋液是否加得太快，出炉回缩再查烘烤时间。'],
  [97056,'抹茶法式马卡龙','精细控制','把外壳与夹馅用料分开称。记录蛋白霜、拌合流动性、晾皮状态与实际炉温。','外壳平整，有裙边，放凉后容易揭下。','开裂先查晾皮与炉温，摊得太薄再查压拌程度。下一盘只改一项。'],
].map(([id,title,skill,practice,check,fix])=>({id:'corpus-'+id,title,skill,practice,check,fix}))
const done=stored('lessons',[])
const notes=new Map(lessons.map(l=>[l.id,l]))
const training=[
  ['把第一盘烤匀','先称好所有材料。用秤把面团或面糊均分，留出差不多的间距，记下哪一侧先变色。','同一盘大小接近，放凉后掰开看，中心没有湿面糊。','边缘焦、中心湿，先把每份做小一点，检查厚薄，再考虑改温度。'],
  ['学会看状态停手','先圈出步骤里的“软化”“打发”“拌匀”。每做几下就停一下，拿刮刀刮到盆底看看。','能说出停手时的样子，比如没有干粉，或黄油颜色变浅、没有浮油。','面糊油水分开时先别再倒液体。检查温差，下次把液体分得更小份。'],
  ['用状态代替死记分钟数','蛋糕练提起打蛋头看弯钩，面包练用指尖轻按看回弹。冷藏甜点先观察边缘和中心凝固的差别。','能在计时器响之前判断还差哪一步，并在出炉或脱模后核对。','成品塌陷时，回忆第一次失去支撑是什么时候。下一次只改那个环节。'],
  ['把几个动作接起来','开工前把要衔接的步骤读两遍。做卷提前铺纸，做泡芙先打散蛋，做酥皮先备好冷藏空间。','关键动作之间不用临时找工具，成品能保持预期的形状。','记录最慌乱的一步，下一次先把它单独演练一遍。'],
  ['练习精细控制','以马卡龙为例，先挤几个小圆。看尖顶能否慢慢消失，再决定是否继续拌。晾皮后轻触表面。','大小接近，有裙边，放凉后能完整揭下。','摊得太开先检查压拌次数；爆顶先检查是否晾好皮。下一盘只改一项。']
]
const recipes=shallowRef([]),categories=ref([]),error=ref('')
const stage=stored('guide-stage',0),category=ref(''),supply=ref('near'),limit=ref(10)
watch([stage,category,supply],()=>{limit.value=10})
const mastered=computed(()=>recipes.value.filter(r=>done.value.includes(r.id)))
const passed=computed(()=>new Set(mastered.value.map(r=>r.difficulty.level)))
const rows=computed(()=>{
  const result=recipes.value.filter(r=>r.difficulty.level===stage.value+1 &&
    (!category.value || category.value===r.category_id) &&
    (supply.value==='ready'?r.supply.ready:supply.value==='one'?r.supply.count===1 && r.supply.missing===1:true))
  return supply.value==='near'?result.sort((a,b)=>a.supply.count-b.supply.count):result
})
onMounted(async()=>{
  try {
    const data=await loadData()
    recipes.value=data.recipes
    categories.value=data.categories
  } catch(e) {error.value=e.message}
})
const sources=[
  ['低筋粉调配','https://www.kingarthurbaking.com/blog/2023/01/18/cake-flour-vs-all-purpose-flour'],
  ['酵母','https://www.kingarthurbaking.com/blog/2023/05/10/guide-to-baking-with-yeast'],
  ['酪乳','https://www.kingarthurbaking.com/blog/2019/01/28/how-to-substitute-for-buttermilk']
]
</script>
<style scoped>
nav,.filters {display:flex;gap:6px}
nav button,select,.more {flex:1;min-width:0;padding:10px 4px;border:0;border-radius:12px;background:white;color:var(--primary);font-size:14px;line-height:1.6}
nav button[aria-pressed=true] {background:var(--mint);color:var(--primary-dark);font-weight:bold}
.more {background:var(--primary-dark);color:white}
.lesson {padding:14px}
.lesson .recipe-card {background:var(--primary-light);box-shadow:none}
.lesson details {padding:0}
.more {width:100%}
header,article,details {padding:20px;border-radius:18px;background:white;margin:14px 0}
header {background:var(--surface);box-shadow:var(--shadow-card);color:var(--text)}
progress {accent-color:var(--primary);width:100%}
p {font-size:15px;line-height:1.8;margin:10px 0}
h1 {font-size:24px;margin-top:8px}
h2 {font-size:19px;margin-top:6px}
small,b,a {color:var(--primary)}
footer {display:flex;justify-content:space-between;align-items:center;padding-top:12px;border-top:1px solid var(--border)}
a,summary {font-weight:600;cursor:pointer}
header a {display:block;margin-top:12px}
input {accent-color:var(--primary)}
article {scroll-margin-top:14px}
</style>
