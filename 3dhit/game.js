// 게임 진행: 타이틀 → 선택 → 상황 → (미니액션) → 설전 → 연타 → 90도 사과 엔딩 → 결과
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Human, P } from './human.js';
import { build, updateLoose, signTex, std } from './world.js';
import { WEAPONS, poseKick } from './weapons.js';
import { STAGES, PARTS } from './stages.js';
import { walkTo, nearest, free } from './nav.js';
import { Crowd } from './cheer.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const $ = s => document.querySelector(s);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sfx = SFX;
const TEST = new URLSearchParams(location.search).has('test');   // ?test=1 → 전 스테이지·무기 개방

const SAVE_KEY = 'villain3d-save-v1';
let save = { cleared: 0, best: {}, stars: {} };
try { Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY)) || {}); } catch (e) {}
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} };

// ───────── 렌더러 ─────────
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .95;
renderer.autoClear = false;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x222228);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
const camera = new THREE.PerspectiveCamera(70, 1, .05, 80); camera.rotation.order = 'YXZ';
const hemi = new THREE.HemisphereLight(0xfff6e8, 0x55504a, .55); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1dc, 1.5);
sun.position.set(2, 7, 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -9 }); sun.shadow.bias = -.0005; sun.shadow.normalBias = .02;
scene.add(sun);
const pool = Array.from({ length: 10 }, () => { const l = new THREE.PointLight(0xffffff, 0, 1, 1.5); scene.add(l); return l; });
scene.fog = new THREE.Fog(0x222228, 900, 1000);

const vScene = new THREE.Scene(); vScene.environment = scene.environment; vScene.environmentIntensity = .5;
const vCam = new THREE.PerspectiveCamera(60, 1, .01, 5);
vScene.add(new THREE.HemisphereLight(0xffffff, 0x665544, .9));
const vl = new THREE.DirectionalLight(0xfff1dc, 1.4); vl.position.set(1, 2, 1); vScene.add(vl);
const models = {};
for (const w of WEAPONS) { models[w.id] = w.model(); models[w.id].visible = false; vScene.add(models[w.id]); }

function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = vCam.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix(); vCam.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// ───────── 상태 ─────────
let flash = 0, state = 'title', now = 0, stateT = 0, hitstop = 0, shake = 0, fovKick = 0;
let st = null, R = null;                  // 현재 스테이지 / 진행 데이터
let group = null, world = null, crowd = null;
let weapon = 'hand', swing = 1, swingSide = 1, cool = 0, pending = null;
const player = { pos: V(0, 1.62, 1.3), yaw: 0, pitch: -.14 };
const screen = $('#screen');

const unlockedCount = () => TEST ? 99 : st ? Math.max(save.cleared, st.no - 1) : save.cleared;
const available = () => WEAPONS.filter(w => unlockedCount() >= w.after || w.id === st?.forceWeapon).map(w => w.id);

function show(html, cls = '') { screen.className = 'screen ' + cls; screen.innerHTML = `<div class="panel">${html}</div>`; }
const hide = () => screen.classList.add('hidden');
const on = (sel, fn) => screen.querySelectorAll(sel).forEach(b => b.addEventListener('click', () => { sfx.init(); sfx.pick(); fn(b); }));
const say = (s, t = 1.6) => { const e = $('#say'); e.textContent = s; e.classList.remove('hidden'); R.sayT = t; };
const banner = (s, t = 1.5) => { $('#banner').textContent = s; if (R) R.bannerT = t; };

// ───────── 스테이지 로드 ─────────
function unload() {
  if (!group) return;
  R?.villains.forEach(v => v.h.dispose());
  crowd?.humans.forEach(h => h.dispose());
  group.traverse(o => { if (o.isMesh || o.isInstancedMesh) o.geometry.dispose(); });
  scene.remove(group); group = world = crowd = null;
  $('#bubbles').innerHTML = ''; fx.length = 0;
}

function load(i) {
  unload();
  st = STAGES[i];
  group = new THREE.Group(); scene.add(group);
  world = build(st.bg, group);
  scene.background.set(world.sky);
  scene.fog.color.set(world.sky); scene.fog.near = world.outdoor ? 14 : 900; scene.fog.far = world.outdoor ? 45 : 1000;
  scene.environmentIntensity = .45 * world.dim * (world.night ? .5 : 1);
  hemi.intensity = .55 * (world.night ? .7 : world.dim);
  sun.intensity = world.night ? .45 : world.outdoor ? 2 : 1.3 * world.dim;
  crowd = new Crowd(group, camera, world, st, sfx);
  R = { villains: [], score: 0, combo: 0, comboT: 0, maxCombo: 0, peace: 100, talkOk: 0, finishT: 0, sayT: 0, bannerT: 0,
        time: st.timeLimit || 0, spawned: 0, spawnT: 1, downed: 0, placed: [], dropped: [], done: false, endT: 0 };
  if (!st.wave) spawnVillains();
  Object.assign(player, { yaw: 0, pitch: -.14 }); player.pos.set(0, 1.62, Math.min(1.3, world.bounds[3] - .5));
    weapon = st.forceWeapon || (st.wave && available().includes('whip') ? 'whip' : available().includes(weapon) ? weapon : 'hand');
  buildWeaponBar();
  // 9단계: 카운터 앞에 던져진 돈
  if (st.no === 9) for (let k = 0; k < 4; k++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(.17, .004, .08), new THREE.MeshStandardMaterial({ map: signTex('50000 ₩', '#6b4a10', '#f2dc8a', 256, 112), roughness: .8 }));
    m.position.set(rand(-.5, .6), .006 + k * .002, rand(-2.1, -1.6)); m.rotation.y = rand(0, 6); group.add(m); R.dropped.push(m);
  }
}

function makeVillain(def, x, z, extra = {}) {
  const h = new Human(group, def.look, ...nearest(world, x, z, .2), 0, world.solids);
  h.bounds = world.bounds;
  return { h, name: def.name, look: def.look, hp: def.hp, dmg: 0, done: false, gone: false, last: 0, sayT: 0, el: null, ...extra };
}
function spawnVillains() {
  const n = st.villains.length;
  const spots = { 1: [[0, -1.35]], 2: [[-.6, -1.4], [.7, -1.5]], 3: [[-1.05, -1.5], [0, -1.25], [1.05, -1.6]], 4: [[0, -2.3], [-1.2, -1.4], [0, -1.1], [1.2, -1.45]] }[n];
  R.villains = st.villains.map((d, i) => makeVillain(d, spots[i][0], spots[i][1], { boss: st.minionsFirst && i === 0 }));
}

