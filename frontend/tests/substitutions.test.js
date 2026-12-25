import test from 'node:test'
import assert from 'node:assert/strict'
import { available,consume } from '../src/utils/pantry.js'
import { resolve } from '../src/utils/substitutions.js'
import { splitTerms,terms,firstTerms } from '../src/utils/terms.js'
import { difficulty } from '../src/utils/difficulty.js'

const grams=(name,quantity)=>({name,quantity,unit:'克'})
const bread={category_id:'bread',title:'贝果',steps:['混匀']}
const cake={category_id:'cake',title:'戚风',steps:['分蛋打发']}
const sugar=grams('绵白糖',30)
const stock=[grams('砂糖',40)]
const eggs=[{name:'鸡蛋',quantity:1,unit:'个'}]

test('自配粉保留原方另外需要的淀粉，确认后扣两批库存',()=>{
  const ingredients=[grams('低粉',119),grams('玉米淀粉',10)]
  const pantry=[grams('中筋面粉',105),grams('玉米淀粉',24)]
  const first=resolve(cake,ingredients,available(pantry))
  assert.equal(first.suggestions[0].option.risk,true)
  assert.equal(first.ready,false)
  const plan=resolve(cake,ingredients,available(pantry),{[first.suggestions[0].id]:true})
  assert.ok(plan.ready)
  assert.deepEqual(plan.actual.map(i=>i.quantity),[105,14,10])
  assert.deepEqual(consume(pantry,plan.actual).next,[])
  pantry[1].quantity=23
  assert.equal(resolve(cake,ingredients,available(pantry)).suggestions.length,0)
})
test('跨步骤只链接第一次预热，保留后续原文',()=>{
  const parts=firstTerms(['预热再预热', '预热'.repeat(8),'打发']).flat()
  assert.equal(parts.filter(p=>p.word==='预热').length,10)
  assert.deepEqual(parts.filter(p=>p.link).map(p=>p.word),['预热','打发'])
})
test('基础难度结合实际操作调整',()=>{
  const recipe={...bread,title:'曲奇',subcategory_id:'butter-cookie',ingredients:[]}
  assert.equal(difficulty(recipe).level,1)
  assert.equal(difficulty({...recipe,steps:['装入裱花袋']}).level,2)
  assert.equal(difficulty({...recipe,subcategory_id:'macaron'}).level,5)
})

test('普通面团替代，打发配方经确认再扣库存',()=>{
  assert.ok(resolve(bread,[sugar],available(stock)).ready)
  const pending=resolve(cake,[sugar],available(stock))
  assert.equal(pending.ready,false)
  const chosen=resolve(cake,[sugar],available(stock),{[pending.suggestions[0].id]:true})
  assert.ok(chosen.ready)
  assert.equal(chosen.actual[0].name,'砂糖')
  assert.equal(consume(stock,chosen.actual).next[0].quantity,10)
})
test('库存优先留给原方，过期不推荐',()=>{
  assert.equal(resolve(bread,[sugar,grams('砂糖',25)],available(stock)).ready,false)
  assert.equal(resolve(bread,[sugar],available([{...stock[0],expiry:'2020-01-01'}])).suggestions.length,0)
})
test('10克全蛋液只称10克，开壳一个。蛋黄、蛋白及分蛋配方不混用',()=>{
  const result=resolve(bread,[grams('全蛋液',10)],available(eggs))
  assert.ok(result.ready)
  assert.equal(result.actual[0].quantity,10)
  assert.equal(consume(eggs,result.actual).next.length,0)
  for(const name of ['蛋白','蛋黄','蛋黄液']) assert.ok(!resolve(bread,[grams(name,10)],available(eggs)).ready)
  assert.ok(!resolve(cake,eggs,available([grams('全蛋液',55)])).ready)
  assert.ok(!resolve(bread,[grams('鸡蛋',45)],available(eggs),{},40).ready)
})
test('术语保留完整原文，长词优先',()=>{
  const text='打到鱼眼大泡，再到湿性发泡'
  const words=splitTerms(text)
  assert.equal(words.join(''),text)
  assert.deepEqual(words.filter(w=>terms.has(w)),['鱼眼大泡','湿性发泡'])
})
