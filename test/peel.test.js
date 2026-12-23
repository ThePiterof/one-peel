import test from 'node:test';
import assert from 'node:assert/strict';
import { TUNE, newFruit, pull, share, flatten, packStrip, unpackStrip, braille } from '../js/peel.js';
import { postLength } from '../js/share.js';

// Goes round and round from the stem, keeping its strip against the last one.
export function spiral(f, sloppy = 0) {
  let t = 0; const g = 1.0; let phase = 0;
  while (!f.over && t < 90) {
    // steer so that one edge just grazes skin that is already gone
    phase += 1 / 60; const lack = 1 - Math.min(f.l, 1);
    const turn = f.s < .35 ? 0 : (f.l >= 1 ? 2.6 : lack > .15 ? -3.2 : .2) + sloppy * Math.sin(phase * 3);
    pull(f, f.a + turn * .5, g, 1 / 60); t += 1 / 60;
  }
  return t;
}
test('a careful spiral takes nearly all of it off in one piece', () => {
  const f = newFruit(), t = spiral(f);
  assert.ok(share(f) > .8, `only ${(share(f) * 100).toFixed(1)}% in ${t.toFixed(1)}s`);
});
test('turning back into bare fruit snaps the strip', () => {
  const f = newFruit(); for (let i = 0; i < 60; i++) pull(f, 0, 1, 1 / 60);
  for (let i = 0; i < 600 && !f.over; i++) pull(f, f.a + 1, 1, 1 / 60);
  assert.ok(f.over && !f.whole && share(f) < .5);
});
test('peeling in a straight line goes once round and snaps where it began', () => {
  const f = newFruit(); for (let i = 0; i < 1200 && !f.over; i++) pull(f, 0, 1, 1 / 60);
  assert.ok(f.over); assert.ok(f.s > 5.2 && f.s < 6.6, 'went ' + f.s);
  const { C } = flatten(f.strip); assert.ok(C.every(([, y]) => Math.abs(y) < 1e-6), 'a great circle lies flat as a straight strip');
});
test('a circle of latitude lies flat as an arc with the curvature the maths says', () => {
  // at angle c from the stem, turning rate per unit length must be cot(c)
  const c = 1.0, f = newFruit(); let guard = 0;
  while (f.s < c && guard++ < 999) pull(f, 0, 1, 1 / 60);
  f.a += Math.PI / 2; const at = f.p[1], pts = []; f.mask.fill(0);
  for (let i = 0; i < 90 && !f.over; i++) { pull(f, f.a, 1, 1 / 60); f.a += TUNE.speed / 60 / Math.tan(Math.acos(at)); pts.push(f.p[1]); }
  assert.ok(pts.every(y => Math.abs(y - at) < .04), 'drifted off its latitude');
});
test('the shape survives the trip through a link', () => {
  const f = newFruit(); spiral(f, .5); const s = packStrip(f.strip), back = unpackStrip(s);
  assert.ok(s.length < 700, 'link is ' + s.length); assert.ok(Math.abs(back.length - f.strip.length) <= 6);
  const a = flatten(f.strip).C, b = flatten(back).C, k = Math.min(a.length, b.length) - 1;
  assert.ok(Math.hypot(a[k][0] - b[k][0], a[k][1] - b[k][1]) < .5, 'end moved');
});
test('junk in a link is refused', () => { for (const s of ['', null, '<b>', 'abc', '%%%%%%%%%', 'x'.repeat(9000)]) assert.equal(unpackStrip(s), null); });
test('the drawing fits in one post', () => {
  const f = newFruit(); spiral(f); const art = braille(f.strip);
  assert.ok(postLength(`🍊 100% in one piece. What does my peel look like?\n\n${art}\n`) + 24 <= 280);
  assert.ok(art.split('\n').length >= 4);
});
