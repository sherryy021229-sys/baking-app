import test from 'node:test'
import assert from 'node:assert/strict'
import { available, match, consume, expiring } from '../src/utils/pantry.js'
import { mergeShoppingItems } from '../src/utils/shopping.js'
import { addToShoppingList, getShoppingList, toggleShoppingItem, removeFromShoppingList } from '../src/utils/storage.js'

const flour = (quantity, unit = '克') => ({ name: '低粉', quantity, unit })
test('取之不尽不受单位限制，过期后失效，不扣其他批次', () => {
  const stock = [{...flour(0),unlimited:true,expiry:'2026-03-01'},flour(5)]
  assert.ok(match([flour(1,'勺')],available(stock,'2026-03-01')).ready)
  assert.equal(consume(stock,[flour(50)],'2026-03-01').used.length,0)
  assert.equal(match([flour(50)],available(stock,'2026-03-02')).missing[0].quantity,45)
})
test('优先扣临期批次，保留过期批次，跨单位扣减且不透支', () => {
  const date='2026-02-27'
  const stock = [flour(1,'千克'), {...flour(20),expiry:'2026-02-26'}, {...flour(100),expiry:'2026-03-02'}]
  assert.equal(expiring(stock,date).length,1)
  const {next}=consume(stock,[flour(150)],date)
  assert.deepEqual(next.map(i=>i.quantity),[20,0.95])
  assert.deepEqual(consume(next,[flour(2,'千克')],date).next,[stock[1]])
  assert.equal(stock[0].quantity,1)
})
test('同义名和单位换算，过期不计，同批需求合计', () => {
  const stock = available([{ ...flour(.1,'千克'), name:'低筋面粉' },flour(10),
    { ...flour(50), expiry:'2025-01-01' }], '2025-01-02')
  assert.equal(match([flour(110)], stock).ready, true)
  assert.equal(match([flour(90),flour(50)], stock).missing[0].quantity,30)
})
test('体积和重量需要核对，不能当作零库存', () => {
  const result = match([flour(10)], available([flour(1,'升')]))
  assert.equal(result.uncertain.length,1)
  assert.equal(result.missing.length,0)
  assert.equal(result.ready,false)
})
test('同配方更新，多份清单合并、勾选、删除', () => {
  globalThis.localStorage = {getItem(k){return this[k]},setItem(k,v){this[k]=v}}
  const rows = () => mergeShoppingItems(getShoppingList())
  addToShoppingList([flour(40)],'a')
  addToShoppingList([flour(30)],'a')
  addToShoppingList([flour(.1,'kg')],'b')
  assert.equal(rows()[0].quantity,130)
  toggleShoppingItem(rows()[0].ids)
  assert.ok(getShoppingList().every(i => i.checked))
  addToShoppingList([flour(10)],'c')
  assert.equal(rows().length,2)
  removeFromShoppingList(rows()[0].ids)
  assert.equal(rows()[0].quantity,10)
})