// ───────── 화면들 ─────────
function title() {
  state = 'title'; $('#hud').classList.add('hidden'); sfx.bgm(false);
  if (!group) { load(Math.min(20, save.cleared)); player.pos.set(1.7, 1.6, 1.6); player.yaw = .5; }
  show(`<h1 class="logo">빌런 퇴치</h1><p>말싸움으로 기선제압 · 연타로 반성 게이지 100%<br>21개 스테이지 · 무기 15종</p>
    <button class="primary big" id="go">▶ 시작하기</button>
    <div class="credit"><b>제작자 : 디삼대디</b><span><a href="https://d3dad.com" target="_blank" rel="noopener">https://d3dad.com</a></span></div>`, 'clear');
  on('#go', select);
}

function select() {
  state = 'select'; $('#hud').classList.add('hidden'); sfx.bgm(false); $('#bubbles').innerHTML = '';
  if (crowd) crowd.members.forEach(m => { m.el = null; m.sayT = 0; });
  const open = i => TEST || i <= save.cleared;
  let body = '';
  STAGES.forEach((s, i) => {
    if (PARTS[s.no]) body += `${s.no > 1 ? '</div>' : ''}<div class="part">${PARTS[s.no]}</div><div class="grid">`;
    const stars = save.stars[s.no] ? '★'.repeat(save.stars[s.no]) : '';
    body += `<button class="card ${save.stars[s.no] ? 'done' : ''}" data-i="${i}" ${open(i) ? '' : 'disabled'}><b>STAGE ${s.no} ${stars}</b>${open(i) ? s.title : '🔒 잠김'}</button>`;
  });
  show(`<header><h2>스테이지 선택</h2><span>${WEAPONS.filter(w => TEST || save.cleared >= w.after).map(w => w.icon).join(' ')}</span>
    <button id="reset">기록 삭제</button></header>${body}</div>`, 'select');
  on('.card', b => intro(+b.dataset.i));
  on('#reset', b => {
    if (b.dataset.sure) { save = { cleared: 0, best: {}, stars: {} }; persist(); select(); }
    else { b.dataset.sure = 1; b.textContent = '한 번 더 누르면 삭제'; }
  });
}

function intro(i) {
  load(i); state = 'intro'; stateT = 0; $('#hud').classList.add('hidden');
  show(`<span class="tag">STAGE ${st.no} · ${st.place}</span><h2>${st.title}</h2><p>${st.situation}</p>
    <p class="small">PC: <b>WASD</b> 이동 · <b>드래그</b> 시점 · <b>클릭/스페이스</b> 타격 · <b>1~7</b> 무기<br>폰: 왼쪽 원 이동 · 밀어서 시점 · 톡 눌러 타격</p>
    <button id="back">← 목록</button> <button class="primary big" id="go">참교육 시작!</button>`, 'bottom');
  on('#back', select);
  on('#go', () => { sfx.bgm(true); talk(0); });
}

// ── 설전 ──
function talk(r) {
  state = 'talk'; stateT = 0; $('#hud').classList.add('hidden');
  const q = st.talk[r];
  const ch = q.choices.map(c => ({ t: c[0], ok: c[1], reply: c[2] })).sort(() => Math.random() - .5);
  R.villains.forEach(v => { v.h.pose = 'angry'; v.h.setFace('smug'); });
  crowd.talk(null);
  show(`<p class="quote">${st.talk.length > 1 ? `(${r + 1}/${st.talk.length}) ` : ''}“${q.say}”</p>
    <div class="list">${ch.map((c, i) => `<button data-i="${i}">${c.t}</button>`).join('')}</div>`, 'bottom');
  on('button', b => {
    const c = ch[+b.dataset.i];
    if (c.reply.includes('@#%')) sfx.beep(); else c.ok ? sfx.good() : sfx.bad();
    crowd.talk(c.ok ? 'win' : 'lose');
    if (c.ok) { R.talkOk++; R.score += 500; R.villains.forEach(v => { v.dmg += v.hp * .12; v.h.impulse(v.h.center, V(0, 0, -1), 1.6, .7, .1); }); }
    else R.peace -= 15;
    show(`<p class="quote">“${c.reply}”</p><p>${c.ok ? '💥 기선제압 성공! 반성 게이지 +12%' : '😤 기선제압 실패… 평화도 -15'}</p>
      <button class="primary" id="go">${r + 1 < st.talk.length ? '계속 ▶' : '👊 참교육 타임'}</button>`, 'bottom');
    on('#go', () => r + 1 < st.talk.length ? talk(r + 1) : fight());
  });
}

function fight() {
  state = 'fight'; stateT = 0; hide(); $('#hud').classList.remove('hidden'); $('#finish').classList.add('hidden'); sfx.bgm(true);
  R.villains.forEach(v => { v.h.setFace('angry'); v.last = now; });
  crowd.fight();
  banner(st.wave ? '마라토너가 몰려온다! 쓸어버리세요!' : st.timeLimit ? '초록불 전에 제압!' : st.minionsFirst ? '쫄병부터 눕혀라!' : st.forceWeapon ? '회초리를 빼앗았다!' : '두들겨 패서 반성시키세요!', 2);
  hud();
}

function fail(msg) {
  state = 'fail'; sfx.bad(); sfx.bgm(false); $('#hud').classList.add('hidden');
  show(`<h2>😵 퇴치 실패</h2><p>${msg}<br>빌런을 방치하지 말고 번갈아 빠르게 혼내 주세요!</p><button id="back">← 목록</button> <button class="primary big" id="re">다시 도전</button>`, 'bottom');
  on('#back', select); on('#re', () => intro(st.no - 1));
}

