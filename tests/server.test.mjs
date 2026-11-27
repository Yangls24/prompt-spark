import test from 'node:test';
import assert from 'node:assert/strict';
import { createRpcHandler } from '../plugin/src/server.mjs';

const req = (method, params = {}, id = 1) => ({ jsonrpc: '2.0', id, method, params });
const config = { apiKey: 'test-secret-never-output', baseUrl: 'https://example.test/v1', model: 'example-model' };
const make = overrides => createRpcHandler({ loadConfigImpl: async () => config, resolveConfigPathImpl: () => '/example/config.json', ...overrides });

test('MCP initialize, tool list, and prompts describe API-only editing', async () => {
  const { handle } = make();
  const initialized = await handle(req('initialize', { protocolVersion: '2025-11-25' }));
  assert.equal(initialized.result.protocolVersion, '2025-11-25');
  const tools = (await handle(req('tools/list'))).result.tools;
  assert.deepEqual(tools.map(t => t.name), ['enhance_prompt', 'get_status']);
  assert.equal(tools[0].annotations.destructiveHint, false);
  assert.equal((await handle(req('prompts/list'))).result.prompts[0].name, 'enhance-prompt');
  assert.match((await handle(req('prompts/get', { name: 'enhance-prompt', arguments: { text: 'write a report' } }))).result.messages[0].content.text, /enhance_prompt/);
});

test('enhancement passes only explicit text and options to API', async () => {
  let seen;
  const { handle } = make({ enhanceImpl: async payload => { seen = payload; return { text: 'improved prompt', mode: 'api', changed: true, scene: payload.scene }; } });
  const response = await handle(req('tools/call', { name: 'enhance_prompt', arguments: { text: 'original', scene: 'writing', strength: 'concise' } }));
  assert.equal(seen.text, 'original');
  assert.equal(seen.settings.apiKey, config.apiKey);
  assert.equal(response.result.content[0].text, 'improved prompt');
  assert.equal(response.result.structuredContent.mode, 'api');
  assert.ok(!JSON.stringify(response).includes(config.apiKey));
});

test('missing configuration never falls back or calls a model', async () => {
  let calls = 0;
  const { handle } = make({ loadConfigImpl: async () => { throw new Error('Configure your API locally.'); }, enhanceImpl: async () => { calls++; } });
  const response = await handle(req('tools/call', { name: 'enhance_prompt', arguments: { text: 'hello' } }));
  assert.equal(response.result.isError, true);
  assert.equal(calls, 0);
  const status = await handle(req('tools/call', { name: 'get_status' }));
  assert.equal(JSON.parse(status.result.content[0].text).configured, false);
});

test('status never returns saved credentials and makes no model call', async () => {
  const { handle } = make({ enhanceImpl: async () => { throw new Error('should not call'); } });
  const response = await handle(req('tools/call', { name: 'get_status' }));
  assert.equal(JSON.parse(response.result.content[0].text).configured, true);
  assert.ok(!JSON.stringify(response).includes(config.apiKey));
});

test('invalid arguments, methods, requests, and notifications are bounded', async () => {
  const { handle } = make();
  for (const args of [{ text: 'a', apiKey: 'untrusted' }, { text: 'a', scene: 'bad' }, { text: 'a', strength: 'bad' }, []]) {
    assert.equal((await handle(req('tools/call', { name: 'enhance_prompt', arguments: args }))).error.code, -32602);
  }
  assert.equal((await handle(req('tools/call', { name: 'enhance_prompt', arguments: { text: ' '.repeat(5) } }))).result.isError, true);
  assert.equal((await handle(req('tools/call', { name: 'enhance_prompt', arguments: { text: 'a'.repeat(20001) } }))).result.isError, true);
  assert.equal((await handle(req('unknown'))).error.code, -32601);
  assert.equal((await handle([])).error.code, -32600);
  assert.equal(await handle({ jsonrpc: '2.0', method: 'notifications/initialized' }), null);
});

test('cancellation during config loading prevents later network request', async () => {
  let finish, calls = 0;
  const { handle } = make({ loadConfigImpl: () => new Promise(resolve => { finish = resolve; }), enhanceImpl: async () => { calls++; } });
  const response = handle(req('tools/call', { name: 'enhance_prompt', arguments: { text: 'task' } }, 'pending'));
  await handle({ jsonrpc: '2.0', method: 'notifications/cancelled', params: { requestId: 'pending' } });
  finish(config);
  assert.equal((await response).result.isError, true);
  assert.equal(calls, 0);
});

test('in-flight API sees cancellation signal', async () => {
  let started;
  const ready = new Promise(resolve => { started = resolve; });
  const { handle } = make({ enhanceImpl: ({ signal }) => new Promise((resolve, reject) => {
    signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true }); started();
  }) });
  const response = handle(req('tools/call', { name: 'enhance_prompt', arguments: { text: 'task' } }, 7));
  await ready;
  await handle({ jsonrpc: '2.0', method: 'notifications/cancelled', params: { requestId: 7 } });
  assert.match((await response).result.content[0].text, /取消/);
});
