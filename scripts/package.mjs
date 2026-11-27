import { lstat, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const dist = path.join(root, 'dist');
const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
if (!/^\d+\.\d+\.\d+(?:-[a-z0-9.-]+)?$/i.test(pkg.version)) throw new Error('Invalid package version');
const roots = ['.agents', '.github', '.gitignore', 'plugin', 'desktop', 'docs', 'scripts', 'tests', 'package.json', 'package-lock.json', 'README.md', 'README.en.md', 'LICENSE', 'PRIVACY.md', 'SECURITY.md', 'CONTRIBUTING.md'];
const excluded = new Set(['node_modules', 'dist', 'work', '.git']);
function sensitiveName(name) {
  return /^\.env(?:\.|$)/i.test(name) && !/\.example$/i.test(name)
    || /^(?:config|credentials|secrets?)\.json$/i.test(name)
    || /^(?:id_rsa|id_ed25519)$/i.test(name)
    || /\.(?:pem|p12|pfx|key)$/i.test(name);
}
async function list(relative) {
  const parent = path.join(root, relative);
  const info = await lstat(parent);
  if (info.isSymbolicLink()) throw new Error(`Symbolic links are not packaged: ${relative}`);
  if (sensitiveName(path.basename(relative))) throw new Error(`Private file is not packaged: ${relative}`);
  if (info.isFile()) return [{ name: relative.split(path.sep).join('/'), content: await readFile(parent) }];
  const files = [];
  const entries = (await readdir(parent, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name, 'en'));
  for (const entry of entries) {
    if (!excluded.has(entry.name)) files.push(...await list(path.join(relative, entry.name)));
  }
  return files;
}
const files = [];
for (const entry of roots) files.push(...await list(entry));
files.sort((a, b) => a.name.localeCompare(b.name, 'en'));
const crcTable = Array.from({ length: 256 }, (_, byte) => {
  let crc = byte;
  for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  return crc >>> 0;
});
function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 0xff];
  return (crc ^ 0xffffffff) >>> 0;
}

// Standard uncompressed ZIP with fixed timestamps, including hidden plugin metadata.
const local = [];
const central = [];
let offset = 0;
if (files.length > 65535) throw new Error('Too many package files');
for (const file of files) {
  const name = Buffer.from(file.name, 'utf8');
  const length = file.content.length;
  if (length > 0xffffffff || offset > 0xffffffff) throw new Error('ZIP64 is not supported');
  const crc = crc32(file.content);
  const header = Buffer.alloc(30);
  header.writeUInt32LE(0x04034b50, 0);
  header.writeUInt16LE(20, 4);
  header.writeUInt16LE(0x800, 6);
  header.writeUInt16LE(0x21, 12); // 1980-01-01
  header.writeUInt32LE(crc, 14);
  header.writeUInt32LE(length, 18);
  header.writeUInt32LE(length, 22);
  header.writeUInt16LE(name.length, 26);
  local.push(header, name, file.content);
  const directory = Buffer.alloc(46);
  directory.writeUInt32LE(0x02014b50, 0);
  directory.writeUInt16LE(20, 4);
  directory.writeUInt16LE(20, 6);
  directory.writeUInt16LE(0x800, 8);
  directory.writeUInt16LE(0x21, 14);
  directory.writeUInt32LE(crc, 16);
  directory.writeUInt32LE(length, 20);
  directory.writeUInt32LE(length, 24);
  directory.writeUInt16LE(name.length, 28);
  directory.writeUInt32LE(offset, 42);
  central.push(directory, name);
  offset += header.length + name.length + length;
}
const centralSize = central.reduce((total, buffer) => total + buffer.length, 0);
const end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0);
end.writeUInt16LE(files.length, 8);
end.writeUInt16LE(files.length, 10);
end.writeUInt32LE(centralSize, 12);
end.writeUInt32LE(offset, 16);
await mkdir(dist, { recursive: true });
const archive = path.join(dist, `prompt-spark-v${pkg.version}.zip`);
await writeFile(archive, Buffer.concat([...local, ...central, end]));
console.log(`Codex plugin source ZIP: ${archive} (${files.length} files)`);
