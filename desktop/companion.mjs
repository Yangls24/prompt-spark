import { readFile, mkdir, writeFile, unlink, open } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CdpClient, isCodexTarget, listTargets } from './cdp.mjs';
import { enhanceWithApi, validateInput } from '../plugin/src/api.js';
import { validateAttachments } from '../plugin/src/attachments.js';
import { loadConfig, resolveConfigPath } from '../plugin/src/config.mjs';
import { readComposerContext } from './composer-context.js';

export const VERSION = '0.3.1';
const BINDING = '__promptSparkDesktopRequest';
const STATE = '__PROMPT_SPARK_DESKTOP__';
const SCENES = new Set(['auto', 'general', 'writing', 'coding', 'learning', 'analysis']);
const STRENGTHS = new Set(['concise', 'balanced', 'detailed']);
const execFileAsync = promisify(execFile);
const injector = `(() => { ${readComposerContext.toString()}; ${await readFile(new URL('./injector.js', import.meta.url), 'utf8')} })();`;

export function validateEnhancement(payload) {
  if (!payload || typeof payload !== 'object' || !/^[a-zA-Z0-9-]{1,80}$/.test(payload.requestId || '')) throw new Error('增强请求无效。');
  validateInput(payload.text);
  if (!SCENES.has(payload.scene) || !STRENGTHS.has(payload.strength)) throw new Error('请选择有效的增强选项。');
  if (payload.mode !== undefined && !['enhance', 'reply'].includes(payload.mode)) throw new Error('请选择有效的优化模式。');
  return { text: payload.text, scene: payload.scene, strength: payload.strength, ...(payload.mode !== undefined ? { mode: payload.mode } : {}), ...(payload.attachments !== undefined ? { attachments: validateAttachments(payload.attachments) } : {}) };
}

/** Each renderer has one pending request. Only its main-frame binding is accepted. */
export async function attachTarget(target, { enhanceImpl = enhanceWithApi, loadConfigImpl = loadConfig, clientFactory = url => new CdpClient(url) } = {}) {
  const client = clientFactory(target.webSocketDebuggerUrl);
  let contextId = null, mainFrameId = null, disposed = false, active = null;
  function cancel() { active?.controller.abort(); active = null; }
  async function deliver(id, result, error, context) {
    if (disposed || client.closed || context !== contextId) return;
    await client.evaluate(`globalThis.${STATE}?.deliver(${JSON.stringify({ requestId: id, ...(result ? { result } : {}), ...(error ? { error } : {}) })})`, context);
  }
  client.on('Runtime.bindingCalled', async event => {
    if (disposed || event.name !== BINDING || event.executionContextId !== contextId || typeof event.payload !== 'string') return;
    if (event.payload.length > 18 * 1024 * 1024) { await client.evaluate(`globalThis.${STATE}?.failPending('附件请求超过 18 MiB，请减少附件。')`, contextId); return; }
    let payload;
    try { payload = JSON.parse(event.payload); } catch { return; }
    if (payload.type === 'CANCEL') { if (active?.id === payload.requestId) cancel(); return; }
    if (payload.type !== 'ENHANCE') return;
    let args;
    try { args = validateEnhancement(payload); } catch (error) { if (typeof payload.requestId === 'string') await deliver(payload.requestId.slice(0, 80), null, error.message, contextId); return; }
    cancel();
    const job = active = { id: payload.requestId, controller: new AbortController(), contextId };
    try {
      const settings = await loadConfigImpl();
      if (job.controller.signal.aborted) return;
      const result = await enhanceImpl({ ...args, settings, signal: job.controller.signal });
      if (active === job && !job.controller.signal.aborted) await deliver(job.id, result, null, job.contextId);
    } catch (error) {
      if (active === job && !job.controller.signal.aborted) await deliver(job.id, null, error.message || '增强失败，请检查 API 配置。', job.contextId);
    } finally { if (active === job) active = null; }
  });
  client.on('Runtime.executionContextCreated', ({ context }) => {
    if (context.auxData?.isDefault && context.auxData.frameId === mainFrameId) contextId = context.id;
  });
  client.on('Runtime.executionContextDestroyed', event => { if (event.executionContextId === contextId) { contextId = null; cancel(); } });
  client.on('Runtime.executionContextsCleared', () => { contextId = null; cancel(); });
  client.on('disconnected', cancel);
  await client.ready;
  const tree = await client.send('Page.getFrameTree'); mainFrameId = tree.frameTree.frame.id;
  await client.send('Runtime.enable');
  await client.send('Runtime.addBinding', { name: BINDING });
  async function ensure() {
    if (disposed || client.closed) return false;
    // Re-enable after a full-page navigation to discover its new main context.
    if (!contextId) {
      const currentTree = await client.send('Page.getFrameTree'); mainFrameId = currentTree.frameTree.frame.id;
      await client.send('Runtime.disable'); await client.send('Runtime.enable');
    }
    if (!contextId) return false;
    const mounted = await client.evaluate(`!!globalThis.${STATE}`, contextId);
    if (!mounted) await client.evaluate(injector, contextId);
    return true;
  }
  await ensure();
  return {
    client, ensure,
    async remove() { disposed = true; cancel(); try { if (!client.closed && contextId) await client.evaluate(`globalThis.${STATE}?.destroy()`, contextId); } catch {} client.close(); },
    async status() { return client.evaluate(`globalThis.${STATE}?.status() ?? null`, contextId); }
  };
}

