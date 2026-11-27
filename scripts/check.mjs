import { readdir, readFile, stat } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const pluginRoot = path.join(root, 'plugin');
let checked = 0;
function assert(value, message) { if (!value) throw new Error(message); }
function contained(base, target) {
  const relative = path.relative(base, target);
  return !relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative);
}
function sensitiveName(name) {
  return /^\.env(?:\.|$)/i.test(name) && !/\.example$/i.test(name)
    || /^(?:config|credentials|secrets?)\.json$/i.test(name)
    || /^(?:id_rsa|id_ed25519)$/i.test(name)
    || /\.(?:pem|p12|pfx|key)$/i.test(name);
}
async function walk(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (['.git', 'node_modules', 'dist', 'work'].includes(entry.name)) continue;
    const target = path.join(directory, entry.name);
    assert(!entry.isSymbolicLink(), `Source contains a symbolic link: ${path.relative(root, target)}`);
    assert(!sensitiveName(entry.name), `Remove private configuration or credential file from the source tree: ${path.relative(root, target)}`);
    if (entry.isDirectory()) files.push(...await walk(target));
    else if (entry.isFile()) files.push(target);
  }
  return files;
}
async function asset(relative, { directory = false, base = pluginRoot } = {}) {
  assert(typeof relative === 'string' && relative.startsWith('./'), `Plugin paths must start with ./: ${relative}`);
  const target = path.resolve(base, relative);
  assert(contained(base, target), `Plugin resource escapes its package: ${relative}`);
  const info = await stat(target);
  assert(directory ? info.isDirectory() : info.isFile(), `Missing plugin resource: ${relative}`);
  return target;
}

const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
const manifest = JSON.parse(await readFile(path.join(pluginRoot, '.codex-plugin/plugin.json'), 'utf8'));
assert(manifest.name === 'prompt-spark', 'Unexpected plugin name');
assert(manifest.version === pkg.version, 'Package and plugin versions must match');
const desktopSource = await readFile(path.join(root, 'desktop/companion.mjs'), 'utf8');
assert(desktopSource.includes(`VERSION = '${pkg.version}'`), 'Desktop and plugin versions must match');
for (const filename of ['desktop/injector.js', 'desktop/install.ps1', 'desktop/launch.ps1', 'desktop/stop.ps1']) assert((await stat(path.join(root, filename))).isFile(), `Missing companion file: ${filename}`);
for (const skills of [manifest.skills ?? './skills'].flat()) await asset(skills, { directory: true });
for (const field of ['composerIcon', 'logo', 'logoDark']) {
  if (manifest.interface?.[field]) await asset(manifest.interface[field]);
}
for (const screenshot of manifest.interface?.screenshots || []) await asset(screenshot);
if (manifest.mcpServers && typeof manifest.mcpServers === 'string') await asset(manifest.mcpServers);
const mcp = typeof manifest.mcpServers === 'object' ? manifest.mcpServers : JSON.parse(await readFile(path.join(pluginRoot, manifest.mcpServers || '.mcp.json'), 'utf8'));
const servers = mcp.mcpServers || mcp;
assert(Object.keys(servers).length > 0, 'The plugin must declare an MCP server');
for (const server of Object.values(servers)) {
  assert(typeof server.command === 'string' && Array.isArray(server.args), 'MCP server must declare a command and argument list');
  const cwd = path.resolve(pluginRoot, server.cwd ?? '.');
  assert(contained(pluginRoot, cwd) && (await stat(cwd)).isDirectory(), 'MCP working directory must remain inside the plugin');
  for (const argument of server.args) {
    assert(typeof argument === 'string' && !argument.includes('${'), 'MCP arguments must not depend on unverified variable expansion');
    if (/\.m?js$/.test(argument)) {
      assert(!path.isAbsolute(argument), 'MCP entry point must use a package-relative path');
      await asset(argument.startsWith('./') ? argument : `./${argument}`, { base: cwd });
    }
  }
}
const marketplace = JSON.parse(await readFile(path.join(root, '.agents/plugins/marketplace.json'), 'utf8'));
assert(marketplace.name === 'prompt-spark-marketplace', 'Unexpected marketplace name');
const entry = marketplace.plugins?.find(item => item.name === manifest.name);
assert(entry, 'Marketplace is missing the plugin');
const source = typeof entry.source === 'string' ? entry.source : entry.source?.source === 'local' ? entry.source.path : null;
assert(typeof source === 'string' && source.startsWith('./') && path.resolve(root, source) === pluginRoot, 'Marketplace source must point to ./plugin');
const skill = await readFile(path.join(pluginRoot, 'skills/enhance-prompt/SKILL.md'), 'utf8');
const frontmatter = skill.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)?.[1];
assert(frontmatter && /^name:\s*["']?enhance-prompt["']?\s*$/m.test(frontmatter), 'Skill frontmatter must name enhance-prompt');
assert(/^description:\s*\S.+$/m.test(frontmatter), 'Skill frontmatter must include a description');
for (const filename of await walk(root)) {
  if (!/\.(?:m?js)$/.test(filename)) continue;
  const result = spawnSync(process.execPath, ['--check', filename], { encoding: 'utf8' });
  assert(result.status === 0, `Syntax error in ${path.relative(root, filename)}\n${result.stderr || result.error || ''}`);
  checked++;
}
console.log(`Checked Codex plugin, marketplace, skill, private-file exclusions, and ${checked} JavaScript files.`);
