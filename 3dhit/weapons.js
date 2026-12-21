// 무기 7종: 능력치 + 1인칭 모델
import * as THREE from 'three';

const std = (color, roughness = .6, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const skin = std(0xd9a179, .65), sleeve = std(0x2d3a55, .85), wood = std(0xb57a40, .4);
const part = (parent, geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); parent.add(o); return o; };
const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 14);

function hand(open) {
  const g = new THREE.Group();
  part(g, cap(.045, .34), sleeve, .05, -.1, .2, 1.15, 0, -.2);
  part(g, cap(.047, .03), skin, 0, .02, 0).scale.set(1.05, 1, .55);
  if (open) { for (let i = 0; i < 4; i++) part(g, cap(.011, .07), skin, -.033 + i * .022, .11 - Math.abs(i - 1.5) * .006, 0); part(g, cap(.014, .045), skin, -.065, .035, 0, 0, 0, .85); }
  else { for (let i = 0; i < 4; i++) part(g, cap(.013, .03), skin, -.033 + i * .022, .06, -.02, 1.4); part(g, cap(.015, .035), skin, -.04, .02, -.035, 0, 0, 1.4); }
  return g;
}

const swingIdle = [.3, -.34, -.58, -.15, 0, -.45], swingWind = [.45, -.2, -.45, .3, -.5, -1.5], swingHit = [-.18, -.24, -.55, -1.25, .5, 1.1];

// ── 발차기: 허벅지·정강이·운동화를 따로 만들어 무릎을 접었다가 쭉 뻗는 앞차기 ──
const jeans = std(0x34507a, .85), rubber = std(0xe9e6dc, .6), tread = std(0x2a2a2e, .8), leather = std(0xd8453c, .45), lace = std(0xffffff, .5);
const bone = (r0, r1) => new THREE.CylinderGeometry(r1, r0, 1, 18);
function sneaker() {
  const g = new THREE.Group();                       // 원점 = 발목, 발끝은 -z, 밑창은 -y
  const slab = (w, len, h, m, y) => {
    const s = new THREE.Shape(), r = w / 2;
    s.moveTo(-r * .72, -.07); s.quadraticCurveTo(-r * .85, .02, -r, len * .55); s.quadraticCurveTo(-r, len - .07, 0, len - .06);
    s.quadraticCurveTo(r, len - .07, r, len * .55); s.quadraticCurveTo(r * .85, .02, r * .72, -.07); s.quadraticCurveTo(0, -.11, -r * .72, -.07);
    const o = part(g, new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 10 }), m, 0, y, 0, -Math.PI / 2);
    return o;
  };
  slab(.135, .25, .03, rubber, -.085);                // 밑창
  for (let i = 0; i < 6; i++) part(g, new THREE.BoxGeometry(i > 4 ? .06 : .1, .006, .013), tread, 0, -.087, .05 - i * .038);
  slab(.118, .235, .03, leather, -.055);              // 갑피
  part(g, new THREE.SphereGeometry(.058, 18, 12), leather, 0, -.028, -.09).scale.set(1, .62, 1.35);
  part(g, new THREE.SphereGeometry(.052, 18, 12), leather, 0, -.008, .012).scale.set(1.05, .9, 1.2);
  part(g, new THREE.SphereGeometry(.036, 14, 10), rubber, 0, -.045, -.155).scale.set(1.25, .7, 1);
  for (let i = 0; i < 4; i++) part(g, new THREE.BoxGeometry(.07, .008, .012), lace, 0, .012 - i * .008, -.035 - i * .028);
  part(g, new THREE.CylinderGeometry(.045, .048, .05, 18), std(0xf2f2f2, .9), 0, .035, .02);   // 양말
  return g;
}
function kickLeg() {
  const g = new THREE.Group();
  g.userData = { thigh: part(g, bone(.085, .058), jeans, 0, 0, 0), shin: part(g, bone(.06, .042), jeans, 0, 0, 0), knee: part(g, new THREE.SphereGeometry(.06, 18, 14), jeans, 0, 0, 0), shoe: sneaker() };
  g.add(g.userData.shoe);
  return g;
}
//            엉덩이              무릎                발목             발 각도
const KICK = [[[.42, -.9, -.3], [.42, -.6, -.62], [.37, -.39, -.76], .25],     // 대기: 발끝만 살짝
              [[.34, -.78, -.28], [.24, -.3, -.66], [.3, -.6, -.62], .55],      // 무릎 접기
              [[.27, -.62, -.34], [.15, -.36, -.74], [.04, -.17, -1.08], 1.42]]; // 쭉 뻗기: 밑창이 앞으로
