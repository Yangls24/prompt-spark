import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import path from 'node:path';

export function selectSavedContext(page) {
  const turns = Array.isArray(page?.data) ? page.data.slice().reverse() : [];
  const messages = []; let truncated = false, omitted = !!page?.nextCursor;
  for (const turn of turns) {
    if (turn.status !== 'completed') { omitted = true; continue; }
    for (const item of turn.items || []) {
      let role, text;
      if (item.type === 'userMessage') { role = 'user'; text = (item.content || []).filter(part => part.type === 'text' && typeof part.text === 'string').map(part => part.text).join('\n'); }
      if (item.type === 'agentMessage' && (item.phase === 'final_answer' || item.phase == null)) { role = 'assistant'; text = item.text; }
      if (!role || typeof text !== 'string' || !text.trim()) continue;
      if (text.length > 6000) { text = text.slice(0, 5980) + '\n[此条记录已截断]'; truncated = true; }
      messages.push({ role, text });
    }
  }
  let size = messages.reduce((sum, message) => sum + message.text.length, 0);
  while (messages.length > 24 || size > 24000) { size -= messages.shift().text.length; omitted = true; }
  return { messages, scope: `本机保存的最近最多 4 轮；仅已完成轮次的用户文字和助手答复，排除工具输出和内部推理。${omitted ? '存在未包含的记录或未完成轮次。' : '仅代表本次返回的保存记录。'}${truncated ? '部分文字已截断。' : ''}不代表完整历史或模型内部上下文。` };
}

/** An owned, read-only transport. Reuse the connection, never the returned history. */
function createTransport(binary, { spawnImpl, timeoutMs }) {
  const child = spawnImpl(binary, ['app-server','--listen','stdio://'], { windowsHide: true, stdio: ['pipe','pipe','pipe'] });
  child.stderr.resume(); const lines = createInterface({ input: child.stdout }), pending = new Map(); let sequence = 0, bytes = 0, closed = false;
  function stop(error = new Error('读取连接已关闭。')) {
    if (closed) return; closed = true;
    for (const waiter of pending.values()) { clearTimeout(waiter.timer); waiter.reject(error); }
    pending.clear(); lines.close(); child.stdin.end(); child.kill();
  }
  child.stdin.on('error', () => stop(new Error('本机上下文接口连接已关闭。')));
  child.on('error', () => stop(new Error('本机 Codex 只读接口无法启动。')));
  child.on('exit', () => stop(new Error('本机 Codex 只读接口已退出。')));
  lines.on('line', line => {
    bytes += Buffer.byteLength(line);
    if (bytes > 12 * 1024 * 1024) return stop(new Error('对话接口返回内容过大，已停止读取。'));
    let message; try { message = JSON.parse(line); } catch { return; }
    const waiter = pending.get(message.id); if (!waiter) return;
    pending.delete(message.id); clearTimeout(waiter.timer);
    if (message.error) waiter.reject(new Error(`当前聊天的已保存记录无法读取（接口 ${message.error.code}）；可能尚未保存、位于其他主机或版本不支持。`)); else waiter.resolve(message.result);
  });
  const call = (method, params) => new Promise((resolve, reject) => {
    if (closed) return reject(new Error('本机上下文接口连接已关闭。'));
    if (!['initialize','thread/read','thread/turns/list'].includes(method)) return reject(new Error('只读接口拒绝此操作。'));
    const id = ++sequence, timer = setTimeout(() => stop(new Error('读取上下文超时，请重试。')), timeoutMs);
    pending.set(id, { resolve, reject, timer }); child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
  });
  const ready = call('initialize', { clientInfo: { name: 'prompt_spark_context', version: '0.5.1' }, capabilities: { experimentalApi: true } }).then(() => {
    child.stdin.write('{"jsonrpc":"2.0","method":"initialized"}\n');
  });
  return { ready, call, stop, get closed() { return closed; }, resetBudget() { bytes = 0; } };
}

/** Session-scoped transport with idle teardown; every read fetches fresh exact-ID records. */
export function createSavedThreadContextReader({ spawnImpl = spawn, timeoutMs = 20000, idleTimeoutMs = 30000 } = {}) {
  let transport = null, transportBinary = null, active = null, idleTimer = null;
  function close() { clearTimeout(idleTimer); idleTimer = null; transport?.stop(); transport = null; transportBinary = null; }
  async function read({ threadId, binary, signal }) {
    if (!/^[0-9a-f-]{36}$/i.test(threadId || '') || !binary || !path.isAbsolute(binary)) throw new Error('缺少可靠的当前聊天 ID 或本机 Codex 接口。');
    if (signal?.aborted) throw new Error('已取消读取对话上下文。');
    clearTimeout(idleTimer); idleTimer = null;
    if (active || transportBinary !== binary || transport?.closed) close();
    if (!transport) { transport = createTransport(binary, { spawnImpl, timeoutMs }); transportBinary = binary; }
    const connection = transport, token = active = Symbol('context-read'), started = performance.now();
    connection.resetBudget();
    const onAbort = () => connection.stop(new Error('已取消读取对话上下文。'));
    signal?.addEventListener('abort', onAbort, { once: true });
    const timings = {};
    try {
      await connection.ready;
      timings.startupMs = performance.now() - started;
      const metadataStarted = performance.now();
      const meta = await connection.call('thread/read', { threadId, includeTurns: false });
      timings.metadataMs = performance.now() - metadataStarted;
      if (meta.thread?.id !== threadId) throw new Error('返回的聊天身份不一致，已拒绝引用。');
      const turnsStarted = performance.now();
      const page = await connection.call('thread/turns/list', { threadId, limit: 4, sortDirection: 'desc', itemsView: 'full' });
      timings.turnsMs = performance.now() - turnsStarted;
      if (signal?.aborted) throw new Error('已取消读取对话上下文。');
      timings.contextMs = performance.now() - started;
      return { ...selectSavedContext(page), timings };
    } catch (error) { connection.stop(); throw error; }
    finally {
      signal?.removeEventListener('abort', onAbort);
      if (active === token) {
        active = null;
        if (idleTimeoutMs <= 0 || connection.closed) close();
        else { idleTimer = setTimeout(close, idleTimeoutMs); idleTimer.unref?.(); }
      }
    }
  }
  return { read, close };
}

/** One-shot helper for isolated callers. The companion uses one reader per renderer. */
export async function readSavedThreadContext(args, options = {}) {
  const reader = createSavedThreadContextReader({ ...options, idleTimeoutMs: 0 });
  try { return await reader.read(args); } finally { reader.close(); }
}
