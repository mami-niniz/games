// 게임 진행: 타이틀 → 스테이지 선택 → 상황 → (미니액션) → 말싸움 → 연타 → 90도 사과 엔딩 → 결과
(() => {
  const cv = document.getElementById('c'), g = cv.getContext('2d');
  const ui = document.getElementById('ui'), stageEl = document.getElementById('stage');
  Art.use(g);
  const A = Art, W = 960, H = 540;
  const TEST = new URLSearchParams(location.search).has('test'); // ?test=1 → 전 스테이지·무기 개방
  const SAVE_KEY = 'villain-save-v1';
  let save = { cleared: 0, best: {}, stars: {} };
  try { Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY)) || {}); } catch (e) {}
  const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} };

  let scale = 1;
  function resize() {
    scale = Math.min(innerWidth / W, innerHeight / H);
    stageEl.style.transform = `translate(${(innerWidth - W * scale) / 2}px,${(innerHeight - H * scale) / 2}px) scale(${scale})`;
    const dpr = Math.min(2, (window.devicePixelRatio || 1) * scale);
    cv.width = Math.round(W * Math.max(1, dpr)); cv.height = Math.round(H * Math.max(1, dpr));
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
  }
  addEventListener('resize', resize); resize();

  // ───────── 상태 ─────────
  let state = 'title', now = 0, stT = 0;
  let st = null, F = null;          // 현재 스테이지 / 진행 데이터
  let weapon = 'hand';
  const pointer = { x: 700, y: 400 };
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const unlockedIds = () => {
    const upto = st ? Math.max(save.cleared, st.no - 1) : save.cleared;
    return WEAPONS.filter(w => TEST || upto >= w.after).map(w => w.id);
  };
  const availableIds = () => st && st.forceWeapon ? [...new Set([...unlockedIds(), st.forceWeapon])] : unlockedIds();

  function go(s) { state = s; stT = 0; ui.innerHTML = ''; }
  function html(s) { ui.innerHTML = s; }
  function on(sel, fn) { ui.querySelectorAll(sel).forEach((el, i) => el.addEventListener('click', () => { SFX.init(); SFX.pick(); fn(el, i); })); }

  // ───────── 타이틀 / 선택 ─────────
  function title() {
    st = null; F = null; go('title'); SFX.bgm(false);
    html(`<div class="center">
      <div class="logo">빌런 퇴치</div>
      <div class="sub">말싸움으로 기선제압 · 연타로 반성 게이지 100%<br>총 21개 스테이지 · 무기 15종</div>
      <button class="primary big" id="start">▶ 시작하기</button>
      <div class="credit"><b>제작자 : 디삼대디</b><span><a href="https://d3dad.com" target="_blank" rel="noopener">https://d3dad.com</a></span></div></div>`);
    on('#start', select);
  }

  function select() {
    st = null; F = null; go('select'); SFX.bgm(false);
    const open = i => TEST || i <= save.cleared;
    let body = '';
    STAGES.forEach((s, i) => {
      if (PARTS[s.no]) body += `${s.no > 1 ? '</div>' : ''}<div class="part">${PARTS[s.no]}</div><div class="grid">`;
      if (s.no === 21) body += `</div><div class="part">보너스</div><div class="grid">`;
      const stars = save.stars[s.no] ? '★'.repeat(save.stars[s.no]) : '';
      body += `<button class="card ${save.stars[s.no] ? 'done' : ''} ${s.bonus ? 'wide' : ''}" data-i="${i}" ${open(i) ? '' : 'disabled'}>
        <b>STAGE ${s.no} ${stars}</b>${open(i) ? s.title : '🔒 잠김'}</button>`;
    });
    html(`<div class="select"><header><h2>스테이지 선택</h2>
      <span>보유 무기 ${WEAPONS.filter(w => TEST || save.cleared >= w.after).map(w => w.icon).join(' ')}</span>
      <button id="reset">기록 삭제</button><button id="back">← 처음</button></header>${body}</div></div>`);
    on('.card', el => intro(+el.dataset.i));
    on('#back', title);
    on('#reset', el => {
      if (el.dataset.sure) { save = { cleared: 0, best: {}, stars: {} }; persist(); select(); }
      else { el.dataset.sure = 1; el.textContent = '한 번 더 누르면 삭제'; }
    });
  }

  // ───────── 상황 소개 ─────────
  function intro(i) {
    st = STAGES[i];
    F = { villains: makeVillains(), fx: [], score: 0, combo: 0, maxCombo: 0, comboT: 0, buff: 0, peace: 100,
          talkOk: 0, talkN: 0, shake: 0, stop: 0, swing: 0, cdUntil: 0, crowdSay: null, crowdT: 1.5,
          time: st.timeLimit || 0, flies: [], shots: [], flash: 0, cider: -1, spawned: 0, spawnT: 0, downed: 0, hype: null, cars: 0 };
    const av = availableIds();
    weapon = st.forceWeapon || (st.wave && av.includes('whip') ? 'whip' : av.includes(weapon) ? weapon : 'hand');
    go('intro');
    html(`<div class="panel"><span class="tag">STAGE ${st.no} · ${st.place}</span>
      <h2>${st.title}</h2><p>${st.situation}</p>
      <div class="row"><button id="back">← 목록</button><button class="primary big" id="next">참교육 시작!</button></div></div>`);
    on('#back', select);
    on('#next', () => { SFX.bgm(true); st.prep ? prep() : talk(0); });
  }

  function makeVillains() {
    if (st.wave) return [];
    const n = st.villains.length;
    let spots = { 1: [480], 2: [360, 610], 3: [240, 480, 720], 4: [480, 210, 340, 690] }[n];
    return st.villains.map((d, i) => {
      const v = { ...d, x: spots[i], y: 462, s: (d.s || 1) * (n > 2 ? .9 : 1), dmg: 0, pct: 0 };
      if (st.minionsFirst) { if (d.boss) { v.y = 440; } else { v.x = [215, 345, 710][i - 1]; v.y = 478; } }
      if (st.prep) v.x = 440;
      return Object.assign(v, { splats: [], ox: 0, oy: 0, vx: 0, vy: 0, rot: 0, vrot: 0, hurt: 0, flail: 0, squash: 0, last: 0, done: false, line: null, lineT: rand(1, 3) });
    });
  }

  // ───────── 14단계 미니액션: 차 3대로 가두기 ─────────
  const SPOTS = [{ x: 500, y: 455, label: '앞' }, { x: 900, y: 380, label: '옆' }, { x: 730, y: 290, label: '뒤' }];
  function prep() {
    go('prep'); F.placed = [];
    html(`<div class="bubble"><small>눈눈이이 작전</small>${st.prepText}</div>`);
  }
  function prepClick(x, y) {
    const i = SPOTS.findIndex((s, k) => !F.placed.includes(k) && Math.hypot(x - s.x, y - s.y) < 85);
    if (i < 0) return;
    F.placed.push(i); SFX.honk(); F.shake = 8;
    if (F.placed.length === 3) { SFX.good(); setTimeout(() => { if (state === 'prep') talk(0); }, 1100); }
  }

  // ───────── 말싸움 ─────────
  function talk(r) {
    go('talk');
    const q = st.talk[r];
    const ch = q.choices.map(c => ({ t: c[0], ok: c[1], reply: c[2] })).sort(() => Math.random() - .5);
    F.face = 'smug'; F.talkN++;
    F.crowdSay = { text: pick(st.crowd), t: 99 };
    html(`<div class="bubble"><small>🗣 설전 ${st.talk.length > 1 ? (r + 1) + '/' + st.talk.length : ''} · 뻔뻔한 변명</small>${q.say}</div>
      <div class="choices">${ch.map((c, i) => `<button data-i="${i}">${c.t}</button>`).join('')}</div>`);
    on('.choices button', el => {
      const c = ch[+el.dataset.i];
      F.face = c.ok ? 'worry' : 'smug';
      if (c.ok) {
        F.talkOk++; F.score += 500; SFX.good();
        F.villains.forEach(v => { v.dmg += v.hp * .12; v.pct = v.dmg / v.hp * 100; v.vrot += rand(-3, 3); });
        F.crowdSay = { text: '오!! 말 잘한다!', t: 99 };
      } else {
        F.peace -= 15; SFX.bad(); F.crowdSay = { text: '아이고 답답해…', t: 99 };
      }
      if (c.reply.includes('@#%')) SFX.beep();
      html(`<div class="bubble"><small>${c.ok ? '💥 기선제압 성공! 반성 게이지 +12%' : '😤 기선제압 실패… 평화도 -15'}</small>${c.reply}</div>
        <div class="choices"><button class="primary" id="next">${r + 1 < st.talk.length ? '계속 ▶' : '👊 참교육 타임!'}</button></div>`);
      on('#next', () => r + 1 < st.talk.length ? talk(r + 1) : fight());
    });
  }

  // ───────── 연타 타격 ─────────
  function fight() {
    go('fight'); F.face = null; F.crowdSay = null;
    const av = availableIds();
    html(`<div id="weapons">${WEAPONS.map((w, i) => `<button data-id="${w.id}" ${av.includes(w.id) ? '' : 'disabled'} class="${w.id === weapon ? 'on' : ''}">
      <span>${av.includes(w.id) ? w.icon : '🔒'}</span>${w.name}</button>`).join('')}</div>`);
    ui.querySelectorAll('#weapons button').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); setWeapon(b.dataset.id); }));
    banner(st.wave ? '마라토너가 몰려온다!' : st.timeLimit ? '초록불 전에 제압!' : st.minionsFirst ? '쫄병부터 눕혀라!' : '화면을 연타하세요!');
  }
  function setWeapon(id) {
    if (state !== 'fight' || !availableIds().includes(id)) return;
    weapon = id; SFX.pick();
    ui.querySelectorAll('#weapons button').forEach(b => b.classList.toggle('on', b.dataset.id === id));
  }
  const banner = s => F.fx.push({ type: 'banner', text: s, t: 0, life: 1.6 });
  const floatText = (s, x, y, size, color) => F.fx.push({ type: 'float', text: s, x, y, size, color, t: 0, life: .7, vx: rand(-40, 40) });

  const center = v => ({ x: v.x + v.ox, y: v.y + v.oy - 160 * v.s });
  function inBody(v, x, y) {
    const w = 78 * v.s * (v.look.wide || 1), top = v.y + v.oy - 320 * v.s, bot = v.y + v.oy + 10;
    return Math.abs(x - v.x - v.ox) < w && y > top && y < bot;
  }
  const locked = v => st.minionsFirst && v.boss && F.villains.some(o => !o.boss && !o.done);

  // 묻는 것 만들기: 셋 중 둘은 얼굴, 나머지는 옷
  const GOO = { kimchi: ['#d8260f', '#b81d0a'], leek: ['#3f9a3a', '#8fcf5a', '#f3f2dc'], yeontan: ['#121214', '#2a2a2e'], saeujeot: ['#f2a58c', '#f7c4b0', '#e8876f'] };
  function addSplats(v, id) {
    for (let i = 0; i < 8; i++) {
      const head = i < 6, leaf = id === 'kimchi' && i % 3 === 1;
      v.splats.push({ part: head ? 'head' : 'body', kind: leaf ? 'leaf' : id === 'leek' ? 'leek' : id === 'saeujeot' ? 'shrimp' : 'blob',
        x: rand(-36, 36), y: head ? rand(-34, 34) : rand(-92, -28), r: (id === 'leek' || id === 'saeujeot' ? rand(5, 8) : rand(5, 10)) * (id === 'yeontan' ? 1.35 : 1),
        rot: rand(0, 6.3), color: pick(leaf ? ['#4f9a32', '#7cb83f', '#b9d66a'] : GOO[id]) });
    }
    if (v.splats.length > 56) v.splats.splice(0, v.splats.length - 56);
  }

  function attack(x, y) {
    const w = WEAPONS.find(k => k.id === weapon);
    if (now < F.cdUntil) return;
    F.cdUntil = now + w.cd; F.swing = 1;
    if (w.thrown) {                     // 던지는 무기는 날아간 뒤에 맞는다
      SFX.whoosh();
      F.shots.push({ w, x, y, sx: 700 + (x - 480) * .25, sy: 470, t: 0, sec: .26 });
      return;
    }
    strike(w, x, y);
  }

  function strike(w, x, y) {
    const front = [...F.villains].sort((a, b) => b.y - a.y);
    const main = front.find(v => !v.gone && !(st.wave && v.done) && inBody(v, x, y));
    const alive = v => !v.gone && !(st.wave && v.done);
    let targets = main ? [main] : [];
    if (w.long) {                       // 긴 무기는 겨눈 곳 주변 최대 3명을 함께 후려친다
      targets = F.villains.filter(v => alive(v) && Math.abs(center(v).x - x) < 270 && Math.abs(center(v).y - y) < 190)
        .sort((a, b) => Math.abs(center(a).x - x) - Math.abs(center(b).x - x)).slice(0, 3);
    } else if (w.radius) targets = F.villains.filter(v => alive(v) && (v === main || Math.hypot(center(v).x - x, center(v).y - y) < w.radius * (main ? 1 : .6) + 50 * v.s));
    if (targets.some(locked)) floatText('쫄병부터!', x, y - 30, 30, '#fff');
    targets = targets.filter(v => !locked(v));
    if (!targets.length) { if (!w.thrown) SFX.whoosh(); return; }
    const aim = targets.includes(main) ? main : targets[0];

    F.combo++; F.comboT = 1.3 + w.cd; F.maxCombo = Math.max(F.maxCombo, F.combo);
    if (F.combo % 15 === 0) {
      F.buff = 5; SFX.cheer(); banner('📣 사이다 응원 버프! 공격력 x1.5');
      F.crowdSay = { text: pick(['오!! 속이 다 시원하네!', '거기 한 대 더!', '잘한다!!']), t: 2 };
    }
    const hype = F.combo >= 30 ? 2 : F.combo >= 10 ? 1.5 : 1;
    const mult = F.buff > 0 ? 1.5 : 1;
    SFX.hit(w.id);
    F.stop = w.stop; F.shake = Math.min(30, 3 + w.power * 6); F.flash = w.flash;
    let koed = false;

    for (const v of targets) {
      const c = center(v), dir = x < c.x ? 1 : -1;
      const head = v === aim && y < v.y + v.oy - 245 * v.s;
      let dmg = w.dmg * mult * (head ? 1.3 : 1);
      if (head && !st.wave && v.dmg < v.hp && Math.random() < w.ko) { if (v.boss) dmg *= 2; else { dmg = v.hp; koed = true; } }
      const heavy = v.boss || v.s > 1.1 ? .65 : 1;
      v.vx += dir * rand(90, 160) * w.power * heavy;
      v.vy -= rand(30, 100) * w.power * heavy;
      v.vrot += dir * rand(1.2, 2.6) * w.power * heavy;
      v.hurt = .35; v.flail = Math.min(1, .35 + w.power * .2); v.squash = .05 * w.power; v.last = now;
      if (GOO[w.id]) addSplats(v, w.id);
      F.fx.push({ type: 'burst', x: v === aim ? x : c.x, y: v === aim ? y : c.y, t: 0, life: .22, size: 30 + w.power * 14 });
      if (GOO[w.id]) for (let i = 0; i < 9; i++) F.fx.push({ type: 'drop', x: c.x, y: c.y - 60, vx: rand(-280, 280), vy: rand(-420, -80), r: rand(3, 8), color: pick(GOO[w.id]), t: 0, life: .7 });
      if (w.id === 'swatter') { for (let i = 0; i < 3; i++) F.flies.push({ v, t: 0, life: rand(2.2, 3.2), a: rand(0, 6.3), sp: rand(4, 7) * (Math.random() < .5 ? -1 : 1), r: rand(50, 100), y: rand(-60, 30) }); F.flies = F.flies.slice(-14); }
      F.score += Math.round(Math.min(dmg, v.hp) * 10 * (1 + Math.min(F.combo, 100) * .02) * hype);
      if (st.keys && Math.random() < .6) F.fx.push({ type: 'key', x: c.x, y: c.y, vx: rand(-260, 260), vy: rand(-420, -180), ch: pick('ㅋㅎㅠABCDQWER'.split('')), rot: 0, t: 0, life: 1.2 });
      if (st.wave) { v.dmg += dmg; if (v.dmg >= v.hp && !v.done) knockOut(v, dir, w); continue; }
      if (Math.random() < .3) SFX.ouch(v.high);
      const before = v.dmg >= v.hp - .01;
      v.dmg = Math.min(v.hp, v.dmg + dmg); v.pct = v.dmg / v.hp * 100;
      if (!before && v.dmg >= v.hp - .01) {
        v.dmg = v.hp; v.pct = 100; v.done = true; SFX.good();
        floatText(koed ? '💥 한 방 K.O!!' : '반성 100%!', c.x, c.y - 120, 34, '#7dff8a');
        v.line = pick(['죄송합니다!!', '잘못했어요!', '다신 안 그럴게요!']); v.lineT = 3;
      } else if (Math.random() < .09) {
        const l = w.id === 'kimchi' ? pick(['아 매워!!', '눈에 고춧가루!!', '내 옷!!']) : pick(['아야!', '아 왜 때려요!', '이 @#%가 진짜!', '내가 뭘 잘못했는데!', '그만, 그만!', '신고할 거야!']);
        v.line = l; v.lineT = 1.3; if (l.includes('@#%')) SFX.beep();
      }
    }
    floatText(koed ? 'K.O!!' : pick(w.word), x + rand(-30, 30), y - 40, 26 + w.power * 8, pick(['#fff', '#ffd23f', '#ff6b5b']));
    if (!st.wave && F.cider < 0 && F.villains.every(v => v.done)) {
      F.cider = 5; SFX.cheer(); banner('🥤 사이다 타임! 마음껏 두들기세요');
      ui.insertAdjacentHTML('beforeend', '<button id="finish" class="primary">마무리 ▶</button>');
      document.getElementById('finish').addEventListener('click', ending);
    }
  }

  // ── 마라톤 웨이브 ──
  function spawnRunner() {
    const i = F.spawned++;
    F.villains.push({ ...st.villains[0], look: { ...st.villains[0].look, num: i + 1, top: pick(['#ff7043', '#42a5f5', '#66bb6a', '#ab47bc', '#ffca28']), style: pick(['short', 'spiky', 'long', 'perm', 'part']) },
      splats: [], lane: rand(-1, 1), z: 0, x: 480, y: 260, s: .25, dmg: 0, ox: 0, oy: 0, vx: 0, vy: 0, rot: 0, vrot: 0, hurt: 0, flail: 0, squash: 0, last: now, done: false, speed: rand(.15, .2) + i * .002 });
  }
  function knockOut(v, dir, w) {
    v.done = true; F.downed++;
    v.vx = dir * rand(500, 900); v.vy = -rand(500, 800); v.vrot = dir * rand(8, 16); v.dead = 0;
    if (F.downed % 9 === 0) SFX.cheer();
  }

  function updateFight(dt) {
    F.comboT -= dt; if (F.comboT <= 0) F.combo = 0;
    F.buff = Math.max(0, F.buff - dt);
    const multi = !st.wave && F.villains.length > 1;
    let drain = 0;
    if (st.wave) {
      F.spawnT -= dt;
      if (F.spawnT <= 0 && F.spawned < st.wave) { spawnRunner(); F.spawnT = Math.max(.38, 1 - F.spawned * .022); }
      for (const v of F.villains) {
        if (v.done) { v.dead += dt; v.vy += 1500 * dt; v.ox += v.vx * dt; v.oy += v.vy * dt; v.rot += v.vrot * dt; continue; }
        v.z += dt * v.speed * (v.hurt > 0 ? .25 : 1);
        v.x = 480 + v.lane * (60 + v.z * 260); v.y = 262 + v.z * v.z * 230; v.s = .25 + v.z * .72;
        if (v.z >= 1) { v.done = true; v.gone = true; v.dead = 9; F.peace -= 4; SFX.bad(); floatText('돌파당함! 평화도 -4', v.x, 330, 26, '#ff6b5b'); }
      }
      F.villains = F.villains.filter(v => !(v.done && v.dead > 1.4));
      if (F.spawned >= st.wave && !F.villains.some(v => !v.done) && F.peace > 0) return ending();
    } else if (F.cider < 0) {
      // 방치 페널티: 멀티 빌런을 내버려 두면 평화도 하락
      for (const v of F.villains) {
        v.ignored = !v.done && !locked(v) && now - Math.max(v.last, F.start || 0) > (multi ? 3 : 4.5);
        if (v.ignored) drain += multi ? 3 : 1.5;
      }
      if (drain) {
        F.peace -= drain * dt;
        if (!F.crowdSay) F.crowdSay = { text: '아이고 시끄러워…', t: 2 };
      }
    }
    for (const v of F.villains) {
      v.lineT -= dt;
      if (v.lineT <= 0) {
        if (v.line) { v.line = null; v.lineT = rand(1.5, 3.5); }
        else if (v.ignored) { v.line = pick(['아~ 되게 예민하시네~', '그쪽이 비키면 되잖아요?', '내가 뭘 잘못했는데요?', '흥, 끝났어?']); v.lineT = 1.8; }
        else v.lineT = 1;
      }
    }
    if (st.timeLimit && F.cider < 0) {
      F.time -= dt;
      if (F.time <= 0) return fail('🟢 초록불! 소매치기들이 인파 속으로 달아났습니다.');
    }
    if (F.peace <= 0) return fail('평화도 0… 시민들이 지쳐 모두 자리를 떠났습니다.');
    if (F.cider >= 0) {
      F.cider -= dt; const f = document.getElementById('finish');
      if (f) f.textContent = `마무리 ▶ ${Math.ceil(Math.max(0, F.cider))}`;
      if (F.cider <= 0) return ending();
    }
    F.crowdT -= dt;
    if (F.crowdT <= 0 && !F.crowdSay) {
      F.crowdT = rand(2.5, 4.5);
      F.crowdSay = { text: pick(['오!! 속이 다 시원하네!', '거기 한 대 더!', '와 대박 찍어야지!', '사이다!!']), t: 1.8 };
    }
  }

  function fail(msg) {
    go('fail'); SFX.bad(); SFX.bgm(false);
    html(`<div class="panel"><h2>😵 퇴치 실패</h2><p>${msg}<br>빌런을 방치하지 말고 번갈아 빠르게 혼내 주세요!</p>
      <div class="row"><button id="back">← 목록</button><button class="primary big" id="retry">다시 도전</button></div></div>`);
    on('#back', select);
    on('#retry', () => intro(st.no - 1));
  }

  // ───────── 엔딩 ─────────
  function ending() {
    if (state !== 'fight') return;
    go('end'); F.shake = 0; F.fx = []; F.flies = []; F.shots = []; F.flash = 0; SFX.bgm(false); SFX.clap();
    if (st.no === 3 || st.no === 18) setTimeout(SFX.bark, 900);
    if (st.no === 19) setTimeout(SFX.siren, 500);
    if (st.no === 21 || st.no === 8) setTimeout(SFX.honk, 1200);
    setTimeout(() => {
      if (state !== 'end') return;
      ui.insertAdjacentHTML('beforeend', `<div style="position:absolute;left:60px;right:60px;bottom:12px;display:flex;gap:12px;align-items:center">
        <div style="flex:1;background:#fffdf5;border:4px solid #1c1c24;border-radius:16px;padding:8px 16px;font-weight:800;font-size:17px">${st.endText}</div>
        <button class="primary big" id="next">결과 ▶</button></div>`);
      on('#next', result);
    }, 1800);
  }

  function result() {
    go('result');
    const allTalk = F.talkOk === F.talkN;
    const stars = 1 + (allTalk ? 1 : 0) + (F.peace >= 70 ? 1 : 0);
    const bonus = Math.round(F.peace) * 20 + F.maxCombo * 30;
    const total = F.score + bonus;
    const before = save.cleared;
    save.cleared = Math.max(save.cleared, st.no);
    const best = Math.max(total, save.best[st.no] || 0), isNew = total >= best;
    save.best[st.no] = best;
    save.stars[st.no] = Math.max(stars, save.stars[st.no] || 0);
    persist();
    const unlocks = before < st.no ? WEAPONS.filter(w => w.after === st.no) : [];
    const last = st.no === STAGES.length;
    html(`<div class="center dim"><div class="panel">
      <h2>${st.no === 20 ? '🏆 20단계 피날레!' : last ? '🎊 모든 빌런 퇴치 완료!' : '✅ 퇴치 성공!'}</h2>
      <p style="font-size:38px;color:#e0a200;margin:0">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</p>
      <p>총점 <b style="font-size:28px">${total.toLocaleString()}</b> ${isNew ? '🆕 최고 기록' : `(최고 ${best.toLocaleString()})`}<br>
      최대 콤보 ${F.maxCombo} · 남은 평화도 ${Math.max(0, Math.round(F.peace))}% · 설전 ${F.talkOk}/${F.talkN}</p>
      ${unlocks.length ? `<p style="background:#fff0b8;border-radius:12px;padding:8px"><b>🎁 새 무기 해금: ${unlocks.map(w => `${w.icon} ${w.name}`).join(' · ')}</b></p>` : ''}
      <div class="row"><button id="back">← 목록</button><button id="retry">다시</button>
      ${last ? '' : '<button class="primary big" id="next">다음 스테이지 ▶</button>'}</div></div></div>`);
    if (unlocks.length) SFX.good();
    on('#back', select);
    on('#retry', () => intro(st.no - 1));
    on('#next', () => intro(st.no));
  }

  // ───────── 입력 ─────────
  function toLocal(e) {
    const r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
  }
  cv.addEventListener('pointerdown', e => {
    e.preventDefault(); SFX.init();
    const p = toLocal(e); Object.assign(pointer, p);
    if (state === 'fight') attack(p.x, p.y);
    else if (state === 'prep') prepClick(p.x, p.y);
  });
  cv.addEventListener('pointermove', e => Object.assign(pointer, toLocal(e)));
  addEventListener('keydown', e => {
    const n = e.key.length === 1 ? '1234567890-=[]\\'.indexOf(e.key) : -1;
    if (n >= 0) setWeapon(WEAPONS[n].id);
    if (e.code === 'Space' && state === 'fight') {
      e.preventDefault(); if (e.repeat) return;
      SFX.init();
      const v = F.villains.filter(v => !v.gone && !locked(v)).sort((a, b) => (a.done - b.done) || (a.last - b.last))[0];
      if (v) { const c = center(v); pointer.x = c.x; pointer.y = c.y; attack(c.x, c.y); }
    }
  });
  document.getElementById('mute').addEventListener('click', e => { SFX.init(); e.currentTarget.textContent = SFX.toggle() ? '🔇' : '🔊'; });

  // ───────── 그리기 ─────────
  function physics(dt) {
    if (!F) return;
    for (const v of F.villains) {
      v.hurt = Math.max(0, v.hurt - dt);
      v.flail = Math.max(0, v.flail - dt * 2.4);
      v.squash *= Math.pow(.001, dt);
      if (st.wave && v.done) continue;
      v.vx += (-v.ox * 140 - v.vx * 9) * dt; v.ox += v.vx * dt;
      v.vy += 1600 * dt; v.oy += v.vy * dt;
      if (v.oy > 0) { v.oy = 0; v.vy = v.vy > 180 ? -v.vy * .3 : 0; }
      v.vrot += (-v.rot * 110 - v.vrot * 7) * dt; v.rot += v.vrot * dt;
      v.ox = clamp(v.ox, -130, 130); v.oy = Math.max(v.oy, -170); v.rot = clamp(v.rot, -1.3, 1.3);
    }
  }

  function drawVillain(v) {
    let face = F.face || 'smug';
    if (state === 'fight') face = v.hurt > 0 ? 'hurt' : v.done ? 'cry' : v.pct > 65 ? 'worry' : v.ignored ? 'smug' : 'angry';
    A.person({ x: v.x + v.ox, y: v.y + v.oy, s: v.s, look: v.look, face, t: now + v.x, splats: v.splats, rot: v.rot, squash: v.squash, flail: v.flail,
      hold: v.done ? null : v.hold, armR: v.hold ? 1.1 : (face === 'angry' ? 1 : .3), armL: face === 'angry' ? .7 : .3,
      bow: state === 'fight' && v.done && v.hurt <= 0 ? .5 : 0, run: st.wave && !v.done ? v.z * 70 : 0, shadow: v.oy > -40 });
  }

  function drawCrowd() {
    const fighting = state === 'fight';
    const jump = fighting ? Math.abs(Math.sin(now * 8)) * (F.buff > 0 ? 16 : F.combo > 4 ? 8 : 0) : 0;
    const multi = st.villains.length > 2;
    // 피해자·시민 (왼쪽)
    st.victim.forEach((c, i) => {
      const x = 62 + i * 70, y = 436 - i * 20;
      if (c.dog) { A.dog(x + 30, y, .8, fighting ? 'happy' : 'sad', now, fighting ? 1 : 0); A.text(c.name, x + 30, y + 14, 12, '#fff', INK); return; }
      const s = c.small ? .45 : .56;
      A.person({ x, y: y - jump, s, look: c.look, t: now + i, face: fighting ? (F.combo > 4 ? 'happy' : 'neutral') : 'worry',
        armL: fighting && F.combo > 8 ? 2.6 : .2, armR: fighting && F.combo > 8 ? 2.6 : .2 });
      if (!multi) A.text(c.name, x, y + 14, 12, '#fff', INK);
    });
    // 단골 조연 (오른쪽): 이모님 + 현장 중계 유튜버
    if (!multi && !st.prep) {
      A.person({ x: 800, y: 432 - jump * .5, s: .57, t: now, face: fighting ? 'happy' : 'neutral', fold: true,
        look: { style: 'perm', hair: '#77727c', top: '#c45a8c', bottom: '#5a4a6a' } });
      A.text('오지랖 이모님', 800, 446, 12, '#fff', INK);
    }
    A.person({ x: 902, y: 436 - jump, s: .56, t: now + 3, face: F.combo >= 10 ? 'happy' : 'neutral', hold: '📱', armR: 1.7, armL: F.combo >= 10 ? 2.4 : .3,
      look: { style: 'spiky', hair: '#2fb6c9', top: '#ffb300', acc: ['cap'], capColor: '#222' } });
    A.text('중계 유튜버', 902, 450, 12, '#fff', INK);
    if (fighting && F.combo >= 10) {
      A.say(F.combo >= 30 ? '🔴 레전드!!! 점수 x2!!' : '🔴 콤보 미쳤다! x1.5', 875, 235, 14);
    } else if (F.crowdSay) A.say(F.crowdSay.text, st.victim[0].dog ? 100 : 90, 235, 14);
    if (fighting && F.combo >= 10 && F.crowdSay) A.say(F.crowdSay.text, 90, 235, 14);
    if (fighting && !multi && !st.prep && F.buff > 0) A.say('아이고~ 잘한다!', 780, 205, 14);
  }

  function gauge(x, y, w, pct, color, label) {
    A.box(x, y, w, 16, '#33333f', 8, 2.5);
    if (pct > 0) A.box(x + 2, y + 2, Math.max(6, (w - 4) * clamp(pct, 0, 100) / 100), 12, color, 6, 0);
    A.text(label, x + w / 2, y + 9, 12, '#fff', INK);
  }

  function drawHUD() {
    A.box(10, 10, 190, 60, 'rgba(20,20,30,.78)', 12, 0);
    A.text(`STAGE ${st.no}`, 22, 26, 14, '#ffd23f', null, 'left');
    A.text(F.score.toLocaleString() + '점', 190, 26, 15, '#fff', null, 'right');
    gauge(22, 42, 166, F.peace, F.peace > 40 ? '#4ac26b' : '#e4574f', `평화도 ${Math.max(0, Math.ceil(F.peace))}`);
    if (st.wave) {
      gauge(300, 18, 360, F.downed / st.wave * 100, '#ffd23f', `정리한 마라토너 ${F.downed} / ${st.wave}`);
    } else {
      for (const v of F.villains) {
        const x = clamp(v.x + v.ox - 70, 205, 750), y = clamp(v.y - 325 * v.s - (st.minionsFirst && v.boss ? 6 : 0), 48, 200);
        gauge(x, y, 140, v.pct, v.done ? '#4ac26b' : '#ff8a3d', v.done ? '반성 완료 ✔' : `${locked(v) ? '🔒 ' : ''}반성 ${Math.floor(v.pct)}%`);
        A.text(v.name, x + 70, y - 11, 13, '#fff', INK);
        if (v.ignored) A.emoji('💢', x + 156, y + 8, 24 + Math.sin(now * 10) * 4);
        if (v.line) A.say(v.line, v.x + v.ox + 40, y + 52);
      }
    }
    if (F.combo >= 2) {
      A.text(`${F.combo} COMBO`, 930, 90, 30 + Math.min(16, F.combo / 4), '#ffd23f', INK, 'right');
      if (F.buff > 0) A.text(`📣 응원 버프 ${F.buff.toFixed(1)}s`, 930, 125, 16, '#7dff8a', INK, 'right');
    }
    if (st.timeLimit) A.text(`🚦 ${Math.max(0, F.time).toFixed(1)}`, 480, 28, 30, F.time < 8 ? '#ff5b4d' : '#fff', INK);
  }

  function drawFx(dt) {
    for (const f of F.fx) {
      f.t += dt; const k = f.t / f.life;
      if (f.type === 'burst') {
        const r = f.size * (.6 + k), pts = [];
        for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, rr = i % 2 ? r * .45 : r; pts.push(f.x + Math.cos(a) * rr, f.y + Math.sin(a) * rr); }
        g.globalAlpha = 1 - k; A.poly(pts, '#fff6a8'); g.globalAlpha = 1;
      } else if (f.type === 'float') {
        g.globalAlpha = clamp(2 - k * 2, 0, 1);
        A.text(f.text, f.x + f.vx * f.t, f.y - f.t * 70, f.size * (k < .2 ? 1.35 - k * 1.75 : 1), f.color, INK);
        g.globalAlpha = 1;
      } else if (f.type === 'drop') {
        f.vy += 1200 * dt; f.x += f.vx * dt; f.y += f.vy * dt; g.globalAlpha = 1 - k * k; A.oval(f.x, f.y, f.r, f.r, f.color, 0); g.globalAlpha = 1;
      } else if (f.type === 'key') {
        f.vy += 1100 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += dt * 9;
        g.save(); g.translate(f.x, f.y); g.rotate(f.rot); A.box(-14, -14, 28, 28, '#f1f1f4', 5); A.text(f.ch, 0, 1, 15); g.restore();
      } else if (f.type === 'banner') {
        g.globalAlpha = clamp((1 - k) * 3, 0, 1);
        A.text(f.text, 480, 245, 36, '#fff', '#c2302b'); g.globalAlpha = 1;
      }
    }
    F.fx = F.fx.filter(f => f.t < f.life);
  }

  const ease = (a, b) => { const k = clamp((stT - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };

  function draw(dt) {
    const k = cv.width / W;
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, W, H);
    if (state === 'title' || state === 'select') {
      A.BG.subway(now);
      A.person({ x: 180, y: 500, s: .95, look: STAGES[0].villains[0].look, face: 'smug', t: now });
      A.person({ x: 800, y: 500, s: .95, look: STAGES[5].villains[0].look, face: 'angry', t: now + 2 });
      A.weapon('broom', 560, 500, Math.max(0, Math.sin(now * 3)) * .4);
      return;
    }
    g.save();
    if (F.shake > .3) g.translate(rand(-F.shake, F.shake), rand(-F.shake, F.shake) * .6);
    A.BG[st.bg](now, { green: state === 'end' || (state === 'fail' && st.timeLimit) });
    if (state === 'end' || state === 'result') {
      st.end({ t: state === 'result' ? 9 : stT, v: st.villains, ease: state === 'result' ? () => 1 : ease });
      if (state === 'end' && stT > 1) for (let i = 0; i < 14; i++) {
        const p = (stT * .35 + i * .137) % 1;
        A.emoji(['👏', '👍', '😂', '🎉', '✨'][i % 5], (i * 211) % 920 + 20, 480 - p * 500, 24);
      }
    } else if (state === 'prep') {
      A.car(690, 430, .9, '#222831', '연락처 없음');
      SPOTS.forEach((s, i) => {
        if (F.placed.includes(i)) return;
        g.setLineDash([10, 8]); A.oval(s.x, s.y, 75 + Math.sin(now * 6) * 5, 42, 'rgba(255,230,60,.35)', 4); g.setLineDash([]);
        A.text(`🚗 ${s.label} 막기`, s.x, s.y, 20, '#fff', INK);
      });
      [...F.placed].sort((a, b) => SPOTS[a].y - SPOTS[b].y).forEach(i => A.car(SPOTS[i].x, SPOTS[i].y + 20, .8, ['#f2b134', '#3b82d9', '#4ac26b'][i], '참교육'));
    } else {
      drawCrowd();
      if (st.props && !(st.wave)) st.props(now);
      [...F.villains].sort((a, b) => a.y - b.y).forEach(drawVillain);
    }
    g.restore();

    if (state === 'fight') {
      // 날아가는 연탄·새우젓
      F.shots = F.shots.filter(p => {
        p.t += dt; const k = Math.min(1, p.t / p.sec);
        if (k >= 1) { strike(p.w, p.x, p.y); return false; }
        g.save(); g.translate(p.sx + (p.x - p.sx) * k, p.sy + (p.y - p.sy) * k - Math.sin(k * Math.PI) * 60); g.rotate(k * 9); g.scale(1.15 - k * .4, 1.15 - k * .4); A.item(p.w.id); g.restore();
        return true;
      });
      // 파리
      F.flies = F.flies.filter(f => {
        f.t += dt; if (f.t > f.life || f.v.gone) return false;
        f.a += f.sp * dt;
        const v = f.v, away = Math.max(0, f.t - f.life + .5) * 500;
        A.fly(v.x + v.ox + Math.cos(f.a) * (f.r + away) * v.s + rand(-2, 2), v.y + v.oy - 265 * v.s + (f.y + Math.sin(f.t * 11) * 14 + Math.sin(f.a) * 18) * v.s - away + rand(-2, 2), now + f.r);
        return true;
      });
      if (F.flash > .02) { g.globalAlpha = F.flash; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; F.flash *= Math.pow(.002, dt || .016); }
      drawFx(dt);
      drawHUD();
      F.swing = Math.max(0, F.swing - dt * 7);
      const sw = F.swing;
      // 1인칭 손/무기: 타격 순간 클릭 지점으로 뻗는다
      const rx = 690 + (pointer.x - 480) * .25, ry = 500;
      const pan = weapon === 'pan', kimchi = weapon === 'kimchi';   // 팬 바닥, 김치 잎 쪽이 겨눈 자리에 닿게
      const tx = pointer.x + (pan ? 163 : kimchi ? 124 : 60), ty = pointer.y + (weapon === 'hand' || weapon === 'foot' ? 50 : pan ? 200 : kimchi ? 56 : 170);
      const thrown = WEAPONS.find(w => w.id === weapon).thrown;
      A.weapon(weapon, thrown ? rx : rx + (tx - rx) * sw, thrown ? ry - sw * 60 : ry + (ty - ry) * sw, sw, thrown && F.shots.length > 0);
    }
  }

  // ───────── 루프 ─────────
  let last = performance.now();
  function frame(ts) {
    let dt = Math.min(.05, (ts - last) / 1000); last = ts;
    if (F && F.stop > 0) { F.stop -= dt; dt = 0; }     // 히트스톱
    now += dt; stT += dt;
    if (F) F.shake *= Math.pow(.0005, dt);
    if (state === 'fight') {
      if (!F.start) F.start = now;
      updateFight(dt);
    }
    if (F) {
      if (F.crowdSay && (F.crowdSay.t -= dt) <= 0) F.crowdSay = null;
      physics(dt);
    }
    draw(dt);
    requestAnimationFrame(frame);
  }

  if (TEST) window.__game = { get state() { return state; }, get F() { return F; }, intro, fight, setWeapon, attack, ending, select };
  title();
  requestAnimationFrame(frame);
})();
