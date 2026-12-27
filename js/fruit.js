import * as THREE from 'three';
import { GW, GH, TUNE } from './peel.js';
import { FRUIT_EMOJI } from './lang.js';

export const FRUITS = {
  clementine: { skin: 0xf77f1b, flesh: '#f89a35', line: '#ffe3b5', hex: '#f77f1b', emoji: FRUIT_EMOJI.clementine },
  lemon: { skin: 0xf5cf24, flesh: '#f6e27a', line: '#fffbe2', hex: '#f5cf24', emoji: FRUIT_EMOJI.lemon },
  lime: { skin: 0x5aa02c, flesh: '#b9d978', line: '#f2f9da', hex: '#5aa02c', emoji: FRUIT_EMOJI.lime },
  grapefruit: { skin: 0xf49a5a, flesh: '#e8595a', line: '#ffd9cc', hex: '#f49a5a', emoji: FRUIT_EMOJI.grapefruit },
};
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

function pores() {
  const [c, g] = canvas(1024, 512); g.fillStyle = '#999'; g.fillRect(0, 0, 1024, 512); let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 5200; i++) { const v = Math.acos(1 - 2 * r()) / Math.PI, x = r() * 1024, y = v * 512, q = 1.6 + r() * 2, st = 1 / Math.max(.12, Math.sin(v * Math.PI)); g.fillStyle = `rgba(20,20,20,${.25 + r() * .4})`; g.beginPath(); g.ellipse(x, y, q * st, q, 0, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
function segments(f) {
  const [c, g] = canvas(1024, 512); g.fillStyle = f.flesh; g.fillRect(0, 0, 1024, 512); let s = 9; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  g.strokeStyle = f.line; g.lineCap = 'round';
  for (let i = 0; i < 900; i++) { g.globalAlpha = .1 + r() * .16; g.lineWidth = 1 + r() * 3; const x = r() * 1024, y = 512 * (.15 + r() * .7); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 10, y + 14 + r() * 26); g.stroke(); }
  for (let k = 0; k <= 10; k++) { const x = k * 102.4; g.globalAlpha = .95; g.lineWidth = 9; g.beginPath(); for (let y = 0; y <= 512; y += 16) g.lineTo(x + Math.sin(y * .03 + k) * 3, y); g.stroke(); g.lineWidth = 2; g.globalAlpha = .55; for (let j = 0; j < 9; j++) { const y = 60 + r() * 390; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (r() - .5) * 50, y + 20, x + (r() - .5) * 74, y + 34 + r() * 30); g.stroke(); } }
  g.globalAlpha = .9; g.fillStyle = f.line; g.fillRect(0, 0, 1024, 20); g.fillRect(0, 492, 1024, 20);
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export function makeView(cv) {
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); renderer.shadowMap.enabled = true;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, .1, 60);
  scene.add(new THREE.HemisphereLight(0xfff4ee, 0xf0888f, 1.9));
  const sun = new THREE.DirectionalLight(0xffffff, 2.7); sun.position.set(-3.2, 4.2, 5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -2.4, right: 2.4, top: 2.4, bottom: -3.4, near: 1, far: 14 }); sun.shadow.bias = -.002; sun.shadow.normalBias = .02; scene.add(sun);
  const mask = new THREE.DataTexture(new Uint8Array(GW * GH), GW, GH, THREE.RedFormat); mask.magFilter = mask.minFilter = THREE.LinearFilter; mask.wrapS = THREE.RepeatWrapping;
  // skin and pith are whole spheres that hide themselves wherever the mask says "peeled"
  const holes = (m, cut) => { m.onBeforeCompile = (sh) => { sh.uniforms.gone = { value: mask }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vHole;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvHole = uv;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vHole; uniform sampler2D gone;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\nif (texture2D(gone, vHole).r > ${cut}) discard;`); }; m.customProgramCacheKey = () => 'hole' + cut; return m; };
  const geo = new THREE.SphereGeometry(1, 96, 64), bump = pores();
  const skinMat = holes(new THREE.MeshPhysicalMaterial({ roughness: .42, clearcoat: .35, clearcoatRoughness: .45, bumpMap: bump, bumpScale: 2.2 }), .5);
  const pithMat = holes(new THREE.MeshLambertMaterial({ color: 0xfff0d6 }), .72), meat = new THREE.MeshPhysicalMaterial({ roughness: .55, clearcoat: .25 });
  const fruit = new THREE.Group(), skin = new THREE.Mesh(geo, skinMat), pith = new THREE.Mesh(geo, pithMat), core = new THREE.Mesh(geo, meat);
  pith.scale.setScalar(.982); core.scale.setScalar(.955); core.receiveShadow = skin.receiveShadow = true; skin.castShadow = true;
  const leaf = new THREE.Group(), green = new THREE.MeshLambertMaterial({ color: 0x1d6b43, side: THREE.DoubleSide });
  { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(.3, .3, .85, .06); s.quadraticCurveTo(.4, -.24, 0, 0); const g = new THREE.ShapeGeometry(s, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -.35 * p.getX(i) ** 2 + .25 * Math.abs(p.getY(i))); g.computeVertexNormals(); const m = new THREE.Mesh(g, green); m.rotation.set(-Math.PI / 2, 0, .5); m.position.y = 1.05; const st = new THREE.Mesh(new THREE.CylinderGeometry(.035, .05, .16, 8), green); st.position.y = 1.05; leaf.add(m, st); leaf.traverse(o => { o.castShadow = true; }); }
  fruit.add(core, pith, skin, leaf); scene.add(fruit);
  const ribbon = makeRibbon(bump); scene.add(ribbon.group);
  return { xAxis: new THREE.Vector3(1, 0, 0), renderer, scene, camera, fruit, leaf, ribbon, mask,
    paint(f) { skinMat.color.set(f.skin); meat.map?.dispose(); meat.map = segments(f); meat.needsUpdate = true; ribbon.skin.color.set(f.skin); },
    setMask(m) { mask.image.data.set(m); mask.needsUpdate = true; },
    turn(f) { // put the thumb at the front, "screen right" and "screen up" where they belong
      const m = new THREE.Matrix4().set(f.e1[0], f.e1[1], f.e1[2], 0, f.e2[0], f.e2[1], f.e2[2], 0, f.p[0], f.p[1], f.p[2], 0, 0, 0, 0, 1);
      fruit.quaternion.setFromRotationMatrix(m);
    } };
}

/* The strip in the air: a chain of points with weight, bend and a little curl. */
const GAP = .085, MAX = 330;
function makeRibbon(bump) {
  const pos = new Float32Array(MAX * 6), uv = new Float32Array(MAX * 4), geo = new THREE.BufferGeometry(), idx = [];
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(MAX * 6), 3));
  for (let i = 0; i < MAX - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); geo.setIndex(idx);
  const skin = new THREE.MeshPhysicalMaterial({ roughness: .45, clearcoat: .3, clearcoatRoughness: .5, side: THREE.FrontSide }), pith = new THREE.MeshLambertMaterial({ color: 0xfff0d6, side: THREE.BackSide });
  const group = new THREE.Group(); for (const m of [skin, pith]) { const o = new THREE.Mesh(geo, m); o.frustumCulled = false; o.castShadow = true; o.receiveShadow = m === skin; group.add(o); }
  let N = [], loose = false, made = 0;
  const v = (x, y, z) => ({ x, y, z });
  return { group, skin,
    reset() { N = []; loose = false; made = 0; geo.setDrawRange(0, 0); },
    cut() { loose = true; },
    step(dt, f) {
      const head = v(0, 0, 1.01), side = v(-Math.sin(f.a), Math.cos(f.a), 0), h = Math.min(dt, .033);
      if (!loose) while (made < Math.floor(f.s / GAP)) { made++; const e = f.strip.at(-1); N.unshift({ x: head.x, y: head.y, z: head.z + .012, ox: head.x, oy: head.y, oz: head.z, l: e[1], r: e[2], w: { ...side } }); if (N.length > MAX - 2) N.pop(); }
      const n = N.length; if (n < 2) { geo.setDrawRange(0, 0); return; }
      const back = v(-Math.cos(f.a), -Math.sin(f.a), 0);
      N.forEach((p, i) => {
        const near = loose ? 0 : Math.max(0, 1 - i / 7), k = .965, nx = p.x + (p.x - p.ox) * k, ny = p.y + (p.y - p.oy) * k, nz = p.z + (p.z - p.oz) * k; p.ox = p.x; p.oy = p.y; p.oz = p.z;
        p.x = nx + back.x * near * 3 * h * h; p.y = ny + (-6.5 * (1 - near * .8) + back.y * near * 3) * h * h; p.z = nz + near * 20 * h * h;
      });
      const pullTo = (a, b, d, stiff, only) => { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, l = Math.hypot(x, y, z) || 1e-5; if (only && l < d) return; const m = (l - d) / l * .5 * stiff; a.x += x * m; a.y += y * m; a.z += z * m; b.x -= x * m; b.y -= y * m; b.z -= z * m; };
      const frac = f.s - made * GAP + .004;
      for (let it = 0; it < 10; it++) {
        if (!loose) { const a = N[0], x = a.x - head.x, y = a.y - head.y, z = a.z - head.z, l = Math.hypot(x, y, z) || 1e-5, m = Math.min(1, frac / l); a.x = head.x + x * m; a.y = head.y + y * m; a.z = head.z + z * m; }
        for (let i = 0; i < n - 1; i++) pullTo(N[i], N[i + 1], GAP, 1);
        for (let i = 0; i < n - 3; i++) pullTo(N[i], N[i + 3], GAP * 2.86, .6);
        for (let i = 0; i < n - 6; i++) pullTo(N[i], N[i + 6], GAP * 5.4, .22);
        for (let i = 12; i < n - 16; i++) pullTo(N[i], N[i + 16], GAP * 11, .06, true); // wants to curl up
        for (const p of N) { const l = Math.hypot(p.x, p.y, p.z); if (l < 1.05 && l > .01) { const m = 1.05 / l; p.x *= m; p.y *= m; p.z *= m; } }
      }
      for (let i = 0; i < n; i++) {
        const p = N[i], a = N[Math.max(0, i - 1)], b = N[Math.min(n - 1, i + 1)]; let tx = b.x - a.x, ty = b.y - a.y, tz = b.z - a.z; const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
        const u = p.w, q = i ? N[i - 1].w : side; for (const c of ['x', 'y', 'z']) u[c] += (q[c] - u[c]) * .18;
        const d = u.x * tx + u.y * ty + u.z * tz; u.x -= tx * d; u.y -= ty * d; u.z -= tz * d; const l = Math.hypot(u.x, u.y, u.z) || 1; u.x /= l; u.y /= l; u.z /= l;
        const tip = Math.min(1, Math.sqrt((n - i) * GAP / .32)), H = TUNE.half * tip * .96, wide = (c) => { let t = 0, m = 0; for (let j = Math.max(0, i - 3); j <= Math.min(n - 1, i + 3); j++) { t += N[j][c]; m++; } return Math.max(.12, t / m) * H; }, L = wide('l'), R = wide('r'), k = (i + 1) * 6;
        pos[k] = p.x + u.x * L; pos[k + 1] = p.y + u.y * L; pos[k + 2] = p.z + u.z * L; pos[k + 3] = p.x - u.x * R; pos[k + 4] = p.y - u.y * R; pos[k + 5] = p.z - u.z * R;
      }
      { const p = N[0], L = TUNE.half * (loose ? p.l : f.l) * .96, R = TUNE.half * (loose ? p.r : f.r) * .96, c = loose ? p : head, s = loose ? p.w : side; pos.set([c.x + s.x * L, c.y + s.y * L, c.z + s.z * L - (loose ? 0 : .035), c.x - s.x * R, c.y - s.y * R, c.z - s.z * R - (loose ? 0 : .035)], 0); }
      geo.setDrawRange(0, n * 6); geo.attributes.position.needsUpdate = true;
      for (let i = (n + 1) * 6; i < Math.min(MAX * 6, (n + 3) * 6); i++) pos[i] = pos[i - 6];
      geo.computeVertexNormals();
    },
    get low() { return N.length ? Math.max(...N.map(p => p.y)) : -9; },
  };
}
