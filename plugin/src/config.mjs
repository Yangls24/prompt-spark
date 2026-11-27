import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import path from 'node:path';
import { validateBaseUrl } from './api.js';

export const DEFAULT_BASE_URL = 'https://api.openai.com/v1';
export const DEFAULT_MODEL = 'gpt-4.1-mini';

export function resolveConfigPath(env = process.env, platform = process.platform) {
  const paths = platform === 'win32' ? path.win32 : path.posix;
  if (typeof env.PROMPT_SPARK_CONFIG === 'string' && env.PROMPT_SPARK_CONFIG.trim()) {
    return paths.resolve(env.PROMPT_SPARK_CONFIG.trim());
  }
  if (platform === 'win32') {
    if (existsSync('E:\\CodexTools')) return 'E:\\CodexTools\\Apps\\PromptSpark\\config.json';
    const appData = env.APPDATA || path.win32.join(env.USERPROFILE || homedir(), 'AppData', 'Roaming');
    return path.win32.join(appData, 'PromptSpark', 'config.json');
  }
  const configHome = env.XDG_CONFIG_HOME || path.posix.join(env.HOME || homedir(), '.config');
  return path.posix.join(configHome, 'prompt-spark', 'config.json');
}

function readValue(envValue, fileValue, fallback = '') {
  const value = envValue ?? fileValue ?? fallback;
  if (typeof value !== 'string') throw new Error('Prompt Spark 配置格式不正确，地址、模型和密钥必须是文本。');
  return value.trim();
}

export async function loadConfig({ env = process.env, platform = process.platform, readFileImpl = readFile } = {}) {
  let saved = {};
  let source;
  try { source = await readFileImpl(resolveConfigPath(env, platform), 'utf8'); }
  catch (error) {
    if (error?.code !== 'ENOENT') throw new Error('无法读取 Prompt Spark 配置文件，请检查路径和文件权限。');
  }
  if (source !== undefined) {
    if (typeof source !== 'string' || source.length > 65_536) throw new Error('Prompt Spark 配置文件格式不正确或内容过大。');
    try { saved = JSON.parse(source.replace(/^\uFEFF/, '')); }
    catch { throw new Error('Prompt Spark 配置文件不是有效的 JSON，请运行配置命令重新保存。'); }
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) throw new Error('Prompt Spark 配置文件应为一个 JSON 对象。');
  }
  const rawBaseUrl = readValue(env.PROMPT_SPARK_BASE_URL, saved.baseUrl, DEFAULT_BASE_URL);
  const { baseUrl, endpointOrigin } = validateBaseUrl(rawBaseUrl || DEFAULT_BASE_URL);
  const baseOverridden = env.PROMPT_SPARK_BASE_URL !== undefined && env.PROMPT_SPARK_BASE_URL !== null;
  const keyFromFile = env.PROMPT_SPARK_API_KEY === undefined || env.PROMPT_SPARK_API_KEY === null;
  if (baseOverridden && keyFromFile && typeof saved.apiKey === 'string' && saved.apiKey.trim()) {
    const fileBase = readValue(undefined, saved.baseUrl, DEFAULT_BASE_URL) || DEFAULT_BASE_URL;
    if (endpointOrigin !== validateBaseUrl(fileBase).endpointOrigin) {
      throw new Error('通过环境变量更换了 API 服务，请同时设置该服务的 PROMPT_SPARK_API_KEY；不能沿用配置文件中的旧密钥。');
    }
  }
  const model = readValue(env.PROMPT_SPARK_MODEL, saved.model, DEFAULT_MODEL) || DEFAULT_MODEL;
  if (model.length > 200 || /[\r\n]/.test(model)) throw new Error('Prompt Spark 模型名称不正确，请检查配置。');
  const apiKey = readValue(env.PROMPT_SPARK_API_KEY, saved.apiKey);
  if (!apiKey) throw new Error('尚未配置 API Key。请运行 node plugin/scripts/configure.mjs，或设置 PROMPT_SPARK_API_KEY 环境变量。');
  if (apiKey.length > 2048 || /[\r\n]/.test(apiKey)) throw new Error('Prompt Spark API Key 格式不正确，请重新配置。');
  return { baseUrl, model, apiKey };
}
