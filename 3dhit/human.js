// 액티브 래그돌 캐릭터: 관절 16개를 Verlet 물리로 움직이고, "근력(muscle)"만큼 목표 자세로 당긴다.
// muscle=1 서 있음 / 0.4 휘청 / 0 완전히 날아감
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const P = { pelvis: 0, chest: 1, neck: 2, head: 3, shL: 4, elL: 5, haL: 6, shR: 7, elR: 8, haR: 9, hipL: 10, knL: 11, ftL: 12, hipR: 13, knR: 14, ftR: 15 };
export { P };

const REST = [
  V(0, .95, 0), V(0, 1.30, 0), V(0, 1.50, 0), V(0, 1.68, .01),
  V(.21, 1.43, 0), V(.29, 1.14, 0), V(.31, .87, .04),
  V(-.21, 1.43, 0), V(-.29, 1.14, 0), V(-.31, .87, .04),
  V(.11, .91, 0), V(.125, .50, .02), V(.14, .07, 0),
  V(-.11, .91, 0), V(-.125, .50, .02), V(-.14, .07, 0)
];
const LINKS = [
  ['pelvis','chest'], ['chest','neck'], ['neck','head'], ['chest','head'],
  ['shL','shR'], ['shL','chest'], ['shR','chest'], ['shL','neck'], ['shR','neck'], ['shL','pelvis'], ['shR','pelvis'],
  ['hipL','hipR'], ['pelvis','hipL'], ['pelvis','hipR'], ['chest','hipL'], ['chest','hipR'],
  ['shL','elL'], ['elL','haL'], ['shR','elR'], ['elR','haR'],
  ['hipL','knL'], ['knL','ftL'], ['hipR','knR'], ['knR','ftR']
].map(([a, b]) => [P[a], P[b], REST[P[a]].distanceTo(REST[P[b]])]);
// 너무 접히거나 겹치지 않게 하는 최소 거리
const MINS = [['hipL','ftL',.42], ['hipR','ftR',.42], ['shL','haL',.22], ['shR','haR',.22], ['head','pelvis',.55], ['ftL','ftR',.16], ['knL','knR',.14]]
  .map(([a, b, d]) => [P[a], P[b], d]);

const MAT = new Map();
const mat = (color, rough = .75) => { const k = color + ':' + rough; if (!MAT.has(k)) MAT.set(k, new THREE.MeshStandardMaterial({ color, roughness: rough })); return MAT.get(k); };
// 관절별 충돌 반지름 (몸통·머리가 가구를 뚫지 않게)
const RAD = { 0: .16, 1: .18, 2: .1, 3: .12, 4: .09, 7: .09, 10: .09, 13: .09 };
const splatGeo = new THREE.SphereGeometry(.022, 8, 6);
const ringGeo = new THREE.TorusGeometry(.02, .008, 6, 14);           // 송송 썬 대파
const shrimpGeo = new THREE.TorusGeometry(.022, .0085, 6, 12, 3.9);  // 구부러진 새우
const goo = (color, roughness) => new THREE.MeshStandardMaterial({ color, roughness });
// 김치: 빨간 양념 + 녹색 배춧잎 조각, 연탄: 검댕
const SPLAT = { kimchi: [goo(0xd8260f, .25), goo(0xb81d0a, .25)], soot: [goo(0x121214, .95), goo(0x2a2a2e, .95)],
  leek: [goo(0x3f9a3a, .5), goo(0x8fcf5a, .5), goo(0xf3f2dc, .45)], shrimp: [goo(0xf2a58c, .3), goo(0xf7c4b0, .3), goo(0xe8876f, .3)] };
const SHAPE = { leek: ringGeo, shrimp: shrimpGeo };
const leaf = [goo(0x4f9a32, .55), goo(0x7cb83f, .55), goo(0xb9d66a, .55)];  // 배춧잎
const SHARED = new Set([splatGeo, ringGeo, shrimpGeo]);

