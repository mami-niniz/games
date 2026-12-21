// 주변 호응: 피해자·시민·오지랖 이모님·중계 유튜버가 수군대고, 환호하고, 촬영한다
import * as THREE from 'three';
import { Human, P } from './human.js';
import { EXTRA } from './stages.js';
import { nearest, walkTo } from './nav.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const pick = a => a[Math.floor(Math.random() * a.length)];
const rand = (a, b) => a + Math.random() * (b - a);
const CHEER = ['오!! 속이 다 시원하네!', '거기 한 대 더!', '대박, 찍어야지!', '사이다!!', '와, 진짜 통쾌하다!'];
const BIG = ['헉! 날아갔어!', '아이고 시원~하다!!', '우와아아!!'];
const END = ['감사합니다! 최고예요!', '내 속이 다 후련하네~', '짝짝짝! 멋져요!'];
const SLOTS = [[-2.0, -1.8], [-1.55, -2.9], [1.85, -1.4], [1.5, -2.6], [-2.4, -.5]];

export class Crowd {
  constructor(group, camera, world, stage, sfx) {
    this.camera = camera; this.sfx = sfx; this.group = group; this.world = world;
    this.hype = 0; this.buff = 0; this.roarCool = 0; this.chatT = 1; this.emojiT = 0; this.emojis = []; this.emojiTex = {};
    this.layer = document.getElementById('bubbles'); this.layer.innerHTML = '';
    const cast = [
      ...stage.victims.map((c, i) => ({ id: 'v' + i, name: c.name, look: c.look, small: c.small, moves: ['clap', 'cheer', 'thumb'], cheer: CHEER })),
      EXTRA.aunt, EXTRA.tuber
    ];
    if (cast.length < 4) cast.push({ id: 'guest', name: '구경꾼', look: { top: 0x8a5ea8, pants: 0x25252c, style: 'long', hair: 0x3a2115, scale: .94 }, moves: ['cheer', 'clap', 'thumb'], cheer: CHEER });
    const mx = Math.min(-world.bounds[0], world.bounds[1]) - .35;
    this.members = cast.slice(0, 5).map((c, i) => {
      const [x, z] = nearest(world, Math.max(-mx, Math.min(mx, SLOTS[i][0])), Math.max(world.bounds[2] + .4, SLOTS[i][1]), .25);
      const h = new Human(group, c.look, x, z, 0, world.solids); h.bounds = world.bounds;
      return { ...c, h, home: V(x, 0, z), pose: 'idle', until: 0, phase: rand(0, 6), el: null, sayT: 0, sitting: false };
    });
    this.humans = this.members.map(m => m.h);
    this.lines = stage.crowd;
  }

  say(m, text, time = 1.7) {
    if (!m.el) { m.el = document.createElement('div'); m.el.className = 'bubble'; this.layer.appendChild(m.el); }
    m.el.innerHTML = `<small>${m.name}</small>${text}`;
    m.sayT = time;
  }
  chat(lines, time) {
    if (this.members.filter(m => m.sayT > 0).length >= 2) return;
    const free = this.members.filter(m => m.sayT <= 0);
    if (!free.length) return;
    const m = pick(free);
    this.say(m, pick(lines || m.cheer), time);
  }
  clearBubbles() { for (const m of this.members) m.sayT = 0; }
  act(m, pose, time) { m.pose = pose; m.until = time; }
  everyone(time) { for (const m of this.members) this.act(m, pick(m.moves), time + rand(0, .5)); }

  emoji(pos, ch) {
    let t = this.emojiTex[ch];
    if (!t) {
      const c = document.createElement('canvas'); c.width = c.height = 96;
      const g = c.getContext('2d'); g.font = '70px "Segoe UI Emoji","Apple Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 48, 52);
      t = this.emojiTex[ch] = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    }
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
    s.position.copy(pos).add(V(rand(-.25, .25), .2, .1)); s.scale.setScalar(.24); this.group.add(s);
    this.emojis.push({ s, t: 0, vx: rand(-.15, .15) });
  }
  head(m) { return m.h.pts[P.head].p; }

  // 타격마다 호출. 호응이 가득 차면 true (응원 버프)
  onHit(heavy, combo) {
    this.hype = Math.min(1, this.hype + (heavy ? .18 : .07) + Math.min(combo, 20) * .002);
    if (heavy) {
      this.everyone(1.3); this.chat(BIG, 1.5);
      if (this.roarCool <= 0) { this.sfx.roar(.6 + this.hype * .6); this.roarCool = .9; }
    } else {
      const m = pick(this.members); this.act(m, pick(m.moves), 1.2);
      if (combo % 3 === 0) this.chat(null);
      if (combo % 6 === 0 && this.roarCool <= 0) { this.sfx.roar(.35 + this.hype * .5); this.roarCool = .9; }
    }
    for (const m of this.members) if (Math.random() < this.hype * .3) this.emoji(this.head(m), pick(['👏', '👍', '🔥', '😆']));
    if (this.hype >= 1 && this.buff <= 0) { this.buff = 6; this.everyone(3); this.sfx.roar(1.3); this.sfx.clap(); return true; }
    return false;
  }

