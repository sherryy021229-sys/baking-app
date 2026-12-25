import { match, normalize, totals, key, unlimited, round } from './pantry.js'

const sugars = ['细砂糖', '白砂糖', '砂糖', '绵白糖']
// Extra choices are opt-in only. Only suggest within the stated cooking context.
const groups = [
  ['玉米油 色拉油 葵花籽油 葡萄籽油 菜籽油 植物油','用气味清淡的精炼油。先闻一下，有明显香味会盖住原味。'],
  ['葡萄干 蔓越莓干 蓝莓干 樱桃干','限混入面团的果干。切成相近大小，沥干表面水分，注意酸甜度。'],
  ['核桃仁 核桃 核桃碎 杏仁片 榛子碎 腰果碎 花生碎','仅用于表面装饰或拌入的碎坚果。先确认过敏原，再切成相近大小。不能替代马卡龙杏仁粉。'],
  ['黑芝麻 白芝麻 芝麻','用于撒面或拌入。黑芝麻颜色深、味道更浓。'],
  ['牛奶 全脂牛奶 鲜奶 低脂牛奶 无糖豆浆 无糖燕麦奶','限普通面糊或面团。先留少量观察稠度；植物奶会改变风味与上色，注意大豆等过敏原。'],
  ['无盐黄油 淡味黄油 软化黄油 黄油','确认包装是无盐乳脂黄油。按步骤调节软硬度，不要用融化黄油打发。'],
  ['玉米淀粉 土豆淀粉','仅限少量用于饼干降低筋度。勾芡、布丁或需要凝固时不建议等量换。'],
  ['柠檬汁 青柠汁','限调味用途。酸度不同，先少加再调整；凝固、蛋白霜或与小苏打反应时保留原方。'],
  ['红糖 黑糖','先压散筛开硬块。风味、颜色和湿润度都会变，糖浆类不适用。'],
  ['黑巧克力 牛奶巧克力 白巧克力','仅限切碎拌入曲奇或玛芬。甜度与熔化程度不同，不能套用到甘纳许或调温巧克力。'],
  ['橙皮屑 柠檬皮屑','只刨外层有颜色的薄皮，白色部分容易发苦。'],
  ['蜂蜜 枫糖浆','限少量调味。枫糖浆更稀，先保留部分液体。月饼转化糖浆不适用。'],
  ['中筋面粉 普通面粉','先看包装确认筋度接近。不同面粉吸水不同，揉面时预留一点液体。'],
  ['淡奶油 动物淡奶油 鲜奶油','核对是否为无糖动物奶油。打发时选适合打发的脂肪含量，提前冷藏。'],
].map(([names,note])=>({names:names.split(' '),note}))

export function alternatives(item,recipe,weight=50) {
  const normalized=normalize(item)
  const choices=candidates(normalized,recipe,weight)
  const names=new Set(choices.map(i=>i.name))
  for(const group of groups) {
    if (!group.names.includes(normalized.name)) continue
    for(const name of group.names) {
      if (name===normalized.name || names.has(name)) continue
      names.add(name)
      choices.push({name,unit:normalized.unit,quantity:normalized.quantity,risk:true,note:group.note})
    }
  }
  return choices
}
function cakeFlour(q) {
  const flour = Math.round(q * 105 / 119 * 100) / 100
  return [{name:'中筋面粉',quantity:flour,unit:'克'},
    {name:'玉米淀粉',quantity:round(q-flour),unit:'克'}]
}
const mixTip = '两种粉混匀后过筛，加入液体后少搅拌。只能近似低筋粉，戚风、海绵等可能不够蓬松。'
const tips = new Map([
  ['糖粉','装饰或糖霜需要细粉，砂糖颗粒可能影响表面和口感。'],
  ['黄油','需要打发或起酥时，液态油无法提供相同的支撑。'],
  ['淡奶油','需要打发时，不要直接换成牛奶。'],
  ['低筋面粉','换中筋粉可能更有韧性，蛋糕组织也会改变。'],
  ['高筋面粉','中筋粉的吸水和筋度可能不同，面包体积会受影响。'],
  ['酵母','泡打粉无法代替面包的酵母发酵。'],
  ['泡打粉','小苏打依赖配方中的酸性成分，不能直接等量换。'],
  ['蜂蜜','换糖浆前先核对浓度与风味，留意水分变化。'],
  ['奶油奶酪','酸奶的水分和酸度不同，凝固配方应重新计算。'],
  ['玉米淀粉','不同淀粉的糊化与口感不同，先小量试做。'],
  ['香草精','可考虑香草荚，按风味浓度调整。'],
  ['柠檬汁','若用于稳定蛋白霜，可考虑塔塔粉，不能按等重替换。'],
])

export function findSubstitution(name, unit, quantity, weight = 50) {
  const item = normalize({name,unit:unit || '',quantity:quantity || 0})
  if (item.name==='低筋面粉' && item.unit==='克' && item.quantity>0) {
    const [a,b]=cakeFlour(item.quantity)
    return '应急调粉 · 中筋面粉 '+a.quantity+' 克 + 玉米淀粉 '+b.quantity+' 克。'+mixTip
  }
  if (['即发干酵母','活性干酵母','干酵母','酵母'].includes(name)) return '确认类型后，即发干酵母和活性干酵母手工制作时可等重试换，后者起发可能慢些。按包装说明活化，看体积而非只看时间。面包机、鲜酵母不套用。'
  if (['酪乳','白脱牛奶'].includes(name)) return '做玛芬或司康时，约 240 毫升牛奶加 15 毫升柠檬汁，静置 10～15 分钟后量取所需用量。稠度与发酵酪乳不同。'
  if (['黄油','无盐黄油','软化黄油'].includes(name)) return '打发前软化到手指能压出浅坑，仍能保持形状。融化黄油或液态油无法直接代替打发用黄油。'
  if (['蛋白','蛋清','冷藏鸡蛋白'].includes(name)) return '分蛋时先逐个打入小碗，确认没有混入蛋黄再倒进无油的打发盆。'
  if (item.name === '鸡蛋' && item.unit === '克') return '全蛋去壳打散后称取 '+item.quantity+' 克，约 '+round(item.quantity/weight).toFixed(2)+' 个（估算）。'
  if (item.name === '鸡蛋' && item.unit === '个') return '去壳总重估计 '+round(item.quantity*weight)+' 克。大小有差异，分蛋配方请按步骤分开使用。'
  if (sugars.includes(name)) return '白砂糖类可按重量试换。绵白糖较湿润，粗粒糖溶解较慢。'
  return tips.get(name)
}

