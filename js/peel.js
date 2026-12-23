// Peeling a round fruit in one strip. No drawing here, so it runs in Node too.
//
// The fruit rolls under your thumb without slipping, so the direction you steer
// on screen is also the direction the peel runs once it is laid out flat. The
// flat shape is therefore the path (cos a, sin a) added up along the strip.
export const TUNE = {
  half: .33,        // half the strip's width, in fruit radii
  speed: 1.25,      // radii a second at full pull
  turn: 5.2,        // radians a second
  step: .02,        // distance between cuts
  thin: .34,        // below this share of full width the strip is about to go
  snap: .32,        // seconds it holds out like that
  clean: .965,      // peeled this much: the last scraps come off on their own
};
export const GW = 512, GH = 256;
const TAU = Math.PI * 2;

const add = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };

// Grid cell <-> direction, matching the texture layout of a three.js sphere.
const DIRS = new Float32Array(GW * GH * 3), AREA = new Float32Array(GH); let TOTAL = 0;
for (let j = 0; j < GH; j++) {
  const v = (1 - (j + .5) / GH) * Math.PI, s = Math.sin(v), y = Math.cos(v); AREA[j] = s; TOTAL += s * GW;
  for (let i = 0; i < GW; i++) { const u = (i + .5) / GW * TAU, k = (j * GW + i) * 3; DIRS[k] = -Math.cos(u) * s; DIRS[k + 1] = y; DIRS[k + 2] = Math.sin(u) * s; }
}
function cell([x, y, z]) {
  const v = Math.acos(Math.max(-1, Math.min(1, y))) / Math.PI; let u = Math.atan2(z, -x) / TAU; if (u < 0) u += 1;
  return Math.min(GH - 1, Math.floor((1 - v) * GH)) * GW + Math.min(GW - 1, Math.floor(u * GW));
}

export function newFruit() {
  // e1 and e2 are "screen right" and "screen up" carried along with the thumb
  const f = { mask: new Uint8Array(GW * GH), area: 0, p: [0, 1, 0], e1: [1, 0, 0], e2: [0, 0, -1], a: 0, s: 0, strain: 0, width: 1, l: 1, r: 1, over: false, whole: false, strip: [], carry: 0, dirty: true };
  stamp(f, null, TUNE.half * .8);
  return f;
}
const heading = (f) => add([f.e1[0] * Math.cos(f.a), f.e1[1] * Math.cos(f.a), f.e1[2] * Math.cos(f.a)], f.e2, Math.sin(f.a));

function stamp(f, h, R) { // take the skin off behind the cutting edge
  const { p, mask } = f, c = Math.cos(R), lat = Math.acos(Math.max(-1, Math.min(1, p[1])));
  const j0 = Math.max(0, Math.floor((1 - (lat + R) / Math.PI) * GH) - 1), j1 = Math.min(GH - 1, Math.ceil((1 - (lat - R) / Math.PI) * GH) + 1);
  const mid = Math.atan2(p[2], -p[0]) / TAU * GW;
  for (let j = j0; j <= j1; j++) {
    const s = AREA[j], sp = Math.sin(lat), need = (c - Math.cos(lat) * DIRS[j * GW * 3 + 1]) / Math.max(1e-6, s * sp);
    if (need > 1) continue;
    const span = need <= -1 ? GW / 2 : Math.min(GW / 2, Math.ceil(Math.acos(need) / TAU * GW) + 1);
    for (let q = -Math.floor(span); q < span; q++) {
      const i = ((Math.round(mid) + q) % GW + GW) % GW, m = j * GW + i; if (mask[m]) continue;
      const k = m * 3, d = DIRS[k] * p[0] + DIRS[k + 1] * p[1] + DIRS[k + 2] * p[2]; if (d < c) continue;
      if (h && DIRS[k] * h[0] + DIRS[k + 1] * h[1] + DIRS[k + 2] * h[2] > .006) continue;
      mask[m] = 255; f.area += s;
    }
  }
  f.dirty = true;
}
export const share = (f) => f.area / TOTAL;

// How much skin is there to take on each side of the thumb, 0 to 1.
function feel(f, h) {
  const side = cross(f.p, h), q = unit(add(f.p, h, .045)), out = [0, 0], N = 10;
  for (const s of [0, 1]) for (let k = 0; k <= N; k++) {
    if (f.mask[cell(unit(add(q, side, (s ? -1 : 1) * k / N * TUNE.half)))]) break;
    out[s] = k / N;
  }
  return out;
}

