import test from 'node:test';
import assert from 'node:assert/strict';
import { CdpClient, isCodexTarget, listTargets } from '../desktop/cdp.mjs';
import { attachTarget, validateEnhancement } from '../desktop/companion.mjs';

test('desktop only accepts main app pages and loopback target sockets', async () => {
  const make = url => ({ type: 'page', url, webSocketDebuggerUrl: 'ws://127.0.0.1:9339/devtools/page/1' });
  assert.equal(isCodexTarget(make('app://-/index.html')), true);
  assert.equal(isCodexTarget(make('file:///C:/app/index.html')), true);
  assert.equal(isCodexTarget(make('https://chatgpt.com/codex')), true);
  for (const url of ['https://attacker.example', 'chrome-extension://other/index.html', 'devtools://devtools']) assert.equal(isCodexTarget(make(url)), false);
  assert.equal(isCodexTarget({ ...make('app://-/index.html'), type: 'iframe' }), false);
  assert.equal(isCodexTarget(make('http://127.0.0.1:4173/test'), 'http://127.0.0.1:4173'), true);
  const targets = await listTargets(9339, async () => new Response(JSON.stringify([make('app://-/index.html'), { ...make('app://-/index.html'), webSocketDebuggerUrl: 'ws://attacker.example:9339/' }, { ...make('app://-/index.html'), webSocketDebuggerUrl: 'ws://127.0.0.1:9340/' }])));
  assert.equal(targets.length, 1);
  assert.throws(() => new CdpClient('ws://attacker.example:9339'), /loopback/);
});

test('desktop enhancement validates payload before reading any configuration', () => {
  const good = { requestId: 'request-1', text: 'write a report', scene: 'writing', strength: 'balanced' };
  assert.deepEqual(validateEnhancement(good), { text: good.text, scene: good.scene, strength: good.strength });
  for (const value of [null, { ...good, requestId: 'a;injection' }, { ...good, text: ' ' }, { ...good, text: 'x'.repeat(20001) }, { ...good, scene: 'other' }, { ...good, strength: 'other' }]) assert.throws(() => validateEnhancement(value));
});

class FakeClient {
  constructor() { this.ready = Promise.resolve(); this.closed = false; this.listeners = new Map(); this.evaluations = []; }
  on(name, callback) { this.listeners.set(name, callback); }
  async send(method) {
    if (method === 'Page.getFrameTree') return { frameTree: { frame: { id: 'main-frame' } } };
    if (method === 'Runtime.enable') this.listeners.get('Runtime.executionContextCreated')?.({ context: { id: 10, auxData: { isDefault: true, frameId: 'main-frame' } } });
    return {};
  }
  async evaluate(expression) { this.evaluations.push(expression); return true; }
  close() { this.closed = true; this.listeners.get('disconnected')?.(); }
  async binding(payload, contextId = 10) { await this.listeners.get('Runtime.bindingCalled')({ name: '__promptSparkDesktopRequest', executionContextId: contextId, payload: JSON.stringify(payload) }); }
}
const target = { webSocketDebuggerUrl: 'ws://127.0.0.1:9339/devtools/page/1' };
const payload = { type: 'ENHANCE', requestId: 'job-1', text: 'current draft only', scene: 'auto', strength: 'balanced' };

test('only a main-frame request invokes the API and credentials never enter the renderer', async () => {
  const client = new FakeClient(); let calls = 0;
  const secret = 'private-test-key';
  const session = await attachTarget(target, { clientFactory: () => client, loadConfigImpl: async () => ({ apiKey: secret }), enhanceImpl: async ({ text, settings }) => {
    calls++; assert.equal(text, payload.text); assert.equal(settings.apiKey, secret); return { text: 'improved draft', mode: 'api' };
  } });
  await client.binding(payload, 99); assert.equal(calls, 0);
  await client.binding(payload); assert.equal(calls, 1);
  assert.ok(client.evaluations.some(value => value.includes('improved draft')));
  assert.ok(!client.evaluations.some(value => value.includes(secret)));
  await session.remove(); assert.equal(client.closed, true);
});

test('desktop cancellation during config loading prevents any later API call', async () => {
  const client = new FakeClient(); let resolveConfig, calls = 0;
  const session = await attachTarget(target, { clientFactory: () => client, loadConfigImpl: () => new Promise(resolve => { resolveConfig = resolve; }), enhanceImpl: async () => { calls++; } });
  const pending = client.binding(payload);
  await client.binding({ type: 'CANCEL', requestId: payload.requestId });
  resolveConfig({ apiKey: 'test' }); await pending;
  assert.equal(calls, 0);
  assert.ok(!client.evaluations.some(value => value.includes('.deliver(')));
  await session.remove();
});