export function candidates(need, recipe, weight=50) {
  const { name, unit, quantity:q } = need
  const options = []
  function add(name, unit, quantity, risk, note, egg=false) {
    options.push({ name, unit, quantity, risk, note, egg })
  }
  if (sugars.includes(name) && unit === '克') {
    const sensitive = recipe.category_id !== 'bread' ||
      /打发|蛋白霜|糖霜|焦糖|熬糖|起酥|糖浆|裱花/.test([recipe.title,...recipe.steps].join(''))
    for (const alt of sugars) {
      if (alt === name) continue
      const involvesSoft = [alt,name].includes('绵白糖')
      const risk = sensitive && (involvesSoft || (name === '细砂糖' && alt !== '细砂糖'))
      add(alt,unit,q,risk,(involvesSoft ? '绵白糖含水和保湿性不同，可能影响上色与酥脆度。' : '') +
        (sensitive ? '细度会影响溶解和打发，优先选细颗粒，做糖霜或熬糖请保留原方。' : '普通面团可先等重试换，拌匀后观察面团湿度。'))
    }
  }
  if (name === '鸡蛋' && unit === '克' && !/分蛋|蛋清分离|分离蛋|蛋黄分离/.test(recipe.steps.join(''))) {
    const count = Math.ceil(q / weight)
    add('鸡蛋','个',count,false,
      '按每个去壳约'+weight+'克估算。打散后称取 '+q+' 克，不要全部倒入。扣除开壳的 '+count+' 个，余液不自动入库。',true)
  }
  if (name === '鸡蛋' && unit === '个' && !/蛋黄|蛋白|蛋清|分蛋/.test(recipe.steps.join(''))) {
    const grams = round(q*weight)
    add('鸡蛋','克',grams,true,'按每个去壳约'+weight+'克估算。仅适合全蛋混合使用，需分蛋时不可用预混蛋液。',true)
  }
  if (name === '无盐黄油' && unit === '克') add('黄油',unit,q,true,'请核对包装为无盐黄油。有盐黄油可能使成品偏咸。')
  if (unit==='克' && ['即发干酵母','活性干酵母'].includes(name) && !/面包机/.test(recipe.steps.join('')+recipe.title)) {
    add(name==='即发干酵母'?'活性干酵母':'即发干酵母',unit,q,true,findSubstitution(name))
  }
  if (name==='低筋面粉' && unit==='克' && q>=1) {
    const parts=cakeFlour(q)
    options.push({name:'自配粉',unit,quantity:q,parts,risk:true,note:mixTip})
  }
  if (name === '玉米油' && unit === '克') add('色拉油',unit,q,true,'选气味清淡、适合烘焙的油，风味可能变化。')
  return options
}

export function resolve(recipe, ingredients, inventory, decisions={}, weight=50) {
  const remaining = new Map([...inventory].map(([k,i])=>[k,i.quantity]))
  const groups = totals(ingredients)
  const suggestions = []
  const replacements = new Map()
  for (const [id,need] of groups) {
    remaining.set(id,round((remaining.get(id)||0)-need.quantity))
  }
  for (const [id,need] of groups) {
    if (remaining.get(id)>=0 || unlimited(inventory,need) || !need.quantity) continue
    if (ingredients.some(i=>i.manual && key(normalize(i))===id)) continue
    const options = alternatives(need,recipe,weight)
      .filter(i=>(i.parts || [i]).every(p=>unlimited(inventory,p) || remaining.get(key(p))>=p.quantity))
      .sort((a,b)=>Number(a.risk)-Number(b.risk))
    if (!options.length) continue
    const option = options[0]
    const decisionKey = id + key(option)
    const applied = decisions[decisionKey] ?? !option.risk
    suggestions.push({id:decisionKey,need,option,applied})
    if (!applied) continue
    for (const p of option.parts || [option]) remaining.set(key(p),round((remaining.get(key(p))||0)-p.quantity))
    replacements.set(id,option)
  }
  const actual = ingredients.flatMap(i=>{
    const normalized=normalize(i)
    const id=key(normalized)
    const alt=replacements.get(id)
    if (!alt) return i
    if (alt.parts) {
      const parts=alt.parts.map(p=>({...p,quantity:round(p.quantity*normalized.quantity/groups.get(id).quantity)}))
      return parts.map((p,n)=>({...p,scalable:true,original:i.name,note:n===0 ? alt.note : ''}))
    }
    const quantity=round(alt.quantity*normalized.quantity/groups.get(id).quantity)
    const stock={name:alt.name,unit:alt.unit,quantity}
    return {...i,...(alt.egg && alt.unit==='个' ? {} : stock),stock,
      original:i.name, note:alt.note}
  })
  return {...match(actual.map(i=>i.stock||i),inventory),suggestions,actual}
}
