import { deflateSync } from "node:zlib";
import { writeFileSync } from "node:fs";

const INK = [23, 33, 26, 255];
const LIME = [214, 242, 92, 255];
const PAPER = [244, 247, 239, 255];

function crc32(buf) {
  let c = ~0;
  for (let i = 0; i < buf.length; i += 1) {
    c ^= buf[i];
    for (let k = 0; k < 8; k += 1) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

function chunk(type, data) {
  const name = Buffer.from(type);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([name, data])));
  return Buffer.concat([length, name, data, crc]);
}

function png(width, height, rgba) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const start = y * (width * 4 + 1);
    raw[start] = 0;
    rgba.copy(raw, start + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function insideRoundRect(x, y, left, top, width, height, radius) {
  const right = left + width;
  const bottom = top + height;
  if (x < left || y < top || x > right || y > bottom) return false;
  const cx = Math.min(Math.max(x, left + radius), right - radius);
  const cy = Math.min(Math.max(y, top + radius), bottom - radius);
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= radius * radius;
}

function insideCircle(x, y, cx, cy, radius) {
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= radius * radius;
}

function iconColor(px, py, maskable) {
  const onCard = maskable || insideRoundRect(px, py, 0, 0, 1, 1, 0.22);
  if (!onCard) return null;
  const pad = maskable ? 0.06 : 0;
  const left = 0.18 + pad;
  const top = 0.24 + pad * 0.4;
  const width = 0.64 - pad * 2;
  const height = 0.54 - pad * 0.6;
  const paper = insideRoundRect(px, py, left, top, width, height, 0.08);
  const header = paper && py <= top + height * 0.3;
  const ring = (origin) => insideRoundRect(px, py, origin, top - 0.045, 0.07, 0.11, 0.035);
  const ball = insideCircle(px, py, left + width * 0.72, top + height * 0.7, 0.085);
  const day = (origin) => insideRoundRect(px, py, left + width * origin, top + height * 0.46, width * 0.16, 0.045, 0.02);
  if (ring(left + width * 0.18) || ring(left + width * 0.62) || header || ball) return LIME;
  if (paper && (day(0.12) || day(0.36))) return INK;
  if (paper) return PAPER;
  return INK;
}

function paint(size, maskable) {
  const samples = 4;
  const scale = size * samples;
  const pixels = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const counts = new Map();
      let seen = 0;
      for (let sy = 0; sy < samples; sy += 1) {
        for (let sx = 0; sx < samples; sx += 1) {
          const color = iconColor((x * samples + sx + 0.5) / scale, (y * samples + sy + 0.5) / scale, maskable);
          if (!color) continue;
          seen += 1;
          const key = color.join(",");
          counts.set(key, (counts.get(key) || 0) + 1);
        }
      }
      const offset = (y * size + x) * 4;
      if (seen === 0) {
        pixels[offset + 3] = 0;
        continue;
      }
      let best = INK;
      let bestCount = -1;
      for (const [key, count] of counts) {
        if (count > bestCount) {
          bestCount = count;
          best = key.split(",").map(Number);
        }
      }
      pixels[offset] = best[0];
      pixels[offset + 1] = best[1];
      pixels[offset + 2] = best[2];
      pixels[offset + 3] = Math.round((255 * seen) / (samples * samples));
    }
  }
  return png(size, size, pixels);
}

const root = new URL("../public/", import.meta.url);
writeFileSync(new URL("favicon-32.png", root), paint(32, false));
writeFileSync(new URL("apple-touch-icon.png", root), paint(180, false));
writeFileSync(new URL("icon-192.png", root), paint(192, false));
writeFileSync(new URL("icon-512.png", root), paint(512, false));
writeFileSync(new URL("icon-maskable-512.png", root), paint(512, true));
