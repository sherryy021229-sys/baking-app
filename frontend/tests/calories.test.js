import {test} from 'node:test'
import assert from 'node:assert/strict'
import {energy} from '../src/utils/calories.js'
import {alternatives,resolve} from '../src/utils/substitutions.js'
import {available} from '../src/utils/pantry.js'

const food=(name,quantity,unit='克')=>({name,quantity,unit})
test('单位换算、未知项及零热量分别处理',()=>{
  assert.equal(energy(food('黄油',0.1,'千克')),717)
  assert.equal(energy(food('盐',2)),0)
  assert.equal(energy(food('馅料',25)),null)
  assert.equal(energy(food('低粉',1,'勺')),null)
  assert.equal(energy(food('鸡蛋',2,'个'),45),128.7)
})
test('蛋液按实际取用量计算，不按库存扣减量计算',()=>{
  const r=resolve({steps:[]},[food('全蛋液',10)],available([food('鸡蛋',1,'个')]))
  assert.equal(r.actual[0].stock.quantity,1)
  assert.equal(energy(r.actual[0]),14.3)
})
test('果干替换先确认，确认前不消耗库存',()=>{
  const recipe={steps:[],title:'饼干'}
  const raw=food('葡萄干',80)
  assert.ok(alternatives(raw,recipe).some(o=>o.name==='蔓越莓干'))
  const stock=available([food('蔓越莓干',100)])
  const result=resolve(recipe,[raw],stock)
  assert.equal(result.ready,false)
  assert.equal(result.suggestions[0].applied,false)
  assert.ok(resolve(recipe,[raw],stock,{[result.suggestions[0].id]:true}).ready)
})