// ───────── 무기 ─────────
function buildWeaponBar() {
  const av = available();
  $('#weapons').innerHTML = WEAPONS.map((w, i) => `<button data-w="${w.id}" ${av.includes(w.id) ? '' : 'disabled'} class="${w.id === weapon ? 'on' : ''}"><span>${av.includes(w.id) ? w.icon : '🔒'}</span>${w.name}</button>`).join('');
  $('#weapons').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { sfx.init(); setWeapon(b.dataset.w); b.blur(); }));
}
function setWeapon(id) {
  if (!available().includes(id)) return;
  weapon = id; swing = 1; pending = null;
  $('#weapons').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.w === id));
}
function animateWeapon(dt, t) {
  const W = WEAPONS.find(w => w.id === weapon);
  swing = Math.min(1, swing + dt / W.dur);
  for (const [k, m] of Object.entries(models)) m.visible = k === weapon && (state === 'fight' || state === 'talk');
  if (W.thrown) models[W.id].children.at(-1).visible = !flying.length;
  if (weapon === 'foot') { poseKick(models.foot, swing, Math.min(1, camera.aspect / 1.4), t); models.foot.position.set(0, 0, 0); models.foot.rotation.set(0, 0, 0); models.foot.scale.setScalar(1); return; }
  const lerp = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  let p = W.idle;
  if (swing < 1) {
    if (swing < .22) p = lerp(W.idle, W.wind, swing / .22);
    else if (swing < .42) p = lerp(W.wind, W.hit, ((swing - .22) / .2) ** .6);
    else p = lerp(W.hit, W.idle, (swing - .42) / .58);
  }
  const mirror = W.mirror ? swingSide : 1, narrow = Math.min(1, camera.aspect / 1.4), k = W.scale || .66, m = models[weapon];
  m.position.set(p[0] * mirror * narrow, p[1] + Math.sin(t * 2.4) * .005, p[2]);
  m.rotation.set(p[3], p[4] * mirror, p[5] * mirror);
  m.scale.set(k * mirror, k, k);
}

// ───────── 이펙트 ─────────
const fx = [];
const texOf = draw => { const c = document.createElement('canvas'); c.width = c.height = 128; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const burstTex = texOf(g => {
  g.translate(64, 64); g.fillStyle = '#fff3a0';
  g.beginPath(); for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, r = i % 2 ? 20 : 62; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 18, 0, 7); g.fill();
});
const words = {};
const wordTex = s => words[s] ||= texOf(g => {
  g.font = '900 42px "Malgun Gothic",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 12; g.lineJoin = 'round'; g.strokeStyle = '#8c1712'; g.strokeText(s, 64, 64); g.fillStyle = '#ffe14d'; g.fillText(s, 64, 64);
});
function sprite(tex, pos, size, life, vel, grow = 0) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  s.position.copy(pos); s.scale.setScalar(size); group.add(s);
  fx.push({ o: s, life, t: 0, vel, grow, grav: 0, own: true });
}
const chipGeo = new THREE.SphereGeometry(.014, 6, 4), chipMat = new THREE.MeshBasicMaterial({ color: 0xfff1b0 }), keyGeo = new THREE.BoxGeometry(.05, .02, .05), keyMat = std(0xeeeef2);
const sauceMat = new THREE.MeshBasicMaterial({ color: 0xd8260f }), coalMat = new THREE.MeshBasicMaterial({ color: 0x17171a }), leekMat = new THREE.MeshBasicMaterial({ color: 0x6fbf45 }), jeotMat = new THREE.MeshBasicMaterial({ color: 0xf2a58c });
function sparks(pos, dir, n, keys, red) {
  for (let i = 0; i < n; i++) {
    const o = new THREE.Mesh(keys && i % 2 ? keyGeo : chipGeo, red ? red : keys && i % 2 ? keyMat : chipMat); if (red) o.scale.setScalar(rand(1, 2.2)); o.position.copy(pos); group.add(o);
    fx.push({ o, life: keys ? rand(.6, 1.2) : rand(.25, .55), t: 0, vel: V(rand(-2, 2), rand(-1, 3), rand(-2, 2)).addScaledVector(dir, 2), grow: 0, grav: 9 });
  }
}
function updateFx(dt) {
  for (let i = fx.length - 1; i >= 0; i--) {
    const f = fx[i]; f.t += dt;
    f.vel.y -= f.grav * dt; f.o.position.addScaledVector(f.vel, dt);
    if (f.grow) f.o.scale.addScalar(f.grow * dt);
    if (f.own) f.o.material.opacity = Math.min(1, (1 - f.t / f.life) * 2);
    if (f.t >= f.life) { group?.remove(f.o); if (f.own) f.o.material.dispose(); fx.splice(i, 1); }
  }
}

// ───────── 타격 ─────────
const ray = new THREE.Raycaster();
const locked = v => v.boss && R.villains.some(o => !o.boss && !o.done);
function attack(ndc) {
  if (state !== 'fight' || cool > 0) return;
  const W = WEAPONS.find(w => w.id === weapon);
  cool = W.cd; swing = 0; swingSide = W.mirror ? -swingSide : 1;
  pending = { t: W.dur * .36, ndc: ndc.clone(), W };
  sfx.whoosh();
}
// 파리채: 맞은 자리에서 파리가 몇 마리 날아올라 윙윙 맴돈다
const flyGeo = new THREE.SphereGeometry(.022, 10, 8), wingGeo = new THREE.CircleGeometry(.024, 10);
const flyMat = new THREE.MeshBasicMaterial({ color: 0x111114 }), eyeMat = new THREE.MeshBasicMaterial({ color: 0xb3261e });
const wingMat = new THREE.MeshBasicMaterial({ color: 0xe8f4ff, transparent: true, opacity: .75, side: THREE.DoubleSide, depthWrite: false });
let flies = [];
function addFlies(h, n) {
  for (let i = 0; i < n; i++) {
    const o = new THREE.Group(), body = new THREE.Mesh(flyGeo, flyMat); body.scale.set(.8, .8, 1.3); o.add(body);
    for (const sx of [-1, 1]) { const e = new THREE.Mesh(flyGeo, eyeMat); e.scale.setScalar(.4); e.position.set(sx * .011, .008, .026); o.add(e); }
    const wings = [-1, 1].map(sx => { const w = new THREE.Mesh(wingGeo, wingMat); w.position.set(sx * .025, .02, -.004); w.scale.set(1, .6, 1); w.rotation.x = -Math.PI / 2; o.add(w); return w; });
    o.position.copy(h.pts[P.head].p); scene.add(o);
    flies.push({ o, wings, h, world, t: 0, life: rand(2.2, 3.2), a: rand(0, 6.3), sp: rand(4, 7) * (Math.random() < .5 ? -1 : 1), r: rand(.24, .46), y: rand(-.12, .26) });
  }
  while (flies.length > 14) scene.remove(flies.shift().o);
}
function updateFlies(dt) {
  flies = flies.filter(f => {
    f.t += dt;
    if (f.t > f.life || f.world !== world) { scene.remove(f.o); return false; }
    f.a += f.sp * dt;
    const c = f.h.pts[P.head].p, out = Math.min(1, f.t * 3), away = Math.max(0, f.t - f.life + .5) * 3;   // 끝에는 위로 달아난다
    const x = c.x + Math.cos(f.a) * (f.r + away) * out, z = c.z + Math.sin(f.a) * (f.r + away) * out;
    const y = c.y + (f.y + Math.sin(f.t * 11 + f.sp) * .07) * out + away;
    f.o.lookAt(x, y, z); f.o.position.set(x + rand(-.012, .012), y + rand(-.012, .012), z);
    f.wings.forEach((w, i) => w.rotation.y = Math.sin(f.t * 90) * .7 * (i ? 1 : -1));
    return true;
  });
}

