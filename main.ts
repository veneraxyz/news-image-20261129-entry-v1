// THE WORLD TODAY - Sum up 29 November's world news in one image.
// 100% procedural: own software canvas, hand-written bitmap font, own PNG encoder.
// Node stdlib only. Deterministic: no Date, no Math.random.
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const W = 1024;
const H = 1024;
const PAPER: number[] = [247, 243, 232];
const INK: number[] = [18, 18, 18];
const ACCENT: number[] = [140, 28, 28];
const GREY: number[] = [90, 86, 76];

const px = new Uint8Array(W * H * 3);
function fillRect(x: number, y: number, w: number, h: number, c: number[]): void {
  for (let yy = Math.max(0, y); yy < Math.min(H, y + h); yy++)
    for (let xx = Math.max(0, x); xx < Math.min(W, x + w); xx++) {
      const i = (yy * W + xx) * 3;
      px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
    }
}
function rule(x: number, y: number, w: number, t: number, c: number[]): void { fillRect(x, y, w, t, c); }

// ---- CRC32 (own table) ----
const crcTable: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c >>> 0;
}
function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  const td = new Uint8Array(4 + data.length);
  for (let i = 0; i < 4; i++) td[i] = type.charCodeAt(i);
  td.set(data, 4);
  dv.setUint32(8 + data.length, crc32(td));
  return out;
}
function encodePNG(): Uint8Array {
  const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = new Uint8Array(13);
  const dv = new DataView(ihdr.buffer);
  dv.setUint32(0, W); dv.setUint32(4, H);
  ihdr[8] = 8; ihdr[9] = 2; // 8-bit RGB
  const raw = new Uint8Array(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  const parts = [sig, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", new Uint8Array(0))];
  const total = parts.reduce((s, p) => s + p.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) { out.set(p, off); off += p.length; }
  return out;
}

// ---- Hand-written 5x7 bitmap font (rows of 5, '#' = ink) ----
type Glyph = string[];
const F: Record<string, Glyph> = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".####", "#....", "#....", "#....", "#....", "#....", ".####"],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".####", "#....", "#....", "#.###", "#...#", "#...#", ".###."],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "#####"],
  J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  Q: [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"],
  X: ["#...#", ".#.#.", "..#..", "..#..", "..#..", ".#.#.", "#...#"],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
  "0": [".###.", "#..##", "#.#.#", "##..#", "#...#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  "3": ["#####", "...#.", "..#..", "...#.", "....#", "#...#", ".###."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": ["..#..", ".#...", "#....", "####.", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "...#.", ".#..."],
};
// Lowercase glyphs (5x7, descenders on rows 5-6 for g/j/p/q/y).
Object.assign(F, {
  a: [".....", ".....", ".###.", "....#", ".####", "#...#", ".####"],
  b: ["#....", "#....", "####.", "#...#", "#...#", "#...#", "####."],
  c: [".....", ".....", ".####", "#....", "#....", "#....", ".####"],
  d: ["....#", "....#", ".####", "#...#", "#...#", "#...#", ".####"],
  e: [".....", ".....", ".###.", "#...#", "#####", "#....", ".###."],
  f: ["..##.", ".#...", "####.", ".#...", ".#...", ".#...", ".#..."],
  g: [".....", ".....", ".####", "#...#", ".####", "....#", ".###."],
  h: ["#....", "#....", "####.", "#...#", "#...#", "#...#", "#...#"],
  i: ["..#..", ".....", ".##..", "..#..", "..#..", "..#..", ".###."],
  j: ["...#.", ".....", "..##.", "...#.", "...#.", "#..#.", ".##.."],
  k: ["#....", "#....", "#..#.", "#.#..", "##...", "#.#..", "#..#."],
  l: [".##..", "..#..", "..#..", "..#..", "..#..", "..#..", ".###."],
  m: [".....", ".....", "##.#.", "#.#.#", "#.#.#", "#.#.#", "#.#.#"],
  n: [".....", ".....", "####.", "#...#", "#...#", "#...#", "#...#"],
  o: [".....", ".....", ".###.", "#...#", "#...#", "#...#", ".###."],
  p: [".....", ".....", "####.", "#...#", "####.", "#....", "#...."],
  q: [".....", ".....", ".####", "#...#", ".####", "....#", "....#."],
  r: [".....", ".....", "#.##.", "##..#", "#....", "#....", "#...."],
  s: [".....", ".....", ".####", "#....", ".###.", "....#", "####."],
  t: [".#...", ".#...", "####.", ".#...", ".#...", ".#.#.", "..#.."],
  u: [".....", ".....", "#...#", "#...#", "#...#", "#..##", ".##.#"],
  v: [".....", ".....", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  w: [".....", ".....", "#...#", "#.#.#", "#.#.#", "#.#.#", ".#.#."],
  x: [".....", ".....", "#...#", ".#.#.", "..#..", ".#.#.", "#...#"],
  y: [".....", ".....", "#...#", "#...#", ".####", "....#", ".###."],
  z: [".....", ".....", "#####", "...#.", "..#..", ".#...", "#####"],
  ".": [".....", ".....", ".....", ".....", ".....", ".##..", ".##.."],
  ",": [".....", ".....", ".....", ".....", ".##..", ".##..", ".#..."],
  "'": [".##..", ".##..", ".#...", ".....", ".....", ".....", "....."],
  "’": [".##..", ".##..", ".#...", ".....", ".....", ".....", "....."],
  "-": [".....", ".....", ".....", "#####", ".....", ".....", "....."],
  "–": [".....", ".....", ".....", "#####", ".....", ".....", "....."],
  "—": [".....", ".....", ".....", "#####", ".....", ".....", "....."],
  ":": [".....", ".##..", ".##..", ".....", ".##..", ".##..", "....."],
  ";": [".....", ".##..", ".##..", ".....", ".##..", ".##..", ".#..."],
  "!": ["..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#.."],
  "?": [".###.", "#...#", "....#", "..##.", "..#..", ".....", "..#.."],
  "(": ["...##", "..#..", ".#...", ".#...", ".#...", "..#..", "...##"],
  ")": ["##...", "..#..", "...#.", "...#.", "...#.", "..#..", "##..."],
  '"': [".#.#.", ".#.#.", ".#.#.", ".....", ".....", ".....", "....."],
  "“": [".#.#.", ".#.#.", ".#.#.", ".....", ".....", ".....", "....."],
  "”": [".#.#.", ".#.#.", ".#.#.", ".....", ".....", ".....", "....."],
  "%": ["##..#", "##.#.", "....#", "...#.", "..#..", ".#...", "#..##"],
  "$": ["..#..", ".####", "#.#..", ".###.", "..#.#", "####.", "..#.."],
  "€": [".###.", "#....", "#####", "#....", "#####", "#....", ".###."],
  "£": ["..##.", ".#...", ".#...", "####.", ".#...", ".#...", "#####"],
  "/": ["....#", "....#", "...#.", "..#..", ".#...", "#....", "#...."],
  "&": [".##..", "#..#.", "#.#..", ".#...", "#.#.#", "#..#.", ".##.#"],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
});

function glyph(ch: string): Glyph { return F[ch] || F["?"]; }
function textWidth(s: string, scale: number, spacing: number): number {
  return s.length === 0 ? 0 : s.length * (5 * scale + spacing) - spacing;
}
function drawText(x: number, y: number, s: string, scale: number, spacing: number, c: number[]): number {
  let cx = x;
  for (const ch of s) {
    const g = glyph(ch);
    for (let r = 0; r < 7; r++)
      for (let col = 0; col < 5; col++)
        if (g[r][col] === "#") fillRect(cx + col * scale, y + r * scale, scale, scale, c);
    cx += 5 * scale + spacing;
  }
  return cx - spacing;
}
function drawCentered(y: number, s: string, scale: number, spacing: number, c: number[]): void {
  drawText(Math.round((W - textWidth(s, scale, spacing)) / 2), y, s, scale, spacing, c);
}
function wrap(s: string, scale: number, spacing: number, maxW: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const wd of words) {
    const t = line === "" ? wd : line + " " + wd;
    if (textWidth(t, scale, spacing) <= maxW || line === "") line = t;
    else { lines.push(line); line = wd; }
  }
  if (line !== "") lines.push(line);
  return lines;
}
function paragraph(x: number, y: number, s: string, scale: number, spacing: number, lineH: number, maxW: number, c: number[]): number {
  for (const ln of wrap(s, scale, spacing, maxW)) { drawText(x, y, ln, scale, spacing, c); y += lineH; }
  return y;
}

// ---- The six verified stories of 29 November 2026 ----
type Story = { kicker: string; headline: string; standfirst: string };
const LEAD: Story = {
  kicker: "SPAIN",
  headline: "Spain Votes, Far Right in Sight of Power",
  standfirst: "Spaniards vote on Sunday in a snap election called by Prime Minister Pedro Sanchez after parliament rejected his housing decrees. A party needs 176 of 350 seats for a majority.",
};
const STORIES: Story[] = [
  {
    kicker: "MIDDLE EAST",
    headline: "Netanyahu Offers Rival First Turn as PM",
    standfirst: "Netanyahu said on Saturday he would let Gadi Eisenkot lead a unity government first in a rotation deal. Neither bloc won the 61 seats needed.",
  },
  {
    kicker: "MYANMAR",
    headline: "School Airstrike Kills at Least 30 People",
    standfirst: "Opposition officials said a military strike on Thursday hit a school and monastery in Sinbaungwe, Magway. Over 20 civilians, including children, died.",
  },
  {
    kicker: "BRITAIN",
    headline: "DWP Cyber Attack Takes Services Offline",
    standfirst: "The DWP confirmed a deliberate cyber attack detected on Thursday night. Pension, Universal Credit and PIP portals stayed offline, but payments continued.",
  },
  {
    kicker: "UNITED STATES",
    headline: "Thanksgiving Storms Snarl Travel, Cut Power",
    standfirst: "Storms brought rain, damaging winds and coastal flooding to the East Coast as 81.5 million travelled. Over 800,000 outages were reported nationwide.",
  },
  {
    kicker: "AFGHANISTAN",
    headline: "School Blast Kills 10, Wounds 110 in Kunar",
    standfirst: "An explosion near a school in Asadabad, Kunar, on Saturday killed 10 and wounded 110, most of them children. Officials blamed a nearby mining explosives depot.",
  },
];

// ---- Compose the front page ----
fillRect(0, 0, W, H, PAPER);
const M = 48;
const CW = W - 2 * M;
rule(M, 30, CW, 6, INK);
rule(M, 42, CW, 2, INK);
drawCentered(58, "THE WORLD TODAY", 11, 6, INK);
drawCentered(152, "SUNDAY 29 NOVEMBER 2026  -  WORLD NEWS IN ONE IMAGE", 3, 2, GREY);
rule(M, 182, CW, 2, INK);
rule(M, 190, CW, 6, INK);

// Lead story
let y = 214;
drawText(M, y, LEAD.kicker, 3, 3, ACCENT); y += 28;
y = paragraph(M, y, LEAD.headline.toUpperCase(), 5, 3, 44, CW, INK);
y += 4;
y = paragraph(M, y, LEAD.standfirst, 2, 1, 20, CW, INK);
y += 12;
rule(M, y, CW, 3, INK); y += 16;

// Two-column grid: 3 rows, 2 columns (5 stories + a sources box)
const COLW = (CW - 24) / 2;
const COLX = [M, M + COLW + 24];
type Cell = { story: Story } | { note: string };
const CELLS: Cell[] = [
  { story: STORIES[0] }, { story: STORIES[1] },
  { story: STORIES[2] }, { story: STORIES[3] },
  { story: STORIES[4] },
  { note: "Compiled from reporting by Reuters, CNN, AP, AFP, USA Today and NPR, 28-29 November 2026. Figures as reported by officials and witnesses." },
];
let rowY = y;
for (let r = 0; r < 3; r++) {
  let maxY = rowY;
  for (let c = 0; c < 2; c++) {
    const cell = CELLS[r * 2 + c];
    const x = COLX[c];
    let cy = rowY;
    if ("story" in cell) {
      drawText(x, cy, cell.story.kicker, 2, 2, ACCENT); cy += 20;
      cy = paragraph(x, cy, cell.story.headline.toUpperCase(), 3, 2, 27, COLW, INK);
      cy += 2;
      cy = paragraph(x, cy, cell.story.standfirst, 2, 1, 19, COLW, INK);
    } else {
      drawText(x, cy, "ABOUT THIS PAGE", 2, 2, ACCENT); cy += 20;
      cy = paragraph(x, cy, cell.note, 2, 1, 19, COLW, GREY);
    }
    if (cy > maxY) maxY = cy;
  }
  rowY = maxY + 12;
  if (r < 2) { rule(M, rowY, CW, 1, GREY); rowY += 14; }
}
rule(M, Math.min(rowY + 2, H - 44), CW, 3, INK);
drawCentered(H - 34, "THE WORLD TODAY  -  SUNDAY 29 NOVEMBER 2026", 2, 2, GREY);

// ---- Write entry.png ----
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), encodePNG());