const UP = new THREE.Vector3(0, 1, 0), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
function place(mesh, a, b) { mesh.position.addVectors(a, b).multiplyScalar(.5); const d = b.clone().sub(a); mesh.scale.y = d.length(); mesh.quaternion.setFromUnitVectors(UP, d.normalize()); }
export function poseKick(model, swing, narrow, t) {
  let a = 0, b = 0, k = 0;
  if (swing < 1) {
    if (swing < .18) { b = 1; k = swing / .18; }
    else if (swing < .36) { a = 1; b = 2; k = ((swing - .18) / .18) ** .5; }
    else if (swing < .56) { a = b = 2; }
    else if (swing < .76) { a = 2; b = 1; k = (swing - .56) / .2; }
    else { a = 1; b = 0; k = (swing - .76) / .24; }
  }
  const mix = (v, i) => v.set(...KICK[a][i].map((n, j) => n + (KICK[b][i][j] - n) * k)).setX(v.x * narrow);
  mix(A, 0); mix(B, 1); mix(C, 2); C.y += Math.sin(t * 2.4) * .004;
  const u = model.userData;
  place(u.thigh, A, B); place(u.shin, B, C); u.knee.position.copy(B);
  u.shoe.position.copy(C); u.shoe.rotation.set(KICK[a][3] + (KICK[b][3] - KICK[a][3]) * k, .08, 0); u.shoe.scale.setScalar(1.08);
}

