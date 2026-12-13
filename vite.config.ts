import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

// Content hashes let the browser keep unchanged artwork across deployments
// while replacing only files whose pixels have actually changed.
const root = fileURLToPath(new URL('.', import.meta.url))
const artRoot = join(root, 'public')
const artAssets: Record<string, string> = {}
function collectArt(directory: string) {
  for (const entry of readdirSync(directory, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) collectArt(path)
    else if (/\.(png|jpe?g|webp|avif|gif|svg|woff2?|[ot]tf)$/i.test(entry.name)) {
      const url = '/' + relative(artRoot, path).split(sep).map(encodeURIComponent).join('/')
      artAssets[url] = createHash('sha256').update(readFileSync(path)).digest('hex').slice(0, 16)
    }
  }
}
for (const folder of ['imgs', 'font', 'scripts/covers', 'scripts/role-art']) collectArt(join(artRoot, folder))
const workerSource = readFileSync(join(artRoot, 'art-cache-sw.js'), 'utf8')
const artVersion = createHash('sha256').update(JSON.stringify(artAssets)).update(workerSource).digest('hex').slice(0, 16)
const artManifest = JSON.stringify({ version: artVersion, assets: artAssets })
// The installed worker carries its exact revision table, including on an offline restart.
const worker = workerSource.replace('/*__ART_MANIFEST__*/null', () => artManifest)
const appVersion = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version
const releaseHash = createHash('sha256').update(artVersion)
const track = (name: string) => {
  const folder = join(root, name)
  for (const item of readdirSync(folder, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const file = name + '/' + item.name
    if (item.isDirectory()) track(file)
    else if (item.name !== 'manifest.json') releaseHash.update(file).update(readFileSync(join(root, file)))
  }
}
for (const folder of ['src', 'public/scripts/json']) track(folder)
for (const name of ['index.html', 'export-render.html', 'package.json', 'pnpm-lock.yaml', 'vite.config.ts',
  'scripts/catalog-cn-links.json', 'scripts/catalog-en-links.json', 'scripts/catalog-local-sources.json',
  'scripts/generate-manifest.mjs']) releaseHash.update(readFileSync(join(root, name)))
const release = { version: appVersion, build: releaseHash.digest('hex').slice(0, 12), assets: artVersion }

// https://vite.dev/config/
export default defineConfig({
  base: '/',
  plugins: [
    react(),
    {
      name: 'botc-docs',
      configureServer(server) {
        server.middlewares.use(async (req, res, next) => {
          const path = (req.url || '/').split('?')[0]
          const article = /^\/(docs|examples)(\/[^.]*)?(index\.html)?$/.test(path)
          const resource = /^\/docs\/[a-z0-9/-]+\.md$|^\/(llms(-full)?\.txt|features\.json)$/.test(path)
          if (!article && !resource) return next()
          try {
            const { manualPages } = await server.ssrLoadModule('/scripts/manual/index.mjs')
            const guides = manualPages(false)
            let body: string | undefined
            if (resource) {
              const { manualResources } = await server.ssrLoadModule('/scripts/manual/resources.mjs')
              body = manualResources(guides).get(path)
            } else {
              const pathname = path.replace(/index\.html$/, '').replace(/\/?$/, '/')
              body = guides.find((p: { path: string }) => p.path === pathname)?.html
            }
            const mime = path.endsWith('.md') ? 'text/markdown' : path.endsWith('.json') ? 'application/json' : resource ? 'text/plain' : 'text/html'
            res.setHeader('Content-Type', mime + '; charset=utf-8')
            res.statusCode = body ? 200 : 404
            res.end(body ?? 'Page not found')
          } catch (error) {
            next(error)
          }
        })
      },
    },
    {
      name: 'botc-art-cache-manifest',
      transformIndexHtml(html) {
        return html.replace('__EARLY_ART_VERSION__', artVersion)
      },
      configureServer(server) {
        server.middlewares.use('/version.json', (_req, res) => {
          res.setHeader('Content-Type', 'application/json')
          res.setHeader('Cache-Control', 'no-store')
          res.end(JSON.stringify(release))
        })
        server.middlewares.use('/art-cache-sw.js', (_req, res) => {
          res.setHeader('Content-Type', 'application/javascript')
          res.setHeader('Cache-Control', 'no-cache')
          res.end(worker)
        })
        server.middlewares.use('/art-cache-manifest.json', (_req, res) => {
          res.setHeader('Content-Type', 'application/json')
          res.setHeader('Cache-Control', 'no-store')
          res.end(artManifest)
        })
      },
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify(release) })
        this.emitFile({ type: 'asset', fileName: 'art-cache-manifest.json', source: artManifest })
      },
      writeBundle(output) {
        if (output.dir) writeFileSync(join(output.dir, 'art-cache-sw.js'), worker)
      },
    },
  ],
  server: {
    host: '0.0.0.0',
    port: 5173,
  },
  resolve: {
    dedupe: ['react', 'react-dom'],
  },
  optimizeDeps: {
    include: ['@xyflow/react'],
  },
  build: {
    outDir: 'docs', // 打包输出目录改为 docs（适合 GitHub Pages）
    // 其他优化选项
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        exportRender: fileURLToPath(new URL('./export-render.html', import.meta.url)),
      },
      output: {
        // 分包策略 - 使用函数形式
        manualChunks(id) {
          if (id.includes('node_modules')) {
            // Keep the optional assistant runtime and provider SDKs out of the main vendor chunk.
            if (id.includes('@assistant-ui/') || id.includes('/assistant-stream/')) return undefined
            if (id.includes('@ai-sdk/') || id.includes('/ai/dist/')) return 'agent-sdk'
            // 状态管理 + 路由 + 滚动条（极少更新，必须在 react 前匹配）
            if (id.includes('mobx') || id.includes('react-router') || id.includes('overlayscrollbars')) {
              return 'state-vendor'
            }
            // React 核心（极少更新）
            if (id.includes('react-dom') || id.endsWith('/react/') || id.includes('/react/esm') || id.includes('react/index')) {
              return 'react-vendor'
            }
            // UI 库（偶尔更新）
            if (id.includes('@mui') || id.includes('@emotion')) {
              return 'mui-vendor'
            }
            // 拖拽库（极少更新）
            if (id.includes('@dnd-kit')) {
              return 'dnd-vendor'
            }
            // Let the bundler keep route-only dependencies (e.g. XYFlow)
            // and optional assistant dependencies with their lazy entry points.
            return undefined
          }
        },
      },
    },
    // 设置警告大小限制
    chunkSizeWarningLimit: 1000,
  },
  define: {
    __APP_RELEASE__: JSON.stringify(release),
    __ART_CACHE_VERSION__: JSON.stringify(artVersion),
    VITE_GA_MEASUREMENT_ID: JSON.stringify(process.env.VITE_GA_MEASUREMENT_ID || 'G-VB8HT63ZX6'),
  },
})
