// 스테이지별 배경·외형·조연·엔딩 연출. 대사는 dialog.js
import DIALOG from './dialog.js';
import { signTex, std } from './world.js';
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ───── 조연 ─────
const L = (name, look, extra = {}) => ({ name, look, ...extra });
const ELDER = L('어르신', { top: 0x7d6f5c, pants: 0x3d3d45, style: 'bald', hair: 0xd5d5da, glasses: true, scale: .9 });
const PREGNANT = L('임산부', { top: 0xe99ab0, pants: 0x55556a, style: 'long', hair: 0x5a3825, pregnant: true, scale: .93 });
const WOMAN = (n, top = 0xf0ede6) => L(n, { top, pants: 0x5a4a78, style: 'long', hair: 0x3a2418, scale: .93 });
const MAN = (n, top = 0x6f9a5e) => L(n, { top, pants: 0x33363f, style: 'short', scale: .98 });
const KID = (n, top = 0xffcf3f) => L(n, { top, pants: 0x3f7fbf, style: 'short', hair: 0x3a2a1a, scale: .62 }, { small: true });
const CLERK = L('알바생', { top: 0xf0f0ea, style: 'short', apron: 0x2f9e6b, glasses: true, scale: .97 });
const DRIVER = L('기사님', { top: 0x5a8fd0, style: 'short', cap: 0x26415f, tie: 0x222a44 });
const OWNER = L('가게 사장님', { top: 0xd9704f, style: 'perm', hair: 0x8a8a93, apron: 0x6b4a8a, scale: .93 });
const CREW = L('승무원', { top: 0x2d6f8f, style: 'long', hair: 0x2a1a12, tie: 0xc2302b, scale: .95 });
const CEO = L('대표님', { top: 0x2b2f3b, pants: 0x2b2f3b, style: 'short', hair: 0x888890, glasses: true, tie: 0x27406a });
const COP = L('경찰', { top: 0x2d4f8f, pants: 0x22304f, style: 'short', cap: 0x1d2c52 });
export const EXTRA = {
  aunt: { id: 'aunt', name: '오지랖 이모님', look: { top: 0xc4507f, pants: 0x55456a, style: 'perm', hair: 0x6d6872, belly: 1.15, scale: .93 }, moves: ['point', 'clap', 'cheer'], cheer: ['아이고~ 잘한다!', '거기 한 대 더!', '빗자루로 쓸어버려!', '그래 그렇지!'] },
  tuber: { id: 'tuber', name: '중계 유튜버', look: { top: 0xf5a800, pants: 0x26262e, style: 'short', hair: 0x1f9fb8, phone: true }, moves: ['film'], cheer: ['🔴 콤보 미쳤다!!', '🔴 시청자 폭발 중!', '🔴 이건 레전드각!'] }
};