export async function verifyWindowsOwner(port, expectedPid, binary) {
  if (process.platform !== 'win32' || !Number.isSafeInteger(expectedPid) || expectedPid < 1 || !binary || /[\r\n']/.test(binary)) throw new Error('Start the companion through its Windows launcher.');
  const script = `$ErrorActionPreference='Stop'; $p=Get-Process -Id ${expectedPid}; if($p.Path -ne '${binary.replaceAll("'", "''")}'){exit 3}; $c=@(Get-NetTCPConnection -State Listen -LocalPort ${port} -ErrorAction SilentlyContinue); if(-not $c.Count -or @($c|Where-Object { $_.OwningProcess -ne ${expectedPid} -or $_.LocalAddress -notin @('127.0.0.1','::1') }).Count){exit 4}; Write-Output 'verified'`;
  const { stdout } = await execFileAsync('powershell.exe', ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', script], { windowsHide: true, timeout: 12000, maxBuffer: 8192 });
  if (stdout.trim() !== 'verified') throw new Error('Debug endpoint owner could not be verified.');
}

export async function runCompanion({ port, expectedPid, binary, runtimeRoot = path.join(path.dirname(resolveConfigPath()), 'desktop'), fixtureOrigin = null, verifyOwner = verifyWindowsOwner, enhanceImpl, loadConfigImpl, signal } = {}) {
  const sessions = new Map(), runId = randomUUID();
  await mkdir(runtimeRoot, { recursive: true });
  const statePath = path.join(runtimeRoot, 'state.json'), stopPath = path.join(runtimeRoot, 'stop.json');
  const lockPath = path.join(runtimeRoot, 'companion.lock');
  let lastOwnerCheck = 0, failures = 0, stopped = false;
  await verifyOwner(port, expectedPid, binary);
  lastOwnerCheck = Date.now();
  let lock;
  try { lock = await open(lockPath, 'wx', 0o600); }
  catch (error) {
    if (error.code !== 'EEXIST') throw error;
    const old = JSON.parse(await readFile(lockPath, 'utf8'));
    let running = false; try { process.kill(old.pid, 0); running = true; } catch {}
    if (running) throw new Error('A Prompt Spark companion is already running.');
    await unlink(lockPath); lock = await open(lockPath, 'wx', 0o600);
  }
  await lock.writeFile(JSON.stringify({ pid: process.pid, runId }));
  async function writeState(status) { await writeFile(statePath, JSON.stringify({ version: VERSION, pid: process.pid, port, expectedPid, runId, status, targets: sessions.size, updatedAt: new Date().toISOString() }), { mode: 0o600 }); }
  async function stop() {
    if (stopped) return; stopped = true;
    for (const session of sessions.values()) await session.remove(); sessions.clear();
    try { const saved = JSON.parse(await readFile(statePath, 'utf8')); if (saved.runId === runId) await unlink(statePath); } catch {}
    await lock.close();
    try { const saved = JSON.parse(await readFile(lockPath, 'utf8')); if (saved.runId === runId) await unlink(lockPath); } catch {}
  }
  try {
    await writeState('connecting');
    while (!signal?.aborted && !stopped) {
      try {
        const request = JSON.parse(await readFile(stopPath, 'utf8'));
        if (request.runId === runId) { await unlink(stopPath); break; }
      } catch {}
      try {
        if (Date.now() - lastOwnerCheck > 12000) { await verifyOwner(port, expectedPid, binary); lastOwnerCheck = Date.now(); }
        const targets = (await listTargets(port)).filter(target => isCodexTarget(target, fixtureOrigin)).slice(0, 8);
        const current = new Set(targets.map(target => target.id));
        for (const [id, session] of sessions) if (!current.has(id) || session.client.closed) { await session.remove(); sessions.delete(id); }
        for (const target of targets) {
          if (!sessions.has(target.id)) sessions.set(target.id, await attachTarget(target, { enhanceImpl, loadConfigImpl }));
          else await sessions.get(target.id).ensure();
        }
        failures = 0; await writeState(sessions.size ? 'connected' : 'waiting-for-window');
      } catch { failures++; await writeState('reconnecting'); if (failures >= 5) break; }
      await new Promise(resolve => {
        function done() { clearTimeout(timer); signal?.removeEventListener('abort', done); resolve(); }
        const timer = setTimeout(done, 1000); signal?.addEventListener('abort', done, { once: true });
        if (signal?.aborted) done();
      });
    }
  } finally { await stop(); }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const flags = Object.fromEntries(process.argv.slice(2).reduce((pairs, value, index, all) => { if (value.startsWith('--')) pairs.push([value.slice(2), all[index + 1]]); return pairs; }, []));
  if (flags.help !== undefined || process.argv.includes('--help')) {
    console.log('Prompt Spark Windows companion. Start with desktop/launch.ps1. Requires Node.js 22+.');
  } else {
    const controller = new AbortController();
    for (const event of ['SIGINT', 'SIGTERM']) process.on(event, () => controller.abort());
    runCompanion({ port: Number(flags.port), expectedPid: Number(flags['expected-pid']), binary: flags.binary, runtimeRoot: flags['runtime-root'], signal: controller.signal })
      .catch(() => { console.error('Prompt Spark companion could not start. Use the installed launcher and check its status.'); process.exitCode = 1; });
  }
}
