import { createRouter, createWebHashHistory } from 'vue-router'
import Home from '../pages/Home.vue'
import Category from '../pages/Category.vue'
import RecipeDetail from '../pages/RecipeDetail.vue'
import Search from '../pages/Search.vue'
import Records from '../pages/Records.vue'
import Favorites from '../pages/Favorites.vue'
import Mine from '../pages/Mine.vue'
import ShoppingList from '../pages/ShoppingList.vue'
import Fridge from '../pages/Fridge.vue'

// 用 hash 模式，静态托管（GitHub Pages）无需额外配置重定向规则
const routes = [
  { path: '/guide', component: () => import('../pages/Guide.vue') },
  { path: '/make/:id', component: () => import('../pages/Make.vue') },
  { path: '/editor', component: () => import('../pages/Editor.vue') },
  { path: '/fridge', name: 'fridge', component: Fridge },
  { path: '/', name: 'home', component: Home },
  { path: '/category/:id', name: 'category', component: Category },
  { path: '/recipe/:id', name: 'recipe', component: RecipeDetail },
  { path: '/search', name: 'search', component: Search },
  { path: '/favorites', name: 'favorites', component: Favorites },
  { path: '/shopping', name: 'shopping', component: ShoppingList },
  { path: '/records', name: 'records', component: Records },
  { path: '/mine', name: 'mine', component: Mine },
]

const history = createWebHashHistory()
let previousPosition = history.state.position

export default createRouter({
  history,
  routes,
  async scrollBehavior(to, from, savedPosition) {
    // 浏览器前进也可能带有 savedPosition，仅后退时恢复阅读位置。
    const position = history.state.position
    const back = position < previousPosition
    previousPosition = position
    if (!back || !savedPosition) return { left: 0, top: 0 }

    // 等待列表用缓存数据完成渲染，避免滚动位置被加载中的短页面截断。
    await new Promise(resolve => requestAnimationFrame(resolve))
    if (history.state.position === position) return savedPosition
  },
})