// ───── 빌런 외형 ─────
const villains = [
  [{ top: 0x7d9c5b, style: 'bald', belly: 1.15 }],
  [{ top: 0xc95a3a, style: 'short', hair: 0x7a4a1f }],
  [{ top: 0x8a6fc4, style: 'perm', hair: 0x4a2f22, shades: true }],
  [{ top: 0x5b6470, style: 'short', belly: 1.2, cig: true }],
  [{ top: 0x3f6fb5, style: 'short', hair: 0xa87b2d, cap: 0xb8322c }],
  [{ top: 0xe06a8c, style: 'long', hair: 0x7b2f52, shades: true }],
  [{ top: 0xd98a2b, style: 'perm', hair: 0x5a3018 }],
  [{ top: 0xb0428a, style: 'perm', hair: 0x2b1c14, belly: 1.2, shades: true }],
  [{ top: 0x23242c, style: 'bald', belly: 1.14, scale: 1.04 }],
  [{ top: 0xc94040, style: 'short', tie: 0x222222 }, { top: 0x3f7f5f, style: 'bald', belly: 1.25, scale: 1.05 }, { top: 0x7a5cc4, style: 'long', hair: 0xc9933b }],
  [{ top: 0x2c2c34, style: 'short', hair: 0xc9a227, cig: true }, { top: 0x4a3b56, style: 'short', cig: true, cap: 0x222222 }, { top: 0x5a4632, style: 'perm', hair: 0x6b3b1f, cig: true }],
  [{ top: 0x8c5a3c, style: 'short', belly: 1.3, scale: 1.14 }],
  [{ top: 0x666f80, style: 'short', glasses: true }, { top: 0x4f6b58, style: 'perm', glasses: true }, { top: 0x705a7a, style: 'long', glasses: true }],
  [{ top: 0x27566b, style: 'short', shades: true, scale: 1.08 }],
  [{ top: 0x4a4f63, pants: 0x4a4f63, style: 'bald', belly: 1.25, glasses: true, tie: 0xc2302b }, { top: 0x77808f, style: 'short', tie: 0x2f6fb0 }],
  [{ top: 0x1f1f27, style: 'short', hair: 0x6b1f1f, scale: 1.14 }],
  [{ top: 0xa83232, style: 'short', shades: true, scale: 1.08 }],
  [{ top: 0xd9534f, style: 'short', cap: 0x222222, scale: 1.04 }, { top: 0x5bc0de, style: 'bald' }, { top: 0x8cb85c, style: 'perm' }],
  [{ top: 0x2f2f38, style: 'short', cap: 0x17171a }, { top: 0x6b6252, style: 'short', shades: true }],
  [{ top: 0x2b2b33, pants: 0x2b2b33, style: 'short', hair: 0xd9b12e, scale: 1.14, belly: 1.08 }, { top: 0x39405c, style: 'short' }, { top: 0x39405c, style: 'perm' }, { top: 0x39405c, style: 'short', cap: 0x22304f }],
  [{ top: 0xff7043, pants: 0x222222, style: 'short', bib: true }]
];

const bgs = ['restaurant', 'busstop', 'park', 'playground', 'cinema', 'bus', 'plane', 'parking', 'store', 'subway', 'alley', 'bus', 'bedroom', 'shopfront', 'office', 'nightstreet', 'road', 'village', 'crosswalk', 'campus', 'marathon'];

const victims = [
  [WOMAN('동석한 일행')], [ELDER, MAN('직장인')], [KID('어린이')], [KID('어린이'), KID('어린이 2', 0xff8fa8)], [MAN('앞자리 관객', 0x8a6a4a)],
  [MAN('뒷자리 승객')], [CREW], [MAN('뒤차 운전자', 0x4a7ab0)], [CLERK], [ELDER, PREGNANT],
  [ELDER], [DRIVER], [WOMAN('악플 피해자')], [OWNER], [MAN('팀원', 0xdfe6ee), CEO],
  [WOMAN('피해자')], [MAN('시민')], [], [WOMAN('지갑 주인', 0xe8c4d0), COP], [MAN('피해 후배', 0xdfe6ee)], [DRIVER]
];

// ───── 엔딩 연출 ─────
// 동작: ['walk',x,z,속도] ['bow',x,z,초] ['pick'] ['give',x,z] ['sit',x,z,yaw] ['say',대사] ['exit',x,z] ['wait',초] ['call',함수] ['hide']
const item = (g, w, h, d, color, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), std(color, .6)); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
const card = (g, text, w, h, x, y, z, fg = '#111', bg = '#fff') => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: signTex(text, fg, bg, Math.round(w * 400), Math.round(h * 400)), side: THREE.DoubleSide })); o.position.set(x, y, z); g.add(o); return o; };
const tween = (ctx, dur, fn, delay = 0) => { let t = -delay; ctx.world.anim.push(dt => { if (t >= dur) return; t += dt; if (t > 0) fn(Math.min(1, t / dur), dt); }); };
const bowTo = (x, z, say, sec = 3) => [['say', say], ['bow', x, z, sec]];
const spread = (i, n, x = 0, z = -1.9) => [x + (i - (n - 1) / 2) * .8, z];

