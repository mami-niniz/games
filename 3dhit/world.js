// 21개 스테이지의 3D 배경. build(이름, 그룹) → { solids, loose, bounds, anim, refs }
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const COLORS = [0xd8453c, 0xf0b229, 0x2f7fd0, 0x59a844, 0xe9e4d8, 0x8b56c2, 0xef7d32, 0x22a6a0];
const rnd = n => Math.floor(Math.random() * n);
const MATS = new Map();
export const std = (color, roughness = .7, metalness = 0) => {
  const k = `${color},${roughness},${metalness}`;
  if (!MATS.has(k)) MATS.set(k, new THREE.MeshStandardMaterial({ color, roughness, metalness }));
  return MATS.get(k);
};
const basic = color => { const k = 'b' + color; if (!MATS.has(k)) MATS.set(k, new THREE.MeshBasicMaterial({ color })); return MATS.get(k); };

const TEX = new Map();
export function canvasTex(key, w, h, draw, rx = 1, ry = 1) {
  if (!TEX.has(key)) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
    TEX.set(key, t);
  }
  return TEX.get(key);
}
export const signTex = (text, fg = '#fff', bg = '#2f9e6b', w = 640, h = 110) => canvasTex(`s${text}${fg}${bg}${w}`, w, h, g => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  let size = h * .55;
  g.font = `900 ${size}px "Malgun Gothic",sans-serif`;
  const tw = g.measureText(text).width; if (tw > w - 24) size *= (w - 24) / tw;
  g.font = `900 ${size}px "Malgun Gothic",sans-serif`; g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 3);
});
const floorTex = (kind, base, line) => canvasTex(`f${kind}${base}`, 256, 256, g => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2800; i++) { g.fillStyle = `rgba(${rnd(255)},${rnd(255)},${rnd(255)},.07)`; g.fillRect(Math.random() * 256, Math.random() * 256, 3, 3); }
  g.strokeStyle = line; g.lineWidth = 4;
  if (kind === 'tile') g.strokeRect(0, 0, 256, 256);
  if (kind === 'wood') for (let y = 0; y < 256; y += 42) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.moveTo(rnd(256), y); g.lineTo(rnd(256), y + 42); g.stroke(); }
  if (kind === 'brick') for (let y = 0; y < 256; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); for (let x = (y / 32 % 2) * 32; x < 256; x += 64) { g.moveTo(x, y); g.lineTo(x, y + 32); } g.stroke(); }
}, 14, 14);

