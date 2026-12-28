import { execFileSync } from 'node:child_process'
import { copyFile, cp, mkdir, rm } from 'node:fs/promises'
import { build } from 'tsdown'

await rm('packages/plugin-sdk/lib', { recursive: true, force: true })
execFileSync(
  process.execPath,
  ['node_modules/typescript/bin/tsc', '-p', 'packages/plugin-sdk/tsconfig.build.json'],
  { stdio: 'inherit' },
)
await mkdir('packages/plugin-devkit/docs', { recursive: true })
await copyFile(
  'packages/plugin-sdk/src/contracts.ts',
  'packages/plugin-devkit/docs/sdk-contracts.txt',
)
await build({
  configLoader: 'native',
  filter: ['plugin-devkit'],
})
await rm('dist/runtime/devkit', { recursive: true, force: true })
await mkdir('dist/runtime/devkit', { recursive: true })
for (const entry of [
  'lib',
  'docs',
  'skills',
  'templates',
  'README.md',
  'README.en.md',
  'package.json',
]) {
  await cp(`packages/plugin-devkit/${entry}`, `dist/runtime/devkit/${entry}`, {
    recursive: true,
    force: true,
  })
}
console.log('Public SDK and offline plugin development kit built.')