const endings = [
  { setup: c => { const g = c.world.group; const pot = new THREE.Mesh(new THREE.CylinderGeometry(.2, .17, .16, 24), std(0xb8bcc4, .25, .8)); pot.position.set(.55, .87, -2.4); g.add(pot); item(g, .2, .03, .2, 0xffffff, .2, .8, -2.2); card(g, '새 찌개 계산 완료', .6, .16, .55, 1.15, -2.4); },
    acts: () => [['walk', .1, -1.7], ['pick', 'ladle'], ['give', -.5, -2.6], ...bowTo(-2, -1.8, '새로 시켰습니다… 계산도 제가 하겠습니다!')] },
  { acts: () => [['say', '죄, 죄송합니다… 맨 뒤로 가겠습니다…'], ['walk', 2.9, .4, .55], ['bow', -2, -1.8, 2.5]] },
  { acts: c => [['walk', .55, -1.55], ['say', '제가… 치우겠습니다…'], ['bow', .55, -2.1, 1.8], ['call', () => { c.world.refs.poop.visible = false; const d = c.world.refs.dog; d.rotation.y = -1.2; }], ['pick', 'bag'], ['say', '(강아지가 한심하게 쳐다본다)'], ['bow', -2, -1.8, 2]] },
  { acts: c => [['say', '끄, 끄겠습니다. 꽁초도 챙길게요…'], ['bow', .4, .2, 2], ['call', () => { const v = c.villains[0]; v.h.cig && (v.h.cig.visible = false); }], ['pick', 'butt'], ['exit', 4.3, -3.6]] },
  { acts: () => [['say', '폰 끄겠습니다… 조용히 보겠습니다…'], ['walk', 0, -1.4], ['sit', 0, -2, Math.PI], ['say', '(쥐 죽은 듯 관람 중)']] },
  { acts: c => [['walk', 0, -2.4], ['call', () => { const b = c.world.refs.seat.userData.back; tween(c, 1.2, k => b.rotation.x = -.45 * (1 - k)); }], ['say', '등받이 90도! 머리도 묶었어요!'], ['wait', 1.2], ['sit', 0, -2.9, 0]] },
  { acts: c => [['say', '아… 제 자리로 가겠습니다…'], ['bow', -1, -1.6, 2], ['walk', .6, -2.6], ['sit', .6, -3.3, 0], ['say', '딸깍. 안전벨트 맸습니다…']] },
  { acts: c => [['say', '비, 비켜 드릴게요…'], ['walk', 2.6, -.9, 1.2], ['call', () => { const car = c.world.refs.myCar; tween(c, 2.6, k => { car.position.z = 9 - 12.2 * (1 - (1 - k) ** 2); }); c.sfx.honk(); }], ['wait', 2.8], ['bow', 0, -1, 2]] },
  { acts: c => [['walk', .1, -1.75], ['say', '여, 여기… 제가 줍겠습니다…'], ['pick', 'money'], ['give', -.35, -1.98], ...bowTo(-.45, -3.45, '반말하고 돈 던져서… 정말 죄송합니다!')] },
  { acts: (c, i) => [['say', i === 0 ? '통화 끊었습니다…' : i === 1 ? '다리 모으겠습니다…' : '가방은 무릎에…'], ['walk', -2.0, -3 + i * 1.1], ['sit', -2.4, -3 + i * 1.1, Math.PI / 2]], crowdSit: [[2.4, -2.4, -Math.PI / 2], [2.4, -1.2, -Math.PI / 2]] },
  { acts: (c, i) => [['walk', ...spread(i, 3)], ['say', '다신 안 피울게요!'], ['call', () => { const h = c.villains[i].h; h.cig && (h.cig.visible = false); }], ['bow', 0, 1.5, 2.5], ['exit', -3, 4]] },
  { acts: () => [['walk', .2, -1.6], ...bowTo(-1.6, -1.6, '기사님, 정말 죄송합니다…'), ['exit', 2.2, -4.3]] },
  { setup: c => { for (let i = 0; i < 3; i++) card(c.world.group, '반 성 문', .42, .26, (i - 1) * 1.1, .86, -2.55); },
    acts: (c, i) => [['say', '선처해 주세요 ㅠㅠ'], ['walk', (i - 1) * 1.1, -2.1], ['sit', (i - 1) * 1.1, -2.6, 0], ['bow', (i - 1) * 1.1, -4, 6]] },
  { acts: c => [...[['say', '사장님 죄송합니다… 바로 뺄게요…'], ['bow', -1.6, -1.9, 2.5], ['walk', 1.15, -3.25]], ['call', () => { const car = c.world.refs.car; const s = card(car, '010-XXXX-XXXX', 1.3, .34, 0, 1.5, .75, '#c2302b'); s.rotation.y = 0; c.sfx.honk(); }], ['wait', 1.5], ['hide'], ['call', () => { const car = c.world.refs.car, x = car.position.x, z = car.position.z; tween(c, 3, k => { car.rotation.y = -.5 + (Math.PI / 2 + .5) * Math.min(1, k * 3); car.position.x = x + k * k * 9; }); }]] },
  { setup: c => { tween(c, .1, () => { c.world.refs.clock.visible = true; }, 3); },
    acts: (c, i) => [['walk', .1 + i * .8, -1.8], ...bowTo(1.6, -3.2, i === 0 ? '사실 팀원이 다 했습니다!!' : '저, 저도 아부만 했습니다!', 6)] },
  { acts: () => [...bowTo(-2, -1.8, '정말 죄송합니다!!'), ['exit', 3.6, 3.8]] },
  { acts: c => [['say', '방어운전 하겠습니다…'], ['bow', -2, -1.6, 2], ['walk', 1.6, -1.6], ['call', () => { card(c.world.refs.car, '안전운전 · 반성 중', 1.4, .36, 0, 1.5, .75, '#111', '#ffe14d'); }], ['wait', 1.5], ['hide']] },
  { setup: c => { const d = c.world.refs.dog; d.userData.wag = .3; tween(c, 2.4, k => { const tx = c.player.pos.x - .5, tz = c.player.pos.z - 1.5; d.position.x = -.2 + (tx + .2) * k; d.position.z = -2.9 + (tz + 2.9) * k; d.position.y = Math.abs(Math.sin(k * 14)) * .12; d.rotation.y = 0; }, 2.5); c.hearts = d; },
    acts: (c, i) => [['walk', ...spread(i, 3, .5, -2)], ...bowTo(-.5, .2, '다신 안 그럴게요!!', 8)] },
  { setup: c => { card(c.world.group, '🚓 112 출동', .9, .26, 2.2, 2.1, -3, '#fff', '#2d4f8f'); c.world.refs.light(true); c.sfx.siren(); },
    acts: (c, i) => [['walk', ...spread(i, 2, .9, -2)], ['say', i ? '망만 봤어요…' : '지갑 돌려드립니다…'], ['bow', -1.8, -1.8, 1.8], ['sit', 1.1 * (i + .4), -2.4, 0]] },
  { acts: (c, i) => [['walk', (i ? (i - 2) * .85 + .6 : .2), i ? -1.8 : -2.4], ...bowTo(-1.8, -1.6, i ? '죄송합니다!!' : '다시는 안 그러겠습니다!!', 9)] },
  { setup: c => {
      const { barriers, traffic } = c.world.refs;
      barriers.forEach((b, i) => tween(c, 1.2, k => { b.position.x = (i ? 1 : -1) * (1.3 + k * 4); }));
      traffic.forEach((o, i) => { const z = o.position.z; tween(c, 3.5, k => { o.position.z = z + k * k * 26; }, 1 + i * .2); });
      c.sfx.honk();
    }, acts: () => [] }
];