test('renderer navigation cancels a request and never delivers results to another context', async () => {
  const client = new FakeClient(); let started, finish;
  const ready = new Promise(resolve => { started = resolve; });
  const session = await attachTarget(target, { clientFactory: () => client, loadConfigImpl: async () => ({ apiKey: 'test' }), enhanceImpl: ({ signal }) => new Promise(resolve => { finish = () => { assert.equal(signal.aborted, true); resolve({ text: 'old draft' }); }; started(); }) });
  const pending = client.binding(payload); await ready;
  client.listeners.get('Runtime.executionContextsCleared')(); finish(); await pending;
  assert.ok(!client.evaluations.some(value => value.includes('.deliver(')));
  await session.remove();
});

test('CDP connection teardown rejects in-flight commands without leaking renderer responses', async () => {
  class FakeSocket extends EventTarget {
    constructor() { super(); queueMicrotask(() => this.dispatchEvent(new Event('open'))); }
    send() {}
    close() { this.dispatchEvent(new Event('close')); }
  }
  const client = new CdpClient('ws://127.0.0.1:9339/devtools/page/1', { WebSocketImpl: FakeSocket });
  await client.ready;
  const pending = client.send('Page.getFrameTree');
  await new Promise(resolve => setImmediate(resolve)); client.close();
  await assert.rejects(pending, /closed/); assert.equal(client.pending.size, 0);
});

test('context is read for renderer-attested chat only; forged snapshots never reach config or API', async () => {
  const client=new FakeClient(), current='11111111-2222-7333-8444-555555555555';let reads=0,configs=0,apiCalls=0;
  client.evaluate=async expression=>{client.evaluations.push(expression);return expression.includes('.contextIdentity()')?current:true;};
  const session=await attachTarget(target,{clientFactory:()=>client,readContextImpl:async({threadId})=>{reads++;assert.equal(threadId,current);return {scope:'选定聊天已保存片段',messages:[{role:'user',text:'保留原意'}]};},loadConfigImpl:async()=>{configs++;return {};},enhanceImpl:async args=>{apiCalls++;assert.equal(args.referenceContext.messages[0].text,'保留原意');return {text:'优化稿'};}});
  await client.binding({...payload,contextId:'forged'});assert.equal(configs,0);
  await client.binding({type:'READ_CONTEXT',requestId:'context-1',threadId:'another-chat'});assert.equal(reads,1);assert.equal(configs,0);
  const output=client.evaluations.find(value=>value.includes('.deliverContext('));const delivered=JSON.parse(output.slice(output.indexOf('.deliverContext(')+16,-1));
  await client.binding({...payload,contextId:delivered.result.contextId});assert.equal(apiCalls,1);await session.remove();
});

test('renderer receives separate numeric context, configuration and model timings without private metadata', async () => {
  const client=new FakeClient(),current='11111111-2222-7333-8444-555555555555';
  client.evaluate=async expression=>{client.evaluations.push(expression);return expression.includes('.contextIdentity()')?current:true;};
  const session=await attachTarget(target,{clientFactory:()=>client,readContextImpl:async()=>({scope:'已保存片段',messages:[],timings:{startupMs:12,metadataMs:2,turnsMs:5,secret:'never-log'}}),loadConfigImpl:async()=>({apiKey:'private-key'}),enhanceImpl:async()=>({text:'增强稿'})});
  await client.binding({type:'READ_CONTEXT',requestId:'timed-context'});
  const readOutput=client.evaluations.find(value=>value.includes('.deliverContext('));const read=JSON.parse(readOutput.slice(readOutput.indexOf('.deliverContext(')+16,-1));
  assert.equal(read.result.timings.startupMs,12);assert.equal(read.result.timings.metadataMs,2);assert.ok(read.result.timings.contextMs>=0);assert.equal(read.result.timings.secret,undefined);
  await client.binding(payload);const output=client.evaluations.find(value=>value.includes('.deliver('));const delivered=JSON.parse(output.slice(output.indexOf('.deliver(')+9,-1));
  for(const key of ['configMs','modelMs','totalMs'])assert.ok(Number.isFinite(delivered.result.timings[key])&&delivered.result.timings[key]>=0);
  assert.ok(!JSON.stringify(client.evaluations).includes('never-log'));assert.ok(!JSON.stringify(client.evaluations).includes('private-key'));await session.remove();
});
