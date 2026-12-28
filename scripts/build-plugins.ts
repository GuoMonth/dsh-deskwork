import { build } from 'tsdown'

await build({
  configLoader: 'native',
  filter: /^fixture-/,
})
