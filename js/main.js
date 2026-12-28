import { TUNE, newFruit, pull, share, flatten, fit, packStrip, unpackStrip, braille } from './peel.js';
import { FRUITS, makeView } from './fruit.js';
import { base, linkTo, readLink, postUrl, copyText, canDownload, canSharePicture, sharePicture } from './share.js';
import { TEXT, pick } from './lang.js';

const $ = (id) => document.getElementById(id);
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('onepeel.' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('onepeel.' + k, JSON.stringify(v)); } catch {} } };
const V = makeView($('view')), X = V.xAxis;
let f, kind = store.get('fruit', 'clementine'), state = 'fresh', ended = 0, drag = null, idle = 0, shown = null, guest = null, keys = new Set();
if (!FRUITS[kind]) kind = 'clementine';

/* ---- words ---- */
const touch = matchMedia('(pointer: coarse)').matches;
let lang = pick({ query: new URLSearchParams(location.search).get('lang'), saved: store.get('lang', null), langs: navigator.languages }), T = TEXT[lang];
function speak() {
  T = TEXT[lang]; document.documentElement.lang = lang;
  for (const e of document.querySelectorAll('[data-t]')) e.textContent = T[e.dataset.t];
  for (const e of document.querySelectorAll('[data-l]')) e.setAttribute('aria-label', T[e.dataset.l]);
  $('storyimg').alt = T.storyLabel; $('looks').placeholder = T.looksHint; $('hint').textContent = touch ? T.hintTouch : T.hintKeys;
  $('lang').textContent = T.other; $('lang').setAttribute('aria-label', T.otherLabel); $('lang').lang = lang === 'it' ? 'en' : 'it';
  for (const b of $('fruits').children) b.setAttribute('aria-label', T[b.dataset.k]);
}
$('lang').onclick = () => { lang = lang === 'it' ? 'en' : 'it'; store.set('lang', lang); speak(); };

/* ---- sound: skin tearing is a crackle of tiny clicks ---- */
let ac, noise, sound = store.get('sound', true), crackle = 0;
function wake() { try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); if (!noise) { noise = ac.createBuffer(1, ac.sampleRate * .06, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / d.length * 7); } } catch {} }
function click(freq, vol, rate = 1) { if (!ac || !noise || !sound) return; const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.playbackRate.value = rate; b.type = 'bandpass'; b.frequency.value = freq; b.Q.value = 1.2; g.gain.value = vol; s.connect(b).connect(g).connect(ac.destination); s.start(); }
const setSound = () => $('sound').setAttribute('aria-pressed', sound); setSound(); $('sound').onclick = () => { sound = !sound; store.set('sound', sound); setSound(); wake(); };