  talk(result) {
    this.clearBubbles();
    if (!result) { for (const m of this.members) this.act(m, m.id === 'tuber' ? 'film' : pick(['whisper', 'idle', 'fold']), 999); this.say(this.members[0], this.lines[0], 99); if (this.members[1]) this.say(this.members[1], this.lines[1], 99); }
    else if (result === 'win') { this.everyone(2.5); this.chat(['오!! 말 잘한다!'], 3); this.sfx.roar(.7); }
    else { for (const m of this.members) this.act(m, 'whisper', 2.5); this.chat(['아이고 답답해…'], 2); }
  }
  fight() { this.clearBubbles(); this.hype = .15; this.buff = 0; for (const m of this.members) this.act(m, m.id === 'tuber' ? 'film' : 'idle', 1); }
  finale(sits) {
    this.clearBubbles(); this.buff = 0;
    for (const m of this.members) this.act(m, m.id === 'tuber' ? 'film' : pick(['clap', 'thumb', 'cheer']), 999);
    // 사과 장면을 가리지 않게 카메라 앞쪽 사람은 뒤로
    for (const m of this.members) if (m.id === 'aunt' || m.id === 'tuber') m.home.z = Math.max(m.home.z - 1.4, -3.9);
    sits?.forEach(([x, z, yaw], i) => { const m = this.members[i]; if (m) { m.home.set(x, 0, z); m.sitting = true; m.sitYaw = yaw; } });
    this.chat(END, 4); this.chat(END, 5);
    this.sfx.clap(); this.sfx.roar(1);
  }

  update(dt, now, state, villains) {
    const fighting = state === 'fight', finale = state === 'end' || state === 'result';
    this.roarCool -= dt;
    if (this.buff > 0) { this.buff -= dt; if (this.buff <= 0) this.hype = .35; }
    else if (fighting) this.hype = Math.max(0, this.hype - dt * .045);
    if (fighting && (this.chatT -= dt) <= 0) { this.chatT = 2.4 - this.hype * 1.4; this.chat(null); }
    if (((fighting && this.hype > .55) || finale) && (this.emojiT -= dt) <= 0) { this.emojiT = .22; this.emoji(this.head(pick(this.members)), pick(['👏', '👍', '😂', '🎉', '✨'])); }
    // 바라볼 곳: 가장 가까운 빌런
    for (const m of this.members) {
      const h = m.h;
      let look = null, best = 1e9;
      for (const v of villains) { if (v.gone) continue; const d = (v.h.root.x - h.root.x) ** 2 + (v.h.root.z - h.root.z) ** 2; if (d < best) { best = d; look = v.h.root; } }
      if ((m.until -= dt) <= 0) { m.pose = fighting && (this.hype > .6 || this.buff > 0) ? pick(m.moves) : 'idle'; m.until = rand(.8, 1.6); }
      h.pose = m.sitting ? 'idle' : m.pose;
      h.hop = !m.sitting && (m.pose === 'cheer' || (this.buff > 0 && m.pose !== 'film')) ? Math.abs(Math.sin(now * 8 + m.phase)) * .1 : 0;
      h.walking = false;
      let tx = m.home.x, tz = m.home.z;
      if (look && !finale && Math.sqrt(best) < .95) { tx = h.root.x + (h.root.x - look.x) * .5; tz = h.root.z + (h.root.z - look.z) * .5; }
      if (Math.hypot(tx - h.root.x, tz - h.root.z) > .12 && !h.sit) walkTo(this.world, h, tx, tz, dt, 1.3);
      else if (m.sitting) { h.solids = []; h.sit = true; h.yaw = m.sitYaw; h.root.x = tx; h.root.z = tz; look = null; }
      h.setFace(finale || this.buff > 0 || this.hype > .35 || ['cheer', 'clap', 'thumb'].includes(m.pose) ? 'happy' : this.hype > .2 ? 'wow' : 'worry');
      h.update(dt, now + m.phase, look);
    }
    for (let i = this.emojis.length - 1; i >= 0; i--) {
      const e = this.emojis[i]; e.t += dt; e.s.position.y += dt * .55; e.s.position.x += e.vx * dt;
      e.s.material.opacity = Math.min(1, (1.3 - e.t) * 2);
      if (e.t > 1.3) { this.group.remove(e.s); e.s.material.dispose(); this.emojis.splice(i, 1); }
    }
    this.layoutBubbles(dt);
  }

  layoutBubbles(dt) {
    const placed = [];
    for (const m of this.members) {
      if (!m.el) continue;
      if (m.sayT > 0) m.sayT -= dt;
      m.el.style.display = m.sayT > 0 ? 'block' : 'none';
      if (m.sayT <= 0) continue;
      const p = this.head(m).clone(); p.y += .22;
      const local = p.clone().applyMatrix4(this.camera.matrixWorldInverse);
      p.project(this.camera);
      let x = (p.x + 1) / 2 * innerWidth, y = (1 - p.y) / 2 * innerHeight;
      if (local.z > 0) { x = local.x < 0 ? 0 : innerWidth; y = innerHeight * .45; }
      const w = m.el.offsetWidth, h = m.el.offsetHeight;
      x = Math.max(8 + w / 2, Math.min(innerWidth - 8 - w / 2, x));
      y = Math.max(105 + h, Math.min(innerHeight * .72, y));
      for (const q of placed) if (Math.abs(q.x - x) < (q.w + w) / 2 && Math.abs(q.y - y) < h + 4) y = q.y + h + 8;
      placed.push({ x, y, w });
      m.el.style.left = x + 'px'; m.el.style.top = y + 'px';
    }
  }
}