// 던지는 무기: 손을 떠나 날아간 뒤에 맞는다
let flying = [];
function toss(p) {
  camera.updateMatrixWorld();
  ray.setFromCamera(p.ndc, camera);
  const hit = ray.intersectObjects(R.villains.filter(v => !v.gone).flatMap(v => v.h.meshes), false)[0];
  const to = hit ? hit.point.clone() : ray.ray.at(3.5, V(0, 0, 0));
  const from = camera.localToWorld(V(.2, -.18, -.55));
  const o = p.W.thrown(); o.scale.setScalar(1.4); scene.add(o);
  flying.push({ o, from, to, t: 0, sec: Math.max(.12, from.distanceTo(to) / 13), p, world });
}
function updateToss(dt) {
  flying = flying.filter(f => {
    f.t += dt / f.sec;
    const k = Math.min(1, f.t);
    f.o.position.lerpVectors(f.from, f.to, k); f.o.position.y += Math.sin(k * Math.PI) * .25; f.o.rotation.x += dt * 14;
    if (k < 1 && f.world === world) return true;
    scene.remove(f.o);
    if (f.world === world && state === 'fight') resolveHit(f.p);
    return false;
  });
}

function resolveHit({ ndc, W }) {
  camera.updateMatrixWorld();
  ray.setFromCamera(ndc, camera);
  const reach = W.reach + (st.wave ? 1.2 : 0);
  let main = null, point = null, dist = 1e9;
  for (const v of R.villains) {
    if (v.gone || (st.wave && v.done)) continue;
    let p = ray.intersectObjects(v.h.meshes, false)[0]?.point;
    if (!p) for (const j of [P.head, P.chest, P.pelvis, P.knL, P.knR]) if (ray.ray.distanceToPoint(v.h.pts[j].p) < .26) { p = v.h.pts[j].p.clone(); break; }
    if (p && camera.position.distanceTo(p) < dist) { main = v; point = p; dist = camera.position.distanceTo(p); }
  }
  const fwd = camera.getWorldDirection(V(0, 0, 0));
  const right = V(0, 0, 0).crossVectors(fwd, camera.up).normalize();

  let targets = [];
  if (W.long) {
    // 긴 무기: 겨눈 방향의 부채꼴 안에 있는 빌런을 최대 3명 한꺼번에 후려친다
    const aim = Math.atan2(ray.ray.direction.x, ray.ray.direction.z);
    targets = R.villains.filter(v => !v.gone && !(st.wave && v.done)).map(v => {
      const c = v.h.center, dx = c.x - camera.position.x, dz = c.z - camera.position.z, a = Math.atan2(dx, dz) - aim;
      return { v, a: Math.abs(Math.atan2(Math.sin(a), Math.cos(a))), d: Math.hypot(dx, dz) };
    }).filter(o => o.d < reach && o.a < .72).sort((a, b) => a.a - b.a || a.d - b.d).slice(0, 3).map(o => o.v);
    if (!targets.length) { if (main) banner('더 가까이!', .7); return; }
    if (!targets.includes(main)) { main = targets[0]; point = main.h.center.clone(); }
  } else {
    if (!main) return;
    if (dist > reach) return banner('더 가까이!', .7);
    targets = [main];
    if (W.radius) targets = R.villains.filter(v => !v.gone && !(st.wave && v.done) && (v === main || v.h.center.distanceTo(point) < W.radius));
  }
  if (locked(main)) banner('쫄병부터!', .8);
  targets = targets.filter(v => !locked(v));
  if (!targets.length) return;

  const dir = V(fwd.x, 0, fwd.z).normalize();
  if (W.id === 'hand' || W.id === 'swatter') dir.multiplyScalar(.4).addScaledVector(right, -swingSide);
  else if (W.id === 'foot') dir.y = .2;
  else if (W.id === 'hammer') dir.y = -.9;              // 위에서 내리찍기
  else { dir.addScaledVector(right, -.8); dir.y = W.power > 6 ? .25 : .05; }
  dir.normalize();

  R.combo++; R.comboT = 1.8; R.maxCombo = Math.max(R.maxCombo, R.combo);
  const boost = crowd.buff > 0 ? 1.5 : 1;
  let crit = false, koed = false;
  for (const v of targets) {
    const h = v.h, main_ = v === main, at = main_ ? point : h.center;
    const head = main_ && point.y > h.pts[P.neck].p.y - .04;
    if (main_) crit = head;
    const heavy = v.boss ? .6 : 1;
    h.impulse(at, dir, W.power * (head ? 1.15 : 1) * heavy, v.boss ? Math.max(W.muscle, .3) : W.muscle, W.stun * heavy);
    if (W.id === 'swatter') addFlies(h, 3);
    const goo = { kimchi: 'kimchi', yeontan: 'soot', leek: 'leek', saeujeot: 'shrimp' }[W.id];
    if (goo) h.splat(goo);
    let dmg = W.dmg * (head ? 1.3 : 1) * boost;
    if (head && !v.done && !st.wave && Math.random() < W.ko) { if (v.boss) dmg *= 2; else { dmg = v.hp; koed = true; } }
    R.score += Math.round(Math.min(dmg, v.hp) * 10 * (1 + Math.min(R.combo, 50) * .03));
    v.last = now; h.setFace('hurt');
    if (st.wave) { v.dmg += dmg; if (v.dmg >= v.hp && !v.done) knockOut(v, dir); continue; }
    const before = v.done;
    v.dmg = Math.min(v.hp, v.dmg + dmg);
    if (!before && v.dmg >= v.hp - .01) { v.done = true; v.dmg = v.hp; h.impulse(at, dir, 3, 0, .5); sfx.good(); sfx.roar(1); crowd.everyone(2.5); banner(koed ? `💥 한 방 K.O!! ${v.name}` : `${v.name} 반성 완료!`, 1.3); villainSay(v, pick(['죄송합니다!!', '잘못했어요!', '다신 안 그럴게요!']), 3); }
    else if (!before && Math.random() < .09) { const l = W.id === 'kimchi' ? pick(['아 매워!!', '눈에 고춧가루!!', '내 옷!!']) : pick(['아야!', '아 왜 때려!', '이 @#%가 진짜!', '내가 뭘 잘못했는데!', '그만, 그만!', '신고할 거야!']); villainSay(v, l, 1.2); if (l.includes('@#%')) sfx.beep(); }
  }
  // 무기마다 다른 손맛
  hitstop = W.stop * (koed ? 1.8 : 1); shake = W.shake * (koed ? 1.4 : 1); fovKick = W.fov; flash = koed ? .85 : W.flash;
  sfx.hit(W.id); if (Math.random() < .4) sfx.ouch(false);
  if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(W.power > 6 ? 90 : 20);
  const size = .16 + W.power * .045;
  for (const v of targets) {
    const at = (v === main ? point : v.h.center).clone().addScaledVector(fwd, -.14);
    sprite(burstTex, at, size, W.power > 6 ? .26 : .15, V(0, 0, 0), W.power > 6 ? 4.5 : 2);
    sparks(at, dir, 4 + Math.round(W.power * 1.5), st.no === 13);
    if (W.id === 'kimchi') sparks(at, dir, 14, false, sauceMat);
    if (W.id === 'yeontan') sparks(at, dir, 22, false, coalMat);
    if (W.id === 'leek') sparks(at, dir, 10, false, leekMat);
    if (W.id === 'saeujeot') sparks(at, dir, 18, false, jeotMat);
    if (W.id === 'ladle' || W.id === 'hammer') for (let i = 0; i < 3; i++) sprite(wordTex('★'), at.clone().add(V(rand(-.2, .2), rand(.2, .4), 0)), .16, .7, V(rand(-.6, .6), rand(.2, .7), 0));
  }
  const at = point.clone().addScaledVector(fwd, -.12);
  sprite(wordTex(koed ? 'K.O!!' : crit ? '정타!' : pick(W.word)), at.clone().add(V(rand(-.2, .2), .25, 0)), .32 + W.power * .06, W.power > 6 ? .85 : .5, V(rand(-.3, .3), .6, 0));
  if (crowd.onHit(W.power > 6 || koed, R.combo)) banner('📣 사이다 응원 버프!', 1.8);

  if (!st.wave && R.finishT === 0 && R.villains.every(v => v.done)) {
    R.finishT = 4; sfx.clap(); crowd.everyone(4); banner('🥤 사이다 타임! 마음껏 두들기세요', 2);
    $('#finish').classList.remove('hidden');
  }
  hud();
}
function knockOut(v, dir) {
  v.done = true; v.dead = 0; R.downed++; v.h.anchored = false; if (v.el) v.sayT = 0;
  v.h.impulse(v.h.center, V(dir.x + rand(-.6, .6), .9, -1).normalize(), 9, 0, 99);
}
function villainSay(v, text, time) {
  if (!v.el) { v.el = document.createElement('div'); v.el.className = 'bubble villain'; $('#bubbles').appendChild(v.el); }
  v.el.innerHTML = `<small>${v.name}</small>${text}`; v.sayT = time;
}

