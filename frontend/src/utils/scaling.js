// 等比例换算逻辑
// base / target 形如 { type: 'size'|'serving'|'count', value: number }

export function computeFactor(base, target) {
  if (!base || !target || !(base.value > 0) || !(target.value > 0)) return 1
  if (base.type === 'size') {
    // 模具尺寸按「面积比」（直径平方比），例如 8寸 -> 6寸 = 6²/8² = 0.5625
    return (target.value * target.value) / (base.value * base.value)
  }
  // 人份 / 个数按线性比例
  return target.value / base.value
}

export function scaleIngredients(ingredients, factor) {
  return ingredients.map((i) => {
    if (i.scalable && i.quantity > 0) {
      return { ...i, quantity: round(i.quantity * factor) }
    }
    return { ...i }
  })
}

function round(n) {
  if (Math.abs(n) >= 100) return Math.round(n)
  if (Math.abs(n) >= 10) return Math.round(n * 10) / 10
  return Math.round(n * 100) / 100
}