/* ---- drawing a peel flat ---- */
function drawFlat(cv, strip, color, { pad = 30, shadow = true, bg } = {}) {
  const g = cv.getContext('2d'), F = flatten(strip), t = fit(F, cv.width, cv.height, pad), n = F.L.length; g.clearRect(0, 0, cv.width, cv.height); if (bg) { g.fillStyle = bg; g.fillRect(0, 0, cv.width, cv.height); }
  if (n < 3) return; const P = ([x, y]) => [t.x + x * t.s, t.y - y * t.s], step = 4;
  g.lineJoin = 'round';
  for (let i = 0; i < n - 1; i += step) { // piece by piece, so later turns lie on top of earlier ones
    const j = Math.min(n - 1, i + step), q = [];
    for (let k = i; k <= j; k++) q.push(P(F.L[k])); for (let k = j; k >= i; k--) q.push(P(F.R[k]));
    if (shadow) { g.save(); g.globalAlpha = .1; g.fillStyle = '#5a1020'; g.beginPath(); q.forEach(([x, y], k) => g[k ? 'lineTo' : 'moveTo'](x + t.s * .06, y + t.s * .09)); g.fill(); g.restore(); }
    g.fillStyle = g.strokeStyle = color; g.lineWidth = 1.5; g.beginPath(); q.forEach(([x, y], k) => g[k ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = '#fff3dc'; g.lineWidth = Math.max(1.5, t.s * .03); for (const E of [F.L, F.R]) { g.beginPath(); for (let k = i; k <= j; k++) g[k === i ? 'moveTo' : 'lineTo'](...P(E[k])); g.stroke(); }
  }
  let s = 3; const r = () => (s = s * 16807 % 2147483647) / 2147483647; g.fillStyle = '#0000001c';
  for (let i = 4; i < n; i += 2) { const u = .12 + r() * .76, [x, y] = P([F.L[i][0] + (F.R[i][0] - F.L[i][0]) * u, F.L[i][1] + (F.R[i][1] - F.L[i][1]) * u]); g.beginPath(); g.arc(x, y, t.s * (.008 + r() * .012), 0, 7); g.fill(); }
}

/* ---- flow ---- */
function fresh() {
  f = newFruit(); state = 'fresh'; drag = null; guest = null; idle = 0; V.ribbon.reset(); V.leaf.visible = true; V.setMask(f.mask); V.paint(FRUITS[kind]); V.fruit.position.y = 0;
  $('top').className = ''; $('hud').hidden = $('mini').hidden = $('done').hidden = $('result').hidden = true; $('fruits').hidden = false;
}
$('fruits').innerHTML = Object.entries(FRUITS).map(([k, v]) => `<button data-k="${k}" aria-pressed="${k === kind}"><i style="--c:${v.hex}"></i></button>`).join(''); speak();
$('fruits').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; kind = b.dataset.k; store.set('fruit', kind); for (const x of $('fruits').children) x.setAttribute('aria-pressed', x === b); fresh(); };

function start() { state = 'peel'; V.leaf.visible = false; $('top').className = 'off'; $('fruits').hidden = true; $('hud').hidden = $('mini').hidden = false; wake(); }
function end() {
  state = 'ending'; ended = 0; drag = null; $('done').hidden = true; V.ribbon.cut(); click(f.whole ? 900 : 300, 1.2, .5);
  if (navigator.vibrate) navigator.vibrate(f.whole ? [30, 40, 30] : 60);
}
const pct = (x) => Math.min(100, Math.floor(x * 100 + 1e-6));
function reveal() {
  state = 'result'; const p = pct(share(f)), best = store.get('best', 0); store.set('best', Math.max(best, p));
  shown = { strip: f.strip, k: kind, p };
  $('line').textContent = f.whole ? T.whole : p > best && best ? T.best(p) : T.snapped(p);
  $('looks').value = ''; panel(false); lay();
}
function panel(theirs) { $('result').hidden = false; $('hud').hidden = $('mini').hidden = $('done').hidden = $('fruits').hidden = true; $('top').className = 'off'; $('name').hidden = $('mine').hidden = $('mine2').hidden = $('follow').hidden = theirs; $('theirs').hidden = !theirs; $('said').hidden = true; $('reveal').hidden = false; $('theirs').classList.remove('one'); }
function lay() { // unroll it onto the table
  const t0 = performance.now(), S = shown; const go = (now) => { if (S !== shown) return; const u = Math.min(1, (now - t0) / 900), e = 1 - (1 - u) ** 3; drawFlat($('flat'), S.strip.slice(0, Math.max(4, Math.ceil(S.strip.length * e))), FRUITS[S.k].hex, { pad: 40 }); if (u < 1) requestAnimationFrame(go); }; requestAnimationFrame(go); update();
}
const clean = (s) => String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 40);
const link = () => linkTo({ k: shown.k, p: shown.p, n: clean($('looks').value), s: packStrip(shown.strip) });
function text() { const n = clean($('looks').value); return `${FRUITS[shown.k].emoji} ${T.post(shown.p, n)}\n\n${braille(shown.strip, 11, n.length > 14 ? 5 : 6)}\n`; }
function update() { $('post').href = postUrl(text(), link()); }
$('looks').oninput = update; $('name').onsubmit = (e) => { e.preventDefault(); $('looks').blur(); };
$('again').onclick = $('own').onclick = () => { history.replaceState(null, '', location.pathname + location.search); shown = null; fresh(); };
$('copy').onclick = () => copyText(link(), $('copy'), [T.copied, T.copyFailed]);

