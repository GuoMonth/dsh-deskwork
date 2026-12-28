#!/usr/bin/env node
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

function isTruthyEnv(value) {
  return Boolean(value && !['0', 'false'].includes(value.toLowerCase()))
}

function isGitWorktree(cwd) {
  const result = spawnSync('git', ['rev-parse', '--is-inside-work-tree'], {
    cwd,
    encoding: 'utf8',
  })
  return result.status === 0 && result.stdout.trim() === 'true'
}

if (
  isTruthyEnv(process.env.CI) ||
  process.env.LEFTHOOK === '0' ||
  isTruthyEnv(process.env.DESKWORK_SKIP_LEFTHOOK)
) {
  process.exit(0)
}

if (!isGitWorktree(root)) {
  process.exit(0)
}

const bin = resolve(
  root,
  'node_modules',
  '.bin',
  process.platform === 'win32' ? 'lefthook.cmd' : 'lefthook',
)

if (!existsSync(bin)) {
  process.exit(0)
}

const result = spawnSync(bin, ['install'], {
  cwd: root,
  stdio: 'inherit',
  shell: process.platform === 'win32',
})

if (result.error) {
  console.error(`[install-lefthook] ${result.error.message}`)
  process.exit(1)
}

process.exit(result.status ?? 1)