// want: angle on screen, pull: 0 to 1
export function pull(f, want, strength, dt) {
  if (f.over || strength <= 0) return f;
  let d = want - f.a; d = Math.atan2(Math.sin(d), Math.cos(d));
  const m = TUNE.turn * dt; f.a += Math.max(-m, Math.min(m, d));
  f.carry += TUNE.speed * strength * dt;
  while (f.carry >= TUNE.step && !f.over) {
    f.carry -= TUNE.step; f.s += TUNE.step;
    let h = heading(f);
    const p = unit(add(f.p, h, Math.tan(TUNE.step))), ax = unit(cross(f.p, h)), c = Math.cos(TUNE.step), sn = Math.sin(TUNE.step);
    const roll = (v) => { const k = dot(ax, v) * (1 - c), x = cross(ax, v); return [v[0] * c + x[0] * sn + ax[0] * k, v[1] * c + x[1] * sn + ax[1] * k, v[2] * c + x[2] * sn + ax[2] * k]; };
    f.p = p; f.e1 = unit(roll(f.e1)); f.e2 = unit(cross(p, f.e1)); if (dot(f.e2, roll(cross(f.p, f.e1))) < 0) f.e2 = f.e2.map(v => -v);
    h = heading(f);
    const [l, r] = feel(f, h); f.l = l; f.r = r; f.width = (l + r) / 2;
    stamp(f, h, TUNE.half);
    f.strip.push([f.a, l, r]);
    f.strain = f.s > .5 && f.width < TUNE.thin ? f.strain + TUNE.step / TUNE.speed / TUNE.snap : Math.max(0, f.strain - .06);
    if (share(f) >= TUNE.clean) { f.over = f.whole = true; f.mask.fill(255); f.area = TOTAL; f.dirty = true; }
    else if (f.strain >= 1 || (f.s > .5 && f.width === 0)) f.over = true;
  }
  return f;
}

// The strip laid flat: a centre line with the two edges either side of it.
export function flatten(strip, ds = TUNE.step) {
  let x = 0, y = 0; const L = [], R = [], C = [];
  const n = strip.length;
  strip.forEach(([a, l, r], i) => {
    const tip = Math.min(1, Math.sqrt((i + 1) * ds / .3)) * Math.min(1, .25 + Math.sqrt((n - i) * ds / .3)); // round the two ends off
    const nx = -Math.sin(a), ny = Math.cos(a), H = TUNE.half * tip;
    L.push([x + nx * l * H, y + ny * l * H]); R.push([x - nx * r * H, y - ny * r * H]); C.push([x, y]);
    x += Math.cos(a) * ds; y += Math.sin(a) * ds;
  });
  return { L, R, C };
}
export function fit({ L, R }, w, h, pad) { // y points up on the fruit, down on a canvas
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const [x, y] of [...L, ...R]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const s = Math.min((w - pad * 2) / Math.max(.6, x1 - x0), (h - pad * 2) / Math.max(.6, y1 - y0));
  return { s, x: w / 2 - s * (x0 + x1) / 2, y: h / 2 + s * (y0 + y1) / 2 };
}

/* ---- into a link and back: heading and edge widths every 0.12 radii ---- */
const EVERY = 6;
const b64 = (u8) => { let s = ''; for (const b of u8) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
export function packStrip(strip) {
  const out = [];
  for (let i = 0; i < strip.length; i += EVERY) { const [a, l, r] = strip[i]; out.push(Math.round((a / TAU - Math.floor(a / TAU)) * 256) & 255, Math.round(l * 15) << 4 | Math.round(r * 15)); }
  return b64(out);
}
export function unpackStrip(s) {
  if (!/^[\w-]{8,3000}$/.test(s || '')) return null;
  let raw; try { raw = atob(s.replace(/-/g, '+').replace(/_/g, '/')); } catch { return null; }
  const keys = []; let last = 0;
  for (let i = 0; i + 1 < raw.length; i += 2) {
    let a = raw.charCodeAt(i) / 256 * TAU; a = last + Math.atan2(Math.sin(a - last), Math.cos(a - last)); last = a;
    const b = raw.charCodeAt(i + 1); keys.push([a, (b >> 4) / 15, (b & 15) / 15]);
  }
  const out = [];
  keys.forEach((k, i) => { const n = keys[i + 1] || k; for (let j = 0; j < EVERY; j++) out.push(k.map((v, c) => v + (n[c] - v) * j / EVERY)); });
  return out;
}

/* ---- the peel as text: braille dots, small enough for one post ---- */
export function braille(strip, cols = 11, rows = 7) {
  const F = flatten(strip), W = cols * 2, H = rows * 4, t = fit(F, W, H, .6), on = new Uint8Array(W * H);
  for (let i = 0; i < F.L.length; i++) for (let k = 0; k <= 10; k++) {
    const u = k / 10, x = F.L[i][0] + (F.R[i][0] - F.L[i][0]) * u, y = F.L[i][1] + (F.R[i][1] - F.L[i][1]) * u;
    const px = Math.floor(t.x + x * t.s), py = Math.floor(t.y - y * t.s); if (px >= 0 && py >= 0 && px < W && py < H) on[py * W + px]++;
  }
  const bits = [[0, 3], [1, 4], [2, 5], [6, 7]], lines = [];
  const need = Math.max(3, F.L.length * 11 / (W * H) * .35);
  for (let r = 0; r < rows; r++) { let s = ''; for (let c = 0; c < cols; c++) { let v = 0; for (let y = 0; y < 4; y++) for (let x = 0; x < 2; x++) if (on[(r * 4 + y) * W + c * 2 + x] >= need) v |= 1 << bits[y][x]; s += String.fromCharCode(0x2800 + v); } lines.push(s); }
  while (lines.length > 1 && /^\u2800*$/.test(lines[0])) lines.shift();
  while (lines.length > 1 && /^\u2800*$/.test(lines.at(-1))) lines.pop();
  return lines.join('\n');
}
