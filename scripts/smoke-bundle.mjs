// Exercise the installed DSH CLI in a disposable profile, without calling a model.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const [archive] = process.argv.slice(2)
if (!archive) throw new Error('Usage: npm run smoke:bundle -- /path/to/bundle.tgz')

const root = mkdtempSync(join(tmpdir(), 'dsh-tool-discovery-'))
const bundle = '@degraw4/dsh-tool-discovery'
const env = { ...process.env, DSH_HOME: root, DSH_TELEMETRY_DISABLED: '1' }
const manifest = () => JSON.parse(readFileSync(join(root, 'profiles', 'headless', 'package.json'), 'utf8'))
function dsh(...args) {
  const result = spawnSync('dsh', args, { cwd: root, env, encoding: 'utf8', timeout: 120_000 })
  if (result.error) throw result.error
  assert.equal(result.status, 0, `dsh ${args.join(' ')} failed\n${result.stdout}\n${result.stderr}`)
  return result.stdout
}
try {
  assert.equal(dsh('--version').trim(), '0.2.1-alpha.2')
  dsh('plugin', '--profile', 'headless', 'add', resolve(archive))
  assert.equal(manifest().dsh.profile.bundles.filter(name => name === bundle).length, 1)
  const composed = dsh('--profile', 'headless', '--dump-config')
  assert.match(composed, /mode: ptc/)
  assert.match(composed, /@degraw4\/dsh-tool-discovery\/tool-docs/)
  assert.match(composed, /presentation: selective/)
  dsh('plugin', '--profile', 'headless', 'remove', bundle)
  assert.ok(!manifest().dsh.profile.bundles.includes(bundle))
  assert.doesNotMatch(dsh('--profile', 'headless', '--dump-config'), /tool-documentation/)
  console.log('Bundle installation, configuration and removal passed.')
} finally {
  rmSync(root, { recursive: true, force: true })
}