function kit(group) {
  const W = { group, lights: [], solids: [], loose: [], anim: [], refs: {}, bounds: [-4.8, 4.8, -4.8, 4.8], sky: 0x222228, outdoor: false, night: false, dim: 1 };
  const add = o => { group.add(o); return o; };
  W.light = (color, intensity, dist, decay, x, y, z) => { const l = { color, intensity, dist, decay, x, y, z }; W.lights.push(l); return l; };
  W.block = (x, z, rx, rz, h = 1.5) => W.solids.push(new THREE.Box3(V(x - rx, 0, z - rz), V(x + rx, h, z + rz)));
  W.add = add;
  W.box = (w, h, d, m, x, y, z, solid = false, cast = true) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof m === 'number' ? std(m) : m);
    o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; add(o);
    if (solid) W.solids.push(new THREE.Box3().setFromObject(o));
    return o;
  };
  W.cyl = (r0, r1, h, m, x, y, z, seg = 16) => {
    const o = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), typeof m === 'number' ? std(m) : m);
    o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return add(o);
  };
  W.ball = (r, m, x, y, z) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), typeof m === 'number' ? std(m) : m); o.position.set(x, y, z); o.castShadow = true; return add(o); };
  W.sign = (text, x, y, z, w = 2.6, h = .46, ry = 0, fg, bg) => {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: signTex(text, fg, bg, Math.round(w * 220), Math.round(h * 220)), toneMapped: false }));
    o.position.set(x, y, z); o.rotation.y = ry; return add(o);
  };
  W.floor = (kind, base, line, rough = .5, size = 14) => {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(size, size * 2), new THREE.MeshStandardMaterial({ map: floorTex(kind, base, line), roughness: rough, metalness: rough < .3 ? .08 : 0 }));
    f.rotation.x = -Math.PI / 2; f.receiveShadow = true; return add(f);
  };
  // 실내: 벽 + 천장 + 형광등
  W.room = ({ wall = 0xd8d5cc, ceil = 0x8d8f93, x = 5, z = 5, h = 3, lights = true }) => {
    W.bounds = [-x + .15, x - .15, -z + .15, z - .15];
    W.box(x * 2, h, .1, wall, 0, h / 2, -z - .05, false, false); W.box(x * 2, h, .1, wall, 0, h / 2, z + .05, false, false);
    W.box(.1, h, z * 2, wall, -x - .05, h / 2, 0, false, false); W.box(.1, h, z * 2, wall, x + .05, h / 2, 0, false, false);
    W.box(x * 2, .06, z * 2, ceil, 0, h + .03, 0, false, false);
    if (lights) for (const lx of [-x * .5, 0, x * .5]) for (const lz of [-2.8, .2, 3]) W.box(.2, .04, 1.2, basic(0xffffff), lx, h - .03, lz, false, false);
    for (const [lx, lz] of [[-x * .4, -2], [x * .45, -1], [0, 2.5]]) { W.light(0xfff3df, 4, 8, 1.6, lx, h - .3, lz); }
  };
  // 실외: 하늘 + 건물
  W.street = ({ sky = 0x9fd0f2, night = false, side = true, back = true, depth = -7, x = 6 }) => {
    W.outdoor = true; W.night = night; W.sky = sky; W.bounds = [-4.8, 4.8, -4.8, 4.8];
    const cols = night ? [0x23274a, 0x2e2b55, 0x1c1f3c] : [0xc9b8a8, 0xa9bccb, 0xd8c7a5, 0xb8a9c4];
    const building = (bx, bz, w, d, h, face) => {
      W.box(w, h, d, cols[rnd(cols.length)], bx, h / 2, bz, false, false);
      for (let r = 0; r < Math.floor(h / .8); r++) for (let k = -1; k <= 1; k++) {
        const m = night ? basic(Math.random() < .55 ? 0xffd966 : 0x2c3158) : std(0x8fb8d8, .15, .5);
        if (face === 'z') W.box(.42, .42, .04, m, bx + k * w * .28, .9 + r * .8, bz + d / 2, false, false);
        else W.box(.04, .42, .42, m, bx - Math.sign(bx) * w / 2, .9 + r * .8, bz + k * d * .28, false, false);
      }
    };
    if (back) for (let i = -3; i <= 3; i++) building(i * 2.7, depth - 1, 2.5, 1.6, 3 + rnd(30) / 10, 'z');
    if (side) for (const sx of [-x, x]) for (let i = 0; i < 5; i++) building(sx + Math.sign(sx) * .6, depth + 1.5 + i * 2.8, 1.4, 2.6, 2.6 + rnd(24) / 10, 'x');
  };
  W.tree = (x, z, s = 1) => { W.block(x, z, .14 * s, .14 * s); W.cyl(.09 * s, .13 * s, 1.4 * s, 0x6e4a30, x, .7 * s, z); for (const [dx, dy, r] of [[0, 1.8, .6], [-.35, 1.55, .4], [.38, 1.6, .42]]) W.ball(r * s, std(0x4f9a4c, .9), x + dx * s, dy * s, z); };
  W.lamp = (x, z, on) => { W.cyl(.04, .05, 2.8, 0x50545c, x, 1.4, z); W.ball(.13, on ? basic(0xfff0b0) : std(0xdddddd), x, 2.85, z); W.block(x, z, .08, .08); if (on) W.light(0xffe2a0, 9, 7, 1.6, x, 2.7, z); };
  // 부딪히면 날아가는 소품
  W.prop = (x, y, z, can, color, s = 1) => {
    const o = new THREE.Mesh(can ? new THREE.CylinderGeometry(.055 * s, .055 * s, .17 * s, 14) : new THREE.BoxGeometry(.15 * s, .17 * s, .1 * s), std(color, .35, can ? .5 : 0));
    o.position.set(x, y, z); o.castShadow = true; add(o);
    W.loose.push({ o, v: V(0, 0, 0), spin: V(0, 0, 0), live: false }); return o;
  };
  W.table = (x, z, w, d, h = .75, color = 0x8a5a36, solid = true) => {
    W.box(w, .07, d, std(color, .4), x, h, z);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) W.box(.07, h, .07, 0x3a3a40, x + sx * (w / 2 - .09), h / 2, z + sz * (d / 2 - .09));
    if (solid) W.solids.push(new THREE.Box3(V(x - w / 2, 0, z - d / 2), V(x + w / 2, h + .04, z + d / 2)));
  };
  W.chair = (x, z, yaw = 0, color = 0x35508f, h = .45, solid = true) => {
    if (solid) W.block(x, z - Math.cos(yaw) * .1, .27, .27, 1.1);
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; add(g);
    const part = (w, hh, d, px, py, pz) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), std(color, .8)); o.position.set(px, py, pz); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    part(.5, .1, .46, 0, h - .05, -.04); g.userData.back = part(.5, .72, .1, 0, h + .34, -.3); part(.08, h - .1, .3, 0, (h - .1) / 2, -.08);
    return g;
  };
  W.shelf = (x, z, len, face) => {
    W.box(.08, 1.7, len, 0x3b3f46, x - face * .28, .85, z);
    const stock = new Map();
    for (let r = 0; r < 4; r++) {
      const y = .12 + r * .42;
      W.box(.6, .04, len, 0xc9ccd1, x, y, z);
      let zz = z - len / 2 + .14, col = COLORS[rnd(8)], k = 0;
      while (zz < z + len / 2 - .12) {
        if (k++ % 3 === 0) col = COLORS[rnd(8)];
        const h = .2 + (r % 2) * .07;
        if (!stock.has(col)) stock.set(col, []);
        for (const dx of [.17, -.03]) stock.get(col).push(new THREE.Matrix4().compose(V(x + face * dx, y + .02 + h / 2, zz), new THREE.Quaternion(), V(.12, h, .13)));
        zz += .165;
      }
    }
    for (const [col, list] of stock) { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), std(col, .45), list.length); list.forEach((m, i) => im.setMatrixAt(i, m)); add(im); }
    W.solids.push(new THREE.Box3(V(x - .34, 0, z - len / 2), V(x + .34, 1.75, z + len / 2)));
  };
  return W;
}