export const STAGES = DIALOG.map((d, i) => ({
  ...d,
  bg: bgs[i],
  villains: villains[i].map((look, k) => ({ look, name: d.names[k], hp: [...d.hp][k] })),
  victims: victims[i],
  end: endings[i],
  props: null
}));

// 스테이지별 특수 규칙
STAGES[17].forceWeapon = 'rod';
STAGES[17].dog = true;
STAGES[18].timeLimit = 40;
STAGES[19].minionsFirst = true;
STAGES[20].wave = 30;
STAGES[2].dogBy = true;
// 체력 100 = 손바닥 20대 = 야구방망이 5대 = 망치 3대
STAGES.forEach(st => { const n = st.villains.length; st.villains.forEach(v => { v.hp = n > 1 ? 80 : 100; }); });
[12, 16, 17].forEach(no => { STAGES[no - 1].villains[0].hp = 140; });
STAGES[19].villains.forEach((v, i) => { v.hp = i ? 60 : 220; });
STAGES[20].villains[0].hp = 10;
STAGES[20].wave = 36;

export const PARTS = { 1: '1부 · 1인 순한 생활 빌런', 6: '2부 · 뻔뻔한 중급 빌런 & 멀티 첫 등장', 11: '3부 · 악질 민폐·갑질·영업방해', 16: '4부 · 신체 위협·범죄·최종 보스전', 21: '보너스' };