/* ---- Instagram: a tall picture, with the middle left clear of Instagram's own bars ---- */
function storyPicture() {
  const c = document.createElement('canvas'), g = c.getContext('2d'), W = c.width = 1080, H = c.height = 1920; g.fillStyle = '#ffb9bd'; g.fillRect(0, 0, W, H);
  const words = T.ask(clean($('looks').value)).split(' '); let size = 124, lines;
  for (; ; size -= 6) { // the biggest type that fits in three lines
    g.font = `${size}px Shrikhand, Georgia, serif`; lines = ['']; for (const w of words) { const t = `${lines.at(-1)} ${w}`.trim(); if (g.measureText(t).width <= 920) lines[lines.length - 1] = t; else lines.push(w); }
    if (size < 40 || (lines.length <= 3 && lines.every(l => g.measureText(l).width <= 920))) break;
  }
  g.fillStyle = '#144a31'; g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach((l, i) => g.fillText(l, W / 2, 460 + (i - (lines.length - 1) / 2) * size * 1.06));
  const p = document.createElement('canvas'); p.width = 960; p.height = 700; drawFlat(p, shown.strip, FRUITS[shown.k].hex, { pad: 30 }); g.drawImage(p, 60, 650);
  g.font = '700 62px "Hanken Grotesk", sans-serif'; g.fillText(T.score(shown.p), W / 2, 1420); // the gap below is for the Link sticker
  g.font = '700 50px "Hanken Grotesk", sans-serif'; g.fillText(base().replace(/^https?:\/\/|\/$/g, ''), W / 2, 1640);
  return c;
}
let toastOff; const toast = (t) => { $('toast').textContent = t; $('toast').hidden = false; clearTimeout(toastOff); toastOff = setTimeout(() => { $('toast').hidden = true; }, 7000); };
$('insta').onclick = async () => { // no waiting before share(): phones only allow it straight after a tap
  const src = storyPicture().toDataURL('image/png'), file = new File([Uint8Array.from(atob(src.split(',')[1]), (x) => x.charCodeAt(0))], 'one-peel.png', { type: 'image/png' });
  const copied = copyText(link());
  if (canSharePicture(file) && await sharePicture(file)) { if (await copied) toast(T.linkCopied); return; }
  $('storyimg').src = $('storysave').href = src; $('storysay').textContent = touch ? T.storyTouch : T.storyDesk; $('storysave').hidden = !canDownload; $('story').showModal();
};
$('storyclose').onclick = () => $('story').close(); $('story').onclick = (e) => { if (e.target === $('story')) $('story').close(); };
$('done').onclick = () => { if (state === 'peel') { f.over = true; end(); } };
$('reveal').onclick = () => { $('said').textContent = guest.n ? T.theySay(guest.n) : T.noIdea; $('said').hidden = false; $('reveal').hidden = true; $('theirs').classList.add('one'); };
function card() { const c = document.createElement('canvas'); c.width = 1200; c.height = 675; const t = document.createElement('canvas'); t.width = 1200; t.height = 540; drawFlat(t, shown.strip, FRUITS[shown.k].hex, { pad: 40 }); const g = c.getContext('2d'); g.fillStyle = '#ffb9bd'; g.fillRect(0, 0, 1200, 675); g.drawImage(t, 0, 0); g.fillStyle = '#144a31'; g.font = '50px Shrikhand, Georgia, serif'; g.fillText(clean($('looks').value) || T.looks, 48, 630); g.textAlign = 'right'; g.fillText(shown.p + '%', 1152, 630); return c; }
$('save').hidden = !canDownload;
$('save').onclick = () => card().toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'one-peel.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); });

