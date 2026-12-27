#!/usr/bin/env node
/**
 * TabVault — Zero-Dependency PNG Icon Generator
 * Generates valid 16x16, 48x48, and 128x128 RGBA PNG icons into src/icons/
 * matching src/icon.svg using only Node.js built-in fs, path, and zlib modules.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const SIZES = [16, 48, 128];

// Precompute IEEE 802.3 CRC32 lookup table
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buffer) {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i++) {
    crc = CRC_TABLE[(crc ^ buffer[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function createChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);

  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);

  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR: width, height, bitDepth=8, colorType=6 (RGBA), compression=0, filter=0, interlace=0
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  // Prepare raw scanlines with filter type 0 (None) at start of each row
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0;
    rgba.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });

  return Buffer.concat([
    signature,
    createChunk('IHDR', ihdr),
    createChunk('IDAT', compressed),
    createChunk('IEND', Buffer.alloc(0)),
  ]);
}

/**
 * Signed distance to an axis-aligned rounded rectangle (in 64x64 viewBox coords).
 */
function sdRoundedRect(px, py, x, y, w, h, r) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const dx = Math.abs(px - cx) - (w / 2 - r);
  const dy = Math.abs(py - cy) - (h / 2 - r);
  const outDist = Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
  const inDist = Math.min(Math.max(dx, dy), 0);
  return outDist + inDist - r;
}

/**
 * Sample color at (u, v) in 64x64 SVG coordinate space.
 * Returns [r, g, b, a] in 0..255.
 */
function sampleIcon(u, v) {
  // Outer rounded square: rect x=3 y=3 w=58 h=58 rx=14, stroke-width=4
  // Outer edge extends 2 units past path, inner fill edge is 2 units inside.
  const outerDist = sdRoundedRect(u, v, 1, 1, 62, 62, 16);
  if (outerDist > 0) {
    return [0, 0, 0, 0];
  }

  const innerDist = sdRoundedRect(u, v, 5, 5, 54, 54, 12);
  if (innerDist > 0) {
    // Emerald border (#10b981)
    return [16, 185, 129, 255];
  }

  // Bar 1: x=14 y=16 w=36 h=8 rx=4 (#10b981)
  if (sdRoundedRect(u, v, 14, 16, 36, 8, 4) <= 0) {
    return [16, 185, 129, 255];
  }

  // Bar 2: x=14 y=28 w=28 h=8 rx=4 (#38bdf8)
  if (sdRoundedRect(u, v, 14, 28, 28, 8, 4) <= 0) {
    return [56, 189, 248, 255];
  }

  // Bar 3: x=14 y=40 w=20 h=8 rx=4 (#94a3b8)
  if (sdRoundedRect(u, v, 14, 40, 20, 8, 4) <= 0) {
    return [148, 163, 184, 255];
  }

  // Dark slate fill (#0f172a)
  return [15, 23, 42, 255];
}

function renderIconRgba(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const samples = 4; // 4x4 supersampling for clean anti-aliased edges
  const invSamples = 1 / (samples * samples);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let aSum = 0;

      for (let sy = 0; sy < samples; sy++) {
        const v = ((y + (sy + 0.5) / samples) / size) * 64;
        for (let sx = 0; sx < samples; sx++) {
          const u = ((x + (sx + 0.5) / samples) / size) * 64;
          const [r, g, b, a] = sampleIcon(u, v);
          const alpha = a / 255;
          rSum += r * alpha;
          gSum += g * alpha;
          bSum += b * alpha;
          aSum += a;
        }
      }

      const outAlpha = aSum * invSamples;
      const offset = (y * size + x) * 4;
      if (outAlpha > 0.5) {
        const norm = 255 / outAlpha;
        rgba[offset] = Math.min(255, Math.round(rSum * invSamples * norm));
        rgba[offset + 1] = Math.min(255, Math.round(gSum * invSamples * norm));
        rgba[offset + 2] = Math.min(255, Math.round(bSum * invSamples * norm));
        rgba[offset + 3] = Math.min(255, Math.round(outAlpha));
      } else {
        rgba[offset] = 0;
        rgba[offset + 1] = 0;
        rgba[offset + 2] = 0;
        rgba[offset + 3] = 0;
      }
    }
  }

  return rgba;
}

function generateIcons(outDir = path.resolve(__dirname, '..', 'src', 'icons')) {
  fs.mkdirSync(outDir, { recursive: true });
  const generated = [];

  for (const size of SIZES) {
    const rgba = renderIconRgba(size);
    const png = encodePng(size, size, rgba);
    const dest = path.join(outDir, `icon-${size}.png`);
    fs.writeFileSync(dest, png);
    generated.push(dest);
  }

  return generated;
}

if (require.main === module) {
  const files = generateIcons();
  for (const file of files) {
    console.log(`Generated ${path.relative(process.cwd(), file)}`);
  }
}

module.exports = { generateIcons };
