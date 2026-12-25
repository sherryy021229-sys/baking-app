// 语料行号与网站编号互不相关。只在核对过原页后加入 originals。
const originals = {
  'corpus-396310': '102851198', // 海绵蛋糕（六寸）
  'corpus-669573': '104546382', // 原味贝果（手揉简单）
  'corpus-537515': '102203456', // 桃酥
  'corpus-1033101': '104586110', // 经典中式点心桃酥
  'corpus-519657': '104752699', // 红豆薏米粗粮代餐燕麦饼干
}
const references = {
  'corpus-462180': '103928181',
  'corpus-1240891': '104228659',
  'corpus-1257780': '100583699',
  'corpus-665589': '103827414',
}
const page = id => 'https://www.xiachufang.com/recipe/' + id + '/'

export function canonicalRecipeUrl(input) {
  try {
    const url = new URL(input)
    const match = url.pathname.match(/^[/]recipe[/]([0-9]+)[/]?$/)
    if (['http:', 'https:'].includes(url.protocol) &&
        ['xiachufang.com','www.xiachufang.com','m.xiachufang.com','mip.xiachufang.com'].includes(url.hostname)
        && match) return page(match[1])
  } catch { /* 输入还不是完整网址 */ }
  return ''
}

export function recipeLinks(recipe) {
  return {
    original: canonicalRecipeUrl(recipe.source_url) || (originals[recipe.id] ? page(originals[recipe.id]) : ''),
    related: references[recipe.id] ? page(references[recipe.id]) : '',
    search: 'https://www.xiachufang.com/search/?keyword=' + encodeURIComponent(recipe.title),
  }
}
