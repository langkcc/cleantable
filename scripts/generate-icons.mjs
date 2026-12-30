// Generates CleanTable PNG icons using only Node built-ins (zlib).
// Usage: node scripts/generate-icons.mjs
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = resolve(rootDir, 'public/icons');
const SIZES = [16, 32, 48, 128];
const SS = 4; // supersampling factor per axis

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
  for (const byte of buffer) {
    crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0; // filter: None
    rgba.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function roundedRectSdf(x, y, cx, cy, halfW, halfH, radius) {
  const qx = Math.abs(x - cx) - (halfW - radius);
  const qy = Math.abs(y - cy) - (halfH - radius);
  const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  const inside = Math.min(Math.max(qx, qy), 0);
  return outside + inside - radius;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function mixColor(c1, c2, t) {
  return [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)];
}

const BG_TOP = [14, 165, 164]; // cyan-teal
const BG_BOTTOM = [11, 95, 90]; // deep emerald-teal
const WHITE = [255, 255, 255];

function renderIcon(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const inset = 0.235;
  const gridMin = inset;
  const gridMax = 1 - inset;
  const gridSize = gridMax - gridMin;
  const cell = gridSize / 3;
  const stroke = Math.max(0.055, 0.82 / size); // crisp ~1px lines on small icons
  const halfStroke = stroke / 2;
  const boxRadius = 0.055;

  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let aSum = 0;

      for (let sy = 0; sy < SS; sy += 1) {
        for (let sx = 0; sx < SS; sx += 1) {
          const x = (px + (sx + 0.5) / SS) / size;
          const y = (py + (sy + 0.5) / SS) / size;

          const bgDist = roundedRectSdf(x, y, 0.5, 0.5, 0.48, 0.48, 0.21);
          if (bgDist > 0) continue;

          const t = Math.min(1, Math.max(0, (y - 0.04) / 0.92));
          let color = mixColor(BG_TOP, BG_BOTTOM, t);

          // White 3x3 table grid: outer frame + two inner vertical/horizontal lines.
          const frameDist = Math.abs(roundedRectSdf(x, y, 0.5, 0.5, gridSize / 2 + halfStroke, gridSize / 2 + halfStroke, boxRadius)) - halfStroke;
          let onGrid = frameDist <= 0;

          if (!onGrid) {
            for (let i = 1; i <= 2; i += 1) {
              const linePos = gridMin + cell * i;
              const inY = y >= gridMin - halfStroke && y <= gridMax + halfStroke;
              const inX = x >= gridMin - halfStroke && x <= gridMax + halfStroke;
              if (Math.abs(x - linePos) <= halfStroke && inY) onGrid = true;
              if (Math.abs(y - linePos) <= halfStroke && inX) onGrid = true;
            }
          }

          if (onGrid) color = WHITE;
          rSum += color[0];
          gSum += color[1];
          bSum += color[2];
          aSum += 1;
        }
      }

      const samples = SS * SS;
      const alpha = aSum / samples;
      const idx = (py * size + px) * 4;
      if (aSum > 0) {
        rgba[idx] = Math.round(rSum / aSum);
        rgba[idx + 1] = Math.round(gSum / aSum);
        rgba[idx + 2] = Math.round(bSum / aSum);
        rgba[idx + 3] = Math.round(alpha * 255);
      }
    }
  }
  return encodePng(size, size, rgba);
}

mkdirSync(outDir, { recursive: true });
for (const size of SIZES) {
  const png = renderIcon(size);
  const target = resolve(outDir, `icon${size}.png`);
  writeFileSync(target, png);
  console.log(`wrote ${target} (${png.length} bytes)`);
}
