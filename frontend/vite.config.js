import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { readFile } from 'node:fs/promises'

// base 用相对路径 './'，保证部署到 GitHub Pages 子路径（如 /baking-app/）也能正常加载资源
export default defineConfig({
  base: './',
  plugins: [vue(), {
    name: 'local-text-recipes',
    configureServer(server) {
      server.middlewares.use('/local-text-recipes.json', async (req, res, next) => {
        try {
          const data = await readFile(new URL('../data/text-recipes.json', import.meta.url))
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.end(data)
        } catch (error) {
          if (error.code !== 'ENOENT') return next(error)
          res.end('[]')
        }
      })
    },
  }],
})