// ───────── 전투 갱신 ─────────
function updateFight(dt) {
  movePlayer(dt);
  if ((R.comboT -= dt) <= 0) R.combo = 0;
  if (st.wave) return updateWave(dt);
  let drain = 0;
  const multi = R.villains.length > 1;
  for (const v of R.villains) {
    const h = v.h;
    h.walking = false;
    if (v.done) { h.pose = 'idle'; h.bow = h.muscle >= 1 ? .5 : 0; if (h.muscle >= 1) h.setFace('sorry'); continue; }
    if (h.muscle < 1) continue;
    h.pose = 'angry'; h.setFace(v.dmg / v.hp > .65 ? 'worry' : 'angry');
    const dx = h.root.x - player.pos.x, dz = h.root.z - player.pos.z, d = Math.hypot(dx, dz) || 1;
    if (d > 1.7 && stateT > 2) walkTo(world, h, player.pos.x + dx / d * 1.45, player.pos.z + dz / d * 1.45, dt, .7);
    for (const o of R.villains) {       // 서로 겹치지 않게
      const ex = h.root.x - o.h.root.x, ez = h.root.z - o.h.root.z, l = Math.hypot(ex, ez);
      if (o !== v && l < .75) { const nx = h.root.x + ex / (l || 1) * dt, nz = h.root.z + ez / (l || 1) * dt; if (free(world, nx, nz, .2)) { h.root.x = nx; h.root.z = nz; } }
    }
    if (R.finishT === 0 && !locked(v) && now - v.last > (multi ? 7 : 8)) {
      drain += multi ? 1.2 : .8;
      if (v.sayT <= 0) villainSay(v, pick(['아~ 되게 예민하시네~', '그쪽이 비키면 되잖아요?', '내가 뭘 잘못했는데?', '흥, 끝났어?']), 1.8);
    }
  }
  if (drain) { R.peace -= drain * dt; if (Math.random() < dt * .4) crowd.chat(['아이고 시끄러워…'], 1.6); }
  if (R.peace <= 0) return fail('평화도 0… 시민들이 지쳐 모두 자리를 떠났습니다.');
  if (st.timeLimit && R.finishT === 0 && (R.time -= dt) <= 0) { world.refs.light?.(true); return fail('🟢 초록불! 소매치기들이 인파 속으로 달아났습니다.'); }
  if (R.finishT > 0) {
    R.finishT -= dt;
    $('#finish').textContent = `마무리 ▶ ${Math.max(0, Math.ceil(R.finishT))}`;
    if (R.finishT <= 0) ending();
  }
  hud();
}

function updateWave(dt) {
  R.spawnT -= dt;
  if (R.spawnT <= 0 && R.spawned < st.wave) {
    const n = Math.min(st.wave - R.spawned, Math.random() < .6 ? 3 : 2), lane = rand(-1.1, 1.1), base = st.villains[0];
    for (let k = 0; k < n; k++) {
      const i = R.spawned++;
      const v = makeVillain({ ...base, name: `${i + 1}번 주자`, look: { ...base.look, top: pick([0xff7043, 0x42a5f5, 0x66bb6a, 0xab47bc, 0xffca28]), style: pick(['short', 'long', 'perm', 'bald']) } }, lane + (k - (n - 1) / 2) * .7, -9 - rand(0, .5));
      v.speed = 1.5 + Math.min(.6, i * .015); v.h.pose = 'idle'; R.villains.push(v);
    }
    R.spawnT = 2.1;
  }
  for (const v of R.villains) {
    const h = v.h;
    if (v.done) { v.dead += dt; continue; }
    h.walking = false;
    if (h.muscle < .5) continue;
    const step = v.speed * dt;
    h.root.z += step; h.root.x += clamp(player.pos.x - h.root.x, -1, 1) * step * .15; h.yaw = 0; h.walking = true; h.walk += dt * 12; h.setFace('angry');
    if (h.root.z > player.pos.z - .5) { v.done = v.gone = true; v.dead = 9; R.peace -= 4; sfx.bad(); shake = .08; banner('돌파당함! 평화도 -4', 1); }
  }
  R.villains = R.villains.filter(v => { if (v.done && v.dead > 1.3) { v.h.dispose(); v.el?.remove(); return false; } return true; });
  if (R.peace <= 0) return fail('평화도 0… 마라토너들에게 밀려 버렸습니다.');
  if (R.spawned >= st.wave && R.villains.every(v => v.done)) ending();
  hud();
}

