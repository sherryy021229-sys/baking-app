// 语料行号与网站编号互不相关。只在核对过原页后加入 originals。
const originals = {
  'corpus-396310': '102851198', // 海绵蛋糕（六寸）
  'corpus-669573': '104546382', // 原味贝果（手揉简单）
  'corpus-537515': '102203456', // 桃酥
  'corpus-1033101': '104586110', // 经典中式点心桃酥
  'corpus-519657': '104752699', // 红豆薏米粗粮代餐燕麦饼干
  'corpus-231916': '104013866', // 芒果慕斯
  'corpus-1374623': '103798597', // 草莓瑞士卷
  'corpus-386658': '102339767', // 豹纹土司
  'corpus-315016': '104043874', // 麻薯芋泥欧包
  'corpus-585910': '102305876', // 亚麻籽免揉欧包
  'corpus-1102067': '102961634', // 越南法棍
  'corpus-989516': '104637731', // 贝壳曲奇
  'corpus-1325046': '102052006', // 红茶曲奇
  'corpus-83800': '102257626', // 柠檬曲奇
  'corpus-596865': '101779080', // 朗姆杂果麦芬
  'corpus-665486': '21448', // 摩卡布朗尼
  'corpus-1421682': '102125807', // 抹茶松露布朗尼
  'corpus-407758': '104151424', // 浓情巧克力布朗尼蛋糕
  'corpus-61736': '100636620', // 【布朗尼】-PH大师配方Brownie
  'corpus-652924': '104661143', // 好吃到爆的榛果巧克力布朗尼（简单易操作）
  'corpus-1392137': '102892375', // 奶香泡芙
  'corpus-1391000': '103675094', // 香草泡芙壳
  'corpus-673280': '104624281', // 芝士流心蛋挞
  'corpus-1398930': '100053472', // 原味葡式蛋挞（吉士粉版）
  'corpus-1286991': '100405249', // 柠檬挞
  'corpus-658359': '105863018', // 莲蓉蛋黄月饼
  'corpus-818390': '105898575', // 蛋黄豆沙月饼
  'corpus-828005': '104049136', // 老式提浆月饼
  'corpus-109989': '105959333', // 黄油版蛋黄酥
  'corpus-886554': '100483040', // 一试就知道好不好的桃酥（猪油版）
  'corpus-111988': '103977360', // 小美版 中式桃酥饼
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