export const WEAPONS = [
  { id: 'hand', name: '손바닥', icon: '✋', after: 0, dmg: 100 / 20, cd: 0.16, dur: 0.18, reach: 2.3, radius: 0, long: false, power: 2.6, muscle: 0.62, stun: 0.06, stop: 0.035, shake: 0.018, fov: 1, flash: 0, ko: 0,
    idle: [.27, -.23, -.5, -.1, .2, .15], wind: [.4, -.12, -.46, -.1, -.6, -.5], hit: [-.06, -.08, -.55, -.2, 1.1, .7], mirror: true, word: ['짝!', '찰싹!'],
    model: () => hand(true) },
  { id: 'foot', name: '발차기', icon: '🦶', after: 0, dmg: 100 / 12, cd: 0.4, dur: 0.32, reach: 2.4, radius: 0, long: false, power: 4.2, muscle: 0.42, stun: 0.14, stop: 0.07, shake: 0.04, fov: 4, flash: 0, ko: 0,
    idle: [0, 0, 0, 0, 0, 0], wind: [0, 0, 0, 0, 0, 0], hit: [0, 0, 0, 0, 0, 0], word: ['퍽!', '빡!'],
    model: kickLeg },
  { id: 'swatter', name: '파리채', icon: '🏸', after: 0, dmg: 100 / 18, cd: 0.13, dur: 0.15, reach: 2.5, radius: 0, long: false, power: 2.0, muscle: 0.72, stun: 0.03, stop: 0.025, shake: 0.012, fov: 0.5, flash: 0, ko: 0,
    idle: swingIdle, wind: swingWind, hit: swingHit, word: ['착!', '파닥!'],
    model: () => {
      const g = hand(false), c = std(0x35b56a, .5);
      part(g, new THREE.CylinderGeometry(.008, .01, .42, 8), c, 0, .22, -.02);
      for (let i = -3; i <= 3; i++) { part(g, new THREE.BoxGeometry(.008, .18, .006), c, i * .022, .52, -.02); part(g, new THREE.BoxGeometry(.14, .008, .006), c, 0, .52 + i * .027, -.02); }
      return g;
    } },
  { id: 'ladle', name: '국자', icon: '🥄', after: 1, dmg: 100 / 10, cd: 0.34, dur: 0.28, reach: 2.5, radius: 0, long: false, power: 3.4, muscle: 0.45, stun: 0.14, stop: 0.075, shake: 0.035, fov: 3, flash: 0, ko: 0.08,
    idle: swingIdle, wind: swingWind, hit: swingHit, word: ['땡!!', '깡!'],
    model: () => {
      const g = hand(false), steel = std(0xd5d9df, .2, .9);
      part(g, new THREE.CylinderGeometry(.012, .014, .46, 10), steel, 0, .25, -.02);
      const bowl = part(g, new THREE.SphereGeometry(.09, 24, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), steel, 0, .53, .02, -.9);
      bowl.material = steel.clone(); bowl.material.side = THREE.DoubleSide;
      return g;
    } },
  { id: 'hanger', name: '옷걸이', icon: '🧥', after: 2, dmg: 100 / 13, cd: 0.22, dur: 0.22, reach: 2.5, radius: 0, long: false, power: 2.8, muscle: 0.55, stun: 0.08, stop: 0.045, shake: 0.025, fov: 2, flash: 0, ko: 0,
    idle: swingIdle, wind: swingWind, hit: swingHit, word: ['챙!', '찰그랑!'],
    model: () => {
      const g = hand(false), c = std(0x3f7fe0, .35, .4), V3 = (x, y) => new THREE.Vector3(x, y, -.02);
      const tube = pts => part(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', .05), 64, .01, 8), c, 0, 0, 0);
      tube([V3(0, .14), V3(-.22, .34), V3(-.2, .37), V3(.2, .37), V3(.22, .34), V3(0, .14)]);
      tube([V3(0, .14), V3(0, .06), V3(.045, .02), V3(.03, -.03)]);
      return g;
    } },
  { id: 'broom', name: '빗자루', icon: '🧹', after: 3, dmg: 100 / 10, cd: 0.3, dur: 0.28, reach: 2.7, radius: 0.9, long: false, power: 3.6, muscle: 0.45, stun: 0.12, stop: 0.05, shake: 0.035, fov: 3, flash: 0, ko: 0,
    idle: swingIdle, wind: swingWind, hit: swingHit, word: ['쓱싹!', '촤악!'],
    model: () => {
      const g = hand(false);
      part(g, new THREE.CylinderGeometry(.016, .016, .7, 10), wood, 0, .2, -.02);
      part(g, new THREE.CylinderGeometry(.11, .035, .26, 14), std(0xe2c052, .95), 0, .66, -.02).scale.z = .45;
      part(g, new THREE.BoxGeometry(.08, .035, .05), std(0xc2302b), 0, .545, -.02);
      return g;
    } },
  { id: 'rod', name: '회초리', icon: '🥢', after: 4, dmg: 100 / 10, cd: 0.24, dur: 0.22, reach: 2.6, radius: 0, long: false, power: 3.4, muscle: 0.45, stun: 0.12, stop: 0.06, shake: 0.032, fov: 3, flash: 0, ko: 0,
    idle: swingIdle, wind: swingWind, hit: swingHit, word: ['찰싹!!', '착!'],
    model: () => { const g = hand(false); part(g, new THREE.CylinderGeometry(.007, .012, .72, 8), std(0xc98d4b, .5), 0, .36, -.02); return g; } },
  { id: 'belt', name: '허리띠', icon: '➿', after: 5, dmg: 100 / 9, cd: 0.34, dur: 0.3, reach: 3.1, radius: 0, long: true, power: 3.8, muscle: 0.4, stun: 0.16, stop: 0.065, shake: 0.045, fov: 4, flash: 0, ko: 0,
    idle: swingIdle, wind: swingWind, hit: swingHit, word: ['철썩!!', '촤락!'],
    model: () => {
      const g = hand(false), leather = std(0x241a14, .45);
      const curve = new THREE.CatmullRomCurve3([[0, .06, -.02], [.01, .3, -.04], [-.1, .52, -.08], [-.28, .56, -.14], [-.38, .4, -.2]].map(p => new THREE.Vector3(...p)));
      for (let i = 0; i < 22; i++) {
        const p = curve.getPoint(i / 21), t = curve.getTangent(i / 21);
        const b = part(g, new THREE.BoxGeometry(.055, .04, .012), leather, p.x, p.y, p.z); b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), t);
      }
      const buckle = part(g, new THREE.TorusGeometry(.038, .011, 8, 4), std(0xe7c14a, .25, .9), -.39, .37, -.21, 0, 0, Math.PI / 4);
      buckle.scale.set(1, 1.25, 1);
      return g;
    } },
  { id: 'kimchi', name: '포기김치', icon: '🥬', after: 5, dmg: 100 / 8, cd: 0.45, dur: 0.36, reach: 2.6, radius: 0, long: false, power: 4.0, muscle: 0.36, stun: 0.2, stop: 0.09, shake: 0.05, fov: 4, flash: 0, ko: 0.08,
    idle: swingIdle, wind: swingWind, hit: swingHit, word: ['철퍽!!', '촤아악!'],
    model: () => {
      const g = hand(false), red = std(0xcc2a12, .3), pale = std(0xf0dfae, .55), green = std(0x7d9a35, .6);
      for (let i = 0; i < 16; i++) {
        const u = i / 16, a = i * 2.4;
        const leaf = part(g, new THREE.SphereGeometry(.075, 14, 10), i % 5 === 0 ? pale : u > .75 ? green : red, Math.cos(a) * .035, .1 + u * .34, -.02 + Math.sin(a) * .03, Math.sin(a) * .25, a, Math.cos(a) * .25);
        leaf.scale.set(.75 + Math.sin(u * 3) * .25, 1.35, .42);
      }
      return g;
    } },
  { id: 'bat', name: '야구방망이', icon: '🏏', after: 5, dmg: 100 / 5, cd: 0.8, dur: 0.5, reach: 2.8, radius: 0.6, long: false, power: 9, muscle: 0.08, stun: 0.35, stop: 0.17, shake: 0.12, fov: 12, flash: 0.45, ko: 0.28,
    idle: swingIdle, wind: swingWind, hit: swingHit, word: ['퍼어억!!', '까앙!!'],
    model: () => {
      const g = hand(false);
      const shape = [[0, -.17], [.035, -.17], [.02, -.14], [.018, .08], [.026, .3], [.047, .5], [.046, .66], [0, .68]].map(([r, y]) => new THREE.Vector2(r, y));
      part(g, new THREE.LatheGeometry(shape, 20), wood, 0, .04, -.02);
      part(g, new THREE.CylinderGeometry(.022, .022, .16, 14), std(0x1a1a1d, .9), 0, -.02, -.02);
      return g;
    } },
  { id: 'whip', name: '채찍', icon: '➰', after: 5, dmg: 100 / 9, cd: 0.3, dur: 0.3, reach: 4.0, radius: 0, long: true, power: 3.8, muscle: 0.4, stun: 0.14, stop: 0.045, shake: 0.035, fov: 4, flash: 0, ko: 0,
    idle: swingIdle, wind: swingWind, hit: swingHit, word: ['휘리릭!', '짜악!'],
    model: () => {
      const g = hand(false), leather = std(0x6b3c1e, .6);
      part(g, new THREE.CylinderGeometry(.019, .022, .2, 10), std(0x3a2112), 0, .1, -.02);
      const curve = new THREE.CatmullRomCurve3([[0, .2, -.02], [.02, .5, -.05], [-.18, .66, -.1], [-.34, .5, -.16], [-.3, .3, -.2], [-.42, .2, -.24]].map(p => new THREE.Vector3(...p)));
      part(g, new THREE.TubeGeometry(curve, 48, .009, 8), leather, 0, 0, 0);
      return g;
    } },
  { id: 'hammer', name: '망치', icon: '🔨', after: 5, dmg: 100 / 3, cd: 1.15, dur: 0.66, reach: 2.8, radius: 1.3, long: false, power: 11, muscle: 0.05, stun: 0.45, stop: 0.24, shake: 0.2, fov: 18, flash: 0.75, ko: 0.5,
    idle: swingIdle, wind: [.4, -.1, -.45, .9, -.3, -.6], hit: [-.05, -.28, -.6, -1.7, .2, .4], word: ['콰아앙!!', '쿠우웅!!'],
    model: () => {
      const g = hand(false);
      part(g, new THREE.CylinderGeometry(.022, .025, .66, 10), wood, 0, .22, -.02);
      part(g, new THREE.CylinderGeometry(.095, .095, .34, 20), std(0x8d929c, .3, .8), 0, .58, -.02, 0, 0, Math.PI / 2);
      for (const s of [-1, 1]) part(g, new THREE.CylinderGeometry(.103, .103, .05, 20), std(0x50545e, .4, .8), s * .17, .58, -.02, 0, 0, Math.PI / 2);
      return g;
    } },
  { id: 'leek', name: '대파', icon: '🌿', after: 5, dmg: 100 / 11, cd: 0.26, dur: 0.25, reach: 2.8, radius: 0, long: false, power: 3.2, muscle: 0.5, stun: 0.1, stop: 0.05, shake: 0.025, fov: 2, flash: 0, ko: 0,
    idle: swingIdle, wind: swingWind, hit: swingHit, word: ['파악!', '철썩!'],
    model: () => {
      const g = hand(false), white = std(0xf1efd8, .5), green = std(0x3f8a3a, .6);
      part(g, new THREE.CylinderGeometry(.028, .034, .3, 12), white, 0, .18, -.02);
      for (const [dx, tilt, len] of [[-.02, .12, .34], [.015, -.05, .4], [.035, -.22, .28]]) part(g, cap(.018, len), green, dx * 2, .34 + len / 2, -.02, 0, 0, tilt);
      return g;
    } },
  { id: 'yeontan', name: '연탄 던지기', icon: '⚫', after: 5, thrown: briquette, dmg: 100 / 6, cd: 0.75, dur: 0.4, reach: 8, radius: .55, long: false, power: 6.5, muscle: 0.2, stun: 0.28, stop: 0.12, shake: 0.08, fov: 7, flash: 0, ko: 0.15,
    idle: [.26, -.3, -.6, .2, 0, 0], wind: [.36, -.02, -.4, .9, 0, -.3], hit: [.05, -.12, -.75, -.9, 0, 0], word: ['퍼석!!', '와장창!'],
    model: () => { const g = hand(true); g.add(briquette()); return g; } },
  { id: 'saeujeot', name: '새우젓 던지기', icon: '🦐', after: 5, thrown: jeotjar, dmg: 100 / 7, cd: 0.6, dur: 0.36, reach: 8, radius: .55, long: false, power: 4.5, muscle: 0.34, stun: 0.22, stop: 0.08, shake: 0.05, fov: 5, flash: 0, ko: 0.1,
    idle: [.26, -.3, -.6, .2, 0, 0], wind: [.36, -.02, -.4, .9, 0, -.3], hit: [.05, -.12, -.75, -.9, 0, 0], word: ['촤아악!', '철푸덕!'],
    model: () => { const g = hand(true); g.add(jeotjar()); return g; } }
];

