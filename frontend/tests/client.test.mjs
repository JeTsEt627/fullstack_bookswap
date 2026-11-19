import ts from 'typescript'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'

const originalFetch = globalThis.fetch
afterEach(() => { globalThis.fetch = originalFetch })
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
const source = ts.transpileModule(readFileSync(new URL('../src/shared/api/client.ts', import.meta.url), 'utf8'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText
const freshClient = () => import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}#${Math.random()}`)
const user = { id: 1, name: 'Anna', email: 'anna@example.com' }

test('parallel 401 responses share one refresh and retry with new bearer', async () => {
  const client = await freshClient()
  let refreshes = 0
  let requests = 0
  globalThis.fetch = async (url, options) => {
    assert.equal(options.credentials, 'same-origin')
    if (url === '/api/auth/refresh') {
      refreshes++
      await new Promise((resolve) => setTimeout(resolve, 10))
      assert.equal(options.headers.get('X-BookSwap-Request'), '1')
      return json({ access_token: 'renewed', user })
    }
    requests++
    return options.headers.get('Authorization') === 'Bearer renewed' ? json({ ok: true }) : json({ detail: 'expired' }, 401)
  }
  assert.deepEqual(await Promise.all([client.api('/reservations', {}, true), client.api('/auth/me', {}, true)]), [{ ok: true }, { ok: true }])
  assert.equal(refreshes, 1)
  assert.equal(requests, 4)
})

test('rejected refresh clears identity and does not loop', async () => {
  const client = await freshClient()
  let calls = 0
  const events = []
  client.subscribeAuth((value) => events.push(value))
  globalThis.fetch = async () => { calls++; return json({ detail: 'expired' }, 401) }
  await assert.rejects(client.api('/reservations', {}, true), { status: 401 })
  assert.equal(calls, 2)
  assert.deepEqual(events, [null])
})

test('403 and public 401 never refresh', async () => {
  const client = await freshClient()
  const paths = []
  globalThis.fetch = async (url) => { paths.push(url); return json({ detail: 'forbidden' }, url.endsWith('private') ? 403 : 401) }
  await assert.rejects(client.api('/private', {}, true), { status: 403 })
  await assert.rejects(client.api('/public'), { status: 401 })
  assert.deepEqual(paths, ['/api/private', '/api/public'])
})

test('logout waits for refresh rotation before revoking and clearing identity', async () => {
  const client = await freshClient()
  const events = []
  const paths = []
  client.subscribeAuth((value) => events.push(value))
  globalThis.fetch = async (url) => {
    paths.push(url)
    if (url.endsWith('refresh')) {
      await new Promise((resolve) => setTimeout(resolve, 10))
      return json({ access_token: 'renewed', user })
    }
    return new Response(null, { status: 204 })
  }
  await Promise.all([client.refreshSession(), client.logout()])
  assert.deepEqual(paths, ['/api/auth/refresh', '/api/auth/logout'])
  assert.deepEqual(events, [user, null])
})

test('failed server logout keeps session so revocation can be retried', async () => {
  const client = await freshClient()
  const events = []
  client.subscribeAuth((value) => events.push(value))
  globalThis.fetch = async (url) => url.endsWith('login') ? json({ access_token: 'token', user }) : json({ detail: 'offline' }, 503)
  await client.authenticate('login', { email: user.email, password: 'password' })
  await assert.rejects(client.logout(), { status: 503 })
  assert.deepEqual(events, [user])
})