// ───────── 차·버스·강아지 ─────────
export function makeCar(W, x, z, color, { yaw = 0, label = '12가 3456', solid = true, scale = 1 } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; g.scale.setScalar(scale); W.add(g);
  const part = (geo, m, px, py, pz) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  part(new THREE.BoxGeometry(1.7, .5, 3), std(color, .25, .4), 0, .55, 0);
  part(new THREE.BoxGeometry(1.5, .46, 1.6), std(color, .25, .4), 0, 1.02, -.1);
  part(new THREE.BoxGeometry(1.52, .34, 1.4), std(0x1b2730, .05, .8), 0, 1.04, -.1);
  for (const sx of [-.82, .82]) for (const sz of [-1, 1]) { const w = part(new THREE.CylinderGeometry(.32, .32, .24, 20), std(0x151517, .8), sx, .32, sz); w.rotation.z = Math.PI / 2; }
  for (const sx of [-.55, .55]) part(new THREE.BoxGeometry(.3, .12, .04), basic(0xfff3b0), sx, .62, 1.51);
  part(new THREE.PlaneGeometry(.7, .2), new THREE.MeshBasicMaterial({ map: signTex(label, '#111', '#fff', 320, 92) }), 0, .48, 1.515);
  if (solid) for (let k = -3; k <= 3; k++) {
    const cx = x + Math.sin(yaw) * k * .2 * 3 * scale * .67, cz = z + Math.cos(yaw) * k * .2 * 3 * scale * .67;
    W.block(cx, cz, .86 * scale, .3 * scale, 1.3);
    if (yaw) W.block(cx, cz, .6 * scale, .6 * scale, 1.3);
  }
  return g;
}
export function makeBus(W, x, z, color = 0x2e9e5b, label = '143', yaw = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; W.add(g);
  const part = (geo, m, px, py, pz) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); o.castShadow = true; g.add(o); return o; };
  part(new THREE.BoxGeometry(2.2, 2.2, 4.6), std(color, .3, .3), 0, 1.5, 0);
  part(new THREE.BoxGeometry(2.24, .8, 4.2), std(0x1b2730, .05, .8), 0, 1.85, 0);
  part(new THREE.BoxGeometry(2, .9, .05), std(0x1b2730, .05, .8), 0, 1.75, 2.31);
  part(new THREE.PlaneGeometry(.9, .28), new THREE.MeshBasicMaterial({ map: signTex(label, '#ffd23f', '#111', 300, 94) }), 0, 2.4, 2.34);
  for (const sx of [-1.05, 1.05]) for (const sz of [-1.5, 1.5]) { const w = part(new THREE.CylinderGeometry(.42, .42, .28, 20), std(0x151517, .8), sx, .42, sz); w.rotation.z = Math.PI / 2; }
  return g;
}
export function makeDog(W, x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); W.add(g);
  const fur = std(0xd99a52, .9), dark = std(0x8a5a2c, .9), ink = std(0x151515, .3);
  const part = (geo, m, px, py, pz, p = g) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); o.castShadow = true; p.add(o); return o; };
  part(new THREE.CapsuleGeometry(.13, .26, 8, 14), fur, 0, .27, 0).rotation.x = Math.PI / 2;
  for (const sx of [-.08, .08]) for (const sz of [-.14, .14]) part(new THREE.CylinderGeometry(.032, .028, .2, 8), fur, sx, .1, sz);
  part(new THREE.SphereGeometry(.13, 18, 14), fur, 0, .46, .25);
  part(new THREE.SphereGeometry(.07, 14, 10), std(0xf6dcb8, .9), 0, .42, .36);
  part(new THREE.SphereGeometry(.024, 8, 8), ink, 0, .445, .425);
  for (const s of [-1, 1]) { part(new THREE.SphereGeometry(.018, 8, 8), ink, s * .05, .5, .36); part(new THREE.ConeGeometry(.055, .12, 10), dark, s * .09, .58, .24).rotation.z = -s * .4; }
  const tail = new THREE.Group(); tail.position.set(0, .33, -.27); g.add(tail);
  part(new THREE.CapsuleGeometry(.028, .16, 6, 8), fur, 0, .09, -.03, tail).rotation.x = -.5;
  g.userData.tail = tail; g.userData.wag = .15;
  W.anim.push((dt, t) => { tail.rotation.z = Math.sin(t * 16) * g.userData.wag * 3; });
  return g;
}

const crosswalkStripes = W => { for (let i = -6; i <= 6; i++) W.box(.45, .01, 3.2, 0xf2f2f2, i * .85, .006, -1.2, false, false); };
const roadLines = (W, n = 14) => { for (let i = 0; i < n; i++) W.box(.14, .01, .9, 0xffd23f, 0, .006, 3 - i * 1.8, false, false); };

