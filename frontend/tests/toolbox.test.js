import test from 'node:test'
import assert from 'node:assert/strict'
import { fatSwap, breadMachine } from '../src/utils/toolbox.js'
test('等脂肪换算',()=>{
  assert.deepEqual(fatSwap(100,82,true),{amount:82,difference:18})
  assert.equal(fatSwap(82,82,false).amount,100)
  assert.equal(fatSwap(82,0,false),null)
})
test('设备提示区分原方指定、可替换和不需要',()=>{
  const flag=s=>breadMachine({title:'面包',steps:[s]})
  assert.equal(flag('启动面包机和面程序'),'需要面包机')
  assert.equal(flag('可用面包机，也能手揉'),'面包机可选')
  assert.equal(flag('放入面包机或厨师机'),'面包机可选')
  assert.equal(flag('揉面后放入烤箱'),'')
})