function faceTexture(kind, glasses) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const line = (pts, w = 8, col = '#2a1a14') => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.lineWidth = w; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); };
  const dot = (x, y, rx, ry, col) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fillStyle = col; g.fill(); };
  const eyes = () => { for (const x of [86, 170]) { dot(x, 108, 19, 11, '#fff'); dot(x, 108, 8, 9, '#2a1a14'); line([x - 20, 102, x, 95, x + 20, 102], 5); } };
  if (kind === 'angry') { line([58, 68, 112, 90], 13); line([198, 68, 144, 90], 13); eyes(); dot(128, 188, 32, 20, '#57191a'); line([106, 177, 150, 177], 7, '#fff'); }
  else if (kind === 'smug') { line([62, 84, 110, 86], 11); line([146, 70, 196, 82], 11); eyes(); line([66, 104, 106, 104], 14, '#c99a7c'); line([150, 104, 190, 104], 14, '#c99a7c'); line([96, 190, 132, 193, 164, 174], 8, '#7a3b32'); }
  else if (kind === 'hurt') { line([62, 72, 108, 62], 11); line([194, 72, 148, 62], 11); line([68, 92, 104, 110, 68, 124], 10); line([188, 92, 152, 110, 188, 124], 10); dot(128, 192, 28, 32, '#4a1416'); dot(64, 150, 24, 16, 'rgba(220,50,40,.45)'); dot(192, 150, 24, 16, 'rgba(220,50,40,.45)'); }
  else if (kind === 'worry') { line([64, 82, 108, 74], 9); line([192, 82, 148, 74], 9); eyes(); dot(128, 188, 14, 11, '#6b2a26'); }
  else if (kind === 'wow') { line([64, 62, 108, 58], 9); line([192, 62, 148, 58], 9); eyes(); dot(128, 188, 22, 26, '#57191a'); }
  else if (kind === 'sorry') { line([62, 88, 108, 70], 11); line([194, 88, 148, 70], 11); line([66, 112, 108, 112], 9); line([148, 112, 190, 112], 9); line([98, 196, 128, 178, 158, 196], 8, '#7a3b32'); for (const x of [80, 176]) { dot(x, 140, 8, 18, 'rgba(120,200,255,.9)'); dot(x, 172, 6, 10, 'rgba(120,200,255,.8)'); } }
  else { line([64, 84, 108, 80], 9); line([148, 80, 192, 84], 9); eyes(); g.beginPath(); g.arc(128, 165, 34, .25, Math.PI - .25); g.lineWidth = 9; g.strokeStyle = '#7a3b32'; g.stroke(); }
  line([128, 118, 120, 150, 134, 152], 5, '#c08566');
  if (glasses) { g.lineWidth = 6; g.strokeStyle = '#222'; for (const x of [86, 170]) g.strokeRect(x - 30, 88, 60, 40); line([116, 104, 140, 104], 6, '#222'); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

const FACES = {};

export class Human {
  constructor(scene, look, x, z, yaw = 0, solids = []) {
    this.solids = solids;
    this.root = V(x, 0, z); this.yaw = yaw; this.scale = look.scale || 1;
    this.anchored = true; this.splats = []; this.bounds = [-4.85, 4.85, -4.85, 4.85]; this.sit = false; this.hop = 0; this.muscle = 1; this.stun = 0; this.pose = 'idle'; this.bow = 0; this.walk = 0; this.walking = false;
    this.pts = REST.map(() => ({ p: V(0, 0, 0), q: V(0, 0, 0) }));
    this.targets = REST.map(() => V(0, 0, 0));
    this.computeTargets(0);
    this.pts.forEach((o, i) => { o.p.copy(this.targets[i]); o.q.copy(o.p); });
    this.build(scene, look);
    this.update(1 / 60, 0);
  }

  build(scene, look) {
    const g = this.group = new THREE.Group(); scene.add(g);
    const skin = mat(look.skin || 0xd9a179, .65), top = mat(look.top, .82), pants = mat(look.pants || 0x2b3040), shoe = mat(0x17171a, .4), hair = mat(look.hair || 0x1d1612, .6);
    this.meshes = []; this.bones = [];
    const add = (geo, m, parent = g) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; o.receiveShadow = true; parent.add(o); if (parent === g) this.meshes.push(o); return o; };
    // 끝으로 갈수록 가늘어지는 팔다리 + 둥근 관절
    const limb = (a, b, r0, r1, m) => {
      const len = REST[P[a]].distanceTo(REST[P[b]]);
      const grp = new THREE.Group(); g.add(grp);
      const c = add(new THREE.CylinderGeometry(r1, r0, len, 16, 1), m, grp);
      const s0 = add(new THREE.SphereGeometry(r0, 16, 12), m, grp); s0.position.y = -len / 2;
      const s1 = add(new THREE.SphereGeometry(r1, 16, 12), m, grp); s1.position.y = len / 2;
      this.meshes.push(c, s0, s1);
      this.bones.push({ grp, a: P[a], b: P[b] });
    };
    for (const s of ['L', 'R']) {
      limb('sh' + s, 'el' + s, .075, .055, top); limb('el' + s, 'ha' + s, .052, .034, look.longSleeve ? top : skin);
      limb('hip' + s, 'kn' + s, .1, .068, pants); limb('kn' + s, 'ft' + s, .068, .048, pants);
    }
    limb('neck', 'head', .062, .056, skin);
    this.hands = ['haL', 'haR'].map(n => { const h = new THREE.Group(); g.add(h); const palm = add(new THREE.SphereGeometry(.05, 16, 12), skin, h); palm.scale.set(.85, 1.25, .6); this.meshes.push(palm); return { h, i: P[n], from: P[n] - 1 }; });
    this.feet = ['ftL', 'ftR'].map(n => { const m = add(new THREE.CapsuleGeometry(.062, .13, 6, 12), shoe); m.rotation.order = 'YXZ'; m.scale.set(1.05, 1, .8); return { m, i: P[n] }; });
    // 몸통: 단면을 돌려 만든 곡면
    const lathe = pts => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 28);
    const belly = look.belly || 1;
    this.torso = add(lathe([[0, -.2], [.15, -.19], [.158 * belly, -.06], [.165 * belly, .05], [.195, .2], [.205, .28], [.16, .345], [.07, .375], [0, .38]]), top);
    this.torso.geometry.scale(1.05, 1, .68);
    this.hips = add(lathe([[0, -.09], [.09, -.085], [.15, -.03], [.152 * belly, .1], [0, .12]]), pants);
    this.hips.geometry.scale(1, 1, .72);
    // 머리
    const head = this.head = new THREE.Group(); g.add(head);
    const skull = add(new THREE.SphereGeometry(.125, 32, 24), skin, head); skull.scale.set(.93, 1.12, .98); this.meshes.push(skull);
    for (const s of [-1, 1]) { const ear = add(new THREE.SphereGeometry(.028, 12, 8), skin, head); ear.position.set(s * .115, 0, -.005); ear.scale.set(.5, 1.2, .9); }
    if (look.style === 'perm') for (let i = 0; i < 26; i++) {
      const u = i * 2.4, k = .25 + (i / 26) * 1.45, z = Math.sin(k) * Math.sin(u);
      const curl = add(new THREE.SphereGeometry(.047, 10, 8), hair, head);
      curl.position.set(Math.sin(k) * Math.cos(u) * .125, Math.cos(k) * .14 + .012, Math.min(z, .35) * .125 - .012);
    }
    if (look.style === 'bald') {
      const ring = add(new THREE.SphereGeometry(.128, 24, 10, Math.PI * .95, Math.PI * 1.1, 1.15, .75), hair, head); ring.scale.set(.95, 1.1, 1);
    } else {
      const cap = add(new THREE.SphereGeometry(.132, 32, 16, 0, Math.PI * 2, 0, 1.15), hair, head); cap.scale.set(.95, 1.14, 1.03); cap.rotation.x = -.3;
      if (look.style === 'long') { const back = add(new THREE.CapsuleGeometry(.1, .2, 8, 16), hair, head); back.position.set(0, -.08, -.06); back.scale.set(1.2, 1, .6); }
    }
    this.faces = {};
    for (const k of ['angry', 'smug', 'hurt', 'sorry', 'happy', 'worry', 'wow']) this.faces[k] = FACES[k + !!look.glasses] ||= faceTexture(k, look.glasses);
    this.faceMat = new THREE.MeshStandardMaterial({ map: this.faces.smug, transparent: true, roughness: .7, depthWrite: false });
    const face = new THREE.Mesh(new THREE.SphereGeometry(.127, 32, 24, Math.PI / 2 - .9, 1.8, .72, 1.6), this.faceMat);
    face.scale.set(.93, 1.12, .98); head.add(face);
    if (look.phone) {
      this.phone = add(new THREE.BoxGeometry(.19, .1, .016), mat(0x101014, .25));
      this.phone.add(new THREE.Mesh(new THREE.BoxGeometry(.012, .012, .006), new THREE.MeshBasicMaterial({ color: 0xff3030 })));
      this.phone.children[0].position.set(.07, .025, .011);
    }
    if (look.cap) {
      const c = add(new THREE.SphereGeometry(.14, 24, 10, 0, Math.PI * 2, 0, 1.2), mat(look.cap, .7), head); c.position.y = .012; c.scale.set(.95, 1.1, 1.02); c.rotation.x = -.22;
      const brim = add(new THREE.BoxGeometry(.14, .014, .11), mat(look.cap, .7), head); brim.position.set(0, .082, .15);
    }
    if (look.shades) {
      for (const s of [-1, 1]) { const l = add(new THREE.BoxGeometry(.062, .038, .012), mat(0x0a0a0c, .1), head); l.position.set(s * .042, .016, .128); }
      add(new THREE.BoxGeometry(.03, .008, .008), mat(0x0a0a0c, .1), head).position.set(0, .024, .13);
    }
    if (look.cig) {
      this.cig = new THREE.Group(); head.add(this.cig);
      const c = add(new THREE.CylinderGeometry(.007, .007, .075, 8), mat(0xf5f5f0), this.cig); c.rotation.x = Math.PI / 2; c.position.set(.025, -.062, .15);
      add(new THREE.SphereGeometry(.008, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff6a20 }), this.cig).position.set(.025, -.062, .19);
    }
    if (look.tie) { const t = new THREE.Mesh(new THREE.BoxGeometry(.05, .34, .012), mat(look.tie)); t.position.set(0, .09, .14); this.torso.add(t); }
    if (look.bib) { const b = new THREE.Mesh(new THREE.BoxGeometry(.2, .16, .012), mat(0xffffff)); b.position.set(0, .1, .14); this.torso.add(b); }
    if (look.pregnant) { const b = new THREE.Mesh(new THREE.SphereGeometry(.14, 20, 14), top); b.position.set(0, -.04, .08); this.torso.add(b); }
    if (look.apron) { const a = new THREE.Mesh(new THREE.BoxGeometry(.27, .46, .02), mat(look.apron)); a.position.set(0, -.04, .122); this.torso.add(a); }
  }

  // 김치 양념: 얼굴(가끔 옷)에 고춧가루 자국이 쌓인다
  splat(kind = 'kimchi') {
    const mats = SPLAT[kind], big = kind === 'soot' ? 1.5 : kind === 'kimchi' ? 1.6 : 1;
    for (let i = 0; i < 9; i++) {
      const face = i < 7, m = new THREE.Mesh(SHAPE[kind] && i % 4 !== 3 ? SHAPE[kind] : splatGeo, mats[Math.random() * mats.length | 0]);
      const isLeaf = kind === 'kimchi' && i % 3 === 1;      // 셋 중 하나는 배춧잎
      if (isLeaf) m.material = leaf[Math.random() * leaf.length | 0];
      if (face) {
        const a = (Math.random() - .5) * 1.9, b = (Math.random() - .5) * 1.7;
        m.position.set(Math.sin(a) * Math.cos(b) * .12, Math.sin(b) * .14, Math.cos(a) * Math.cos(b) * .126);
        this.head.add(m);
      } else { m.position.set((Math.random() - .5) * .26, Math.random() * .3 - .05, .13); this.torso.add(m); }
      const s = (.35 + Math.random() * .8) * big;
      if (m.geometry === splatGeo) m.scale.set(s, s * (.6 + Math.random()), .35);
      else { m.scale.setScalar(.8 + Math.random() * .5); m.rotation.z = Math.random() * 6.3; if (face) m.position.multiplyScalar(1.05); }
      if (isLeaf) { m.scale.set(1.3 + Math.random() * .7, .65 + Math.random() * .5, .3); m.rotation.z = Math.random() * 6.3; if (face) m.position.multiplyScalar(1.07); }
      this.splats.push(m);
      if (this.splats.length > 70) { const old = this.splats.shift(); old.parent.remove(old); }
    }
  }

  dispose() {
    this.group.parent?.remove(this.group);
    this.group.traverse(o => { if (o.isMesh && !SHARED.has(o.geometry)) o.geometry.dispose(); });
  }

  setFace(k) { if (this.faceMat.map !== this.faces[k]) { this.faceMat.map = this.faces[k]; } }

  computeTargets(t) {
    const b = this.bow, hipY = .91, cos = Math.cos(b * 1.45), sin = Math.sin(b * 1.45);
    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw);
    for (let i = 0; i < REST.length; i++) {
      const v = this.targets[i].copy(REST[i]);
      if (i < P.hipL) {                    // 상체
        if (this.pose === 'angry') {
          if (i === P.elR) v.set(-.33, 1.22, .14);
          if (i === P.haR) v.set(-.2, 1.36 + Math.sin(t * 9) * .05, .34);
        }
        if (this.pose === 'give') {        // 두 손으로 공손히
          if (i === P.elL) v.set(.2, 1.14, .16); if (i === P.elR) v.set(-.2, 1.14, .16);
          if (i === P.haL) v.set(.05, 1.14, .42); if (i === P.haR) v.set(-.05, 1.14, .42);
        }
        const sd = i <= P.haL ? 1 : -1, elbow = i === P.elL || i === P.elR, hand = i === P.haL || i === P.haR;
        if (elbow || hand) {
          const set = (e, h) => v.set((elbow ? e : h)[0] * sd, (elbow ? e : h)[1], (elbow ? e : h)[2]);
          if (this.pose === 'cheer') set([.37, 1.6, .05], [.36, 1.86 + Math.sin(t * 13 + sd) * .09, .1]);
          else if (this.pose === 'clap') set([.29, 1.18, .17], [.03 + Math.abs(Math.sin(t * 11)) * .17, 1.32, .38]);
          else if (this.pose === 'film') set([.27, 1.2, .2], [.06, 1.47, .36]);
          else if (this.pose === 'fold') set([.27, 1.18, .08], [-.08, 1.2 + sd * .03, .21]);
          else if (this.pose === 'thumb' && sd < 0) set([.27, 1.22, .2], [.22, 1.44 + Math.sin(t * 7) * .04, .42]);
          else if (this.pose === 'point' && sd < 0) set([.22, 1.38, .27], [.14, 1.4 + Math.sin(t * 9) * .08, .54]);
          else if (this.pose === 'whisper' && sd < 0) set([.25, 1.27, .15], [.06, 1.55, .17]);
        }
        if (i !== P.pelvis) v.y += Math.sin(t * 2.2) * .006;
        const dy = v.y - hipY, dz = v.z;   // 골반 기준 인사
        v.y = hipY + dy * cos - dz * sin; v.z = dz * cos + dy * sin;
      }
      if (this.sit) {
        if (i <= P.haR) v.y -= .38;
        if (i === P.hipL || i === P.hipR) v.y = .55;
        if (i === P.knL || i === P.knR) { v.y = .53; v.z = .4; }
        if (i === P.ftL || i === P.ftR) v.z = .46;
      }
      if (this.walking) {
        const side = (i >= P.hipL && i <= P.ftL) || (i >= P.shL && i <= P.haL) ? 1 : -1;
        const swing = Math.sin(this.walk) * side;
        if (i === P.ftL || i === P.ftR) { v.z += swing * .3; v.y += Math.max(0, Math.cos(this.walk) * side) * .13; }
        if (i === P.knL || i === P.knR) v.z += swing * .15 + .05;
        if ((i === P.haL || i === P.haR) && this.pose !== 'give') v.z -= swing * .2;
      }
      v.multiplyScalar(this.scale);
      v.y += this.hop;
      const x = v.x, z = v.z;
      v.x = this.root.x + x * cy + z * sy;
      v.z = this.root.z - x * sy + z * cy;
    }
  }

  // 타격: 맞은 지점에 가까운 관절일수록 강하게 밀린다
  impulse(point, dir, power, muscle, stun) {
    for (const o of this.pts) {
      const w = Math.max(.18, 1 - o.p.distanceTo(point) / .85);
      o.q.addScaledVector(dir, -power * w * w / 240);
    }
    this.muscle = Math.min(this.muscle, muscle);
    this.stun = Math.max(this.stun, stun);
  }

  step(h) {
    const m = this.muscle, a = new THREE.Vector3(), vel = new THREE.Vector3();
    for (let i = 0; i < this.pts.length; i++) {
      const o = this.pts[i];
      vel.subVectors(o.p, o.q).divideScalar(h);
      a.set(0, -9.8 * (1 - m), 0);
      if (m > 0) a.addScaledVector(new THREE.Vector3().subVectors(this.targets[i], o.p), 190 * m).addScaledVector(vel, -17 * m);
      vel.addScaledVector(a, h).multiplyScalar(.998);
      o.q.copy(o.p); o.p.addScaledVector(vel, h);
      if (this.anchored) {          // 밀려나지 않고 제자리에서 휘청인다 (쓰러질 때만 넓게 허용)
        const lim = m < .25 ? .9 : .24, t = this.targets[i], dx = o.p.x - t.x, dz = o.p.z - t.z, d = Math.hypot(dx, dz);
        if (d > lim) { const nx = t.x + dx / d * lim, nz = t.z + dz / d * lim; o.q.x += nx - o.p.x; o.q.z += nz - o.p.z; o.p.x = nx; o.p.z = nz; }
      }
    }
    const d = new THREE.Vector3();
    for (let it = 0; it < 3; it++) {
      for (const [i, j, len] of LINKS) {
        const A = this.pts[i].p, B = this.pts[j].p; d.subVectors(B, A);
        const l = d.length() || 1e-6; d.multiplyScalar((l - len * this.scale) / l * .5);
        A.add(d); B.sub(d);
      }
      for (const [i, j, min] of MINS) {
        const A = this.pts[i].p, B = this.pts[j].p; d.subVectors(B, A);
        const l = d.length() || 1e-6, k = min * this.scale;
        if (l < k) { d.multiplyScalar((l - k) / l * .5); A.add(d); B.sub(d); }
      }
      for (let i = 0; i < this.pts.length; i++) this.collide(this.pts[i], RAD[i] || .065);
    }
  }

  collide(o, r) {
    const p = o.p;
    if (p.y < r) { p.y = r; o.q.x += (p.x - o.q.x) * .2; o.q.z += (p.z - o.q.z) * .2; }
    const B = this.bounds; p.x = Math.max(B[0], Math.min(B[1], p.x)); p.z = Math.max(B[2], Math.min(B[3], p.z));
    for (const b of this.solids) {
      if (p.x < b.min.x - r || p.x > b.max.x + r || p.z < b.min.z - r || p.z > b.max.z + r || p.y > b.max.y + r) continue;
      const push = [p.x - (b.min.x - r), b.max.x + r - p.x, p.z - (b.min.z - r), b.max.z + r - p.z, b.max.y + r - p.y];
      const k = push.indexOf(Math.min(...push));
      if (k === 0) p.x = b.min.x - r; else if (k === 1) p.x = b.max.x + r; else if (k === 2) p.z = b.min.z - r; else if (k === 3) p.z = b.max.z + r; else { p.y = b.max.y + r; o.q.lerp(p, .15); }
    }
  }

  update(dt, t, facePoint) {
    if (this.stun > 0) this.stun -= dt;
    else if (this.muscle < 1) this.muscle = Math.min(1, this.muscle + dt * (this.muscle < .2 ? 1.5 : 2.6));
    const pel = this.pts[P.pelvis].p;
    if (this.muscle < .5 && !this.anchored) { this.root.x = pel.x; this.root.z = pel.z; }   // 날아간 자리에서 일어난다
    if (facePoint && this.muscle > .3) {
      const want = Math.atan2(facePoint.x - this.root.x, facePoint.z - this.root.z);
      const diff = Math.atan2(Math.sin(want - this.yaw), Math.cos(want - this.yaw));
      this.yaw += diff * Math.min(1, dt * 6);
    }
    this.computeTargets(t);
    const n = Math.max(1, Math.ceil(dt * 240));
    if (dt > 0) for (let i = 0; i < n; i++) this.step(dt / n);
    this.sync();
  }

  sync() {
    const p = i => this.pts[i].p, up = new THREE.Vector3(), right = new THREE.Vector3(), fwd = new THREE.Vector3(), m = new THREE.Matrix4(), Y = V(0, 1, 0);
    for (const b of this.bones) {
      up.subVectors(p(b.b), p(b.a));
      b.grp.position.copy(p(b.a)).addScaledVector(up, .5);
      b.grp.quaternion.setFromUnitVectors(Y, up.normalize());
      b.grp.scale.setScalar(this.scale);
    }
    const basis = (obj, from, to, l, r) => {
      up.subVectors(p(to), p(from)).normalize();
      right.subVectors(p(l), p(r));
      fwd.crossVectors(right, up).normalize(); right.crossVectors(up, fwd);
      obj.quaternion.setFromRotationMatrix(m.makeBasis(right, up, fwd));
      obj.scale.setScalar(this.scale);
    };
    basis(this.torso, P.pelvis, P.neck, P.shL, P.shR);
    this.torso.position.copy(p(P.chest)).lerp(p(P.pelvis), .25);
    basis(this.hips, P.pelvis, P.chest, P.hipL, P.hipR);
    this.hips.position.copy(p(P.pelvis));
    basis(this.head, P.neck, P.head, P.shL, P.shR);
    this.head.position.copy(p(P.head)).addScaledVector(up, .025 * this.scale);
    for (const h of this.hands) {
      up.subVectors(p(h.i), p(h.from)).normalize();
      h.h.position.copy(p(h.i)).addScaledVector(up, .04);
      h.h.quaternion.setFromUnitVectors(Y, up);
    }
    for (const f of this.feet) {
      f.m.position.copy(p(f.i)); f.m.position.z += Math.cos(this.yaw) * .055; f.m.position.x += Math.sin(this.yaw) * .055;
      f.m.rotation.set(Math.PI / 2, this.yaw, 0);
    }
    if (this.phone) {
      this.phone.visible = this.pose === 'film';
      this.phone.position.copy(p(P.haL)).add(p(P.haR)).multiplyScalar(.5); this.phone.position.y += .045;
      this.phone.rotation.set(0, this.yaw, 0);
    }
    this.group.updateMatrixWorld(true);
  }

  get center() { return this.pts[P.chest].p; }
}