// ───────── 스테이지별 배경 ─────────
const SCENES = {
  restaurant(W) {
    W.floor('wood', '#8f6240', '#65422a', .45); W.room({ wall: 0xe8c690, ceil: 0x6e4c34 });
    ['김치찌개 9,000', '된장찌개 9,000', '제육볶음 11,000', '계란말이 7,000'].forEach((s, i) => W.sign(s, -3.3 + i * 2.2, 2.1, -4.98, 1.7, .34, 0, '#fff3d6', '#6b3f22'));
    W.table(0, -2.45, 2.4, 1); for (const x of [-3.3, 3.3]) for (const z of [-2.6, .4]) { W.table(x, z, 1.3, .9); for (const s of [-1, 1]) W.chair(x + s * .95, z, -s * Math.PI / 2, 0x7a3b26); }
    W.cyl(.34, .3, .1, 0x2c2c30, 0, .84, -2.45); W.cyl(.3, .3, .02, std(0xd8502a, .25), 0, .9, -2.45);
    for (let i = 0; i < 8; i++) W.prop(-1 + i * .29, .86, -2.12, true, COLORS[i], .7);
    W.refs.table = V(0, .9, -2.45);
  },
  busstop(W) {
    W.floor('brick', '#b9b4ab', '#8e8a82', .8); W.street({}); W.box(14, .02, 3, 0x55585f, 0, .001, -5, false, false);
    makeBus(W, -3.2, -4.8, 0x2e9e5b, '143', Math.PI / 2);
    W.cyl(.05, .05, 2.6, 0x555a66, 2.6, 1.3, -2.8); W.sign('🚏 정류장', 2.6, 2.45, -2.76, 1.1, .34, 0, '#fff', '#2367c9');
    W.box(2, .08, 1, 0x55606e, -3.5, 2.3, -1.2); for (const x of [-4.4, -2.6]) W.box(.08, 2.3, .08, 0x55606e, x, 1.15, -1.6);
    W.box(1.6, .09, .4, 0x8a5a36, -3.5, .45, -1.4, true);
    for (let i = 0; i < 5; i++) W.prop(-4 + i * .25, .58, -1.4, i % 2, COLORS[i], .8);
  },
  park(W) {
    W.floor('plain', '#6fae53', '#6fae53', .95); W.street({ side: false, back: false, sky: 0xb5e2ff });
    W.box(2.8, .012, 20, std(0xd3bd90, .95), 0, .006, -3, false, false);
    for (let i = 0; i < 22; i++) W.tree((i % 2 ? 1 : -1) * (3.4 + rnd(30) / 10), -8 + i * .7, .8 + rnd(5) / 10);
    for (let i = -5; i <= 5; i++) W.tree(i * 1.5, -8 - rnd(3), 1.2);
    W.box(1.5, .08, .45, 0x8a5a36, -2.4, .45, -2.2, true); W.lamp(2.4, -2.8, false);
    W.refs.poop = W.ball(.09, std(0x5d3d1e, .6), .55, .06, -2);
    W.refs.dog = makeDog(W, 1.3, -2.4);
  },
  playground(W) {
    W.floor('plain', '#8a6f4d', '#8a6f4d', .95); W.street({ sky: 0x111538, night: true, side: false });
    for (const x of [-3.6, -2.2]) { for (const z of [-3.6, -2.6]) W.box(.08, 2.3, .08, 0xd95757, x, 1.15, z); }
    W.box(1.6, .09, .09, 0xd95757, -2.9, 2.3, -3.1);
    for (const x of [-3.2, -2.6]) { W.box(.02, 1.7, .02, 0xaaaaaa, x, 1.45, -3.1); W.box(.34, .05, .2, 0x222222, x, .6, -3.1); }
    W.box(.9, .08, 2.2, std(0xf2b134, .3), 3, .9, -2.6).rotation.x = .5; W.box(1, 1.4, .8, 0x3f7fbf, 3, .7, -3.8, true);
    for (let i = 0; i < 6; i++) W.prop(-1.6 + i * .6, .09, -3.3, false, COLORS[i]);
    W.lamp(1.9, -2.9, true); W.lamp(-1.6, -3.6, true); W.sign('어린이 놀이터 · 금연', 0, 1.6, -5, 2.6, .5, 0, '#fff', '#c2302b');
  },
  cinema(W) {
    W.dim = .45; W.floor('plain', '#3a1c26', '#3a1c26', .9); W.room({ wall: 0x1b1620, ceil: 0x100d14, lights: false, h: 3.6 });
    W.sign('🎬 영화 상영 중', 0, 2.3, -4.98, 5.4, 2.1, 0, '#2c3550', '#cfd9ee');
    const l = W.light(0x9fc4ff, 9, 9, 1.4, 0, 2.2, -3.8);
    W.anim.push((dt, t) => { l.intensity = 8 + Math.sin(t * 7) * 2 + Math.sin(t * 2.3) * 2; });
    for (const z of [-3.2, 3]) for (let i = -5; i <= 5; i++) if (z > 0 || Math.abs(i) > 1) W.chair(i * .75, z, Math.PI, 0x8e2430);
    for (const x of [-3.4, -2.6, 2.6, 3.4]) for (const z of [-1.6, 0]) W.chair(x, z, Math.PI, 0x8e2430);
    W.refs.seat = W.chair(0, -2, Math.PI, 0x8e2430, .45, false);
    for (let i = 0; i < 6; i++) W.prop(-2.6 + i * .12, .55, -1.55, i % 2, i % 2 ? 0xd8453c : 0xf0d06a, .8);
  },
  bus(W) {
    W.floor('plain', '#66696f', '#66696f', .4); W.room({ wall: 0xc9d1d8, ceil: 0xdfe4ea, x: 2.4, z: 5, h: 2.7, lights: false });
    for (const sx of [-2.38, 2.38]) for (let i = 0; i < 6; i++) W.box(.02, .8, 1.35, basic(0xbfe2f7), sx, 1.7, -4 + i * 1.6, false, false);
    for (const x of [-1.1, 1.1]) W.cyl(.02, .02, 9, 0xe0a62a, x, 2.3, 0).rotation.x = Math.PI / 2;
    for (const x of [-1.8, 1.8]) for (const z of [-3, -1.4, .2, 1.8]) { W.chair(x, z, 0, 0x35508f); W.solids.push(new THREE.Box3(V(x - .28, 0, z - .35), V(x + .28, .9, z + .1))); }
    W.refs.seat = W.chair(0, -2.9, 0, 0x35508f, .45, false); W.refs.seat.userData.back.rotation.x = -.45;
    W.sign('하차 문', 2.3, 2.2, -4.2, 1, .34, -Math.PI / 2, '#fff', '#c2302b');
    for (let i = 0; i < 5; i++) W.prop(-1.8 + i * .08, .55, 1.8 - i * .8, i % 2, COLORS[i], .8);
    for (const x of [-.9, .9]) { W.light(0xfff3df, 4, 7, 1.5, x, 2.4, -1.5); }
  },
  plane(W) {
    W.floor('plain', '#454e70', '#454e70', .9); W.room({ wall: 0xe4e8ee, ceil: 0xf0f2f5, x: 2.3, z: 5, h: 2.4, lights: false });
    for (const sx of [-2.27, 2.27]) for (let i = 0; i < 8; i++) { const w = new THREE.Mesh(new THREE.CircleGeometry(.24, 24), basic(0x9ed0f5)); w.position.set(sx, 1.35, -4.2 + i * 1.2); w.rotation.y = -Math.sign(sx) * Math.PI / 2; w.scale.y = 1.35; W.add(w); }
    for (const sx of [-1, 1]) for (const z of [-3.2, -1.7, -.2, 1.3]) for (const x of [1.45, 1.98]) W.chair(sx * x, z, 0, 0x2e4a9e);
    for (const sx of [-1, 1]) { W.box(.8, .3, 8, 0xd4d9e2, sx * 1.9, 2.15, -.5); W.solids.push(new THREE.Box3(V(sx > 0 ? 1.2 : -2.3, 0, -3.6), V(sx > 0 ? 2.3 : -1.2, .9, 1.6))); }
    W.refs.seat = W.chair(.6, -3.3, 0, 0x2e4a9e, .45, false);
    for (let i = 0; i < 6; i++) W.prop(-.7 + i * .09, .09, -3.6, true, COLORS[i], .7);
    for (const z of [-2, 1]) { W.light(0xf4f8ff, 5, 7, 1.5, 0, 2.1, z); }
  },
  parking(W) {
    W.floor('plain', '#63666d', '#63666d', .7); W.street({ side: false });
    for (let i = -3; i <= 3; i++) W.box(.1, .012, 3.6, 0xf5f5f5, i * 2.1 + 1.05, .007, -3, false, false);
    makeCar(W, -2.1, -3.2, 0x8a8f99, { solid: true }); makeCar(W, 2.1, -3.2, 0xb03a3a, { solid: true, label: '33나 7777' }); makeCar(W, -4.2, -3.2, 0x2b2f38, { solid: true });
    W.sign('P  주차장', 3.6, 2.2, -5, 1.6, .5, 0, '#fff', '#2367c9'); W.cyl(.05, .05, 2, 0x555a66, 3.6, 1, -5.05);
    W.refs.myCar = makeCar(W, 0, 9, 0x2f7fd0, { label: '참 0001', yaw: Math.PI, solid: false });
  },
  store(W) {
    W.floor('tile', '#bdb8ae', '#77726a', .22); W.room({});
    W.shelf(-3.1, .6, 3.6, 1); W.shelf(3.1, .6, 3.6, -1); W.shelf(-4.65, .6, 5, 1); W.shelf(4.65, .6, 5, -1);
    for (const x of [-4, -2.9, 2.9, 4]) {
      W.box(1.05, 2.3, .55, std(0xd7dbe0, .35, .5), x, 1.15, -4.7, true);
      const t = canvasTex('fridge', 128, 256, g => { g.fillStyle = '#cfeaff'; g.fillRect(0, 0, 128, 256); for (let r = 0; r < 5; r++) { for (let k = 0; k < 6; k++) { g.fillStyle = '#' + COLORS[rnd(8)].toString(16).padStart(6, '0'); g.fillRect(6 + k * 20, 14 + r * 50, 14, 32); g.fillRect(10 + k * 20, 7 + r * 50, 6, 8); } g.fillStyle = '#8a98a5'; g.fillRect(0, 47 + r * 50, 128, 4); } });
      const p = new THREE.Mesh(new THREE.PlaneGeometry(.9, 2), new THREE.MeshBasicMaterial({ map: t })); p.position.set(x, 1.15, -4.41); W.add(p);
    }
    W.box(2.6, .95, .7, std(0x6b4630, .6), 0, .475, -2.7, true); W.box(2.75, .07, .82, std(0xcbb89c, .18, .15), 0, .985, -2.7, true);
    W.box(2.6, .12, .02, 0x2f9e6b, 0, .7, -2.34); W.box(.34, .14, .3, 0x2a2d33, .8, 1.09, -2.75); W.box(.34, .24, .03, 0x14161a, .8, 1.33, -2.82);
    W.sign('24시 사이다마트', 0, 2.55, -4.98, 3.2, .5); W.sign('알바생도 소중한 가족', -4.98, 2.2, 2, 1.8, .4, Math.PI / 2, '#222', '#ffd23f');
    for (const bx of [-1.75, 1.75]) { W.box(1.3, .5, .55, 0x8c6a48, bx, .25, -.2, true); for (let i = 0; i < 5; i++) for (let k = 0; k < 3; k++) W.prop(bx - .48 + i * .24, .585, -.36 + k * .16, i % 2 === 0, COLORS[(i + k) % 8]); }
  },
  subway(W) {
    W.floor('plain', '#8d9299', '#8d9299', .3); W.room({ wall: 0xd4dade, ceil: 0xc4ccd3, x: 2.8, z: 6, h: 2.7, lights: false });
    const win = [];
    for (const sx of [-2.77, 2.77]) for (let i = 0; i < 5; i++) { W.box(.02, .9, 1.5, basic(0x1c2233), sx, 1.7, -4.6 + i * 2.3, false, false); win.push(W.box(.03, .08, .5, basic(0xffe9a0), sx * .995, 1.7, -4.6 + i * 2.3, false, false)); }
    W.anim.push((dt) => { for (const o of win) { o.position.z += dt * 5; if (o.position.z > 5.4) o.position.z -= 10.8; } });
    for (const sx of [-1, 1]) { W.box(.55, .45, 7, 0x3e8f7a, sx * 2.45, .23, -1, true); W.box(.12, .5, 7, 0x356e60, sx * 2.68, .75, -1); W.cyl(.02, .02, 11, 0xbbbbbb, sx * .9, 2.2, 0).rotation.x = Math.PI / 2; }
    for (let i = 0; i < 10; i++) for (const x of [-.9, .9]) { const r = new THREE.Mesh(new THREE.TorusGeometry(.07, .012, 8, 18), std(0xeeeeee)); r.position.set(x, 1.98, -5 + i * 1.1); W.add(r); }
    for (let i = 0; i < 6; i++) W.prop(-2.45, .55, -3.2 + i * .9, i % 2, COLORS[i]);
    for (const z of [-3, 0, 3]) { W.light(0xf4f8ff, 4.5, 7, 1.5, 0, 2.4, z); }
    W.sign('다음 역은 사이다역입니다', 0, 2.3, -5.98, 2.8, .4, 0, '#7dff8a', '#111');
  },
  alley(W) {
    W.floor('brick', '#8a8580', '#66625d', .85); W.street({ side: false, back: false, sky: 0xf2b985 });
    const brick = new THREE.MeshStandardMaterial({ map: floorTex('brick', '#a8674b', '#7a4a36'), roughness: .9 });
    for (const x of [-3.6, 3.6]) W.box(.4, 3.4, 14, brick, x, 1.7, -1, true); W.box(7.6, 3.4, .4, brick, 0, 1.7, -5.2, true);
    W.bounds = [-3.3, 3.3, -4.9, 4.8];
    W.sign('골목길 · 흡연 금지', 0, 2.3, -4.98, 2.6, .5, 0, '#fff', '#a33');
    for (const [x, z] of [[-3, -3.8], [3, -2.2]]) { W.cyl(.28, .24, .8, 0x45606e, x, .4, z); W.block(x, z, .28, .28, .85); }
    for (let i = 0; i < 9; i++) W.prop(2.4 + rnd(6) / 10, .09, -4.4 + i * .25, i % 2, COLORS[rnd(8)]);
    W.lamp(-2.9, -1, true);
  },
  bedroom(W) {
    W.dim = .6; W.floor('wood', '#5a4652', '#3f313a', .6); W.room({ wall: 0x3a3355, ceil: 0x232036, x: 3.8, z: 4.2, lights: false });
    for (const [x, c] of [[-2, 0x3fd0ff], [0, 0x7dff8a], [2, 0xff7ad0]]) { W.table(x, -3.4, 1.4, .7, .75, 0x4a3426); W.box(.8, .5, .05, 0x111111, x, 1.12, -3.55); W.box(.72, .42, .02, basic(c), x, 1.12, -3.52); W.box(.5, .03, .18, 0x222228, x, .8, -3.2); W.light(c, 3, 4, 1.5, x, 1.3, -3); }
    for (let i = 0; i < 14; i++) W.prop(-3 + rnd(60) / 10, .09, -2.6 - rnd(6) / 10, i % 2, COLORS[rnd(8)], .8);
    W.box(1.4, .45, 2.2, 0x6b5a8a, -3, .23, .6, true);
    W.light(0xfff0d8, 8, 9, 1.4, 0, 2.7, 0);
  },
  shopfront(W) {
    W.floor('brick', '#a9a9ad', '#85858a', .8); W.street({ side: false, depth: -8 });
    W.box(4.6, 3, .6, 0xf1d7b0, -1.8, 1.5, -4.6, true); W.box(4.8, .25, 1.2, 0xd4483c, -1.8, 2.75, -4.1);
    W.sign('할머니 손만두', -1.8, 2.25, -4.27, 2.4, .48, 0, '#fff', '#8a2a20'); W.box(1.6, 1.2, .05, std(0x9fd4ef, .05, .6), -2.9, 1.2, -4.29); W.box(1, 1.9, .05, 0x7a4a2b, -.6, .95, -4.29);
    W.box(.8, .5, .5, 0x8a6242, -3.6, .25, -3.6, true); for (let i = 0; i < 6; i++) W.prop(-3.9 + i * .13, .6, -3.6, false, 0xf6ead0);
    W.refs.car = makeCar(W, 2.4, -2.6, 0x23262d, { label: '연락처 없음', yaw: -.5, solid: true });
  },
  office(W) {
    W.floor('plain', '#8d8fa0', '#8d8fa0', .8); W.room({ wall: 0xe6e9ef, ceil: 0xf2f3f6 });
    for (let i = 0; i < 4; i++) W.box(1.7, 1.2, .03, std(0xa8d8f0, .05, .5), -3.6 + i * 2.4, 1.7, -4.98);
    for (const x of [-3.2, 3.2]) for (const z of [-2.6, .2, 2.8]) { W.table(x, z, 1.5, .8, .74, 0xb98a5e); W.box(.6, .4, .04, 0x17181c, x, 1.04, z - .18); W.chair(x, z + .65, Math.PI, 0x30343e); W.prop(x + .45, .87, z + .1, true, COLORS[rnd(8)], .8); W.prop(x - .45, .87, z, false, 0xf4f4f0, .9); }
    W.sign('18:00  칼퇴!', 0, 2.55, -4.95, 1.8, .46, 0, '#4dff88', '#111').visible = false; W.refs.clock = W.group.children[W.group.children.length - 1];
    W.sign('소통하는 회사', -4.98, 2.3, 0, 2, .42, Math.PI / 2, '#fff', '#3b5a8a');
  },
  nightstreet(W) {
    W.floor('brick', '#3d3a52', '#2b2940', .35); W.street({ sky: 0x130e30, night: true });
    [['노래방', -4.3, -3.4, '#ff4f9a'], ['호프', -2, -6, '#35e0ff'], ['PC방', 2.1, -6, '#8cff5a'], ['치킨', 4.3, -2.6, '#ffb02e']].forEach(([s, x, z, c], i) => {
      W.sign(s, x, 2.2 + (i % 2) * .4, z, 1.3, .55, Math.abs(x) > 4 ? -Math.sign(x) * Math.PI / 2 : 0, c, '#0c0c14');
      W.light(c, 6, 6, 1.6, x * .8, 2.2, z + .5);
    });
    W.lamp(-2.8, .5, true); for (let i = 0; i < 6; i++) W.prop(3.4, .09, -3 + i * .3, true, COLORS[i]);
  },
  road(W) {
    W.floor('plain', '#55585f', '#55585f', .55); W.street({ side: true }); roadLines(W);
    W.refs.car = makeCar(W, 2.5, -2.8, 0xb52d2d, { label: '99허 9999', yaw: -.25, solid: true });
    makeCar(W, -2.7, -4, 0xe0e3e8, { yaw: .1, solid: true });
    for (const x of [-4, 4]) { W.cyl(.06, .06, 3, 0x555a66, x, 1.5, -4); W.box(.7, .26, .2, 0x222222, x, 3, -4); W.ball(.08, basic(0xff3b30), x - .2, 3, -3.88); }
    for (let i = 0; i < 5; i++) { W.cyl(.02, .18, .5, 0xff7a1a, -3.9, .25, -2 + i * .8); }
  },
  village(W) {
    W.floor('brick', '#b3aca0', '#8f887d', .85); W.street({ side: false, back: false, sky: 0xbfe3ff });
    for (let i = -2; i <= 2; i++) { const x = i * 2.9, c = [0xf6c6a0, 0xcfe0b0, 0xf2dd9a][(i + 2) % 3]; W.box(2.5, 2, 1.6, c, x, 1, -6, true); const r = new THREE.Mesh(new THREE.ConeGeometry(2, 1, 4), std(0xb5533c)); r.position.set(x, 2.5, -6); r.rotation.y = Math.PI / 4; W.add(r); W.box(.6, 1.1, .05, 0x7a4a2b, x, .55, -5.18); }
    W.tree(-3.8, -2.6); W.tree(3.9, -1.4); W.box(.2, .7, 3, 0x9b948a, -4.6, .35, 0, true);
    W.refs.dog = makeDog(W, -.2, -2.9);
    for (let i = 0; i < 8; i++) W.prop(3.2 + rnd(5) / 10, .09, -3 + i * .3, i % 2, COLORS[i]);
  },
  crosswalk(W) {
    W.floor('plain', '#55585f', '#55585f', .55); W.street({}); crosswalkStripes(W);
    W.cyl(.07, .07, 3, 0x555a66, 3.2, 1.5, -3.2); W.box(.34, .8, .24, 0x222222, 3.2, 2.7, -3.2);
    const red = W.ball(.11, basic(0xff3b30), 3.2, 2.9, -3.05), green = W.ball(.11, basic(0x14391f), 3.2, 2.5, -3.05);
    W.refs.light = on => { red.material = basic(on ? 0x3a1513 : 0xff3b30); green.material = basic(on ? 0x3dff7a : 0x14391f); };
    makeCar(W, -3.6, -4.6, 0xf0b229, { yaw: Math.PI / 2 }); makeBus(W, 2.4, -6.4, 0x2367c9, '740', Math.PI / 2);
    for (let i = 0; i < 5; i++) W.prop(-2.2 + i * .1, .09, -3 + i * .2, i % 2, COLORS[i]);
  },
  campus(W) {
    W.floor('brick', '#c2a98a', '#9d866a', .8); W.street({ side: false, back: false, sky: 0xaadcff });
    W.box(11, 4.4, 1, 0xb3654c, 0, 2.2, -7); for (let r = 0; r < 3; r++) for (let i = -5; i <= 5; i++) W.box(.6, .8, .06, std(0xa8d8f0, .05, .5), i * .95, .9 + r * 1.3, -6.47);
    W.sign('사이다대학교 · 서로 존중하는 캠퍼스', 0, 4.1, -6.45, 6, .5, 0, '#fff', '#27406a');
    for (const x of [-4.2, 4.2]) { W.tree(x, -3.8, 1.3); W.tree(x, .2, 1.1); W.box(.45, .09, 1.6, 0x8a5a36, x * .85, .45, -1.8, true); }
    for (let i = 0; i < 8; i++) W.prop(-2.6 + i * .12, .09, -3.6 - (i % 3) * .2, false, COLORS[i]);
  },
  marathon(W) {
    W.floor('plain', '#63666d', '#63666d', .6, 40); W.street({ depth: -20 }); roadLines(W, 16);
    W.bounds = [-4.8, 4.8, -19, 4.8];
    for (const x of [-3.6, 3.6]) for (let i = 0; i < 8; i++) W.box(.12, .9, 1.4, i % 2 ? 0xffd23f : 0x222222, x, .45, -10 + i * 1.7);
    W.sign('🏃 제1회 도심 통제 마라톤 🏃', 0, 3.2, -9, 6, .8, 0, '#fff', '#e4574f'); for (const x of [-3.2, 3.2]) W.cyl(.08, .08, 3.6, 0x888888, x, 1.8, -9);
    W.refs.barriers = [-1, 1].map(s => W.box(2.2, .6, .2, 0xffd23f, s * 1.3, .5, -12));
    W.refs.traffic = [makeBus(W, 0, -16, 0x2e9e5b, '143'), makeCar(W, -2.8, -15, 0xd8453c, { solid: false }), makeCar(W, 2.8, -14.5, 0x2f7fd0, { solid: false })];
  }
};

