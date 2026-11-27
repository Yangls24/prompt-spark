import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdtemp, writeFile, readFile, unlink, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { loadConfig, resolveConfigPath } from '../plugin/src/config.mjs';

const env = { PROMPT_SPARK_CONFIG: process.platform === 'win32' ? 'C:\\test-only\\prompt-spark.json' : '/test-only/prompt-spark.json' };
const missingFile = async () => { throw Object.assign(new Error('not found'), { code: 'ENOENT' }); };
const fakeFile = (value) => async () => JSON.stringify(value);

test('configuration paths honor explicit overrides and platform conventions', () => {
  assert.equal(resolveConfigPath({ PROMPT_SPARK_CONFIG: '/tmp/prompt-spark.json' }, 'linux'), '/tmp/prompt-spark.json');
  assert.equal(resolveConfigPath({ PROMPT_SPARK_CONFIG: 'D:\\Config\\spark.json' }, 'win32'), 'D:\\Config\\spark.json');
  assert.equal(resolveConfigPath({ XDG_CONFIG_HOME: '/custom/config', HOME: '/home/person' }, 'linux'), '/custom/config/prompt-spark/config.json');
  assert.equal(resolveConfigPath({ HOME: '/Users/person' }, 'darwin'), '/Users/person/.config/prompt-spark/config.json');
  const windowsExpected = existsSync('E:\\CodexTools') ? 'E:\\CodexTools\\Apps\\PromptSpark\\config.json' : 'C:\\Users\\Person\\AppData\\Roaming\\PromptSpark\\config.json';
  assert.equal(resolveConfigPath({ APPDATA: 'C:\\Users\\Person\\AppData\\Roaming' }, 'win32'), windowsExpected);
});

test('environment-only API config works without a configuration file', async () => {
  const config = await loadConfig({ env: { ...env, PROMPT_SPARK_API_KEY: 'environment-test-key' }, readFileImpl: missingFile });
  assert.deepEqual(config, { baseUrl: 'https://api.openai.com/v1', model: 'gpt-4.1-mini', apiKey: 'environment-test-key' });
});

test('local file values work and each environment setting overrides its file value', async () => {
  const file = { baseUrl: 'https://file.example/v1', model: 'file-model', apiKey: 'file-test-key' };
  assert.deepEqual(await loadConfig({ env, readFileImpl: fakeFile(file) }), file);
  const config = await loadConfig({ env: { ...env, PROMPT_SPARK_API_KEY: 'env-test-key', PROMPT_SPARK_BASE_URL: 'http://localhost:1234/v1/', PROMPT_SPARK_MODEL: 'env-model' }, readFileImpl: fakeFile(file) });
  assert.deepEqual(config, { baseUrl: 'http://localhost:1234/v1', model: 'env-model', apiKey: 'env-test-key' });
});

test('environment endpoint changes never forward a stored key to another API origin', async () => {
  const file = { baseUrl: 'https://first.example:8443/v1', model: 'file-model', apiKey: 'first-service-test-key' };
  for (const baseUrl of ['https://second.example:8443/v1', 'https://first.example:9443/v1', 'https://first.example/v1']) {
    await assert.rejects(loadConfig({ env: { ...env, PROMPT_SPARK_BASE_URL: baseUrl }, readFileImpl: fakeFile(file) }), (error) => /PROMPT_SPARK_API_KEY/.test(error.message) && !error.message.includes(file.apiKey));
  }
  const sameOrigin = await loadConfig({ env: { ...env, PROMPT_SPARK_BASE_URL: 'https://first.example:8443/proxy/v2' }, readFileImpl: fakeFile(file) });
  assert.equal(sameOrigin.apiKey, file.apiKey);
  const replacement = await loadConfig({ env: { ...env, PROMPT_SPARK_BASE_URL: 'https://second.example/v1', PROMPT_SPARK_API_KEY: 'second-service-test-key' }, readFileImpl: fakeFile(file) });
  assert.equal(replacement.baseUrl, 'https://second.example/v1');
  assert.equal(replacement.apiKey, 'second-service-test-key');
});

