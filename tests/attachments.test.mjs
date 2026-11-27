import test from 'node:test';
import assert from 'node:assert/strict';
import { validateAttachments } from '../plugin/src/attachments.js';
import { buildMessages, enhanceWithApi } from '../plugin/src/api.js';
import { createRpcHandler } from '../plugin/src/server.mjs';
const image = { name: '截图.png', type: 'image', dataUrl: 'data:image/png;base64,aGVsbG8=' };
test('quick reply mode uses minimal edits, retains uncertainty and never chooses for the user', () => {
  const messages=buildMessages('大概选第二个吧，但时间还没定', 'coding', 'detailed', [], 'reply');
  assert.equal(messages[1].content, '大概选第二个吧，但时间还没定');
  for(const rule of [/不擅自替用户选择/,/不把不确定说成确定/,/不补充事实/,/不扩写为任务提示词/])assert.match(messages[0].content,rule);
  assert.ok(!messages[0].content.includes('沿用已知技术栈'));
  assert.throws(()=>buildMessages('答复','auto','balanced',[],'other'),/模式/);
});
test('multimodal requests include image bytes, text and explicit gaps as reference data', () => {
  const messages = buildMessages('请根据截图排查按钮', 'coding', 'balanced', [image, { name: '说明.md', type: 'text', text: '复现说明' }, { name: '档案.pdf', type: 'unavailable', reason: '正文无法读取' }]);
  assert.equal(messages[1].content.find(p => p.type === 'image_url').image_url.url, image.dataUrl);
  assert.match(JSON.stringify(messages[1]), /复现说明/); assert.match(JSON.stringify(messages[1]), /正文无法读取/);
  assert.match(messages[0].content, /不臆测/); assert.match(messages[0].content, /只改写提示词/);
});
test('attachment validator rejects URLs, local paths, wrong formats and excessive input', () => {
  for (const value of [[{ ...image, dataUrl: 'file:///secret.png' }], [{ ...image, dataUrl: 'https://example.com/a.png' }], [{ ...image, dataUrl: 'data:image/svg+xml;base64,AAAA' }], Array(9).fill(image), [{ name: 'a', type: 'text', text: 'x'.repeat(60001) }], [{ ...image, dataUrl: 'data:image/png;base64,' + 'A'.repeat(5600000) }]]) assert.throws(() => validateAttachments(value));
});
test('image API rejection reports capability gap and does not retry without images', async () => {
  let calls = 0;
  await assert.rejects(enhanceWithApi({ text: '检查截图', attachments: [image], settings: { apiKey: 'fake', model: 'text-only', baseUrl: 'https://example.com/v1' } }, { fetchImpl: async (_url, init) => { calls++; assert.equal(JSON.parse(init.body).messages[1].content.at(-1).type, 'image_url'); return new Response('private-provider-response', { status: 400 }); } }), /支持图片输入.*没有自动忽略附件/);
  assert.equal(calls, 1);
});
test('MCP forwards selected attachment content and rejects unreadable path requests before config', async () => {
  let calls = 0;
  const rpc = createRpcHandler({ loadConfigImpl: async () => { calls++; return {}; }, enhanceImpl: async args => { assert.deepEqual(args.attachments, [image]); return { text: '增强后的提示词' }; } });
  const request = attachments => ({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'enhance_prompt', arguments: { text: '分析截图', attachments } } });
  assert.equal((await rpc.handle(request([image]))).result.isError, undefined);
  assert.equal((await rpc.handle(request([{ ...image, dataUrl: 'C:/secret.png' }]))).result.isError, true);
  assert.equal(calls, 1);
});