function hud() {
  if (state !== 'fight') return;
  const bars = st.wave
    ? [[`정리한 마라토너 ${R.downed} / ${st.wave}`, R.downed / st.wave]]
    : R.villains.map(v => [v.done ? `${v.name} ✔` : `${locked(v) ? '🔒 ' : ''}${v.name} ${Math.floor(v.dmg / v.hp * 100)}%`, v.dmg / v.hp]);
  const g = $('#gauges');
  if (g.childElementCount !== bars.length) g.innerHTML = bars.map(() => '<div><span></span><div class="bar"><div></div></div></div>').join('');
  bars.forEach(([label, k], i) => { const d = g.children[i]; d.firstChild.textContent = label; d.lastChild.firstChild.style.width = Math.min(100, k * 100) + '%'; d.classList.toggle('ok', k >= 1); });
  $('#peace').textContent = `평화도 ${Math.max(0, Math.ceil(R.peace))}`; $('#peaceFill').style.width = Math.max(0, R.peace) + '%';
  $('#hypeFill').style.width = (crowd.buff > 0 ? 100 : crowd.hype * 100) + '%';
  $('#hypeText').textContent = crowd.buff > 0 ? `📣 사이다 응원 버프! 공격력 x1.5 · ${Math.ceil(crowd.buff)}초` : '📣 주변 호응';
  $('#score').textContent = R.score.toLocaleString();
  $('#combo').textContent = R.combo > 1 ? R.combo + ' COMBO' : '';
  $('#timer').textContent = st.timeLimit && R.finishT === 0 ? `🚦 ${Math.max(0, R.time).toFixed(1)}` : '';
}

// ───────── 엔딩 ─────────
let ctx = null;
function ending() {
  if (state !== 'fight') return;
  state = 'end'; stateT = 0; sfx.bgm(false); $('#hud').classList.add('hidden'); pending = null;
  ctx = { world, villains: R.villains, player, sfx, hearts: null, heartT: 0 };
  crowd.finale(st.end.crowdSit);
  st.end.setup?.(ctx);
  R.villains.forEach((v, i) => {
    if (st.wave) return;
    v.acts = st.end.acts(ctx, i); v.act = 0; v.actT = 0; v.h.stun = 0; v.h.pose = 'idle'; v.h.setFace('sorry');
  });
  show('<button class="primary big" id="res">결과 · 다음 ▶</button>', 'bottom thin');
  on('#res', result);
  const mine = world;
  setTimeout(() => { if (state === 'end' && mine === world) result(); }, st.wave ? 3500 : 6000);
}

function updateEnding(dt) {
  if (st.wave) {
    player.pos.lerp(V(0, 2.1, 3), 1 - Math.pow(.2, dt)); player.yaw *= Math.pow(.2, dt); player.pitch += (-.12 - player.pitch) * Math.min(1, dt * 2);
  } else {
    // 관전 카메라: 빌런들을 비스듬히 바라본다
    const c = V(0, 0, 0); let n = 0;
    for (const v of R.villains) if (!v.gone) { c.add(v.h.center); n++; }
    if (n) c.divideScalar(n); else c.set(0, 1, -2);
    const B = world.bounds;
    const to = V(clamp(c.x + 1.5, B[0] + .3, B[1] - .3), 1.65, clamp(c.z + 2.4 + (n > 2 ? .6 : 0), -2, B[3] - .2));
    player.pos.lerp(to, 1 - Math.pow(.25, dt));
    const d = V(c.x - .1, .9, c.z - .3).sub(player.pos);
    const yaw = Math.atan2(-d.x, -d.z);
    player.yaw += Math.atan2(Math.sin(yaw - player.yaw), Math.cos(yaw - player.yaw)) * Math.min(1, dt * 4);
    player.pitch += (Math.atan2(d.y, Math.hypot(d.x, d.z)) - player.pitch) * Math.min(1, dt * 4);
  }
  for (const v of R.villains) if (v.acts) runActs(v, dt);
  if (ctx.hearts && stateT > 4 && (ctx.heartT -= dt) <= 0) { ctx.heartT = .25; crowd.emoji(ctx.hearts.position.clone().add(V(0, .5, 0)), '💖'); }
  // 소품 들기
  const held = R.villains[0];
  if (held?.holding) {
    const mid = held.h.pts[P.haL].p.clone().add(held.h.pts[P.haR].p).multiplyScalar(.5);
    held.holding.forEach((m, i) => { m.position.copy(mid); m.position.y += .04 + i * .005; });
  }
}