export function jeotjar() {
  const g = new THREE.Group(), brine = std(0xf0b9a2, .3), shrimp = std(0xe8826a, .35), lid = std(0xc9302c, .4, .3);
  part(g, new THREE.CylinderGeometry(.085, .075, .13, 24), brine, 0, .15, -.02);
  for (let i = 0; i < 16; i++) { const a = i * 2.4; part(g, new THREE.TorusGeometry(.017, .007, 6, 10, 3.9), shrimp, Math.cos(a) * .086, .1 + (i % 5) * .024, -.02 + Math.sin(a) * .086, 0, -a + Math.PI / 2, i); }
  part(g, new THREE.CylinderGeometry(.09, .09, .028, 24), lid, 0, .23, -.02);
  g.rotation.x = .35;
  return g;
}

export function briquette() {
  const g = new THREE.Group(), coal = std(0x1c1c1f, .95), hole = std(0x000000, 1);
  part(g, new THREE.CylinderGeometry(.095, .095, .12, 24), coal, 0, .15, -.02);
  const holes = [[0, 0], ...[0, 1, 2, 3, 4, 5].map(k => [Math.cos(k * Math.PI / 3) * .052, Math.sin(k * Math.PI / 3) * .052])];
  for (const [x, z] of holes) part(g, new THREE.CylinderGeometry(.014, .014, .122, 10), hole, x, .1515, z - .02);
  g.rotation.x = .5;
  return g;
}
