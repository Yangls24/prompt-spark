/** Small CDP transport. No dependencies, credentials, or prompt logging. */
export class CdpClient {
  constructor(url, { WebSocketImpl = globalThis.WebSocket, timeoutMs = 8000 } = {}) {
    const endpoint = new URL(url);
    if (endpoint.protocol !== 'ws:' || !['127.0.0.1', 'localhost', '[::1]'].includes(endpoint.hostname) || endpoint.username || endpoint.password) throw new Error('CDP must use a local loopback WebSocket.');
    if (!WebSocketImpl) throw new Error('Windows companion requires Node.js 22 or later.');
    this.socket = new WebSocketImpl(endpoint.href);
    this.timeoutMs = timeoutMs;
    this.pending = new Map();
    this.listeners = new Map();
    this.sequence = 0;
    this.closed = false;
    this.ready = new Promise((resolve, reject) => {
      const timer = setTimeout(() => { reject(new Error('CDP connection timed out.')); this.close(); }, timeoutMs);
      this.socket.addEventListener('open', () => { clearTimeout(timer); resolve(); }, { once: true });
      this.socket.addEventListener('error', () => { clearTimeout(timer); reject(new Error('Unable to connect to local Codex renderer.')); }, { once: true });
    });
    this.socket.addEventListener('message', event => {
      let message;
      try { message = JSON.parse(event.data); } catch { return; }
      if (Object.hasOwn(message, 'id')) {
        const request = this.pending.get(message.id);
        if (!request) return;
        clearTimeout(request.timer); this.pending.delete(message.id);
        if (message.error) request.reject(new Error(`CDP command failed: ${request.method}`));
        else request.resolve(message.result);
      } else {
        for (const callback of this.listeners.get(message.method) || []) {
          try { Promise.resolve(callback(message.params)).catch(() => {}); } catch { /* No user data in logs. */ }
        }
      }
    });
    this.socket.addEventListener('close', () => this.finish());
  }
  on(method, callback) {
    const group = this.listeners.get(method) || new Set(); group.add(callback); this.listeners.set(method, group);
    return () => group.delete(callback);
  }
  async send(method, params = {}) {
    await this.ready;
    if (this.closed) throw new Error('CDP connection is closed.');
    const id = ++this.sequence;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { this.pending.delete(id); reject(new Error(`CDP command timed out: ${method}`)); }, this.timeoutMs);
      this.pending.set(id, { resolve, reject, timer, method });
      try { this.socket.send(JSON.stringify({ id, method, params })); }
      catch { clearTimeout(timer); this.pending.delete(id); reject(new Error('CDP connection is closed.')); }
    });
  }
  async evaluate(expression, contextId) {
    const result = await this.send('Runtime.evaluate', { expression, ...(contextId ? { contextId } : {}), awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error('Renderer integration could not complete.');
    return result.result?.value;
  }
  finish() {
    if (this.closed) return;
    this.closed = true;
    for (const request of this.pending.values()) { clearTimeout(request.timer); request.reject(new Error('CDP connection is closed.')); }
    this.pending.clear();
    for (const callback of this.listeners.get('disconnected') || []) { try { callback(); } catch {} }
  }
  close() { this.finish(); try { this.socket.close(); } catch {} }
}

export function isCodexTarget(target, fixtureOrigin = null) {
  if (target?.type !== 'page' || typeof target.url !== 'string' || typeof target.webSocketDebuggerUrl !== 'string') return false;
  let url;
  try { url = new URL(target.url); } catch { return false; }
  if (fixtureOrigin) return url.origin === fixtureOrigin;
  if (['devtools:', 'chrome-extension:', 'chrome:'].includes(url.protocol)) return false;
  return ['app:', 'codex:', 'chatgpt:'].includes(url.protocol)
    || (url.protocol === 'file:' && /\/(?:index|main|webview)\.html$/i.test(url.pathname))
    || (url.protocol === 'https:' && ['chatgpt.com', 'www.chatgpt.com'].includes(url.hostname));
}

export async function listTargets(port, fetchImpl = fetch) {
  if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Invalid CDP port.');
  const response = await fetchImpl(`http://127.0.0.1:${port}/json/list`, { signal: AbortSignal.timeout(2500), redirect: 'error', credentials: 'omit' });
  if (!response.ok) throw new Error('Local Codex debug endpoint is not ready.');
  const body = await response.text();
  if (body.length > 1_048_576) throw new Error('Unexpected debug target response.');
  const targets = JSON.parse(body);
  if (!Array.isArray(targets)) throw new Error('Unexpected debug target response.');
  // A target endpoint must stay on the verified local debugging port.
  return targets.filter(target => {
    try { const url = new URL(target.webSocketDebuggerUrl); return url.protocol === 'ws:' && ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) && Number(url.port) === port; } catch { return false; }
  });
}