test('missing key produces actionable instructions without inspecting other credentials', async () => {
  const forbidden = { OPENAI_API_KEY: 'must-not-read-this', CODEX_API_KEY: 'also-not-this' };
  await assert.rejects(loadConfig({ env: { ...env, ...forbidden }, readFileImpl: missingFile }), (error) => /PROMPT_SPARK_API_KEY/.test(error.message) && !/must-not-read|also-not-this/.test(error.message));
});

test('configuration read and parsing errors do not echo file content or lower-level errors', async () => {
  const secret = 'private-test-key';
  for (const readFileImpl of [async () => `{${secret}`, async () => '[]', async () => 'null', async () => { throw new Error(secret); }, async () => 'x'.repeat(65_537)]) {
    await assert.rejects(loadConfig({ env, readFileImpl }), (error) => !error.message.includes(secret));
  }
});

test('configuration validates endpoint and credential values before use', async () => {
  for (const file of [
    { apiKey: 'key', baseUrl: 'http://external.example/v1' },
    { apiKey: 'bad\nkey' },
    { apiKey: 123 },
    { apiKey: 'key', model: 'bad\nmodel' },
    { apiKey: 'key', baseUrl: 'https://name:secret@external.example/v1' }
  ]) {
    await assert.rejects(loadConfig({ env, readFileImpl: fakeFile(file) }));
  }
});

test('Windows UTF-8 BOM config is accepted and mocks receive the chosen path', async () => {
  let observedPath;
  const config = await loadConfig({ env, readFileImpl: async (filePath) => { observedPath = filePath; return '\uFEFF{"apiKey":"test-key"}'; } });
  assert.equal(observedPath, resolveConfigPath(env));
  assert.equal(config.apiKey, 'test-key');
});

test('configure CLI checks and clears only an explicit test file without printing keys', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'prompt-spark-config-test-'));
  const fixturePath = join(folder, 'config.json');
  const scriptPath = fileURLToPath(new URL('../plugin/scripts/configure.mjs', import.meta.url));
  const secret = 'cli-test-secret-not-real';
  const childEnv = { ...process.env };
  for (const key of ['PROMPT_SPARK_API_KEY', 'PROMPT_SPARK_BASE_URL', 'PROMPT_SPARK_MODEL', 'PROMPT_SPARK_CONFIG']) delete childEnv[key];
  const run = (...args) => spawnSync(process.execPath, [scriptPath, '--config', fixturePath, ...args], { env: childEnv, encoding: 'utf8' });
  try {
    await writeFile(fixturePath, JSON.stringify({ baseUrl: 'https://provider.example/v1', model: 'test-model', apiKey: secret, extra: 'preserve-me' }));
    const check = run('--check');
    assert.equal(check.status, 0, check.stderr);
    assert.match(check.stdout, /已配置/);
    assert.match(check.stdout, /provider\.example/);
    assert.equal((check.stdout + check.stderr).includes(secret), false);
    const clear = run('--clear-key');
    assert.equal(clear.status, 0, clear.stderr);
    assert.equal((clear.stdout + clear.stderr).includes(secret), false);
    const stored = JSON.parse(await readFile(fixturePath, 'utf8'));
    assert.equal('apiKey' in stored, false);
    assert.equal(stored.extra, 'preserve-me');
    assert.equal(stored.model, 'test-model');
    const empty = run('--check');
    assert.equal(empty.status, 1);
    assert.match(empty.stdout, /未配置/);
    const nonInteractive = run();
    assert.equal(nonInteractive.status, 1);
    assert.match(nonInteractive.stderr, /真实终端/);
  } finally {
    await unlink(fixturePath).catch(() => {});
    await rmdir(folder);
  }
});