// 숙였을 때 머리·몸통이 가구에 박히지 않는 자리인지
const roomToBow = (x, z, yaw) => [.35, .65, .85].every(d => free(world, x + Math.sin(yaw) * d, z + Math.cos(yaw) * d, .14));
function backOff(h, yaw) {
  for (let d = 0; d <= 1.6; d += .1) {
    const x = h.root.x - Math.sin(yaw) * d, z = h.root.z - Math.cos(yaw) * d;
    if (free(world, x, z, .2) && roomToBow(x, z, yaw)) return [x, z];
  }
  return [h.root.x, h.root.z];
}
function runActs(v, dt) {
  const h = v.h, a = v.acts[v.act];
  if (!a) return;
  if (h.muscle < 1 && v.actT === 0) return;       // 일어날 때까지 대기
  v.actT += dt; h.walking = false;
  const ease = (x, to) => x + Math.sign(to - x) * Math.min(Math.abs(to - x), dt * 2.2);
  const next = () => { v.act++; v.actT = 0; v.spot = null; h.walking = false; };
  const turn = want => { h.yaw += Math.atan2(Math.sin(want - h.yaw), Math.cos(want - h.yaw)) * Math.min(1, dt * 8); };
  const [k] = a;
  if (k !== 'bow') h.bow = ease(h.bow, 0);
  if (k === 'walk' || k === 'give' || k === 'exit') {
    if (k === 'give') h.pose = 'give';
    h.sit = false; h.solids = world.solids;
    const arrived = walkTo(world, h, a[1], a[2], dt, (a[3] || 1.1) * (k === 'exit' ? 2 : 1.5));
    if (arrived || v.actT > 6) { if (k === 'exit') { v.gone = true; h.group.visible = false; v.sayT = 0; } next(); }
  } else if (k === 'bow' || k === 'pick') {
    const want = k === 'bow' ? Math.atan2(a[1] - h.root.x, a[2] - h.root.z) : h.yaw;
    if (!h.sit) {
      v.spot ||= { yaw: want, at: backOff(h, want) };
      const [bx, bz] = v.spot.at;
      if (Math.hypot(bx - h.root.x, bz - h.root.z) > .08 && v.actT < 1.5) { const yaw = v.spot.yaw; walkTo(world, h, bx, bz, dt, 1.4); h.yaw = yaw; v.actT = Math.min(v.actT, 1.4); if (v.actT < 1.4) return; }
    }
    turn(v.spot ? v.spot.yaw : want);
    if (k === 'bow') {
      const sec = a[3] * .6 + .8;
      h.bow = ease(h.bow, v.actT < sec - .4 ? 1 : h.sit ? .4 : 0);
      if (v.actT > sec) next();
    } else {
      h.bow = ease(h.bow, v.actT < .9 ? 1 : 0); h.pose = 'give';
      if (v.actT > .8 && !v.holding) {
        if (a[1] === 'money') v.holding = R.dropped;
        else {
          const spec = { ladle: [.1, .05, .22, 0xc8ccd2], bag: [.16, .12, .12, 0x222228], butt: [.05, .02, .02, 0xf0e0c0] }[a[1]];
          const m = new THREE.Mesh(new THREE.BoxGeometry(spec[0], spec[1], spec[2]), std(spec[3], .5)); group.add(m); v.holding = [m];
        }
      }
      if (v.actT > 1.5) next();
    }
  } else if (k === 'sit') {
    if (!v.spot) { if (walkTo(world, h, a[1], a[2], dt, 1.6) || v.actT > 3) v.spot = true; return; }
    // 마지막 한 걸음은 의자 위로
    h.solids = []; h.walking = false; h.sit = true; h.pose = 'idle'; h.yaw = a[3];
    h.root.x += (a[1] - h.root.x) * Math.min(1, dt * 6); h.root.z += (a[2] - h.root.z) * Math.min(1, dt * 6);
    if (Math.hypot(a[1] - h.root.x, a[2] - h.root.z) < .03) next();
  } else if (k === 'say') { villainSay(v, a[1], 3); next(); }
  else if (k === 'wait') { if (v.actT > a[1] * .6) next(); }
  else if (k === 'call') { a[1](); next(); }
  else if (k === 'hide') { v.gone = true; h.group.visible = false; v.sayT = 0; next(); }
}

function result() {
  state = 'result';
  const allTalk = R.talkOk === st.talk.length;
  const stars = 1 + (allTalk ? 1 : 0) + (R.peace >= 70 ? 1 : 0);
  const total = R.score + Math.round(Math.max(0, R.peace)) * 20 + R.maxCombo * 30;
  const before = save.cleared;
  save.cleared = Math.max(save.cleared, st.no);
  const best = Math.max(total, save.best[st.no] || 0);
  save.best[st.no] = best; save.stars[st.no] = Math.max(stars, save.stars[st.no] || 0);
  persist(); sfx.good();
  const unlocks = before < st.no ? WEAPONS.filter(w => w.after === st.no) : [];
    const last = st.no === STAGES.length;
  show(`<h2>${st.no === 20 ? '🏆 20단계 피날레!' : last ? '🎊 모든 빌런 퇴치 완료!' : '✅ 퇴치 성공!'} <span class="stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</span></h2>
    <p>${st.endText}</p>
    <p class="small">총점 <b>${total.toLocaleString()}</b> (최고 ${best.toLocaleString()}) · 최대 콤보 ${R.maxCombo} · 평화도 ${Math.max(0, Math.round(R.peace))}% · 설전 ${R.talkOk}/${st.talk.length}</p>
    ${unlocks.length ? `<p class="unlock">🎁 새 무기 해금: ${unlocks.map(w => `${w.icon} ${w.name}`).join(' · ')}</p>` : ''}
    <button id="back">← 목록</button> <button id="re">다시</button> ${last ? '' : '<button class="primary" id="next">다음 스테이지 ▶</button>'}`, 'bottom');
  on('#back', select); on('#re', () => intro(st.no - 1)); on('#next', () => intro(st.no));
}

// ───────── 입력 ─────────
const keys = {};
const CENTER = new THREE.Vector2(0, 0);
addEventListener('keydown', e => {
  keys[e.code] = true;
  const n = '1234567890-=[]\\'.indexOf(e.key);
  if (n >= 0 && e.key.length === 1 && state === 'fight') setWeapon(WEAPONS[n].id);
  if (e.code === 'Space' && state === 'fight') { e.preventDefault(); sfx.init(); attack(CENTER); }
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
$('#mute').addEventListener('click', e => { sfx.init(); e.currentTarget.textContent = sfx.toggle() ? '🔇' : '🔊'; e.currentTarget.blur(); });
$('#finish').addEventListener('click', ending);
$('#quit').addEventListener('click', () => { say('', 0); $('#say').classList.add('hidden'); select(); });

let drag = null;
const el = renderer.domElement;
const ndcOf = e => new THREE.Vector2(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
el.addEventListener('pointerdown', e => { if (drag) return; sfx.init(); el.setPointerCapture(e.pointerId); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 }; });
el.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
  if (state === 'fight' && drag.moved > 8) { player.yaw += dx * .0045; player.pitch = clamp(player.pitch + dy * .0045, -1.1, .7); }
});
el.addEventListener('pointerup', e => {
  if (!drag || e.pointerId !== drag.id) return;
  if (drag.moved <= 8) attack(ndcOf(e));
  drag = null;
});
el.addEventListener('pointercancel', () => { drag = null; });

