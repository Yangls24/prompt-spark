#!/usr/bin/env node
import { readFile, mkdir, writeFile, rename, unlink, chmod } from 'node:fs/promises';
import { dirname, basename, join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { createInterface } from 'node:readline/promises';
import { emitKeypressEvents } from 'node:readline';
import { resolveConfigPath, loadConfig, DEFAULT_BASE_URL, DEFAULT_MODEL } from '../src/config.mjs';
import { validateBaseUrl } from '../src/api.js';

class FriendlyError extends Error {}

function help() {
  process.stdout.write(`Prompt Spark · API 配置\n\n用法：\n  node plugin/scripts/configure.mjs\n  node plugin/scripts/configure.mjs --check\n  node plugin/scripts/configure.mjs --clear-key\n  node plugin/scripts/configure.mjs --config PATH\n\n选项：\n  --check       检查配置，不显示密钥，也不调用 API\n  --clear-key   仅从配置文件中清除密钥，保留其余设置\n  --config PATH 指定配置文件，覆盖 PROMPT_SPARK_CONFIG\n  -h, --help    显示帮助\n\n环境变量 PROMPT_SPARK_API_KEY 可供运行使用，不会被此脚本自动保存。\n`);
}

function parseArgs(args) {
  const options = { check: false, clearKey: false, config: undefined };
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === '-h' || arg === '--help') options.help = true;
    else if (arg === '--check') options.check = true;
    else if (arg === '--clear-key') options.clearKey = true;
    else if (arg === '--config') {
      const value = args[++index];
      if (!value || value.startsWith('--')) throw new FriendlyError('--config 后需要填写配置文件路径。');
      options.config = value;
    } else throw new FriendlyError('存在无法识别的参数，请使用 --help 查看用法。');
  }
  if (options.check && options.clearKey) throw new FriendlyError('--check 和 --clear-key 请分别运行。');
  return options;
}

async function readStored(path) {
  let content;
  try { content = await readFile(path, 'utf8'); }
  catch (error) {
    if (error.code === 'ENOENT') return null;
    throw new FriendlyError('无法读取配置文件，请检查路径和文件访问权限。');
  }
  try {
    const parsed = JSON.parse(content.replace(/^\uFEFF/, ''));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error();
    return parsed;
  } catch { throw new FriendlyError('配置文件不是有效的 JSON 对象，请先修正文件或通过 --config 使用其他路径。'); }
}

async function saveStored(path, value) {
  const folder = dirname(path);
  const temporary = join(folder, `.${basename(path)}.tmp-${process.pid}-${randomUUID()}`);
  try {
    await mkdir(folder, { recursive: true, mode: 0o700 });
    await writeFile(temporary, `${JSON.stringify(value, null, 2)}\n`, { encoding: 'utf8', mode: 0o600, flag: 'wx' });
    await rename(temporary, path);
    if (process.platform !== 'win32') await chmod(path, 0o600);
  } catch {
    throw new FriendlyError('无法保存配置文件，请检查目录和文件访问权限。');
  } finally {
    await unlink(temporary).catch(() => {});
  }
}

function storageNotice() {
  return process.platform === 'win32'
    ? '配置文件未加密；Windows 文件权限继承所在目录的 ACL。'
    : '配置文件未加密；文件访问权限设为 0600（仅当前用户可读写）。';
}

async function visibleQuestion(label, defaultValue) {
  const input = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = await input.question(`${label} [${defaultValue}]：`);
    return answer.trim() || defaultValue;
  } catch { throw new FriendlyError('配置已取消，未保存更改。'); }
  finally { input.close(); }
}

function secretQuestion(label) {
  const input = process.stdin;
  const output = process.stdout;
  const priorRaw = Boolean(input.isRaw);
  output.write(label);
  emitKeypressEvents(input);
  input.setRawMode(true);
  input.resume();
  return new Promise((resolve, reject) => {
    let secret = '';
    function finish(error) {
      input.removeListener('keypress', onKeypress);
      input.setRawMode(priorRaw);
      input.pause();
      output.write('\n');
      if (error) reject(error);
      else resolve(secret.trim());
    }
    function onKeypress(text, key = {}) {
      if (key.ctrl && (key.name === 'c' || key.name === 'd')) {
        finish(new FriendlyError('配置已取消，未保存更改。'));
      } else if (key.name === 'return' || key.name === 'enter') finish();
      else if (key.name === 'backspace') secret = [...secret].slice(0, -1).join('');
      else if (!key.ctrl && !key.meta && text && !/[\x00-\x1f\x7f]/.test(text)) secret += text;
    }
    input.on('keypress', onKeypress);
  });
}

