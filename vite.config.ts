import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { randomBytes } from 'node:crypto'

export default defineConfig(({ command }) => {
  const nonce = randomBytes(18).toString('base64')
  return {
    plugins: [
      react(),
      {
        name: 'development-script-nonce',
        apply: 'serve',
        transformIndexHtml(html): string {
          return html.replace("script-src 'self'", `script-src 'self' 'nonce-${nonce}'`)
        },
      },
    ],
    ...(command === 'serve' ? { html: { cspNonce: nonce } } : {}),
    resolve: {
      // TypeScript resolves ./client to lib/types/client/index.d.ts; Vite bundles the package's
      // exported ESM/TSX source entry instead of the DSH __ModuleLoader__ runtime bundle.
      alias: {
        '@deepseek-ai/dsh-client-ui-primitives/client':
          '@deepseek-ai/dsh-client-ui-primitives/src/client/index.ts',
      },
    },
    root: 'src/ui',
    base: './',
    server: {
      host: '127.0.0.1',
      port: 5173,
      strictPort: true,
      // Formatters can briefly truncate CSS; do not cache an empty intermediate write.
      watch: { awaitWriteFinish: { stabilityThreshold: 100, pollInterval: 20 } },
    },
    build: { outDir: '../../dist/ui', emptyOutDir: true },
  }
})
