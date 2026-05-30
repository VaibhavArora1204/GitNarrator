// Run this script once to generate media/icon.png
// Usage: node scripts/generate-icon.js

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const W = 128, H = 128;

function crc32(buf) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let j = 0; j < 8; j++) {
      c = (c >>> 1) ^ (c & 1 ? 0xEDB88320 : 0);
    }
  }
  return (c ^ 0xFFFFFFFF) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const t = Buffer.from(type);
  const crcBuf = Buffer.concat([t, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(crcBuf));
  return Buffer.concat([len, t, data, crc]);
}

// Colors
const BG = [12, 11, 14];
const SURFACE = [20, 19, 24];
const ACCENT = [217, 167, 95];
const ACCENT_DIM = [140, 108, 62];

// Hexagon vertices (centered at 64,64, radius 52)
function isInsideHex(x, y, cx, cy, r) {
  const dx = Math.abs(x - cx);
  const dy = Math.abs(y - cy);
  const a = r;
  const b = r * Math.sqrt(3) / 2;
  if (dx > a || dy > b) return false;
  return a * b - a * dy - b * dx / 2 >= 0;
}

function hexEdgeDist(x, y, cx, cy, r) {
  // Approximate distance to hex edge
  const dx = Math.abs(x - cx);
  const dy = Math.abs(y - cy);
  const a = r;
  const b = r * Math.sqrt(3) / 2;
  const d1 = a - dx;
  const d2 = b - dy;
  const d3 = (a * b - a * dy - b * dx / 2) / Math.sqrt(a * a + b * b / 4);
  return Math.min(d1, d2, d3);
}

// Simple git branch lines
function isOnBranch(x, y) {
  // Main vertical line (trunk)
  if (Math.abs(x - 64) < 2 && y >= 32 && y <= 96) return true;
  // Branch going right
  if (y >= 48 && y <= 50 && x >= 64 && x <= 88) return true;
  // Branch going left
  if (y >= 70 && y <= 72 && x >= 40 && x <= 64) return true;
  return false;
}

function isOnDot(x, y) {
  // Commit dots
  const dots = [[64, 38], [64, 56], [64, 74], [64, 90], [88, 49], [40, 71]];
  for (const [dx, dy] of dots) {
    if (Math.sqrt((x - dx) ** 2 + (y - dy) ** 2) <= 4) return true;
  }
  return false;
}

// Build raw pixel data (filter byte 0 + RGB for each row)
const raw = [];
for (let y = 0; y < H; y++) {
  raw.push(0); // filter: none
  for (let x = 0; x < W; x++) {
    const inHex = isInsideHex(x, y, 64, 64, 50);
    const hexDist = hexEdgeDist(x, y, 64, 64, 50);

    if (inHex && hexDist <= 3 && hexDist >= 0) {
      // Hex border — accent colored
      const t = hexDist / 3;
      raw.push(
        Math.round(ACCENT_DIM[0] * (1 - t) + ACCENT[0] * t),
        Math.round(ACCENT_DIM[1] * (1 - t) + ACCENT[1] * t),
        Math.round(ACCENT_DIM[2] * (1 - t) + ACCENT[2] * t)
      );
    } else if (inHex && isOnDot(x, y)) {
      // Commit dots — bright accent
      raw.push(ACCENT[0], ACCENT[1], ACCENT[2]);
    } else if (inHex && isOnBranch(x, y)) {
      // Branch lines — dimmer accent
      raw.push(ACCENT_DIM[0], ACCENT_DIM[1], ACCENT_DIM[2]);
    } else if (inHex) {
      // Inside hex — dark surface
      raw.push(SURFACE[0], SURFACE[1], SURFACE[2]);
    } else {
      // Outside — background
      raw.push(BG[0], BG[1], BG[2]);
    }
  }
}

// Construct PNG
const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8;  // bit depth
ihdr[9] = 2;  // color type: RGB
ihdr[10] = 0; // compression
ihdr[11] = 0; // filter
ihdr[12] = 0; // interlace

const compressed = zlib.deflateSync(Buffer.from(raw));
const png = Buffer.concat([
  sig,
  pngChunk('IHDR', ihdr),
  pngChunk('IDAT', compressed),
  pngChunk('IEND', Buffer.alloc(0))
]);

const outDir = path.join(__dirname, '..', 'media');
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, 'icon.png');
fs.writeFileSync(outPath, png);
console.log(`Icon created: ${outPath} (${png.length} bytes)`);
