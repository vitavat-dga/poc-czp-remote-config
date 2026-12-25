import test from 'node:test'
import assert from 'node:assert/strict'
import { fetchFeatureFlags } from '../src/api/featureFlagsApi.js'
import { createFeatureFlagsStore } from '../src/controller/featureFlagsController.js'
import { loadSnapshot } from '../src/repository/featureFlagsRepository.js'
import { createFeatureFlagsHandler } from '../server/featureFlagsHandler.js'

test('lookup reads memory; refresh replaces all feature flags and failure preserves last success', async () => {
  const responses = [
    { result: { flags: { a: { value: true }, b: { value: null } } } },
    { result: { flags: { a: { value: false } } } },
    { result: {} },
  ]
  const store = createFeatureFlagsStore(() => loadSnapshot(() => responses.shift()))
  const { read, reload } = store.getState()
  await Promise.all([reload(), reload()])
  assert.equal(read('a').value, true)
  assert.equal(read('b').value, null)
  assert.equal(read('constructor').status, 'missing')
  assert.equal(responses.length, 2)
  await reload()
  assert.equal(read('a').value, false)
  assert.equal(read('b').status, 'missing')
  await reload()
  assert.ok(store.getState().error)
  assert.equal(read('a').value, false)
})

test('preview keeps only successful values on errors and clears missing keys', async () => {
  let flags = { menu_enabled: { value: true }, announcement_text: { value: 'first' } }
  const store = createFeatureFlagsStore(async () => {
    if (!flags) throw new Error('HTTP 403')
    return { result: { flags } }
  })
  const { reload } = store.getState()
  await reload()
  flags = { menu_enabled: { value: false }, announcement_text: {} }
  await reload()
  assert.equal(store.getState().preview.menu_enabled.value, false)
  assert.equal(store.getState().preview.announcement_text.status, 'error')
  assert.equal(store.getState().preview.announcement_text.value, 'first')
  flags = null
  await reload()
  assert.equal(store.getState().preview.menu_enabled.value, false)
  assert.equal(store.getState().preview.announcement_text.value, 'first')
  flags = { menu_enabled: { value: true } }
  await reload()
  assert.deepEqual(store.getState().preview.announcement_text, { status: 'missing' })
  assert.equal(store.getState().preview.menu_enabled.value, true)
})

test('fresh lookups track creation, updates, errors and deletion without refreshing either preview', async () => {
  let flags = { menu_enabled: { value: true } }
  const load = async () => {
    if (!flags) throw new Error('HTTP 403')
    return { result: { flags } }
  }
  const web = createFeatureFlagsStore(load)
  const other = createFeatureFlagsStore(load)
  const { reload, lookup, read } = web.getState()
  await Promise.all([reload(), other.getState().reload()])
  const key = 'welcome_message'
  flags = { menu_enabled: { value: false }, [key]: { value: 'hello' } }
  await lookup(key)
  assert.equal(web.getState().lookupResult.value, 'hello')
  flags = { ...flags, [key]: { value: 'updated' } }
  await lookup(key)
  assert.equal(web.getState().lookupResult.value, 'updated')
  assert.equal(read('menu_enabled').value, true)
  await reload()
  assert.equal(read('menu_enabled').value, false)
  assert.equal(other.getState().read('menu_enabled').value, true)
  await other.getState().reload()
  assert.deepEqual(other.getState().preview, web.getState().preview)
  flags = null
  await lookup('different')
  assert.equal(Object.hasOwn(web.getState().lookupResult, 'value'), false)
  await lookup(key)
  assert.equal(web.getState().lookupResult.status, 'error')
  assert.equal(web.getState().lookupResult.value, 'updated')
  flags = {}
  await lookup(key)
  assert.deepEqual(web.getState().lookupResult, { status: 'missing' })
  flags = null
  await lookup(key)
  assert.equal(Object.hasOwn(web.getState().lookupResult, 'value'), false)
})

test('HTTP errors include the actual status and clear after a successful reload', async t => {
  const request = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 403 }))
  const store = createFeatureFlagsStore(() => loadSnapshot(() => fetchFeatureFlags('/test-flags')))
  await store.getState().reload()
  assert.equal(request.mock.calls[0].arguments[0], '/test-flags')
  assert.equal(store.getState().error, 'โหลดข้อมูลไม่สำเร็จ (HTTP 403)')
  request.mock.mockImplementation(async () => new Response(null, { status: 502 }))
  await store.getState().reload()
  assert.equal(store.getState().preview.menu_enabled.message, 'โหลดข้อมูลไม่สำเร็จ (HTTP 502)')
  await store.getState().lookup('menu_enabled')
  assert.equal(store.getState().lookupResult.message, 'โหลดข้อมูลไม่สำเร็จ (HTTP 502)')
  request.mock.mockImplementation(async () => Response.json({ result: { flags: {} } }))
  await store.getState().reload()
  assert.equal(store.getState().error, null)
})

test('server sends the required GET headers and returns the complete payload', async () => {
  let call
  const data = { messageCode: 200, result: { flags: {} } }
  const handler = createFeatureFlagsHandler({
    baseUrl: 'https://example.test/v1/',
    path: '/flags',
    platform: 'web',
    userId: 'test-user',
    apiKey: 'test-key',
  }, async (url, options) => {
    call = { url, options }
    return Response.json(data)
  })
  let result
  await handler({ method: 'GET' }, {
    writeHead(status, headers) { result = { status, headers } },
    end(body) { result.body = JSON.parse(body) },
  })
  assert.equal(call.url, 'https://example.test/v1/flags')
  assert.equal(call.options.method, 'GET')
  assert.deepEqual(call.options.headers, {
    'X-Client-Platform': 'web',
    'X-Open-UserId': 'test-user',
    'x-api-key': 'test-key',
  })
  assert.equal(result.status, 200)
  assert.equal(result.headers['Cache-Control'], 'no-store')
  assert.deepEqual(result.body, data)
})
