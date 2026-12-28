import './build-devkit.ts'
import { build } from 'tsdown'
import { createServer } from 'vite'
import { spawn } from 'node:child_process'
import type { ChildProcess } from 'node:child_process'
import { createRequire } from 'node:module'
import { rm } from 'node:fs/promises'
import { resolve } from 'node:path'
import { desktopConfigs } from '../tsdown.config.ts'
import { stageBrandAssets } from './brand-assets.ts'
import './generate-tokens.ts'

await stageBrandAssets()
await rm('dist/host', { recursive: true, force: true })

const executable: unknown = createRequire(import.meta.url)('electron')
if (typeof executable !== 'string') throw new Error('请先运行 pnpm run experiment:prepare')
const server = await createServer()
await server.listen()
const address = server.resolvedUrls?.local[0]
if (!address) throw new Error('开发服务器没有本机地址')
const url: string = address
let child: ChildProcess | undefined
let ready = false
let closing = false
let timer: ReturnType<typeof setTimeout> | undefined
let restart = Promise.resolve()

async function stopChild(): Promise<void> {
  const previous = child
  child = undefined
  if (!previous || previous.exitCode !== null || previous.signalCode !== null) return
  await new Promise<void>((resolve) => {
    const deadline = setTimeout(() => previous.kill('SIGKILL'), 3000)
    previous.once('exit', () => {
      clearTimeout(deadline)
      resolve()
    })
    previous.kill('SIGTERM')
  })
}
async function startChild(): Promise<void> {
  await stopChild()
  if (closing || typeof executable !== 'string') return
  const args = process.argv.slice(2)
  child = spawn(
    executable,
    [
      resolve('.'),
      `--dev-server-url=${url}`,
      ...(!args.some(arg => arg.startsWith('--profile-directory='))
        ? [`--profile-directory=${resolve('.artifacts/development-profile')}`]
        : []),
      ...args,
    ],
    { stdio: 'inherit', env: process.env },
  )
  child.on('error', (error) => {
    console.error(error)
  })
}
function scheduleRestart(): void {
  if (!ready || closing) return
  clearTimeout(timer)
  timer = setTimeout(() => {
    restart = restart.then(startChild).catch((error: unknown) => {
      console.error(error)
    })
  }, 150)
}

const expectedTargets = new Set(
  desktopConfigs.map(config => config.name).filter((name): name is string => Boolean(name)),
)
const builtTargets = new Set<string>()
let resolveInitialBuild: () => void = () => {}
const initialBuild = new Promise<void>((resolve) => {
  resolveInitialBuild = resolve
})

const watcher = await build({
  configLoader: 'native',
  filter: /^(?:host|runtime)-/,
  watch: true,
  onSuccess(config): void {
    if (config.name) builtTargets.add(config.name)
    if (!ready && builtTargets.size >= expectedTargets.size) {
      resolveInitialBuild()
      return
    }
    scheduleRestart()
  },
})
await initialBuild
ready = true
await startChild()
console.log(
  `Desktop development ready: ${url} (React/CSS hot reload; host changes restart Electron)`,
)

async function close(): Promise<void> {
  if (closing) return
  closing = true
  clearTimeout(timer)
  await restart
  await stopChild()
  await Promise.all([watcher.watch.close(), server.close()])
}
for (const signal of ['SIGINT', 'SIGTERM'] as const)
  process.once(signal, () => {
    void close().catch((error: unknown) => {
      console.error(error)
      process.exitCode = 1
    })
  })
