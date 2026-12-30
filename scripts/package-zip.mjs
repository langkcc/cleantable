// Packages dist/ into releases/cleantable-v0.1.0.zip using only Node built-ins
// and verifies the archive contains runtime files only (zero source/planning pollution).
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const distDir = resolve(rootDir, 'dist');
const releasesDir = resolve(rootDir, 'releases');
const chromeEdgeZipPath = resolve(releasesDir, 'cleantable-v0.1.0.zip');
const firefoxZipPath = resolve(releasesDir, 'cleantable-v0.1.0-firefox.zip');

const FIREFOX_GECKO_SETTINGS = {
  gecko: {
    id: 'cleantable@cleantable.app',
    strict_min_version: '109.0',
    data_collection_permissions: {
      required: ['none'],
    },
  },
};

const REQUIRED_ENTRIES = [
  'manifest.json',
  'popup.html',
  'scanner.js',
  'icons/icon128.png',
  '_locales/en/messages.json',
  '_locales/zh_CN/messages.json',
];
const FORBIDDEN_PATTERNS = [
  /\.(ts|tsx|map)$/i,
  /(^|\/)src\//,
  /(^|\/)tests\//,
  /(^|\/)node_modules\//,
  /(^|\/)store\//,
  /(^|\/)开发规划\//,
  /(^|\/)(AGENTS|CLAUDE|GEMINI)\.md$/i,
  /(^|\/)\.agents\//,
  /(^|\/)\.catalog\//,
];

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function listFiles(dir, base = dir) {
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    if (name === '.DS_Store') continue;
    const full = join(dir, name);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      out.push(...listFiles(full, base));
    } else if (stat.isFile()) {
      out.push({ full, name: relative(base, full).split(sep).join('/') });
    }
  }
  return out;
}

function buildZip(entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, 'utf8');
    const raw = entry.data;
    const compressed = deflateRawSync(raw, { level: 9 });
    const crc = crc32(raw);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0, 6);
    local.writeUInt16LE(8, 8); // deflate
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    localParts.push(local, nameBuf, compressed);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(compressed.length, 20);
    central.writeUInt32LE(raw.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    centralParts.push(central, nameBuf);

    offset += local.length + nameBuf.length + compressed.length;
  }

  const centralBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralBuf, eocd]);
}

function readZip(buffer) {
  const eocdOffset = buffer.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (eocdOffset < 0) throw new Error('EOCD record not found');
  const totalEntries = buffer.readUInt16LE(eocdOffset + 10);
  const cdSize = buffer.readUInt32LE(eocdOffset + 12);
  const cdOffset = buffer.readUInt32LE(eocdOffset + 16);
  const entries = new Map();
  let ptr = cdOffset;
  for (let i = 0; i < totalEntries; i += 1) {
    if (buffer.readUInt32LE(ptr) !== 0x02014b50) throw new Error('Invalid central directory entry');
    const method = buffer.readUInt16LE(ptr + 10);
    const crc = buffer.readUInt32LE(ptr + 16);
    const csize = buffer.readUInt32LE(ptr + 20);
    const uszie = buffer.readUInt32LE(ptr + 24);
    const nameLen = buffer.readUInt16LE(ptr + 28);
    const extraLen = buffer.readUInt16LE(ptr + 30);
    const commentLen = buffer.readUInt16LE(ptr + 32);
    const localOffset = buffer.readUInt32LE(ptr + 42);
    const name = buffer.subarray(ptr + 46, ptr + 46 + nameLen).toString('utf8');

    const localNameLen = buffer.readUInt16LE(localOffset + 26);
    const localExtraLen = buffer.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + localNameLen + localExtraLen;
    const compressed = buffer.subarray(dataStart, dataStart + csize);
    if (method !== 8) throw new Error(`Unsupported compression method for ${name}`);
    const data = inflateRawSync(compressed);
    if (data.length !== uszie || crc32(data) !== crc) {
      throw new Error(`CRC/size mismatch for ${name}`);
    }
    entries.set(name, data);
    ptr += 46 + nameLen + extraLen + commentLen;
  }
  if (cdOffset + cdSize > buffer.length) throw new Error('Central directory out of bounds');
  return entries;
}