const stick = $('#stick'), knob = $('#knob'), move = { x: 0, y: 0 };
let stickId = null;
const stickMove = e => {
  const r = stick.getBoundingClientRect();
  let x = (e.clientX - r.left - r.width / 2) / 45, y = (e.clientY - r.top - r.height / 2) / 45;
  const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
  move.x = x; move.y = y; knob.style.transform = `translate(${x * 35}px,${y * 35}px)`;
};
const stickEnd = () => { stickId = null; move.x = move.y = 0; knob.style.transform = ''; };
stick.addEventListener('pointerdown', e => { stickId = e.pointerId; stick.setPointerCapture(e.pointerId); stickMove(e); });
stick.addEventListener('pointermove', e => { if (e.pointerId === stickId) stickMove(e); });
stick.addEventListener('pointerup', stickEnd); stick.addEventListener('pointercancel', stickEnd);

function movePlayer(dt) {
  const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - move.y;
  const sx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + move.x;
  const s = Math.sin(player.yaw), c = Math.cos(player.yaw), sp = 2.6 * dt, p = player.pos, B = world.bounds;
  p.x += (-s * f + c * sx) * sp; p.z += (-c * f - s * sx) * sp;
  p.x = clamp(p.x, B[0] + .5, B[1] - .5); p.z = clamp(p.z, st.wave ? -1 : B[2] + .5, B[3] - .2);
  for (const b of world.solids) {
    const r = .28;
    if (p.x <= b.min.x - r || p.x >= b.max.x + r || p.z <= b.min.z - r || p.z >= b.max.z + r) continue;
    const push = [p.x - (b.min.x - r), b.max.x + r - p.x, p.z - (b.min.z - r), b.max.z + r - p.z];
    const k = push.indexOf(Math.min(...push));
    if (k === 0) p.x = b.min.x - r; else if (k === 1) p.x = b.max.x + r; else if (k === 2) p.z = b.min.z - r; else p.z = b.max.z + r;
  }
  if (!st.wave) for (const v of R.villains) {
    const o = v.h.root, dx = p.x - o.x, dz = p.z - o.z, l = Math.hypot(dx, dz);
    if (l < .65 && v.h.muscle > .5) { p.x = o.x + dx / (l || 1) * .65; p.z = o.z + dz / (l || 1) * .65; }
  }
}

// ───────── 루프 ─────────
function update(dt) {
  if (hitstop > 0) { hitstop -= dt; shake *= .96; return; }
  now += dt; stateT += dt; cool -= dt;
  if (!world) return;
  if (state === 'title' || state === 'select') player.yaw = .45 + Math.sin(now * .25) * .12;
  if (pending && (pending.t -= dt) <= 0) { const p = pending; pending = null; if (p.W.thrown) toss(p); else resolveHit(p); }
  updateToss(dt);
  updateFlies(dt);
  if (state === 'fight') updateFight(dt);
  if (state === 'end' || state === 'result') updateEnding(dt);
  const ending_ = state === 'end' || state === 'result';
  for (const v of R.villains) {
    const face = ending_ ? null : st.wave ? null : player.pos;
    v.h.update(dt, now + v.hp, face);
    if (v.sayT > 0) v.sayT -= dt;
    if (v.el) {
      const p = v.h.pts[P.head].p.clone(); p.y += .25; p.project(camera);
      const vis = v.sayT > 0 && p.z < 1 && !v.gone && state !== 'select';
      v.el.style.display = vis ? 'block' : 'none';
      if (vis) { v.el.style.left = clamp((p.x + 1) / 2 * innerWidth, 90, innerWidth - 90) + 'px'; v.el.style.top = clamp((1 - p.y) / 2 * innerHeight, 150, innerHeight * .75) + 'px'; }
    }
  }
  crowd.update(dt, now, state, R.villains);
  if (state === 'title' || state === 'select') for (const m of crowd.members) if (m.el) m.el.style.display = 'none';
  world.anim.forEach(f => f(dt, now));
  pool.forEach((l, i) => { const d = world.lights[i]; if (!d) { l.intensity = 0; return; } l.color.set(d.color); l.intensity = d.intensity; l.distance = d.dist; l.decay = d.decay; l.position.set(d.x, d.y, d.z); });
  updateLoose(world.loose, dt, R.villains.map(v => v.h));
  updateFx(dt);
  animateWeapon(dt, now);
  if (R.sayT > 0 && (R.sayT -= dt) <= 0) $('#say').classList.add('hidden');
  if (R.bannerT > 0 && (R.bannerT -= dt) <= 0) $('#banner').textContent = '';
  shake *= Math.pow(.002, dt); fovKick *= Math.pow(.004, dt); flash *= Math.pow(.002, dt); $('#flash').style.opacity = flash > .02 ? flash : 0;
}

function render() {
  camera.position.copy(player.pos);
  camera.position.x += rand(-shake, shake); camera.position.y += rand(-shake, shake);
  camera.rotation.set(player.pitch + rand(-shake, shake) * .3, player.yaw, rand(-shake, shake) * .5);
  camera.fov = (camera.aspect < 1 ? 85 : 70) - fovKick; camera.updateProjectionMatrix();
  renderer.clear(); renderer.render(scene, camera);
  renderer.clearDepth(); renderer.render(vScene, vCam);
}

let last = performance.now();
renderer.setAnimationLoop(ts => {
  const dt = Math.min(.033, Math.max(0, (ts - last) / 1000)); last = ts;
  update(dt); render();
});
title();

if (TEST) window.__g = {
  player, intro, talk, fight, ending, select, setWeapon,
  get R() { return R; }, get state() { return state; }, get world() { return world; }, get crowd() { return crowd; },
  attack: (x = 0, y = 0) => attack(new THREE.Vector2(x, y)),
  advance(sec) { for (let t = 0; t < sec; t += 1 / 60) update(1 / 60); render(); },
  // 자동 플레이: 살아있는 빌런을 겨냥해 때린다
  auto(sec, id) {
    if (id) setWeapon(id);
    for (let t = 0; t < sec && state === 'fight' && R.finishT === 0; t += 1 / 60) {
      const v = R.villains.filter(v => !v.done && !locked(v)).sort((a, b) => (st.wave ? b.h.root.z - a.h.root.z : a.last - b.last))[0];
      if (v && cool <= 0 && !pending && v.h.muscle > .3) {
        const h = v.h.center, dx = h.x - player.pos.x, dz = h.z - player.pos.z, d = Math.hypot(dx, dz);
        if (!st.wave && d > 1.8) { player.pos.x = h.x - dx / d * 1.5; player.pos.z = h.z - dz / d * 1.5; }
        player.yaw = Math.atan2(player.pos.x - h.x, player.pos.z - h.z);
        player.pitch = Math.atan2(h.y - player.pos.y, Math.hypot(h.x - player.pos.x, h.z - player.pos.z));
        render(); attack(CENTER);
      }
      update(1 / 60);
    }
    render();
  }
};
