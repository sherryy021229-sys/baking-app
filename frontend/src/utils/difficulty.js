export const levels = ['入门','基础','进阶','挑战','高难']
const profiles = [
  [1,'oat cranberry peach margaret butter-cookie','重点是均匀分份、控制厚度和边缘上色。'],
  [1,'muffin-cake brownie','干湿材料拌到看不见干粉即可，留意中心熟度。'],
  [2,'madeleine scone pound','注意油脂温度，控制混合程度和入炉时机。'],
  [2,'cracker','面片厚度和排气孔影响酥脆度。'],
  [2,'apple-pie pumpkin-pie lemon-tart egg-tart','控制挞皮厚度和馅料水分，避免底部湿软。'],
  [3,'cheesecake mousse','温度和凝固状态影响内部组织，脱模也要掌握时机。'],
  [3,'bun soft-bread bagel salt-bread','要同时判断面筋、发酵程度和整形松紧。'],
  [3,'mooncake pineapple','皮馅比例、包馅和收口决定成品形状。'],
  [3,'chiffon sponge','打发程度和翻拌消泡都会影响蛋糕高度。'],
  [4,'roll','既要稳定打发，又要把握烘烤和卷起时机，避免开裂。'],
  [4,'toast brioche baguette','面团筋度、整形张力和最终发酵需要配合。'],
  [4,'puffs','烫面程度、加蛋量和烤箱温度共同决定能否膨胀。'],
  [4,'wife yolk','油皮油酥的软硬度、擀卷和包馅都要控制。'],
  [5,'macaron','蛋白霜、压拌流动性、晾皮和炉温都有较窄的容错范围。'],
].map(([level,ids,reason])=>({level,ids:ids.split(' '),reason}))

export function difficulty(recipe) {
  const steamed = /荷叶饼|馒头/.test(recipe.title) && /蒸/.test(recipe.steps.join(''))
  const sub = /戚风.*马卡龙同款/.test(recipe.title) ? 'chiffon' : recipe.subcategory_id
  const profile = steamed ? {level:3,reason:'蒸制面点要观察醒发程度，掌握整形和蒸制时间。'}
    : profiles.find(p=>p.ids.includes(sub))
  let level = profile?.level || 2
  const reasons = [profile?.reason || '先通读步骤，备齐材料后再开始。']
  const steps=recipe.steps.join(' ')
  function requireLevel(n,why) {
    if (level<n) { level=n; reasons.push(why) }
  }
  if (/打发至|打发到|裱花袋|挤花|发白蓬松|打至蓬松/.test(steps)) requireLevel(2,'还需掌握打发或挤花手法。')
  if (/蛋白霜|湿性发泡|干性发泡|打发蛋白|打发蛋清|手套膜|二次发酵/.test(steps)) requireLevel(3,'需要根据泡沫或面团的状态判断下一步。')
  if (/开酥|包入油酥|三折两次|擀卷两次/.test(steps)) requireLevel(4,'多层擀折时要防止破皮和混酥。')
  if (/现成.*挞皮|蛋挞皮/.test(recipe.ingredients.map(i=>i.name).join(' ')) && recipe.subcategory_id==='egg-tart' && level===2) {
    level=1
    reasons[0]='使用现成挞皮，重点是混匀蛋液、过筛和控制上色。'
  }
  return { level, label: levels[level-1], reason:reasons.join('') }
}
