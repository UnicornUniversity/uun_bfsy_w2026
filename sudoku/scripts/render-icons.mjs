import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SHEET = [0xfc, 0xfd, 0xfe, 255];
const INK = [0x1b, 0x24, 0x30, 255];
const ENTRY = [0x1f, 0x5f, 0xbf, 255];
const SS = 4;

const root = dirname(fileURLToPath(import.meta.url));
const outDir = join(root, "..", "public", "icons");

function crc32(buffer) {
  let crc = ~0;
  for (let i = 0; i < buffer.length; i += 1) {
    crc ^= buffer[i];
    for (let bit = 0; bit < 8; bit += 1) {
      crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
    }
  }
  return ~crc >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const name = Buffer.from(type);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([name, data])));
  return Buffer.concat([length, name, data, crc]);
}

function encodePng(size, rgba) {
  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y += 1) {
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    signature,
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function fillRect(pixels, size, x0, y0, x1, y1, color) {
  const left = Math.max(0, Math.floor(x0));
  const top = Math.max(0, Math.floor(y0));
  const right = Math.min(size, Math.ceil(x1));
  const bottom = Math.min(size, Math.ceil(y1));
  for (let y = top; y < bottom; y += 1) {
    for (let x = left; x < right; x += 1) {
      const offset = (y * size + x) * 4;
      pixels[offset] = color[0];
      pixels[offset + 1] = color[1];
      pixels[offset + 2] = color[2];
      pixels[offset + 3] = color[3];
    }
  }
}

function insideRoundRect(x, y, x0, y0, x1, y1, radius) {
  if (x < x0 || y < y0 || x >= x1 || y >= y1) return false;
  const left = x < x0 + radius;
  const right = x >= x1 - radius;
  const top = y < y0 + radius;
  const bottom = y >= y1 - radius;
  if (!(left || right) || !(top || bottom)) return true;
  const cx = left ? x0 + radius : x1 - radius;
  const cy = top ? y0 + radius : y1 - radius;
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= radius * radius;
}

function fillRoundRect(pixels, size, radius, color) {
  const r = Math.min(radius, size / 2);
  fillRect(pixels, size, r, 0, size - r, size, color);
  fillRect(pixels, size, 0, r, r, size - r, color);
  fillRect(pixels, size, size - r, r, size, size - r, color);
  const corners = [
    [0, 0, r, r],
    [size - r, 0, size, r],
    [0, size - r, r, size],
    [size - r, size - r, size, size],
  ];
  for (const [x0, y0, x1, y1] of corners) {
    for (let y = Math.floor(y0); y < Math.ceil(y1); y += 1) {
      for (let x = Math.floor(x0); x < Math.ceil(x1); x += 1) {
        if (!insideRoundRect(x + 0.5, y + 0.5, 0, 0, size, size, r)) continue;
        const offset = (y * size + x) * 4;
        pixels[offset] = color[0];
        pixels[offset + 1] = color[1];
        pixels[offset + 2] = color[2];
        pixels[offset + 3] = color[3];
      }
    }
  }
}

function drawGrid(pixels, size, origin, grid) {
  const cell = grid / 3;
  const stroke = Math.max(SS, grid * 0.045);
  const inset = stroke / 2;
  fillRect(
    pixels,
    size,
    origin + cell + inset,
    origin + cell + inset,
    origin + cell * 2 - inset,
    origin + cell * 2 - inset,
    ENTRY,
  );
  for (let line = 0; line <= 3; line += 1) {
    const position = origin + line * cell - stroke / 2;
    fillRect(pixels, size, position, origin - stroke / 2, position + stroke, origin + grid + stroke / 2, INK);
    fillRect(pixels, size, origin - stroke / 2, position, origin + grid + stroke / 2, position + stroke, INK);
  }
}

function downsample(source, big, size) {
  const out = Buffer.alloc(size * size * 4);
  const area = SS * SS;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let red = 0;
      let green = 0;
      let blue = 0;
      let alpha = 0;
      for (let oy = 0; oy < SS; oy += 1) {
        for (let ox = 0; ox < SS; ox += 1) {
          const offset = ((y * SS + oy) * big + (x * SS + ox)) * 4;
          red += source[offset];
          green += source[offset + 1];
          blue += source[offset + 2];
          alpha += source[offset + 3];
        }
      }
      const offset = (y * size + x) * 4;
      out[offset] = Math.round(red / area);
      out[offset + 1] = Math.round(green / area);
      out[offset + 2] = Math.round(blue / area);
      out[offset + 3] = Math.round(alpha / area);
    }
  }
  return out;
}

function render(size, maskable) {
  const big = size * SS;
  const pixels = new Uint8ClampedArray(big * big * 4);
  if (maskable) {
    fillRect(pixels, big, 0, 0, big, big, SHEET);
    const grid = big * 0.5;
    drawGrid(pixels, big, (big - grid) / 2, grid);
  } else {
    fillRoundRect(pixels, big, big * 0.18, SHEET);
    const margin = big * 0.11;
    drawGrid(pixels, big, margin, big - margin * 2);
  }
  return encodePng(size, downsample(pixels, big, size));
}

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "apple-touch-icon.png"), render(180, false));
writeFileSync(join(outDir, "icon-192.png"), render(192, false));
writeFileSync(join(outDir, "icon-512.png"), render(512, false));
writeFileSync(join(outDir, "icon-512-maskable.png"), render(512, true));