export function build(name, group) {
  const W = kit(group);
  SCENES[name](W);
  group.updateMatrixWorld(true);
  const loose = new Set(W.loose.map(o => o.o));
  for (const o of group.children) {
    if (!o.isMesh || o.isInstancedMesh || loose.has(o)) continue;
    const b = new THREE.Box3().setFromObject(o);
    if (b.min.y < 1.2 && b.max.y > .3 && b.max.x - b.min.x < 6 && b.max.z - b.min.z < 6) W.solids.push(b);
  }
  return W;
}

export function updateLoose(loose, dt, humans) {
  for (const it of loose) {
    const p = it.o.position;
    for (const h of humans) for (const q of h.pts) {
      if (p.distanceToSquared(q.p) < .035) {
        const speed = q.p.distanceTo(q.q) * 240;
        if (speed > .7) { it.v.subVectors(p, q.p).normalize().multiplyScalar(1.2 + speed * .6); it.v.y += 2; it.spin.set(rnd(14) - 7, rnd(14) - 7, rnd(14) - 7); it.live = true; }
      }
    }
    if (!it.live) continue;
    it.v.y -= 9.8 * dt; p.addScaledVector(it.v, dt);
    it.o.rotation.x += it.spin.x * dt; it.o.rotation.y += it.spin.y * dt; it.o.rotation.z += it.spin.z * dt;
    if (p.y < .07) { p.y = .07; it.v.y = Math.abs(it.v.y) * .35; it.v.x *= .8; it.v.z *= .8; it.spin.multiplyScalar(.8); if (it.v.length() < .25) it.live = false; }
    for (const a of ['x', 'z']) if (Math.abs(p[a]) > 4.8) { p[a] = Math.sign(p[a]) * 4.8; it.v[a] *= -.4; }
  }
}
