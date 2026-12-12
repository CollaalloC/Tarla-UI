// Start an isolated tarlad for the lifetime of one Playwright run on POSIX or Windows.
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import { access, mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { resolve, join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'

const bin = resolve(process.env.TARLA_TEST_BIN || '../Tarla/target/debug')
const executable = name => join(bin, name + (process.platform === 'win32' ? '.exe' : ''))
for (const name of ['tarla', 'tarlad']) {
  await access(executable(name)).catch(() => {
    throw new Error('Build tarla-cli and tarlad first, or point TARLA_TEST_BIN to their directory: ' + bin)
  })
}
const home = await mkdtemp(join(tmpdir(), 'tarla-ui-'))
const args = ['--home', home, '--workspace', 'gui-test']
const runtime = join(home, 'workspaces', 'gui-test', 'runtime')
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^TARLA_/i.test(key)))
let daemon
try {
  execFileSync(executable('tarla'), [...args, 'init', '--node', 'local'], { env, cwd: home, stdio: 'inherit' })
  daemon = spawn(executable('tarlad'), [...args, '--listen', '127.0.0.1:0', '--publish-local-endpoint'],
    { cwd: home, env, stdio: 'inherit' })
  await once(daemon, 'spawn')
  let port
  for (let i = 0; i < 120; i++) {
    if (daemon.exitCode !== null || daemon.signalCode) throw new Error('tarlad exited during startup')
    try {
      const endpoint = JSON.parse(await readFile(join(runtime, 'desktop-endpoint.json'), 'utf8'))
      port = endpoint.port
      break
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
      await delay(100)
    }
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('tarlad did not publish a loopback port')
  const cli = fileURLToPath(import.meta.resolve('@playwright/test/cli'))
  const run = spawnSync(process.execPath, [cli, 'test', ...process.argv.slice(2)], {
    stdio: 'inherit',
    env: {
      ...env,
      TARLA_BROWSER: process.env.TARLA_BROWSER || '',
      TARLA_TEST_LIVE: '1',
      TARLA_TEST_TOKEN_FILE: join(runtime, 'api.token'),
      TARLA_URL: 'http://127.0.0.1:' + port,
    },
  })
  if (run.error) throw run.error
  process.exitCode = run.status ?? 1
} finally {
  if (daemon?.pid && daemon.exitCode === null && !daemon.signalCode) {
    const exited = once(daemon, 'exit')
    daemon.kill()
    await exited
  }
  await rm(home, { recursive: true, force: true, maxRetries: 5 })
}
