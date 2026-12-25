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
  const {createHash} = await import('node:crypto')
  const checked = JSON.parse(await readFile(new URL('./verifiedSources.json',import.meta.url),'utf8'))
  const seen = new Set()
  for (const recipe of recipes) {
    const url = recipeLinks(recipe).original
    if (!recipe.id.startsWith('corpus-') || !url) continue
    const fingerprint = createHash('sha256').update(JSON.stringify([recipe.ingredients,recipe.steps])).digest('hex')
    assert.deepEqual(checked[recipe.id], [recipe.title, new URL(url).pathname.split('/')[2], fingerprint],
      '配方或链接有变动，请重新核对下厨房原页 '+recipe.title)
    assert.ok(!seen.has(url), '多份配方指向同一原页 '+url)
    seen.add(url)
  }
  assert.equal(seen.size,Object.keys(checked).length)
})