/* ---- hands ---- */
const cv = $('view'); let cx = 0, cy = 0, unitPx = 100;
cv.addEventListener('pointerdown', (e) => { if (state !== 'fresh' && state !== 'peel') return; cv.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }; wake(); });
cv.addEventListener('pointermove', (e) => { if (drag) { drag.x = e.clientX; drag.y = e.clientY; } });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { drag = null; });
const ARROWS = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT' || !ARROWS[e.key] || (state !== 'fresh' && state !== 'peel')) return; keys.add(e.key); e.preventDefault(); wake(); });
addEventListener('keyup', (e) => keys.delete(e.key)); addEventListener('blur', () => keys.clear());
function hand() {
  if (window.__auto) return window.__auto(f);
  let x = 0, y = 0; if (keys.size) for (const k of keys) { x += ARROWS[k][0]; y += ARROWS[k][1]; } else if (drag) { x = (drag.x - cx) / (unitPx * .75); y = -(drag.y - cy) / (unitPx * .75); }
  const l = Math.hypot(x, y); return l < .16 ? null : [Math.atan2(y, x), Math.min(1, (l - .1) / .8)];
}

/* ---- frame ---- */
function size() { V.renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); V.renderer.setSize(innerWidth, innerHeight, false); const a = innerWidth / innerHeight; V.camera.aspect = a; const z = a < .75 ? 4.6 / Math.max(.46, a) * .98 : 6.3; V.camera.position.set(0, .15, z); V.camera.lookAt(0, -.12, 0); V.camera.updateProjectionMatrix(); unitPx = innerHeight / (2 * Math.tan(16 * Math.PI / 180) * z); cx = innerWidth / 2; cy = innerHeight / 2 - .12 * unitPx; }
addEventListener('resize', size); size();
let last = performance.now(), lastMini = 0;
function tick(dt) {
  if (state === 'fresh' || state === 'peel') {
    const h = hand();
    if (h) { if (state === 'fresh') { f.a = h[0]; start(); } const s0 = f.s; pull(f, h[0], h[1], dt); crackle += (f.s - s0) * 26; while (crackle > 1) { crackle -= .6 + Math.random() * .8; click(1400 + Math.random() * 1900, .1 + Math.random() * .22 + f.strain * .3, .8 + Math.random() * .7); } idle = 0; } else idle += dt;
    if (f.over) end();
  }
  if (state === 'peel') {
    $('pct').textContent = pct(share(f)) + '%'; $('feel').textContent = f.strain > .12 ? T.thin : ''; $('done').hidden = !(idle > 1.2 && share(f) > .15);
    if (performance.now() - lastMini > 90) { lastMini = performance.now(); drawFlat($('mini'), f.strip, FRUITS[kind].hex, { pad: 12, shadow: false }); }
  }
  if (f.dirty) { V.setMask(f.mask); f.dirty = false; }
  if (state === 'fresh') { V.turn(f); const t = performance.now() / 1000; V.fruit.rotateY(Math.sin(t * .7) * .2); V.fruit.rotateOnWorldAxis(X, -.95); V.fruit.position.y = -.28; }
  else { V.turn(f); V.fruit.position.y += (0 - V.fruit.position.y) * Math.min(1, dt * 8); const j = f.strain * .012; V.fruit.position.x = (Math.random() - .5) * j; }
  V.ribbon.step(dt, f);
  if (state === 'ending') { ended += dt; if (ended > 1.15) reveal(); }
}
function frame(now) { requestAnimationFrame(frame); const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now; if (state !== 'result' && state !== 'guest') { tick(dt); V.renderer.render(V.scene, V.camera); } }

function open() {
  const q = readLink(), strip = unpackStrip(q.s); fresh();
  if (strip && strip.length > 20) { const k = FRUITS[q.k] ? q.k : 'clementine', p = Math.max(1, Math.min(100, Math.round(Number(q.p)) || 1)); guest = { n: clean(q.n) }; shown = { strip, k, p }; state = 'guest'; $('line').textContent = T.guest; panel(true); lay(); }
}
addEventListener('hashchange', open); open(); requestAnimationFrame(frame);
window.__game = { get state() { return state; }, get f() { return f; }, text, link, card, storyPicture, tick };