async function checkConfig(env, path) {
  process.stdout.write(`配置文件：${path}\n`);
  let stored;
  try { stored = await readStored(path); }
  catch (error) { process.stdout.write(`${error.message}\n`); process.exitCode = 1; return; }
  try {
    const config = await loadConfig({ env, platform: process.platform });
    process.stdout.write(`API 地址：${config.baseUrl}\n模型：${config.model}\n密钥：${config.apiKey ? '已配置（不显示）' : '未配置'}\n`);
  } catch {
    // A missing key must not prevent a useful, secret-free configuration summary.
    let safeBase = DEFAULT_BASE_URL;
    try { safeBase = validateBaseUrl(env.PROMPT_SPARK_BASE_URL || stored?.baseUrl || DEFAULT_BASE_URL).baseUrl; } catch {}
    const rawModel = env.PROMPT_SPARK_MODEL || stored?.model || DEFAULT_MODEL;
    const safeModel = typeof rawModel === 'string' && /^[\w./:-]{1,160}$/.test(rawModel) ? rawModel : '请检查模型名称';
    const effectiveKey = env.PROMPT_SPARK_API_KEY ?? stored?.apiKey ?? '';
    const hasKey = typeof effectiveKey === 'string' && Boolean(effectiveKey.trim());
    process.stdout.write(`API 地址：${safeBase}\n模型：${safeModel}\n密钥：${hasKey ? '已配置（不显示）' : '未配置'}\n配置暂不可用，请确认 API 地址、模型名称和密钥。\n`);
    process.exitCode = 1;
  }
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) { help(); return; }
  const env = { ...process.env };
  if (options.config) env.PROMPT_SPARK_CONFIG = options.config;
  const path = resolveConfigPath(env, process.platform);
  if (options.check) { await checkConfig(env, path); return; }
  if (options.clearKey) {
    const stored = await readStored(path);
    if (!stored) { process.stdout.write(`配置文件：${path}\n配置文件不存在，无需清除密钥。\n`); return; }
    delete stored.apiKey;
    await saveStored(path, stored);
    process.stdout.write(`已从配置文件清除密钥，其他字段保持原值。\n配置文件：${path}\n环境变量中的密钥不受影响。\n${storageNotice()}\n`);
    return;
  }
  if (!process.stdin.isTTY || !process.stdout.isTTY || typeof process.stdin.setRawMode !== 'function') {
    throw new FriendlyError('交互配置需要真实终端。请在终端运行此命令，或设置 PROMPT_SPARK_API_KEY、PROMPT_SPARK_BASE_URL 和 PROMPT_SPARK_MODEL 后使用 --check。');
  }
  const stored = await readStored(path) || {};
  process.stdout.write(`Prompt Spark · 配置自己的 API\n配置文件：${path}\n${storageNotice()}\n环境变量中的密钥不会自动写入配置文件。\n\n`);
  const oldBase = typeof stored.baseUrl === 'string' && stored.baseUrl ? stored.baseUrl : DEFAULT_BASE_URL;
  const baseUrl = await visibleQuestion('API 基础地址', oldBase);
  let endpoint;
  try { endpoint = validateBaseUrl(baseUrl); }
  catch { throw new FriendlyError('API 地址无效。请使用 HTTPS 基础地址，或 localhost / 127.0.0.1 的 HTTP 地址；不要包含账号、密码、查询参数或 # 片段。'); }
  const model = await visibleQuestion('模型名称', typeof stored.model === 'string' && stored.model ? stored.model : DEFAULT_MODEL);
  if (!model || model.length > 160 || /[\x00-\x1f\x7f]/.test(model)) throw new FriendlyError('模型名称无效，请使用服务提供的模型名称。');
  const enteredKey = await secretQuestion('API 密钥（输入不会显示；同一服务留空保留已保存密钥）：');
  if (enteredKey.length > 2048 || /[\r\n]/.test(enteredKey)) throw new FriendlyError('API 密钥格式无效，请重新配置。');
  let oldOrigin = '';
  try { oldOrigin = validateBaseUrl(oldBase).endpointOrigin; } catch {}
  const sameService = endpoint.endpointOrigin === oldOrigin;
  const priorKey = typeof stored.apiKey === 'string' ? stored.apiKey.trim() : '';
  if (!enteredKey && !sameService) throw new FriendlyError('已更换 API 服务，请重新运行并输入该服务的新密钥。');
  if (!enteredKey && !priorKey) throw new FriendlyError('尚无可保留的文件密钥，请重新运行并填写密钥；也可仅设置 PROMPT_SPARK_API_KEY 供运行使用。');
  await saveStored(path, { ...stored, baseUrl: endpoint.baseUrl, model, apiKey: enteredKey || priorKey });
  process.stdout.write(`\n配置已保存。\nAPI 地址：${endpoint.baseUrl}\n模型：${model}\n密钥：已配置（不显示）\n${storageNotice()}\n`);
}

main().catch((error) => {
  process.stderr.write(`${error instanceof FriendlyError ? error.message : '配置操作未完成，请检查配置路径和终端环境。'}\n`);
  process.exitCode = 1;
});
