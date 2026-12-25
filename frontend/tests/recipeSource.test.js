import {test} from 'node:test'
import assert from 'node:assert/strict'
import {recipeLinks,canonicalRecipeUrl} from '../src/utils/recipeSource.js'

test('source links distinguish verified pages, references and title searches',()=>{
  assert.equal(recipeLinks({id:'corpus-396310'}).original,'https://www.xiachufang.com/recipe/102851198/')
  const links=recipeLinks({id:'corpus-462180',title:'A&B #1'})
  assert.equal(links.original,'')
  assert.ok(links.related)
  assert.equal(new URL(links.search).searchParams.get('keyword'),'A&B #1')
  assert.equal(recipeLinks({id:'corpus-3'}).original,'')
})
test('only save individual Xiachufang recipes without tracking parameters',()=>{
  assert.equal(canonicalRecipeUrl('http://m.xiachufang.com/recipe/123?ref=test'),'https://www.xiachufang.com/recipe/123/')
  for(const input of ['https://xiachufang.com.example.org/recipe/123','https://www.xiachufang.com/search/','javascript:alert(1)','']) assert.equal(canonicalRecipeUrl(input),'')
})

test('verified originals remain attached to the matching corpus records',async()=>{
  const {readFile} = await import('node:fs/promises')
  const {recipes} = JSON.parse(await readFile(new URL('../public/data/recipes.json',import.meta.url),'utf8'))
  for(const [title,id] of [
    ['原味贝果（手揉简单）','104546382'],
    ['桃酥','102203456'],
    ['经典中式点心桃酥','104586110'],
    ['红豆薏米粗粮代餐燕麦饼干','104752699'],
  ]) {
    const recipe=recipes.find(r=>r.title===title)
    assert.equal(recipeLinks(recipe).original,'https://www.xiachufang.com/recipe/'+id+'/')
  }
})
