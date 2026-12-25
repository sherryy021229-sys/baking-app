export const display = n => Number(n.toFixed(3))

export function breadMachine(recipe) {
  const text = [recipe.title,...recipe.steps].join(' ')
  if (!/面包机|面包桶/.test(text) || /面包机揉不动|吐司自己用面包机/.test(text)) return ''
  if (/面包机版|面包机之|必须用面包机/.test(recipe.title)) return '需要面包机'
  if (/厨师机|可以用面包机|没有面包机|不用面包机|手揉也|也可手揉|手工揉|我用的面包机|可用面包机|面包机可选/.test(text)) return '面包机可选'
  return '需要面包机'
}

export function fatSwap(amount,percent,fromButter) {
  if (!(amount>0 && percent>0 && percent<=100)) return null
  const result=fromButter ? amount*percent/100 : amount*100/percent
  return { amount:display(result), difference:display(Math.abs(amount-result)) }
}

