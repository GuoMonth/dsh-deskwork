import { defineConfig } from 'tsdown'
import type { UserConfig } from 'tsdown'

/**
 * Single-root tsdown configuration for the Electron desktop host, sandboxed preload,
 * DSH runtime workers/plugins, offline plugin devkit, and test fixture plugins.
 */
const baseNodeConfig = {
  platform: 'node',
  target: 'es2024',
  dts: false,
  clean: false,
} satisfies UserConfig

const runtimeEntries = [
  'native-services',
  'user-approval',
  'sdk-server',
  'browser-service',
  'mcp-server',
] as const

export const desktopConfigs: UserConfig[] = [
  {
    ...baseNodeConfig,
    name: 'host-main',
    entry: { main: 'src/host/main.ts' },
    outDir: 'dist/host',
    format: ['esm'],
    fixedExtension: false,
    sourcemap: true,
    // app.asar ships without node_modules; inline host runtime dependencies and keep only Electron external.
    deps: {
      neverBundle: ['electron'],
      alwaysBundle: ['zod', '@deepseek-ai/dsh-sdk-protocol'],
      onlyBundle: ['zod', '@deepseek-ai/dsh-sdk-protocol'],
      onlyImport: ['electron'],
    },
  },
  {
    ...baseNodeConfig,
    name: 'host-preload',
    // Sandboxed Electron preloads run as CommonJS even though the application package is ESM.
    entry: { preload: 'src/host/preload.ts' },
    outDir: 'dist/host',
    format: 'cjs',
    fixedExtension: true,
    deps: {
      neverBundle: ['electron'],
      alwaysBundle: ['zod'],
      onlyBundle: ['zod'],
    },
  },
  ...runtimeEntries.map(
    (entry): UserConfig => ({
      ...baseNodeConfig,
      name: `runtime-${entry}`,
      entry: { [entry]: `src/runtime/${entry}.ts` },
      outDir: 'dist/runtime',
      format: ['esm'],
      fixedExtension: true,
      // Runtime entries execute inside the sealed desktop runtime whose node_modules provides dependencies.
      deps: { neverBundle: true },
    }),
  ),
]

export const devkitConfig: UserConfig = {
  ...baseNodeConfig,
  name: 'plugin-devkit',
  entry: {
    cli: 'packages/plugin-devkit/src/cli.ts',
    plugin: 'packages/plugin-devkit/src/plugin.ts',
  },
  outDir: 'packages/plugin-devkit/lib',
  format: ['esm'],
  fixedExtension: false,
  clean: true,
  deps: { neverBundle: true },
}

export const pluginFixtureConfigs: UserConfig[] = [
  {
    ...baseNodeConfig,
    name: 'fixture-native-approval',
    entry: { plugin: 'tests/fixtures/native-approval.ts' },
    outDir: '.artifacts/native-approval',
    format: ['esm'],
    fixedExtension: true,
    deps: { neverBundle: true },
  },
  {
    ...baseNodeConfig,
    name: 'fixture-query-plugin',
    entry: {
      index: 'tests/fixtures/query-plugin/index.ts',
      'install-check': 'tests/fixtures/query-plugin/install-check.ts',
    },
    outDir: 'tests/fixtures/query-plugin/lib',
    format: ['esm'],
    fixedExtension: false,
    clean: true,
  },
]

export default defineConfig([
  ...desktopConfigs,
  devkitConfig,
  ...pluginFixtureConfigs,
])
