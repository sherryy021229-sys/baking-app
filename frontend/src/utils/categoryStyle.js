// 分类视觉映射：emoji + 渐变背景色，用于无图时的占位封面，保证"没图也好看"

// 每个分类配一个 emoji 和一组渐变色（左上 → 右下）
const CATEGORY_STYLE = {
  cake: { emoji: '🎂', gradient: ['#FFB199', '#FF7A45'] },
  bread: { emoji: '🍞', gradient: ['#F7C873', '#E8A33D'] },
  cookie: { emoji: '🍪', gradient: ['#D9A97C', '#B47A4C'] },
  pie: { emoji: '🥧', gradient: ['#F5C6A5', '#D98E5F'] },
  puff: { emoji: '🥐', gradient: ['#F3D39A', '#D9A948'] },
  chinese: { emoji: '🥮', gradient: ['#E8C09A', '#C9895B'] },
  muffin: { emoji: '🧁', gradient: ['#F9C7B8', '#E88B7D'] },
  roll: { emoji: '🍥', gradient: ['#F8D8B8', '#E8A87C'] },
}

const FALLBACK = { emoji: '🍰', gradient: ['#F0D8C8', '#D9B49A'] }

// 根据大类 id 取样式；小类回退到大类，再回退到默认
export function getCategoryStyle(categoryId) {
  return CATEGORY_STYLE[categoryId] || FALLBACK
}

// 生成 CSS 渐变字符串，如 "linear-gradient(135deg, #FFB199, #FF7A45)"
export function gradientCss(categoryId) {
  const { gradient } = getCategoryStyle(categoryId)
  return `linear-gradient(135deg, ${gradient[0]}, ${gradient[1]})`
}

// 取 emoji
export function categoryEmoji(categoryId) {
  return getCategoryStyle(categoryId).emoji
}
