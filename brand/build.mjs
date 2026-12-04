// Builds the Arkapeligo-Labs mark from one list of capsule bars: the mark as a vector, square
// avatars on dark and on light as vectors, and the same avatars as PNGs. The PNGs are drawn here,
// bar by bar, so the vector and the raster cannot drift apart and nothing needs installing.
//   node build.mjs <output folder>

import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { join } from "node:path";

// The letter A as five layers. Each row's ends step out by the same amount, so the two sides are
// straight lines, and the legs keep one width so the opening between them follows the same slope.
const BAR = 14;
const PITCH = 22;
const STEP = 11;
const LEG = 26;
const TOP_HALF_WIDTH = 16;
const ROWS = 5;
const LEG_ROWS = 2;

const WIDTH = 2 * (TOP_HALF_WIDTH + STEP * (ROWS - 1));
const HEIGHT = PITCH * (ROWS - 1) + BAR;

function bars() {
  const list = [];
  for (let row = 0; row < ROWS; row += 1) {
    const half = TOP_HALF_WIDTH + STEP * row;
    const y = row * PITCH;
    if (row < ROWS - LEG_ROWS) {
      list.push({ x: WIDTH / 2 - half, y, w: 2 * half, h: BAR });
    } else {
      list.push({ x: WIDTH / 2 - half, y, w: LEG, h: BAR });
      list.push({ x: WIDTH / 2 + half - LEG, y, w: LEG, h: BAR });
    }
  }
  return list;
}

const rects = (list, fill, dx = 0, dy = 0, scale = 1) =>
  list
    .map((b) => {
      const n = (v, shift = 0) => Number((v * scale + shift).toFixed(2));
      return `  <rect x="${n(b.x, dx)}" y="${n(b.y, dy)}" width="${n(b.w)}" height="${n(b.h)}" rx="${n(b.h / 2)}" fill="${fill}"/>`;
    })
    .join("\n");

function markSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-label="Arkapeligo-Labs">\n${rects(bars(), "currentColor")}\n</svg>\n`;
}

// The mark takes this share of the square's width, which keeps it clear of rounded corners, and sits
// a little above the middle, because a shape that is widest at its base looks low when centred.
const SHARE = 0.64;
const LIFT = 0.02;

function placement(size) {
  const scale = (size * SHARE) / WIDTH;
  return { scale, dx: (size - WIDTH * scale) / 2, dy: (size - HEIGHT * scale) / 2 - size * LIFT };
}

function avatarSvg(size, ground, ink) {
  const { scale, dx, dy } = placement(size);
  const n = (v) => Number(v.toFixed(2));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" role="img" aria-label="Arkapeligo-Labs">\n  <rect width="${size}" height="${size}" fill="${ground}"/>\n${rects(bars(), ink, n(dx), n(dy), scale)}\n</svg>\n`;
}

const hex = (colour) => [1, 3, 5].map((at) => parseInt(colour.slice(at, at + 2), 16));

// How much of one pixel the bars cover, from a grid of sample points inside it.
function coverage(list, px, py, samples) {
  let inside = 0;
  for (let sy = 0; sy < samples; sy += 1) {
    for (let sx = 0; sx < samples; sx += 1) {
      const x = px + (sx + 0.5) / samples;
      const y = py + (sy + 0.5) / samples;
      for (const b of list) {
        const r = b.h / 2;
        const nearest = Math.min(Math.max(x, b.x + r), b.x + b.w - r);
        if ((x - nearest) ** 2 + (y - (b.y + r)) ** 2 <= r * r) {
          inside += 1;
          break;
        }
      }
    }
  }
  return inside / (samples * samples);
}

function avatarPng(size, ground, ink) {
  const { scale, dx, dy } = placement(size);
  const list = bars().map((b) => ({ x: b.x * scale + dx, y: b.y * scale + dy, w: b.w * scale, h: b.h * scale }));
  const [g, i] = [hex(ground), hex(ink)];
  const raw = Buffer.alloc(size * (1 + size * 3));
  for (let y = 0; y < size; y += 1) {
    const rowStart = y * (1 + size * 3);
    for (let x = 0; x < size; x += 1) {
      const share = coverage(list, x, y, 4);
      for (let c = 0; c < 3; c += 1) raw[rowStart + 1 + x * 3 + c] = Math.round(g[c] + (i[c] - g[c]) * share);
    }
  }
  return png(size, size, raw);
}

const CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  let crc = 0xffffffff;
  for (const byte of body) crc = CRC[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const sum = Buffer.alloc(4);
  sum.writeUInt32BE((crc ^ 0xffffffff) >>> 0);
  return Buffer.concat([length, body, sum]);
}

// An 8-bit RGB PNG whose rows are stored unfiltered.
function png(width, height, raw) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", header), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}

const out = process.argv[2];
if (!out) throw new Error("Give the folder to write into.");
mkdirSync(out, { recursive: true });

const DARK = { ground: "#0a0a0b", ink: "#b9cfd2" };
const LIGHT = { ground: "#ecebe7", ink: "#141414" };

writeFileSync(join(out, "arkapeligo-labs-mark.svg"), markSvg());
for (const [name, { ground, ink }] of [["dark", DARK], ["light", LIGHT]]) {
  writeFileSync(join(out, `arkapeligo-labs-avatar-${name}.svg`), avatarSvg(512, ground, ink));
  writeFileSync(join(out, `arkapeligo-labs-avatar-${name}.png`), avatarPng(512, ground, ink));
}
console.log(`mark ${WIDTH} x ${HEIGHT}, written to ${out}`);
