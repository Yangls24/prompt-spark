import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const pluginRoot = fileURLToPath(new URL('../plugin/', import.meta.url));
const fakeKey = 'test-only-not-a-real-provider-key';

function rpcProcess(env) {
  const child = spawn(process.execPath, ['src/server.mjs'], { cwd: pluginRoot, env: { ...process.env, ...env }, stdio: ['pipe', 'pipe', 'pipe'] });
  const waiting = new Map();
  let buffer = '', stderr = '', nextId = 0;
  child.stdout.setEncoding('utf8');
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', chunk => { stderr += chunk; });
  child.stdout.on('data', chunk => {
    buffer += chunk;
    let newline;
    while ((newline = buffer.indexOf('\n')) >= 0) {
      const message = JSON.parse(buffer.slice(0, newline)); buffer = buffer.slice(newline + 1);
      const handler = waiting.get(message.id);
      if (handler) { waiting.delete(message.id); clearTimeout(handler.timer); handler.resolve(message); }
    }
  });
  child.on('error', error => { for (const handler of waiting.values()) { clearTimeout(handler.timer); handler.reject(error); } waiting.clear(); });
  child.on('exit', () => { for (const handler of waiting.values()) { clearTimeout(handler.timer); handler.reject(new Error('MCP process exited before responding')); } waiting.clear(); });
  function request(method, params = {}) {
    const id = ++nextId;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { waiting.delete(id); reject(new Error(`MCP response timeout: ${method}`)); }, 8000);
      waiting.set(id, { resolve, reject, timer });
      child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`);
    });
  }
  return { request, child, stderr: () => stderr, stop: () => new Promise(resolve => { child.once('exit', resolve); child.kill(); }) };
}

test('real stdio process performs complete MCP to local simulated API round trip', { timeout: 15000 }, async () => {
  let observed, calls = 0;
  const server = http.createServer(async (request, response) => {
    let body = '';
    for await (const chunk of request) body += chunk;
    observed = { path: request.url, authorization: request.headers.authorization, body: JSON.parse(body) };
    calls++;
    response.writeHead(200, { 'content-type': 'application/json' });
    response.end(JSON.stringify({ choices: [{ message: { content: '请基于提供的项目事实撰写周报，涵盖进展、问题及下周计划，不补造信息。' } }] }));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const scratch = await mkdtemp(path.join(tmpdir(), 'prompt-spark-wire-'));
  const rpc = rpcProcess({
    PROMPT_SPARK_CONFIG: path.join(scratch, 'missing.json'),
    PROMPT_SPARK_API_KEY: fakeKey,
    PROMPT_SPARK_BASE_URL: `http://127.0.0.1:${server.address().port}/v1`,
    PROMPT_SPARK_MODEL: 'simulated-model'
  });
  try {
    assert.equal((await rpc.request('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'integration-check', version: '1' } })).result.serverInfo.name, 'prompt-spark');
    rpc.child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' })}\n`);
    assert.equal((await rpc.request('tools/list')).result.tools[0].name, 'enhance_prompt');
    const status = await rpc.request('tools/call', { name: 'get_status' });
    assert.equal(JSON.parse(status.result.content[0].text).configured, true);
    assert.equal(calls, 0);
    const original = '帮我写项目周报，说明进展、问题和下周计划。';
    const enhanced = await rpc.request('tools/call', { name: 'enhance_prompt', arguments: { text: original, scene: 'writing', strength: 'balanced' } });
    assert.equal(enhanced.result.isError, undefined);
    assert.match(enhanced.result.content[0].text, /不补造信息/);
    assert.equal(observed.path, '/v1/chat/completions');
    assert.equal(observed.authorization, `Bearer ${fakeKey}`);
    assert.equal(observed.body.model, 'simulated-model');
    assert.deepEqual(observed.body.messages.filter(m => m.role === 'user'), [{ role: 'user', content: original }]);
    assert.equal(calls, 1);
    assert.ok(!JSON.stringify(enhanced).includes(fakeKey));
    assert.equal(rpc.stderr(), '');
  } finally {
    await rpc.stop();
    await new Promise(resolve => server.close(resolve));
    await rm(scratch, { recursive: true, force: true });
  }
});

test('installed-style standalone plugin starts and gives an actionable missing-key error', { timeout: 15000 }, async () => {
  const scratch = await mkdtemp(path.join(tmpdir(), 'prompt-spark-empty-'));
  const rpc = rpcProcess({ PROMPT_SPARK_CONFIG: path.join(scratch, 'missing.json'), PROMPT_SPARK_API_KEY: '', PROMPT_SPARK_BASE_URL: 'https://example.test/v1', PROMPT_SPARK_MODEL: 'unused-model' });
  try {
    const enhanced = await rpc.request('tools/call', { name: 'enhance_prompt', arguments: { text: '帮我写周报' } });
    assert.equal(enhanced.result.isError, true);
    assert.match(enhanced.result.content[0].text, /configure/);
    assert.equal(rpc.stderr(), '');
  } finally { await rpc.stop(); await rm(scratch, { recursive: true, force: true }); }
});