function fail(message) {
  console.error(`[package] FAILED: ${message}`);
  process.exit(1);
}

if (!existsSync(distDir)) fail('dist/ not found — run `npm run build` first.');

const distFiles = listFiles(distDir).map(({ full, name }) => ({
  name,
  data: readFileSync(full),
}));
if (distFiles.length === 0) fail('dist/ is empty.');

// Pre-flight validation of disk manifest before packaging.
const manifestDisk = JSON.parse(distFiles.find((f) => f.name === 'manifest.json')?.data.toString('utf8') ?? 'null');
if (!manifestDisk) fail('dist/manifest.json is missing.');
const permissions = manifestDisk.permissions;
if (JSON.stringify(permissions) !== JSON.stringify(['activeTab', 'scripting'])) {
  fail(`manifest permissions must be exactly ["activeTab","scripting"], got ${JSON.stringify(permissions)}`);
}
if ('host_permissions' in manifestDisk) fail('manifest must not declare host_permissions.');
for (const key of ['optional_permissions', 'optional_host_permissions']) {
  if (key in manifestDisk) fail(`manifest must not declare ${key}.`);
}

function verifyAndWritePackage(label, targetPath, files, expectFirefox) {
  const zipBuffer = buildZip(files);
  mkdirSync(releasesDir, { recursive: true });
  writeFileSync(targetPath, zipBuffer);

  const entries = readZip(readFileSync(targetPath));
  const names = [...entries.keys()];

  for (const required of REQUIRED_ENTRIES) {
    if (!entries.has(required)) fail(`[${label}] zip missing required entry: ${required}`);
  }
  for (const name of names) {
    for (const pattern of FORBIDDEN_PATTERNS) {
      if (pattern.test(name)) fail(`[${label}] zip contains forbidden file: ${name}`);
    }
  }

  const manifest = JSON.parse(entries.get('manifest.json').toString('utf8'));
  if (JSON.stringify(manifest.permissions) !== JSON.stringify(['activeTab', 'scripting'])) {
    fail(`[${label}] archive manifest permissions invalid: ${JSON.stringify(manifest.permissions)}`);
  }
  if ('host_permissions' in manifest) fail(`[${label}] archive manifest declares host_permissions.`);
  if (manifest.action?.default_popup !== 'popup.html') fail(`[${label}] manifest action.default_popup must be popup.html.`);
  if (!manifest.manifest_version || manifest.manifest_version !== 3) fail(`[${label}] manifest_version must be 3.`);
  if (manifest.default_locale !== 'en') {
    fail(`[${label}] manifest default_locale must be "en", got ${JSON.stringify(manifest.default_locale)}`);
  }
  if (expectFirefox) {
    if (!manifest.browser_specific_settings?.gecko?.id) {
      fail(`[${label}] Firefox manifest missing browser_specific_settings.gecko.id`);
    }
  } else if ('browser_specific_settings' in manifest) {
    fail(`[${label}] Chrome/Edge manifest should not include browser_specific_settings`);
  }

  const scanner = entries.get('scanner.js').toString('utf8');
  if (/^\s*(import|export)\s/m.test(scanner) || /\bimport\s*\(/.test(scanner)) {
    fail(`[${label}] scanner.js contains ES module syntax and cannot be injected as a classic script.`);
  }

  console.log(`[package:${label}] OK -> ${relative(rootDir, targetPath)} (${zipBuffer.length} bytes, ${names.length} files)`);
  for (const name of names) console.log(`  - ${name} (${entries.get(name).length} bytes)`);
}

// 1. Chrome Web Store + Microsoft Edge Add-ons package (pure Chromium MV3)
verifyAndWritePackage('chrome-edge', chromeEdgeZipPath, distFiles, false);

// 2. Firefox Add-ons (AMO) package (injects browser_specific_settings.gecko)
const firefoxManifest = {
  ...manifestDisk,
  browser_specific_settings: FIREFOX_GECKO_SETTINGS,
};
const firefoxFiles = distFiles.map((file) =>
  file.name === 'manifest.json'
    ? { name: file.name, data: Buffer.from(`${JSON.stringify(firefoxManifest, null, 2)}\n`, 'utf8') }
    : file,
);
verifyAndWritePackage('firefox', firefoxZipPath, firefoxFiles, true);
