import { rm } from 'node:fs/promises'
import { build as bundle } from 'tsdown'
import { build as buildUi } from 'vite'
import { stageBrandAssets } from './brand-assets.ts'
import './build-devkit.ts'
import './build-plugins.ts'
import './generate-tokens.ts'

await rm('dist/host', { recursive: true, force: true })
await Promise.all([
  bundle({
    configLoader: 'native',
    filter: /^(?:host|runtime)-/,
  }),
  buildUi(),
])
await stageBrandAssets()
console.log('Desktop, preload, tool bridge and UI built.')
