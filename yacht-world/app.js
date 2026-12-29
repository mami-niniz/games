/* =========================================================
   요트로 세계여행 · 3D 1인칭 360° — app.js
   Game logic, HUD, audio, save, journal/map/codex/life, QA hooks.
   Pure vanilla JS (world.js + local vendor three.min.js).
   ========================================================= */
(() => {
  'use strict';

  /* ---------------------------------------------------------------- helpers */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const DEG = Math.PI / 180;
  const wrap360 = d => ((d % 360) + 360) % 360;
  const angWrap = r => { r = (r + Math.PI) % (Math.PI * 2); if (r < 0) r += Math.PI * 2; return r - Math.PI; };
  const rand = (a, b) => a + Math.random() * (b - a);
  const randi = n => Math.floor(Math.random() * n);
  const pad2 = n => String(n).padStart(2, '0');

  /* ---------------------------------------------------------------- data */
  const YW = window.YW;
  const PORTS = YW.PORTS;
  const REEFS = YW.REEFS;
  PORTS[0].note = '첫 출항 · 제주 바람을 맞으며';
  PORTS[1].note = '일출봉 아래 하얀 등대에 닻을 내렸다';
  PORTS[2].note = '여울과 바위 절벽의 섬 — 42해리 완주!';

  const FISH = [
    { id: 'doldom', name: '제주 돌돔', rarity: 2, habitat: '제주 연안', kind: 'oval', body: '#e2543c', belly: '#ffd9a6', fin: '#bf3a26', pattern: 'bands', note: '제주 바다의 붉은 주인공' },
    { id: 'okdom', name: '옥돔', rarity: 2, habitat: '제주 남쪽', kind: 'oval', body: '#f28d8d', belly: '#ffe6d6', fin: '#d96a6a', pattern: 'spot', note: '노을빛 살결, 제주 남쪽의 맛' },
    { id: 'jaridom', name: '자리돔', rarity: 1, habitat: '제주 연안', kind: 'round', body: '#ffd166', belly: '#fff3d2', fin: '#4a90c2', pattern: 'dot', note: '노란 점박이 작은 친구' },
    { id: 'godeungeo', name: '고등어', rarity: 1, habitat: '연안 회유', kind: 'long', body: '#3f8fb2', belly: '#e8f4f8', fin: '#2c6c8a', pattern: 'tiger', note: '떼 지어 회유하는 은빛 물결' },
    { id: 'galchi', name: '갈치', rarity: 2, habitat: '제주 서쪽', kind: 'long', body: '#cfdae6', belly: '#f6fafe', fin: '#93a4b8', pattern: 'sheen', note: '은빛 칼날 같은 긴 몸' },
    { id: 'chamdom', name: '참돔', rarity: 2, habitat: '성산포 앞바다', kind: 'round', body: '#ec5b6a', belly: '#ffe1d6', fin: '#c2404f', pattern: 'dots', note: '성산포 앞바다의 붉은 참돔' },
    { id: 'bangeo', name: '방어', rarity: 2, habitat: '추자도 여울', kind: 'long', body: '#5b9a83', belly: '#e3f0e6', fin: '#3f7b65', pattern: 'stripe', note: '추자도 여울을 지키는 방어' },
    { id: 'mungeo', name: '문어', rarity: 3, habitat: '산호초 틈', kind: 'octopus', body: '#b56aa0', belly: '#f2cbe6', fin: '#8e4a7c', pattern: 'none', note: '산호초 틈을 꼭 끼고 사는 문어' },
    { id: 'hanchi', name: '한치', rarity: 2, habitat: '성산포 야간', kind: 'squid', body: '#f4c9ae', belly: '#fff0e2', fin: '#d99f7f', pattern: 'none', note: '성산포 밤바다의 한치' },
    { id: 'turtle', name: '바다거북', rarity: 3, habitat: '제주 연안', kind: 'turtle', body: '#6fa06a', belly: '#d9e8b8', fin: '#4f7b4a', pattern: 'none', note: '수영하다 마주친 바다거북' },
    { id: 'dolphin', name: '남방큰돌고래', rarity: 3, habitat: '제주 남쪽', kind: 'dolphin', body: '#7e97b8', belly: '#eef3fa', fin: '#5a7292', pattern: 'none', note: '배 옆을 함께 달리는 남방큰돌고래' },
    { id: 'geumbari', name: '황금 다금바리', rarity: 3, habitat: '추자도 여울', kind: 'oval', body: '#f5c33b', belly: '#fff1c2', fin: '#d79a1c', pattern: 'gold', note: '추자도 여울의 황금빛 다금바리' },
  ];
  const FISH_BY_ID = Object.fromEntries(FISH.map(f => [f.id, f]));
  const RARITY_LABEL = { 1: '흔함', 2: '보기 드묾', 3: '아주 드묾' };
  const RARITY_WEIGHT = { 1: 6, 2: 2.6, 3: 1.05 };

  const SPECIALS = [
    { id: 'whale', emoji: '🐋', name: '혹등고래', note: '멈춘 배 옆에서 분수를 뿜었다' },
    { id: 'seal', emoji: '🦭', name: '점박이물개', note: '물고기를 나눠 주니 함께 헤엄쳤다' },
    { id: 'jelly', emoji: '✨', name: '발광 해파리', note: '밤바다 수영 중 만난 은은한 빛' },
  ];
  const SPECIAL_BY_ID = Object.fromEntries(SPECIALS.map(s => [s.id, s]));

  const LEGS = [
    { from: 'jeju', to: 'seongsan', nm: 18, bearing: 102, spot: '산호초 낚시터 · 제주 앞바다', boosts: ['제주', '성산포'] },
    { from: 'seongsan', to: 'chuja', nm: 24, bearing: 338, spot: '여울 낚시터 · 추자도', boosts: ['추자도'] },
  ];
  const MILK_RUN = [
    { no: 1, name: '제주 앞바다', sub: '제주항→성산포→추자도', here: true },
    { no: 2, name: '대한해협', sub: '추자도→쓰시마' },
    { no: 3, name: '동중국해', sub: '쓰시마→오키나와' },
    { no: 4, name: '타이완 해협', sub: '오키나와→타이베이' },
    { no: 5, name: '남중국해', sub: '타이베이→다낭' },
    { no: 6, name: '말라카 해협', sub: '다낭→싱가포르' },
    { no: 7, name: '인도양', sub: '싱가포르→스리랑카' },
  ];
  const RECIPES = [
    { id: 'mauguk', name: '🍲 옥돔 미역국', desc: '잡은 물고기 1마리 · 🐟 식량 -8 · 💧 +2', fish: 1, food: 8, stress: 24, water: 2 },
    { id: 'mulhoe', name: '🍣 제주 물회', desc: '잡은 물고기 1마리 · 🐟 식량 -10 · 💧 +6', fish: 1, food: 10, stress: 20, water: 6 },
    { id: 'ramen', name: '🍜 해물 라면', desc: '🐟 식량 -14 · 💧 -3', fish: 0, food: 14, stress: 16, water: -3 },
    { id: 'salad', name: '🥗 감귤 샐러드', desc: '🐟 식량 -4', fish: 0, food: 4, stress: 10, water: 0 },
  ];

  const DAY_PHASES = ['sunset', 'night', 'day'];
  const PHASE_KO = { sunset: '노을', night: '밤', day: '낮' };
  const PHASE_ICON = { sunset: '🔥', night: '🌙', day: '☀️' };

  const GUIDE = [
    ['시선 360°', '화면을 드래그해 빙글빙글 둘러봅니다. 더블탭이나 🎯로 정면 복귀.'],
    ['타륜 조타', '타륜을 좌우로 끌거나 ←/→ 키를 누르면 배가 돌아요.'],
    ['전진·후진·돛', '전진/후진(또는 W/S), 돛 펴기·접기로 속도를 조절합니다.'],
    ['닻·정박', '항구 근처에서 닻을 내리면 입항! 도장이 찍히고 지도에 영구 저장돼요.'],
    ['낚시', '🎣 낚시 → 민트 구간에서 3번 성공하면 1마리 획득. 놓쳐도 잃는 건 0!'],
    ['수영', '🏊 배 옆 푸른 바다로 다이빙 — 숨 게이지가 바닥나면 자연스럽게 배로 돌아와요.'],
    ['생활', '🧭 생활에서 항해 지도·무전기 예보·요리·사진·수면을 챙겨요.'],
    ['밤바다', '🌙 밤에는 야광 물결과 별빛, 등대 불빛이 반짝여요.'],
  ];

  const STORE_KEY = 'yachtWorld3D_v1';
  const TIME_UNITS_PER_KT = 2.25;       // 1kt -> units/s (TIME_SCALE 180, 1nm = 45 units)
  const NM_UNITS = 45;
  const TITLE = { x: 120, z: 30, heading: 262 };
  const START = { x: 120, z: 30, heading: 102 };

  /* ---------------------------------------------------------------- DOM */
  const stage = $('#stage');
  const canvas = $('#gl');
  const flash = $('#flash');
  const topbar = $('#topbar'), routeFrom = $('#routeFrom'), routeTo = $('#routeTo'), routeFill = $('#routeFill'), routeDot = $('#routeDot');
  const chipWater = $('#chipWater'), chipFood = $('#chipFood'), chipStress = $('#chipStress'), chipSpeed = $('#chipSpeed'), chipDist = $('#chipDist');
  const instruments = $('#instruments'), cpCard = $('#cpCard'), cpTicks = $('#cpTicks'), cpNeedle = $('#cpNeedle'), headingText = $('#headingText'), windText = $('#windText');
  const btnMinimap = $('#btnMinimap'), minimap = $('#minimap'), mm = minimap.getContext('2d');
  const eventBar = $('#eventBar'), evText = $('#evText'), evBtn = $('#evBtn');
  const btnRecenter = $('#btnRecenter');
  const hudSail = $('#hudSail'), hudFishing = $('#hudFishing'), hudSwim = $('#hudSwim');
  const btnSound = $('#btnSound'), soundIcon = $('#soundIcon'), btnAnchor = $('#btnAnchor'), btnRev = $('#btnRev'), btnFwd = $('#btnFwd');
  const wheelEl = $('#wheel'), wheelRot = $('#wheelRot');
  const btnSail = $('#btnSail'), sailLabel = $('#sailLabel'), btnTime = $('#btnTime'), timeIcon = $('#timeIcon'), timeLabel = $('#timeLabel');
  const btnFish = $('#btnFish'), btnSwim = $('#btnSwim'), btnCodex = $('#btnCodex'), btnLife = $('#btnLife');
  const btnMenu = $('#btnMenu'), menuIcon = $('#menuIcon'), menuLabel = $('#menuLabel'), sailDrawer = $('#sailDrawer'), courseHint = $('#courseHint');
  const toasts = $('#toasts'), reefWarn = $('#reefWarn'), reefMsg = $('#reefMsg'), hint = $('#hint');
  const sheetTitle = $('#sheetTitle'), btnStart = $('#btnStart'), btnContinue = $('#btnContinue'), saveNote = $('#saveNote'), guideList = $('#guideList');
  const sheetArrival = $('#sheetArrival'), stampBadge = $('#stampBadge'), stampName = $('#stampName'), arriveEyebrow = $('#arriveEyebrow'), arriveTitle = $('#arriveTitle'), arriveLede = $('#arriveLede'), arriveChips = $('#arriveChips'), nextLeg = $('#nextLeg'), btnNextLeg = $('#btnNextLeg');
  const sheetVictory = $('#sheetVictory'), victoryStamp = $('#victoryStamp'), victoryStats = $('#victoryStats'), btnSailAgain = $('#btnSailAgain'), btnVictoryMap = $('#btnVictoryMap');
  const sheetCoast = $('#sheetCoast'), coastText = $('#coastText'), coastChoices = $('#coastChoices'), btnCgPass = $('#btnCgPass'), btnCgWait = $('#btnCgWait'), btnCgClose = $('#btnCgClose');
  const sheetLife = $('#sheetLife'), btnLifeClose = $('#btnLifeClose'), lifeGrid = $('#lifeGrid'), lifePanel = $('#lifePanel'), btnPiWhale = $('#btnPiWhale');
  const lifeMapSub = $('#lifeMapSub'), lifeRadioSub = $('#lifeRadioSub'), lifeCookSub = $('#lifeCookSub'), lifeSleepSub = $('#lifeSleepSub'), lifeJournalSub = $('#lifeJournalSub');
  const bigModal = $('#bigModal'), btnBigClose = $('#btnBigClose'), bigEyebrow = $('#bigEyebrow'), bigTitle = $('#bigTitle'), bigTabs = $('#bigTabs');
  const tabCodex = $('#tabCodex'), tabJournal = $('#tabJournal'), tabMap = $('#tabMap');
  const codexGrid = $('#codexGrid'), specialGrid = $('#specialGrid'), specialCountEl = $('#specialCount');
  const journalList = $('#journalList'), mapSvg = $('#mapSvg'), mapStats = $('#mapStats'), stampList = $('#stampList'), milkRun = $('#milkRun');
  const fishSpot = $('#fishSpot'), fishResult = $('#fishResult'), frIcon = $('#frIcon'), frTitle = $('#frTitle'), frMeta = $('#frMeta'), frGain = $('#frGain');
  const sharkWarn = $('#sharkWarn'), btnShoo = $('#btnShoo');
  const rhythmPanel = $('#rhythmPanel'), rhythmTitle = $('#rhythmTitle'), rhythmCombo = $('#rhythmCombo'), rhythmTrack = $('#rhythmTrack'), rhythmZone = $('#rhythmZone'), rhythmMarker = $('#rhythmMarker'), rhythmHint = $('#rhythmHint');
  const btnBackSail = $('#btnBackSail'), btnCast = $('#btnCast');
  const swimChip = $('#swimChip'), oxVal = $('#oxVal'), oxBar = $('#oxBar'), btnBoard = $('#btnBoard'), swimHint = $('#swimHint');

  /* ---------------------------------------------------------------- state */
  const S = {
    started: false, phase: 'title',
    x: TITLE.x, z: TITLE.z, heading: TITLE.heading,
    speed: 0, throttle: 0, anchor: false, sailOpen: true, rudder: 0,
    dayIdx: 0,
    water: 82, food: 64, stress: 34,
    friends: {}, specials: {}, visited: {}, visitOrder: 0, fishStock: 0,
    track: [], logs: [], catches: 0, attempts: 0, swims: 0, cooked: 0, photos: 0,
    clock: 17 * 60 + 20, distanceNm: 0, muted: false,
    lookYaw: 0, lookPitch: 0,
  };

  const RT = {
    time: 0, simTime: 0, paused: false, ready: false,
    camMode: 'sail', oceanClear: 0, jibOpen: 1, under: false,
    windBase: 11, windSpeed: 11, windDir: 150, amp: 1, windFactor: 0.65,
    gust: null, gustNextAt: 16, nextGustKind: 'gust',
    enc: null, eventNextAt: 24, lastEncType: null,
    coast: null, coastOpen: false,
    wake: [], wakeAcc: 0, wakeOut: [],
    shake: 0, impactCd: 0, reefWarnT: 0,
    modalOpen: false, lifeOpen: false, bigTab: 'codex',
    lookDrag: null, wheelDragging: false, keys: { left: false, right: false },
    recenter: false, doubleTap: 0,
    hintTimer: 0, saveTimer: 0, hudAcc: 0, mapAcc: 0, trackAcc: 0,
    warnWater: false, warnFood: false, anchorHint: false, lastBoundToast: -9,
    nightGaze: 0, nightGazedToast: false, nightLogged: false, photoShown: null,
    piCine: { active: false, t: 0, soft: false },
    freeze: false,
    fps: 0, _fpsAcc: 0, _fpsN: 0,
  };

  const FISHING = {
    active: false, phase: 'idle', fish: null, marker: 0, dir: 1, speed: 0.8,
    zoneStart: 0.4, zoneEnd: 0.62, combo: 0, waitT: 0, t: 0, activeT: 0,
    lookYaw: 0, lookPitch: 0, dip: 0, shark: null, sharkT: 0, sharkLeave: 0, sharkTimer: 0,
  };

  const SWIM = {
    t: 0, roamT: 0, ox: 100, cx: 0, cy: -1.7, cz: 0, ay: 0, yaw: 0, pitch: -0.15, roll: 0,
    ax: 0, az: 0, turtleMet: false, diving: true,
  };

  /* ---------------------------------------------------------------- storage */
  function save() {
    try {
      const data = {
        v: 1, started: S.started, x: +S.x.toFixed(1), z: +S.z.toFixed(1), heading: +S.heading.toFixed(1),
        sailOpen: S.sailOpen, water: +S.water.toFixed(1), food: +S.food.toFixed(1), stress: +S.stress.toFixed(1),
        dayIdx: S.dayIdx, friends: S.friends, specials: S.specials, visited: S.visited, visitOrder: S.visitOrder,
        fishStock: S.fishStock, track: S.track.slice(-320), logs: S.logs.slice(-70), catches: S.catches, attempts: S.attempts,
        swims: S.swims, cooked: S.cooked, photos: S.photos, clock: +S.clock.toFixed(1), distanceNm: +S.distanceNm.toFixed(2),
        muted: S.muted, savedAt: Date.now(),
      };
      localStorage.setItem(STORE_KEY, JSON.stringify(data));
    } catch (e) { /* storage may be unavailable or full */ }
  }
  function readSave() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return null;
      const d = JSON.parse(raw);
      if (!d || d.v !== 1 || !d.started) return null;
      return d;
    } catch (e) { return null; }
  }
  function applySaved(d) {
    S.started = true;
    S.x = +d.x || START.x; S.z = +d.z || START.z; S.heading = +d.heading || START.heading;
    S.sailOpen = d.sailOpen !== false;
    S.water = clamp(Number(d.water) || 0, 0, 100); S.food = clamp(Number(d.food) || 0, 0, 100); S.stress = clamp(Number(d.stress) || 0, 0, 100);
    S.dayIdx = [0, 1, 2].includes(d.dayIdx) ? d.dayIdx : 0;
    S.friends = (d.friends && typeof d.friends === 'object') ? d.friends : {};
    S.specials = (d.specials && typeof d.specials === 'object') ? d.specials : {};
    S.visited = (d.visited && typeof d.visited === 'object') ? d.visited : {};
    S.visitOrder = d.visitOrder | 0; S.fishStock = d.fishStock | 0;
    S.track = Array.isArray(d.track) ? d.track : [];
    S.logs = Array.isArray(d.logs) ? d.logs : [];
    S.catches = d.catches | 0; S.attempts = d.attempts | 0; S.swims = d.swims | 0; S.cooked = d.cooked | 0; S.photos = d.photos | 0;
    S.clock = +d.clock || (17 * 60 + 20); S.distanceNm = +d.distanceNm || 0; S.muted = !!d.muted;
    S.speed = 0; S.throttle = 0; S.anchor = false; S.rudder = 0; S.lookYaw = 0; S.lookPitch = 0;
  }

  /* ---------------------------------------------------------------- audio */
  let actx = null, master = null, audioReady = false, oceanGain = null, windGain = null;
  function initAudio() {
    if (!audioReady) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        try {
          actx = new AC();
          master = actx.createGain(); master.gain.value = S.muted ? 0 : 0.9; master.connect(actx.destination);
          // looping noise buffer
          const len = Math.floor(actx.sampleRate * 3);
          const buf = actx.createBuffer(1, len, actx.sampleRate);
          const data = buf.getChannelData(0);
          let last = 0;
          for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; data[i] = last * 3.2; }
          // ocean
          const src = actx.createBufferSource(); src.buffer = buf; src.loop = true;
          const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
          oceanGain = actx.createGain(); oceanGain.gain.value = 0.22;
          src.connect(lp); lp.connect(oceanGain); oceanGain.connect(master); src.start();
          const lfo = actx.createOscillator(); lfo.frequency.value = 0.13;
          const lfoG = actx.createGain(); lfoG.gain.value = 0.11; lfo.connect(lfoG); lfoG.connect(oceanGain.gain); lfo.start();
          // wind
          const src2 = actx.createBufferSource(); src2.buffer = buf; src2.loop = true;
          const bp = actx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 780; bp.Q.value = 0.6;
          windGain = actx.createGain(); windGain.gain.value = 0.05;
          src2.connect(bp); bp.connect(windGain); windGain.connect(master); src2.start();
          audioReady = true;
          applyMute();
        } catch (e) { actx = null; audioReady = false; }
      }
    }
    if (actx && actx.state === 'suspended') actx.resume().catch(() => {});
  }
  function applyMute() {
    if (master) master.gain.value = S.muted ? 0 : 0.9;
    soundIcon.textContent = S.muted ? '🔇' : '🔊';
    btnSound.classList.toggle('on', !S.muted);
    btnSound.setAttribute('aria-pressed', String(!S.muted));
  }
  function tone(o) {
    if (!audioReady || S.muted || !actx) return;
    const t0 = actx.currentTime + (o.t || 0);
    const osc = actx.createOscillator(), g = actx.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t0);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t0 + o.d);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(o.g || 0.1, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.d);
    osc.connect(g); g.connect(master);
    osc.start(t0); osc.stop(t0 + o.d + 0.05);
  }
  function noise(o) {
    if (!audioReady || S.muted || !actx) return;
    const t0 = actx.currentTime + (o.t || 0);
    const len = Math.max(1, Math.floor(actx.sampleRate * o.d));
    const buf = actx.createBuffer(1, len, actx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = actx.createBufferSource(); src.buffer = buf;
    const flt = actx.createBiquadFilter(); flt.type = o.type || 'bandpass'; flt.frequency.value = o.freq || 1200; flt.Q.value = o.q || 0.8;
    const g = actx.createGain(); g.gain.value = o.g || 0.1;
    src.connect(flt); flt.connect(g); g.connect(master);
    src.start(t0);
  }
  const SFX = {
    click() { tone({ f: 680, f2: 540, d: 0.07, type: 'triangle', g: 0.07 }); },
    tick() { tone({ f: 900, d: 0.04, type: 'sine', g: 0.04 }); },
    bite() { tone({ f: 230, f2: 150, d: 0.18, type: 'sine', g: 0.16 }); noise({ t: 0.02, d: 0.26, g: 0.07, freq: 900 }); },
    hit(c) { tone({ f: 620 + c * 90, d: 0.12, type: 'triangle', g: 0.1 }); tone({ f: 930 + c * 110, t: 0.07, d: 0.16, type: 'sine', g: 0.09 }); },
    miss() { tone({ f: 392, f2: 294, d: 0.28, type: 'sine', g: 0.08 }); },
    chime() { [659.25, 783.99, 1046.5].forEach((f, i) => tone({ f, t: i * 0.075, d: 0.32, type: 'sine', g: 0.09 })); },
    catch() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone({ f, t: i * 0.085, d: 0.34, type: 'sine', g: 0.11 })); },
    reef() { noise({ d: 0.45, g: 0.2, freq: 190, q: 0.6, type: 'lowpass' }); tone({ f: 112, f2: 56, d: 0.4, type: 'sawtooth', g: 0.1 }); },
    warn() { tone({ f: 760, d: 0.09, type: 'square', g: 0.04 }); tone({ f: 760, t: 0.15, d: 0.09, type: 'square', g: 0.04 }); },
    arrive() { [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone({ f, t: i * 0.11, d: 0.46, type: 'triangle', g: 0.1 })); },
    anchor() { noise({ d: 0.3, g: 0.09, freq: 500, type: 'bandpass' }); tone({ f: 190, f2: 95, d: 0.26, type: 'sine', g: 0.11 }); },
    sail() { noise({ d: 0.4, g: 0.05, freq: 2400, type: 'highpass' }); },
    splash() { noise({ d: 0.6, g: 0.16, freq: 1100, type: 'bandpass', q: 0.5 }); tone({ f: 420, f2: 120, d: 0.35, type: 'sine', g: 0.09 }); },
    dolphin() { for (let i = 0; i < 3; i++) tone({ f: 1300 + i * 220, f2: 2300 + i * 150, t: i * 0.12, d: 0.14, type: 'sine', g: 0.07 }); },
    whale() { tone({ f: 150, f2: 70, d: 1.4, type: 'sine', g: 0.16 }); tone({ f: 190, f2: 90, t: 0.5, d: 1.3, type: 'sine', g: 0.1 }); },
    horn() { tone({ f: 220, d: 0.4, type: 'sawtooth', g: 0.05 }); tone({ f: 277, d: 0.4, type: 'sawtooth', g: 0.05 }); },
    shutter() { noise({ d: 0.06, g: 0.12, freq: 3000, type: 'highpass' }); noise({ t: 0.08, d: 0.08, g: 0.1, freq: 1800 }); },
    sizzle() { noise({ d: 0.7, g: 0.09, freq: 3600, type: 'highpass' }); },
    sleep() { [392, 329.63, 261.63].forEach((f, i) => tone({ f, t: i * 0.2, d: 0.5, type: 'sine', g: 0.07 })); },
    breach() {
      tone({ f: 98, f2: 52, d: 2.6, type: 'sine', g: 0.2 });
      tone({ f: 146.8, f2: 73.4, t: 0.7, d: 2.2, type: 'sine', g: 0.12 });
      [1046.5, 1318.5, 1568, 2093].forEach((f, i) => tone({ f, t: 1.5 + i * 0.17, d: 0.55, type: 'sine', g: 0.045 }));
      noise({ t: 3.85, d: 1.1, g: 0.18, freq: 1400, type: 'bandpass', q: 0.5 });
      tone({ f: 70, f2: 34, t: 3.9, d: 1.6, type: 'sine', g: 0.22 });
    },
  };
  function buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* ignore */ } }
  function updateAmbientAudio() {
    if (!audioReady || S.muted || !actx) return;
    const w = RT.windSpeed;
    if (windGain) windGain.gain.value = 0.018 + w * 0.004;
    if (oceanGain) oceanGain.gain.value = 0.16 + Math.min(0.14, Math.abs(S.speed) * 0.014);
  }

  /* ---------------------------------------------------------------- fish icons (svg) */
  let svgUid = 0;
  function fishSVG(f) {
    const id = 'fc' + (++svgUid);
    const b = f.body, be = f.belly, fi = f.fin;
    const open = `<svg viewBox="0 0 64 40" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">`;
    const eyeAt = (x, y, r = 2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#1c2a32"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.34}" fill="#fff"/>`;
    if (f.kind === 'octopus') {
      return `${open}
        <g fill="none" stroke="${fi}" stroke-width="3.4" stroke-linecap="round">
          <path d="M25 22 Q17 26 12 32 Q11 35 15 34"/>
          <path d="M29 24 Q24 31 21 36"/>
          <path d="M33 24 Q34 32 33 37"/>
          <path d="M37 24 Q42 31 46 36"/>
          <path d="M40 22 Q48 26 53 32 Q54 35 50 34"/>
        </g>
        <ellipse cx="32.5" cy="15.5" rx="12" ry="10.5" fill="${b}"/>
        <ellipse cx="31" cy="20" rx="7" ry="4.6" fill="${be}" opacity=".85"/>
        <circle cx="27.5" cy="15" r="2.7" fill="#fff"/><circle cx="27.9" cy="15.4" r="1.3" fill="#1c2a32"/>
        <circle cx="37.5" cy="15" r="2.7" fill="#fff"/><circle cx="37.9" cy="15.4" r="1.3" fill="#1c2a32"/>
        <circle cx="32.5" cy="9" r="1.3" fill="${be}" opacity=".8"/><circle cx="40" cy="11" r="1.1" fill="${be}" opacity=".8"/><circle cx="25" cy="11" r="1.1" fill="${be}" opacity=".8"/>
      </svg>`;
    }
    if (f.kind === 'squid') {
      return `${open}
        <g fill="none" stroke="${fi}" stroke-width="2.2" stroke-linecap="round">
          <path d="M15 16 Q7 12 2.5 15"/>
          <path d="M13.5 19.5 Q6 18.5 2 20.5"/>
          <path d="M14 22.5 Q6 26 2.5 24.5"/>
          <path d="M15.5 25 Q10 30.5 4.5 30.5"/>
        </g>
        <path d="M49 12 L61 7.5 L57 20 L61 32.5 L49 28 Z" fill="${fi}" opacity=".85"/>
        <path d="M22 20 Q32 7.5 52 13.5 Q58.5 20 52 26.5 Q32 32.5 22 20 Z" fill="${b}"/>
        <ellipse cx="37" cy="22.6" rx="11.5" ry="4.4" fill="${be}" opacity=".85"/>
        <circle cx="34" cy="15.5" r="1.4" fill="${be}" opacity=".8"/><circle cx="42" cy="15" r="1.2" fill="${be}" opacity=".8"/><circle cx="46" cy="19" r="1.2" fill="${be}" opacity=".8"/>
        <circle cx="19.5" cy="20" r="6.2" fill="${b}"/>
        <circle cx="16.4" cy="18.2" r="2.2" fill="#fff"/><circle cx="16.8" cy="18.6" r="1.1" fill="#1c2a32"/>
        <circle cx="22.2" cy="18.2" r="2.2" fill="#fff"/><circle cx="22.6" cy="18.6" r="1.1" fill="#1c2a32"/>
      </svg>`;
    }
    if (f.kind === 'turtle') {
      return `${open}
        <defs><clipPath id="${id}"><ellipse cx="32" cy="21" rx="15.5" ry="11.6"/></clipPath></defs>
        <ellipse cx="21" cy="11.5" rx="6.6" ry="3" fill="${fi}" transform="rotate(-38 21 11.5)"/>
        <ellipse cx="21" cy="30.5" rx="6.6" ry="3" fill="${fi}" transform="rotate(34 21 30.5)"/>
        <ellipse cx="43" cy="11" rx="4.4" ry="2.4" fill="${fi}" transform="rotate(-32 43 11)"/>
        <ellipse cx="43" cy="31" rx="4.4" ry="2.4" fill="${fi}" transform="rotate(30 43 31)"/>
        <path d="M49 19 L57 14 L57 24 Z" fill="${b}"/>
        <circle cx="50" cy="17.5" r="6.2" fill="${b}"/>
        <circle cx="52.6" cy="16" r="1.9" fill="#fff"/><circle cx="53" cy="16.3" r="1" fill="#1c2a32"/>
        <ellipse cx="32" cy="21" rx="15.5" ry="11.6" fill="${b}"/>
        <g clip-path="url(#${id})">
          <ellipse cx="32" cy="30" rx="13" ry="4.2" fill="${be}" opacity=".75"/>
          <g stroke="${be}" stroke-width="1.3" fill="none" opacity=".75">
            <path d="M32 9 V33 M17 21 H47 M22 12.5 L42 29.5 M42 12.5 L22 29.5"/>
          </g>
        </g>
        <ellipse cx="32" cy="21" rx="15.5" ry="11.6" fill="none" stroke="${fi}" stroke-width="1.6" opacity=".7"/>
      </svg>`;
    }
    if (f.kind === 'dolphin') {
      return `${open}
        <path d="M15 29 C8 26 5 21 4 15 C9 19 12 22 16 24 C13 20 12 15.5 12.5 11 C16.5 17 19 23 15 29 Z" fill="${fi}"/>
        <path d="M30 11 Q33.5 2.5 42 7.5 Q36 8 33 12.5 Z" fill="${fi}"/>
        <path d="M11.5 30 C15 18 27 9 41 9.5 C50 10 56 14.5 60.5 21 L55.5 23 C49.5 19 42.5 19 36.5 22 C28 26 20 31.5 11.5 30 Z" fill="${b}"/>
        <path d="M20.5 27.6 C28.5 22.6 38 19.6 48.5 20.4 C40 24.6 28 29 20.5 27.6 Z" fill="${be}" opacity=".9"/>
        <path d="M36 22 Q41 30 34.5 31.5 Q34.5 26.5 31.5 24.4 Z" fill="${fi}"/>
        ${eyeAt(52, 16.4, 1.9)}
        <path d="M55.5 20.6 q2.5 1.4 4.2 -0.6" fill="none" stroke="#1c2a32" stroke-width="1" stroke-linecap="round" opacity=".7"/>
      </svg>`;
    }
    const G = f.kind === 'long'
      ? { cx: 33, cy: 20, rx: 24, ry: 8.8, tail: 'M10 20 L1.5 10.5 Q5.5 20 1.5 29.5 Z', dorsal: 'M26 12.8 Q34 5 42.5 12.8 Q34 11.2 26 12.8 Z', pect: 'M38 23 q7 4 11 1 q-5 5 -11 -1 Z' }
      : f.kind === 'round'
        ? { cx: 34, cy: 20, rx: 18.6, ry: 14.4, tail: 'M17 20 L4 8.5 Q9 20 4 31.5 Z', dorsal: 'M21 8 Q32 -1.5 44 8 Q32 6 21 8 Z', pect: 'M37 25 q6 6 11 2 q-5 6 -11 -2 Z' }
        : { cx: 35, cy: 20, rx: 21, ry: 11.6, tail: 'M15 20 L3 8.5 Q8 20 3 31.5 Z', dorsal: 'M23 9.5 Q34 0.6 45 9.5 Q34 7.6 23 9.5 Z', pect: 'M39 24 q6 5 11 1.5 q-5 5.5 -11 -1.5 Z' };
    const eyeX = G.cx + G.rx - 8.2, eyeY = G.cy - G.ry * 0.22;
    const mouthX = G.cx + G.rx - 1;
    let pattern = '';
    switch (f.pattern) {
      case 'bands':
        pattern = `<rect x="${G.cx - 12}" y="2" width="3.6" height="36" fill="#7c1f14" opacity=".48"/><rect x="${G.cx - 3}" y="2" width="3.6" height="36" fill="#7c1f14" opacity=".48"/><rect x="${G.cx + 6}" y="2" width="3.6" height="36" fill="#7c1f14" opacity=".48"/>`;
        break;
      case 'spot':
        pattern = `<circle cx="${G.cx - 9}" cy="${G.cy - 2}" r="1.5" fill="#fff" opacity=".75"/><circle cx="${G.cx - 3}" cy="${G.cy + 2}" r="1.2" fill="#fff" opacity=".7"/><circle cx="${G.cx + 3}" cy="${G.cy - 3}" r="1.4" fill="#fff" opacity=".7"/><circle cx="${G.cx + 8}" cy="${G.cy + 1}" r="1.1" fill="#fff" opacity=".65"/>`;
        break;
      case 'dot':
        pattern = `<circle cx="${G.cx - 6}" cy="${G.cy - 3}" r="1.4" fill="#fff" opacity=".8"/><circle cx="${G.cx}" cy="${G.cy + 1}" r="1.4" fill="#fff" opacity=".8"/><circle cx="${G.cx + 6}" cy="${G.cy - 3}" r="1.4" fill="#fff" opacity=".8"/><circle cx="${G.cx - 1}" cy="${G.cy - 6}" r="1" fill="#fff" opacity=".7"/>`;
        break;
      case 'dots':
        pattern = `<path d="M${G.cx - 13} 4 l4 32 M${G.cx - 5} 4 l4 32 M${G.cx + 3} 4 l4 32" stroke="#ffd9d2" stroke-width="1.3" opacity=".55" fill="none"/>`;
        break;
      case 'tiger':
        pattern = `<g fill="none" stroke="#1e4d62" stroke-width="2.4" stroke-linecap="round" opacity=".6"><path d="M${G.cx - 12} 10 L${G.cx - 15} 15 L${G.cx - 12} 20 L${G.cx - 15} 25 L${G.cx - 12} 30"/><path d="M${G.cx - 3} 9 L${G.cx - 6} 14 L${G.cx - 3} 20 L${G.cx - 6} 26 L${G.cx - 3} 31"/><path d="M${G.cx + 6} 10 L${G.cx + 3} 15 L${G.cx + 6} 20 L${G.cx + 3} 25 L${G.cx + 6} 30"/></g>`;
        break;
      case 'stripe':
        pattern = `<path d="M${G.cx - 20} ${G.cy - 2.5} H${G.cx + 20}" stroke="#ffe08a" stroke-width="1.6" opacity=".75" fill="none"/><circle cx="${G.cx + 4}" cy="${G.cy + 3.4}" r="1.1" fill="#fff" opacity=".6"/><circle cx="${G.cx - 5}" cy="${G.cy + 3.4}" r="1.1" fill="#fff" opacity=".6"/>`;
        break;
      case 'sheen':
        pattern = `<path d="M${G.cx - 20} ${G.cy - 1.5} Q${G.cx} ${G.cy - 6} ${G.cx + 20} ${G.cy - 1.5}" stroke="#ffffff" stroke-width="1.8" opacity=".8" fill="none"/>`;
        break;
      case 'gold':
        pattern = `<g fill="#fff7c9" opacity=".9"><path d="M${G.cx + 2} 12 l1.3 3 3 1.3 -3 1.3 -1.3 3 -1.3 -3 -3 -1.3 3 -1.3 Z"/><path d="M${G.cx - 9} 22 l.9 2.2 2.2.9 -2.2.9 -.9 2.2 -.9 -2.2 -2.2 -.9 2.2 -.9 Z"/><path d="M${G.cx + 12} 23 l.7 1.8 1.8.7 -1.8.7 -.7 1.8 -.7 -1.8 -1.8 -.7 1.8 -.7 Z"/></g>`;
        break;
      default: break;
    }
    return `${open}
      <path d="${G.tail}" fill="${fi}"/>
      <path d="${G.dorsal}" fill="${fi}"/>
      <ellipse cx="${G.cx}" cy="${G.cy}" rx="${G.rx}" ry="${G.ry}" fill="${b}"/>
      <defs><clipPath id="${id}"><ellipse cx="${G.cx}" cy="${G.cy}" rx="${G.rx}" ry="${G.ry}"/></clipPath></defs>
      <g clip-path="url(#${id})">
        <ellipse cx="${G.cx + 1}" cy="${G.cy + G.ry * 0.5}" rx="${G.rx * 0.82}" ry="${G.ry * 0.52}" fill="${be}"/>
        ${pattern}
      </g>
      <path d="${G.pect}" fill="${fi}" opacity=".9"/>
      ${eyeAt(eyeX, eyeY, 2)}
      <path d="M${mouthX} ${G.cy + 1.6} q1.8 1.2 0 2.6" fill="none" stroke="#1c2a32" stroke-width="1" stroke-linecap="round" opacity=".65"/>
    </svg>`;
  }
  function specialSVG(s) {
    const base = `<svg viewBox="0 0 64 40" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">`;
    if (s.id === 'whale') {
      return `${base}
        <path d="M8 26 C10 15 22 9 36 10 C48 11 54 17 56 24 C50 27 40 27 34 24 C26 29 14 31 8 26 Z" fill="#4a627c"/>
        <path d="M20 28 C28 26 38 25 48 26 C40 30 28 32 20 28 Z" fill="#c8d6e6"/>
        <path d="M10 26 L2 15 Q4 25 2 33 Z" fill="#4a627c"/>
        <path d="M8 14 q-2 -8 2 -11 M14 13 q2 -7 6 -8" stroke="#8fe3ff" stroke-width="2" fill="none" stroke-linecap="round"/>
        <circle cx="46" cy="18" r="1.6" fill="#10202e"/>
      </svg>`;
    }
    if (s.id === 'seal') {
      return `${base}
        <path d="M14 30 C14 20 22 13 34 13 C46 13 54 19 56 26 C51 31 40 33 32 31 C24 33 16 33 14 30 Z" fill="#8a7868"/>
        <circle cx="49" cy="17" r="7.5" fill="#9d8b79"/>
        <circle cx="52" cy="15.5" r="1.6" fill="#14202a"/><circle cx="45" cy="15.5" r="1.6" fill="#14202a"/>
        <ellipse cx="48.5" cy="20.5" rx="2.4" ry="1.5" fill="#4c3b30"/>
        <path d="M16 28 L6 22 L10 31 Z" fill="#8a7868"/><path d="M20 30 L8 33 L14 26 Z" fill="#8a7868"/>
      </svg>`;
    }
    return `${base}
      <path d="M16 20 C16 9 30 5 44 9 C54 12 56 21 50 26 C42 30 22 30 16 20 Z" fill="#b98cf0" opacity=".9"/>
      <path d="M22 27 q-3 5 1 9 M30 29 q-2 5 1 8 M38 29 q2 5 -1 8 M46 27 q3 5 -1 9" stroke="#d9c2ff" stroke-width="2" fill="none" stroke-linecap="round"/>
      <circle cx="36" cy="16" r="3" fill="#fff"/><circle cx="36" cy="16" r="1.3" fill="#6a3fb0"/>
    </svg>`;
  }
  const stars = r => '★'.repeat(r) + '☆'.repeat(3 - r);
  const foundCount = () => FISH.filter(f => (S.friends[f.id] || 0) > 0).length;
  const specialsFound = () => SPECIALS.filter(s => S.specials[s.id]).length;
  const visitedCount = () => PORTS.filter(p => S.visited[p.id]).length;

  /* ---------------------------------------------------------------- world init */
  const W = YW.create(canvas);
  function resizeWorld() {
    const w = stage.clientWidth || window.innerWidth, h = stage.clientHeight || window.innerHeight;
    W.resize(w, h, Math.min(window.devicePixelRatio || 1, 2));
  }
  window.addEventListener('resize', resizeWorld);
  window.addEventListener('orientationchange', () => setTimeout(resizeWorld, 200));

  /* ---------------------------------------------------------------- UI helpers */
  function showToast(text, kind = '', dur = 2600) {
    const el = document.createElement('div');
    el.className = 'toast' + (kind ? ' ' + kind : '');
    el.textContent = text;
    toasts.appendChild(el);
    while (toasts.children.length > 3) toasts.removeChild(toasts.firstChild);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 320); }, dur);
  }
  let evCb = null;
  function setEventBar(text, btnText, cb) {
    eventBar.hidden = false; stage.classList.add('has-event');
    evText.textContent = text;
    if (btnText) { evBtn.hidden = false; evBtn.textContent = btnText; evCb = cb || null; }
    else { evBtn.hidden = true; evCb = null; }
  }
  function hideEventBar() { eventBar.hidden = true; evCb = null; stage.classList.remove('has-event'); }

  /* ---------------------------------------------------------------- journal / codex / map */
  function logJournal(type, text, photo) {
    const entry = { t: Date.now(), type, text };
    if (photo) entry.photo = photo;
    S.logs.push(entry);
    if (S.logs.length > 70) S.logs.shift();
    trimPhotos();
  }
  function trimPhotos() {
    let idx = [];
    S.logs.forEach((l, i) => { if (l.photo) idx.push(i); });
    while (idx.length > 5) { const i = idx.shift(); delete S.logs[i].photo; }
  }
  function fmtLogTime(t) {
    const d = new Date(t);
    return `${d.getMonth() + 1}.${d.getDate()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }
  function addFriend(id) {
    const f = FISH_BY_ID[id]; if (!f) return;
    const isNew = !S.friends[id];
    S.friends[id] = (S.friends[id] || 0) + 1;
    if (isNew) {
      logJournal('codex', `📖 도감 등록 — ${f.name} (${f.habitat})`);
      showToast(`📖 도감 등록! ${f.name}`, 'good', 2400);
    }
  }
  function registerSpecial(id) {
    const s = SPECIAL_BY_ID[id]; if (!s) return;
    if (S.specials[id]) return;
    S.specials[id] = 1;
    logJournal('special', `${s.emoji} 특별한 조우 — ${s.name}: ${s.note}`);
    showToast(`${s.emoji} 특별한 조우 등록! ${s.name}`, 'good', 2800);
    save();
  }

  function renderCodex() {
    codexGrid.innerHTML = FISH.map(f => {
      const c = S.friends[f.id] || 0;
      if (c > 0) {
        return `<div class="codex-card found" data-id="${f.id}">
          <span class="cc-icon">${fishSVG(f)}</span>
          <span class="cc-name">${f.name}</span>
          <span class="cc-stars" aria-label="희귀도 ${f.rarity}">${stars(f.rarity)}</span>
          <span class="cc-meta">${f.habitat} · ${c}마리째<br>${f.note}</span>
        </div>`;
      }
      return `<div class="codex-card locked" data-id="${f.id}">
        <span class="cc-icon q">?</span>
        <span class="cc-name">???</span>
        <span class="cc-stars">· · ·</span>
        <span class="cc-meta">아직 만나지 못함</span>
      </div>`;
    }).join('');
    specialCountEl.textContent = `(${specialsFound()}/3)`;
    specialGrid.innerHTML = SPECIALS.map(s => {
      if (S.specials[s.id]) {
        return `<div class="codex-card found"><span class="cc-icon">${specialSVG(s)}</span><span class="cc-name">${s.name}</span><span class="cc-stars">✦ 특별한 조우</span><span class="cc-meta">${s.note}</span></div>`;
      }
      return `<div class="codex-card locked"><span class="cc-icon q">?</span><span class="cc-name">???</span><span class="cc-stars">· · ·</span><span class="cc-meta">${s.id === 'jelly' ? '밤바다 수영에서…' : '항해 중 만날 수 있어요'}</span></div>`;
    }).join('');
  }

  function renderJournal() {
    if (!S.logs.length) { journalList.innerHTML = '<p class="journal-empty">아직 기록이 없어요 — 출항하면 정박·만남·사진이 이곳에 시간순으로 쌓여요.</p>'; return; }
    journalList.innerHTML = S.logs.slice().reverse().map(l => {
      const img = l.photo ? `<img src="${l.photo}" alt="항해 사진">` : '';
      return `<li><span class="je-time">${fmtLogTime(l.t)}</span><div class="je-body">${escapeHtml(l.text)}${img}</div></li>`;
    }).join('');
  }
  function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  const MAP_C = { cx: 380, cz: -360, k: 0.2607, ox: 170, oy: 205 };
  function mapPt(x, z) { return [MAP_C.ox + (x - MAP_C.cx) * MAP_C.k, MAP_C.oy + (z - MAP_C.cz) * MAP_C.k]; }

  function renderMap() {
    const path = S.track.map(p => { const q = mapPt(p[0], p[1]); return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' ');
    let svg = `<svg viewBox="0 0 340 420" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="제주 앞바다 항해 지도">`;
    svg += `<defs>
      <radialGradient id="mg" cx="45%" cy="40%" r="75%"><stop offset="0" stop-color="#1a5b6c"/><stop offset="1" stop-color="#092a38"/></radialGradient>
      <linearGradient id="trk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd08a"/><stop offset="1" stop-color="#ff8a3d"/></linearGradient>
      <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    </defs>`;
    svg += `<rect x="0" y="0" width="340" height="420" rx="16" fill="url(#mg)"/>`;
    for (let i = 0; i < 8; i++) { const y = 26 + i * 54 + (i % 2) * 10; svg += `<path d="M${-10 + i * 6} ${y} q 12 -6 24 0 t 24 0 t 24 0 t 24 0 t 24 0" fill="none" stroke="rgba(255,255,255,.055)" stroke-width="1.4"/>`; }
    for (let gx = 40; gx < 340; gx += 60) svg += `<line x1="${gx}" y1="0" x2="${gx}" y2="420" stroke="rgba(255,255,255,.045)" stroke-width="1"/>`;
    for (let gy = 40; gy < 420; gy += 60) svg += `<line x1="0" y1="${gy}" x2="340" y2="${gy}" stroke="rgba(255,255,255,.045)" stroke-width="1"/>`;
    // island silhouettes
    for (const p of PORTS) {
      const [px, py] = mapPt(p.x, p.z); const rr = p.R * MAP_C.k * 1.55; const v = S.visited[p.id];
      svg += `<ellipse cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" rx="${rr.toFixed(1)}" ry="${(rr * 0.7).toFixed(1)}" fill="rgba(125,227,194,${v ? '.22' : '.10'})" stroke="rgba(125,227,194,${v ? '.75' : '.4'})" stroke-width="1.3" stroke-dasharray="${v ? '' : '3 3'}"/>`;
    }
    // guide dashed line to current target
    const tgt = currentTarget();
    if (tgt) {
      const [tx, ty] = mapPt(tgt.x, tgt.z); const [bx, by] = mapPt(S.x, S.z);
      svg += `<line x1="${bx.toFixed(1)}" y1="${by.toFixed(1)}" x2="${tx.toFixed(1)}" y2="${ty.toFixed(1)}" stroke="rgba(255,255,255,.4)" stroke-width="1.6" stroke-dasharray="4 5" stroke-linecap="round"/>`;
    }
    // sailed track
    if (S.track.length > 1) svg += `<polyline points="${path}" fill="none" stroke="url(#trk)" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round" filter="url(#glow)"/>`;
    // port pins
    for (const p of PORTS) {
      const [px, py] = mapPt(p.x, p.z); const v = S.visited[p.id];
      if (v) {
        svg += `<g transform="translate(${px.toFixed(1)},${py.toFixed(1)})">
          <circle cx="0" cy="5" r="13" fill="rgba(0,0,0,.28)"/>
          <path d="M0 -22 C 10 -22 16 -15 16 -7 C 16 3 0 16 0 16 C 0 16 -16 3 -16 -7 C -16 -15 -10 -22 0 -22 Z" fill="#ff8a3d" stroke="#fff4e4" stroke-width="2"/>
          <text x="0" y="-2" text-anchor="middle" font-size="15" fill="#fff">⚓</text>
          <circle cx="13" cy="-17" r="8.5" fill="#173c45" stroke="#ffd08a" stroke-width="1.6"/>
          <text x="13" y="-13.5" text-anchor="middle" font-size="9.5" font-weight="800" fill="#ffd08a">${v.order}</text>
          <rect x="-26" y="19" width="52" height="16" rx="8" fill="rgba(8,28,38,.82)"/>
          <text x="0" y="30.5" text-anchor="middle" font-size="10" font-weight="800" fill="#fff4e4">${p.name}</text>
        </g>`;
      } else {
        svg += `<g transform="translate(${px.toFixed(1)},${py.toFixed(1)})">
          <circle cx="0" cy="0" r="10" fill="rgba(8,28,38,.55)" stroke="rgba(255,255,255,.65)" stroke-width="1.8" stroke-dasharray="3.5 3.5"/>
          <circle cx="0" cy="0" r="2.4" fill="rgba(255,255,255,.7)"/>
          <rect x="-26" y="15" width="52" height="16" rx="8" fill="rgba(8,28,38,.55)"/>
          <text x="0" y="26.5" text-anchor="middle" font-size="10" font-weight="700" fill="rgba(255,255,255,.75)">${p.name}</text>
          <text x="0" y="-15" text-anchor="middle" font-size="8.5" font-weight="700" fill="rgba(255,255,255,.6)">미정박</text>
        </g>`;
      }
    }
    // boat marker
    const [bx2, by2] = mapPt(S.x, S.z);
    svg += `<g transform="translate(${bx2.toFixed(1)},${by2.toFixed(1)}) rotate(${S.heading.toFixed(1)})">
      <circle r="11" fill="rgba(125,227,194,.22)"/>
      <path d="M0 -10 L6.5 8 L0 4.5 L-6.5 8 Z" fill="#ffffff" stroke="#173c45" stroke-width="1.6"/>
    </g>`;
    // compass rose
    svg += `<g transform="translate(294,40)">
      <circle r="17" fill="rgba(8,28,38,.55)" stroke="rgba(255,255,255,.35)" stroke-width="1"/>
      <path d="M0 -13 L4.2 2 L0 -1 L-4.2 2 Z" fill="#ff8a3d"/><path d="M0 13 L4.2 -2 L0 1 L-4.2 -2 Z" fill="rgba(255,255,255,.6)"/>
      <text x="0" y="-20" text-anchor="middle" font-size="8.5" font-weight="800" fill="#fff4e4">N</text>
    </g>`;
    // scale bar
    const sb = 10 * NM_UNITS * MAP_C.k;
    svg += `<g transform="translate(20,398)"><line x1="0" y1="0" x2="${sb.toFixed(1)}" y2="0" stroke="#fff4e4" stroke-width="2"/><line x1="0" y1="-4" x2="0" y2="4" stroke="#fff4e4" stroke-width="2"/><line x1="${sb.toFixed(1)}" y1="-4" x2="${sb.toFixed(1)}" y2="4" stroke="#fff4e4" stroke-width="2"/><text x="4" y="-6" font-size="8" fill="rgba(255,255,255,.85)">10 해리</text></g>`;
    // legend
    svg += `<g transform="translate(20,24)" font-size="8.5" fill="rgba(255,255,255,.85)"><circle cx="6" cy="0" r="5" fill="#ff8a3d"/><text x="15" y="3">정박한 항구</text><circle cx="6" cy="15" r="5" fill="none" stroke="rgba(255,255,255,.65)" stroke-dasharray="2.5 2.5" stroke-width="1.5"/><text x="15" y="18">아직 안 간 항구</text></g>`;
    svg += `</svg>`;
    mapSvg.innerHTML = svg;

    mapStats.innerHTML = `<span>🧭 총 항해 ${S.distanceNm.toFixed(1)}해리</span><span>⚓ 정박 ${visitedCount()}/3</span><span>📖 도감 ${foundCount()}/12</span><span>✨ 조우 ${specialsFound()}/3</span><span>📸 사진 ${S.photos}장</span><span>😌 스트레스 ${Math.round(S.stress)}</span>`;

    stampList.innerHTML = PORTS.map(p => {
      const v = S.visited[p.id];
      if (v) {
        const d = new Date(v.at);
        const tm = `${pad2(d.getMonth() + 1)}.${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
        return `<div class="stamp-row"><div class="mini-stamp">${p.name}<small>정박</small></div><div class="sr-body"><b>${p.name}</b><span>${v.order}번째 정박 · ${tm} — ${escapeHtml(v.note || '')}</span></div><span class="sr-order">${v.order}번째</span></div>`;
      }
      return `<div class="stamp-row unvisited"><div class="mini-stamp">미정박<small>· · ·</small></div><div class="sr-body"><b>${p.name}</b><span>아직 정박 전 — 항구 근처에서 ⚓ 닻을 내리면 도장이 찍혀요</span></div><span class="sr-order">—</span></div>`;
    }).join('');

    milkRun.innerHTML = MILK_RUN.map(m => `<div class="mr-node${m.here ? ' here' : ''}"><i>${m.no}구간</i><b>${m.name}</b><span>${m.sub}</span><i>${m.here ? '지금 항해 중' : '예정'}</i></div>`).join('');
  }

  /* ---------------------------------------------------------------- minimap */
  function drawMinimap() {
    const c = minimap; const Wc = c.width, Hc = c.height, cx = Wc / 2, cy = Hc / 2;
    const k = (Hc * 0.44) / 700;
    const hR = S.heading * DEG, hc = Math.cos(hR), hs = Math.sin(hR);
    // ---- Heading-up chart, unified with the compass rose --------------------------------------------
    // World North is -Z (heading = degrees clockwise from -Z). The compass card rotates by -heading;
    // the chart rotates by exactly the same -heading around the boat, so the bow always points UP and
    // the N marker on the rim sits at the same relative angle as the N on the compass above.
    const ux0 = (S.x - 396) * k, uy0 = (S.z + 330) * k;
    const bx0 = cx + ux0, by0 = cy + uy0;
    const pt = (x, z) => {
      const ux = (x - 396) * k - ux0, uy = (z + 330) * k - uy0;
      return [bx0 + ux * hc + uy * hs, by0 - ux * hs + uy * hc];
    };
    const tgt = currentTarget();
    let aligned = false;
    if (tgt) {
      const bearing = (Math.atan2(tgt.x - S.x, -(tgt.z - S.z)) / DEG + 360) % 360;
      const errDeg = angWrap((bearing - S.heading) * DEG) / DEG;
      aligned = Math.abs(errDeg) <= 15;
    }
    mm.clearRect(0, 0, Wc, Hc);
    mm.save();
    mm.beginPath(); mm.arc(cx, cy, Hc * 0.48, 0, Math.PI * 2); mm.clip();
    const g = mm.createRadialGradient(cx * 0.8, cy * 0.7, 4, cx, cy, Hc * 0.55);
    g.addColorStop(0, '#1a586a'); g.addColorStop(1, '#082734');
    mm.fillStyle = g; mm.fillRect(0, 0, Wc, Hc);
    // islands (rotate with the chart)
    for (const p of PORTS) {
      const [px, py] = pt(p.x, p.z); const v = S.visited[p.id];
      mm.beginPath(); mm.ellipse(px, py, p.R * k * 1.5, p.R * k * 1.05, -hR, 0, Math.PI * 2);
      mm.fillStyle = v ? 'rgba(125,227,194,.34)' : 'rgba(125,227,194,.16)';
      mm.fill();
      mm.strokeStyle = v ? 'rgba(125,227,194,.85)' : 'rgba(125,227,194,.45)';
      mm.lineWidth = 1.5; mm.stroke();
    }
    // track
    if (S.track.length > 1) {
      mm.beginPath();
      S.track.forEach((p, i) => { const [px, py] = pt(p[0], p[1]); if (i === 0) mm.moveTo(px, py); else mm.lineTo(px, py); });
      mm.strokeStyle = '#ffb066'; mm.lineWidth = 3; mm.lineJoin = 'round'; mm.lineCap = 'round';
      mm.shadowColor = 'rgba(255,150,70,.9)'; mm.shadowBlur = 6; mm.stroke(); mm.shadowBlur = 0;
    }
    // target bearing: DASHED line from the bow to the next port — coral when off course, mint when aligned
    if (tgt) {
      const [tx, ty] = pt(tgt.x, tgt.z);
      mm.beginPath(); mm.moveTo(bx0, by0); mm.lineTo(tx, ty);
      if (aligned) {
        mm.strokeStyle = '#7dffd8'; mm.lineWidth = 2.8; mm.setLineDash([7, 4]);
        mm.shadowColor = 'rgba(71,214,190,.95)'; mm.shadowBlur = 9;
      } else {
        mm.strokeStyle = '#ff6b57'; mm.lineWidth = 2.5; mm.setLineDash([5, 5]);
        mm.shadowColor = 'rgba(255,80,60,.55)'; mm.shadowBlur = 4;
      }
      mm.stroke(); mm.setLineDash([]); mm.shadowBlur = 0;
    }
    // port pins (labels stay upright)
    for (const p of PORTS) {
      const [px, py] = pt(p.x, p.z); const v = S.visited[p.id];
      if (v) {
        mm.beginPath(); mm.arc(px, py, 8.5, 0, Math.PI * 2);
        mm.fillStyle = '#ff8a3d'; mm.fill();
        mm.strokeStyle = '#fff4e4'; mm.lineWidth = 2; mm.stroke();
        mm.font = '700 11px system-ui, sans-serif'; mm.textAlign = 'center'; mm.textBaseline = 'middle';
        mm.fillStyle = '#fff'; mm.fillText('⚓', px, py + 0.5);
        mm.font = '800 10px system-ui, sans-serif';
        mm.lineWidth = 3; mm.strokeStyle = 'rgba(8,28,38,.85)';
        mm.strokeText(p.name, px, py + 19); mm.fillStyle = '#fff4e4'; mm.fillText(p.name, px, py + 19);
      } else {
        mm.beginPath(); mm.arc(px, py, 6.5, 0, Math.PI * 2);
        mm.strokeStyle = 'rgba(255,255,255,.7)'; mm.lineWidth = 1.8; mm.setLineDash([3, 3]); mm.stroke(); mm.setLineDash([]);
        mm.font = '700 9px system-ui, sans-serif'; mm.textAlign = 'center'; mm.textBaseline = 'middle';
        mm.lineWidth = 3; mm.strokeStyle = 'rgba(8,28,38,.85)';
        mm.strokeText(p.name, px, py + 16); mm.fillStyle = 'rgba(255,255,255,.72)'; mm.fillText(p.name, px, py + 16);
      }
    }
    // ---- SOLID mint/white line: the boat's actual heading (bow direction = straight UP on this chart) ----
    {
      const len = Hc * 0.40;
      const ey = by0 - len;
      mm.beginPath(); mm.moveTo(bx0, by0); mm.lineTo(bx0, ey);
      mm.strokeStyle = aligned ? '#b9fff0' : '#47d6be'; mm.lineWidth = 3.2; mm.lineCap = 'round';
      mm.shadowColor = 'rgba(71,214,190,.9)'; mm.shadowBlur = aligned ? 10 : 6; mm.stroke(); mm.shadowBlur = 0;
      mm.beginPath(); mm.moveTo(bx0, ey - 8); mm.lineTo(bx0 + 6, ey + 2.5); mm.lineTo(bx0, ey - 0.5); mm.lineTo(bx0 - 6, ey + 2.5); mm.closePath();
      mm.fillStyle = '#ffffff'; mm.fill();
      mm.strokeStyle = 'rgba(8,40,48,.55)'; mm.lineWidth = 1; mm.stroke();
    }
    // boat — always pointing straight up (heading-up chart)
    mm.save(); mm.translate(bx0, by0);
    mm.beginPath(); mm.moveTo(0, -10); mm.lineTo(6.5, 8); mm.lineTo(0, 4.5); mm.lineTo(-6.5, 8); mm.closePath();
    mm.fillStyle = '#ffffff'; mm.fill(); mm.strokeStyle = '#173c45'; mm.lineWidth = 2; mm.stroke();
    mm.restore();
    // rotating N marker on the rim — same direction as the compass rose N: (-sin h, -cos h)
    {
      const nx = cx - Math.sin(hR) * Hc * 0.385, ny = cy - Math.cos(hR) * Hc * 0.385;
      mm.beginPath(); mm.arc(nx, ny, 10, 0, Math.PI * 2); mm.fillStyle = 'rgba(8,34,44,.82)'; mm.fill();
      mm.strokeStyle = 'rgba(255,255,255,.62)'; mm.lineWidth = 1.4; mm.stroke();
      mm.font = '800 12px system-ui, sans-serif'; mm.textAlign = 'center'; mm.textBaseline = 'middle';
      mm.fillStyle = '#ffd9a8'; mm.fillText('N', nx, ny + 0.5);
    }
    // aligned: subtle mint ring on the rim
    if (aligned) {
      mm.beginPath(); mm.arc(cx, cy, Hc * 0.45, 0, Math.PI * 2);
      mm.strokeStyle = 'rgba(125,255,216,.85)'; mm.lineWidth = 3.5;
      mm.shadowColor = 'rgba(71,214,190,.9)'; mm.shadowBlur = 8; mm.stroke(); mm.shadowBlur = 0;
    }
    mm.restore();
    // rim
    mm.beginPath(); mm.arc(cx, cy, Hc * 0.47, 0, Math.PI * 2);
    mm.strokeStyle = 'rgba(255,255,255,.24)'; mm.lineWidth = 2; mm.stroke();
  }

  /* ---------------------------------------------------------------- targets & legs */
  function currentTarget() { return PORTS.find(p => !S.visited[p.id]) || null; }
  function legFor(port) { return LEGS.find(l => l.to === port.id) || LEGS[1]; }
  function prevPortFor(port) {
    const l = legFor(port); return PORTS.find(p => p.id === l.from) || PORTS[0];
  }

  /* ---------------------------------------------------------------- HUD */
  function renderHud() {
    const tgt = currentTarget();
    let aligned = false, errDeg = 0;
    if (tgt) {
      const prev = prevPortFor(tgt);
      const dist = Math.hypot(S.x - tgt.x, S.z - tgt.z);
      const total = Math.hypot(tgt.x - prev.x, tgt.z - prev.z);
      const p = clamp(1 - dist / total, 0, 1);
      routeFrom.textContent = prev.name; routeTo.textContent = tgt.name;
      routeFill.style.width = (p * 100).toFixed(1) + '%';
      routeDot.style.left = (p * 100).toFixed(1) + '%';
      chipDist.textContent = (dist / NM_UNITS).toFixed(1) + ' 해리';
      // compass — North = world -Z (heading = ° clockwise from -Z), the exact same convention as the heading-up minimap
      const bearing = (Math.atan2(tgt.x - S.x, -(tgt.z - S.z)) / DEG + 360) % 360;
      cpNeedle.setAttribute('transform', `rotate(${(bearing - S.heading).toFixed(1)} 50 50)`);
      errDeg = angWrap((bearing - S.heading) * DEG) / DEG;   // + = target to starboard (turn right), - = turn left
      aligned = Math.abs(errDeg) <= 15;
      if (courseHint) {
        courseHint.hidden = false;
        if (aligned) {
          courseHint.textContent = '목적지 정렬 ✓';
          courseHint.className = 'course-hint aligned';
        } else {
          const mag = Math.round(Math.abs(errDeg));
          const near = Math.abs(errDeg) <= 20;
          courseHint.textContent = errDeg > 0 ? `우회전 ▶ ${mag}°` : `◀ 좌회전 ${mag}°`;
          courseHint.className = 'course-hint ' + (near ? 'near' : 'off');
        }
      }
      instruments.classList.toggle('aligned', aligned);
    } else {
      routeFrom.textContent = '추자도'; routeTo.textContent = '완주'; routeFill.style.width = '100%'; routeDot.style.left = '100%';
      chipDist.textContent = '완주 🎉';
      cpNeedle.setAttribute('transform', 'rotate(0 50 50)');
      if (courseHint) courseHint.hidden = true;
      instruments.classList.remove('aligned');
    }
    cpCard.setAttribute('transform', `rotate(${(-S.heading).toFixed(1)} 50 50)`);
    headingText.textContent = Math.round(S.heading) + '°';
    windText.textContent = `바람 ${Math.round(RT.windSpeed)}kt`;
    chipWater.textContent = `💧 ${Math.round(S.water)}%`;
    chipFood.textContent = `🐟 ${Math.round(S.food)}%`;
    const sIco = S.stress < 35 ? '😌' : S.stress < 65 ? '🙂' : '😰';
    chipStress.textContent = `${sIco} ${Math.round(S.stress)}`;
    chipStress.classList.toggle('st-warn', S.stress >= 65);
    chipSpeed.textContent = (S.speed < 0 ? '-' : '') + Math.abs(S.speed).toFixed(1) + ' kt';

    wheelRot.style.transform = `rotate(${(S.rudder * 135).toFixed(1)}deg)`;
    wheelEl.setAttribute('aria-valuenow', String(Math.round(S.rudder * 100)));
    btnFwd.classList.toggle('on', S.throttle === 1); btnFwd.setAttribute('aria-pressed', String(S.throttle === 1));
    btnRev.classList.toggle('on', S.throttle === -1); btnRev.setAttribute('aria-pressed', String(S.throttle === -1));
    btnAnchor.classList.toggle('on', S.anchor); btnAnchor.setAttribute('aria-pressed', String(S.anchor));
    btnSail.classList.toggle('on', S.sailOpen); btnSail.setAttribute('aria-pressed', String(S.sailOpen));
    sailLabel.textContent = S.sailOpen ? '돛 접기' : '돛 펴기';
    timeIcon.textContent = PHASE_ICON[DAY_PHASES[S.dayIdx]];
    timeLabel.textContent = PHASE_KO[DAY_PHASES[S.dayIdx]];
    btnSwim.classList.toggle('accent', false);

    const near = S.phase === 'sail' && (Math.abs(angWrap(S.lookYaw)) > 0.25 || Math.abs(S.lookPitch) > 0.25);
    btnRecenter.hidden = !near;

    lifeMapSub.textContent = `정박 ${visitedCount()}/3 · 도장`;
    lifeRadioSub.textContent = `바람 ${Math.round(RT.windSpeed)}kt · ${RT.gust ? (RT.gust.kind === 'gust' ? '돌풍' : '무풍') : '잔잔'}`;
    lifeCookSub.textContent = `물고기 ${S.fishStock}마리 · 식량 ${Math.round(S.food)}%`;
    lifeSleepSub.textContent = `휴식 · 지금 ${PHASE_KO[DAY_PHASES[S.dayIdx]]}`;
    lifeJournalSub.textContent = `기록 ${S.logs.length}건`;
    drawMinimap();
  }

  /* ---------------------------------------------------------------- sail menu drawer (collapsible HUD) */
  let drawerOpen = false;
  function setDrawer(open) {
    drawerOpen = !!open;
    sailDrawer.hidden = !drawerOpen;
    btnMenu.setAttribute('aria-expanded', String(drawerOpen));
    btnMenu.classList.toggle('on', drawerOpen);
    if (menuIcon) menuIcon.textContent = drawerOpen ? '✕' : '☰';
    if (menuLabel) menuLabel.textContent = drawerOpen ? '닫기' : '메뉴';
  }
  function closeDrawer() { if (drawerOpen) setDrawer(false); }

  /* ---------------------------------------------------------------- phases */
  function setPhase(phase) {
    S.phase = phase; stage.dataset.phase = phase;
    hudSail.hidden = phase !== 'sail' && phase !== 'arrival' && phase !== 'victory' && phase !== 'coast';
    hudFishing.hidden = phase !== 'fishing';
    hudSwim.hidden = phase !== 'swim';
    if (phase !== 'sail') closeDrawer();
    syncPaused();
  }
  function syncPaused() {
    RT.paused = RT.modalOpen || RT.lifeOpen || RT.coastOpen || ['title', 'arrival', 'victory', 'coast'].includes(S.phase);
  }

  /* ---------------------------------------------------------------- time of day */
  function onTimeChange(silent, boost) {
    const p = DAY_PHASES[S.dayIdx];
    W.setPalette(p, false, boost);
    if (p === 'night' && !RT.nightLogged) {
      RT.nightLogged = true;
      logJournal('night', '🌌 밤바다 — 별빛과 등대 불빛, 야광 물결을 만났다');
    }
    if (!silent) {
      if (p === 'night') showToast('🌙 밤바다 — 별빛과 등대 불빛, 야광 물결이 반짝여요', '', 2600);
      else if (p === 'day') showToast('☀️ 한낮의 푸른 바다', '', 2000);
      else showToast('🔥 노을 바다 — 황금빛 물결', '', 2000);
    }
    save(); renderHud();
  }
  function setDayIdx(idx, instant) {
    S.dayIdx = ((idx % 3) + 3) % 3;
    onTimeChange(true);
    if (instant) W.update(0.001, buildWorldState(0.001));
  }

  /* ---------------------------------------------------------------- voyage flow */
  function startVoyage(fresh) {
    initAudio();
    if (fresh) {
      S.x = START.x; S.z = START.z; S.heading = START.heading; S.speed = 0; S.throttle = 0; S.rudder = 0; S.anchor = false; S.sailOpen = true;
      S.visited = {}; S.visitOrder = 0; S.track = [[S.x, S.z]]; S.distanceNm = 0; S.clock = 17 * 60 + 20;
      S.water = 82; S.food = 64; S.stress = 34; S.lookYaw = 0; S.lookPitch = 0;
      RT.enc = null; RT.coast = null; RT.gust = null; RT.wake = []; hideEventBar();
      RT.eventNextAt = RT.simTime + 22; RT.gustNextAt = RT.simTime + 14; RT.nextGustKind = 'gust';
      RT.nightGaze = 0; RT.nightGazedToast = false; RT.anchorHint = false;
    }
    S.started = true;
    if (!S.visited.jeju) {
      S.visited.jeju = { order: ++S.visitOrder, at: Date.now(), note: PORTS[0].note };
      logJournal('arrive', '⚓ 제주항 출항 — 1인칭 360° 항해의 시작');
    }
    if (!S.track.length) S.track = [[S.x, S.z]];
    sheetTitle.hidden = true; sheetArrival.hidden = true; sheetVictory.hidden = true;
    RT.camMode = 'sail'; W.setCamMode('sail', 0.01);
    setPhase('sail');
    W.blendCam(fresh ? 1.3 : 0.7);
    hint.classList.remove('off'); RT.hintTimer = 0;
    const tgt = currentTarget();
    if (tgt) { const nm = (Math.hypot(S.x - tgt.x, S.z - tgt.z) / NM_UNITS).toFixed(1); showToast(`⛵ 출항! ${tgt.name}까지 ${nm}해리`, 'good', 2600); }
    SFX.sail(); SFX.click();
    save(); renderHud();
  }

  function doArrival(port) {
    const order = ++S.visitOrder;
    S.visited[port.id] = { order, at: Date.now(), note: port.note };
    S.stress = clamp(S.stress - 14, 0, 100);
    S.water = clamp(S.water + 18, 0, 100); S.food = clamp(S.food + 14, 0, 100);
    S.speed = 0; S.throttle = 0; S.rudder = 0; S.anchor = true;
    logJournal('arrive', `🏝️ ${port.name} 정박 (${order}번째 항구) — 💧+18 🐟+14 😌-14`);
    const allDone = visitedCount() >= PORTS.length;
    SFX.arrive(); buzz([30, 40, 30]);
    if (allDone) {
      setPhase('victory');
      victoryStamp.querySelector('span').textContent = port.name;
      victoryStamp.classList.remove('landing'); void victoryStamp.offsetWidth; victoryStamp.classList.add('landing');
      victoryStats.innerHTML = `
        <div>총 항해 거리<b>${S.distanceNm.toFixed(1)} 해리</b></div>
        <div>정박 항구<b>${visitedCount()}/3</b></div>
        <div>만난 친구<b>${foundCount()}/12</b></div>
        <div>특별한 조우<b>${specialsFound()}/3</b></div>
        <div>낚시 성공<b>${S.catches}마리</b></div>
        <div>수영·요리·사진<b>${S.swims}·${S.cooked}·${S.photos}</b></div>`;
      sheetVictory.hidden = false;
    } else {
      const nt = currentTarget();
      setPhase('arrival');
      stampName.textContent = port.name;
      arriveEyebrow.textContent = `${order}번째 정박 · ${port.name}`;
      arriveTitle.textContent = `🏝️ ${port.name} 도착!`;
      arriveLede.textContent = port.id === 'seongsan'
        ? '일출봉 아래 하얀 등대에 닻을 내렸어요. 보급을 마치고 추자도로 이어서 항해해요.'
        : port.id === 'chuja'
          ? '여울과 바위 절벽의 섬, 추자도에 닿았어요.'
          : '제주항에 닻을 내렸어요.';
      arriveChips.innerHTML = '<span>💧 식수 +18</span><span>🐟 식량 +14</span><span>😌 스트레스 -14</span><span>⚓ 도장 +1</span>';
      if (nt) {
        const lg = legFor(nt); const nm = (Math.hypot(nt.x - port.x, nt.z - port.z) / NM_UNITS).toFixed(0);
        nextLeg.textContent = `다음 항로 · ${port.name} → ${nt.name} · ${nm}해리`;
        btnNextLeg.textContent = `${nt.name}로 출항`;
      }
      stampBadge.classList.remove('landing'); void stampBadge.offsetWidth; stampBadge.classList.add('landing');
      sheetArrival.hidden = false;
    }
    save(); renderHud();
  }

  function goNextLeg() {
    sheetArrival.hidden = true;
    S.phase = 'sail'; stage.dataset.phase = 'sail';
    S.anchor = false; S.throttle = 0; S.sailOpen = true; S.rudder = 0;
    setPhase('sail'); W.setCamMode('sail', 0.01); W.blendCam(0.6);
    const nt = currentTarget();
    if (nt) {
      const nm = (Math.hypot(S.x - nt.x, S.z - nt.z) / NM_UNITS).toFixed(0);
      showToast(`⛵ ${nt.name}로 출항! ${nm}해리`, 'good', 2400);
      logJournal('depart', `⛵ ${nt.name}로 출항 — ${nm}해리 항로`);
    }
    SFX.sail(); save(); renderHud();
  }

  function sailAgain() {
    sheetVictory.hidden = true;
    S.x = START.x; S.z = START.z; S.heading = START.heading; S.speed = 0; S.throttle = 0; S.rudder = 0; S.anchor = false; S.sailOpen = true;
    S.visited = {}; S.visitOrder = 0; S.track = [[S.x, S.z]]; S.water = 82; S.food = 64; S.stress = 34; S.clock = 17 * 60 + 20;
    S.lookYaw = 0; S.lookPitch = 0; S.distanceNm = 0;
    RT.enc = null; RT.coast = null; RT.gust = null; RT.wake = []; hideEventBar();
    RT.eventNextAt = RT.simTime + 24; RT.gustNextAt = RT.simTime + 14;
    S.visited.jeju = { order: ++S.visitOrder, at: Date.now(), note: PORTS[0].note };
    logJournal('arrive', '⚓ 제주항에서 다시 출항 — 새 항해의 시작');
    setPhase('sail'); W.setCamMode('sail', 0.01); W.blendCam(0.9);
    showToast('⛵ 다시 출항합니다 — 제주항 → 성산포 → 추자도', 'good', 2400);
    save(); renderHud();
  }

  /* ---------------------------------------------------------------- interactions */
  function impact(kind) {
    if (RT.impactCd > 0 || RT.paused) return;
    RT.impactCd = 2.4; RT.shake = 1.0; S.speed *= 0.25;
    SFX.reef(); buzz(160);
    showToast(`⚠️ ${kind}에 부딪혔어요! 조타로 피해 가세요`, 'warn', 2400);
    const side = S.rudder >= 0 ? '왼쪽' : '오른쪽';
    reefMsg.textContent = `⚠️ ${kind} 충돌! ${side}으로 조타하세요`;
    reefWarn.hidden = false; RT.reefWarnT = 1.6;
  }

  function toggleAnchor() {
    if (S.phase !== 'sail') return;
    if (!S.anchor) {
      S.anchor = true; S.throttle = 0; SFX.anchor(); buzz(30);
      let near = null, nd = 1e9;
      for (const p of PORTS) { const d = Math.hypot(S.x - p.x, S.z - p.z); if (d < p.dockR && d < nd) { near = p; nd = d; } }
      if (near) {
        if (!S.visited[near.id]) doArrival(near);
        else {
          S.stress = clamp(S.stress - 6, 0, 100);
          showToast(`⚓ ${near.name}에 다시 정박 — 잠시 쉬어가요 😌 -6`, '', 2200);
          logJournal('rest', `⚓ ${near.name}에 다시 정박 — 바람을 식혔다`);
          save();
        }
      } else {
        S.stress = clamp(S.stress - 4, 0, 100);
        showToast('⚓ 닻을 내렸어요 — 잠시 쉬어가요 😌 -4', '', 2000);
      }
    } else {
      S.anchor = false; SFX.anchor(); showToast('⚓ 닻을 올렸어요', '', 1400);
    }
    renderHud();
  }

  function toggleFwd() {
    if (S.phase !== 'sail') return;
    S.throttle = S.throttle === 1 ? 0 : 1; SFX.click();
    showToast(S.throttle === 1 ? '▶ 엔진 전진 — 속도가 붙습니다' : '엔진 정지', '', 1300);
  }
  function toggleRev() {
    if (S.phase !== 'sail') return;
    S.throttle = S.throttle === -1 ? 0 : -1; SFX.click();
    showToast(S.throttle === -1 ? '◀ 엔진 후진 — 접안할 때 써요' : '엔진 정지', '', 1300);
  }
  function toggleSail() {
    if (S.phase !== 'sail') return;
    S.sailOpen = !S.sailOpen; SFX.sail(); SFX.click();
    showToast(S.sailOpen ? '⛵ 돛을 폈습니다 — 바람을 받아요' : '⛵ 돛을 접었습니다', '', 1500);
    save(); renderHud();
  }
  function toggleSound() {
    S.muted = !S.muted; initAudio(); applyMute();
    if (!S.muted) SFX.click();
    save();
  }

  /* ---------------------------------------------------------------- encounters */
  function scheduleNextEvent() { RT.eventNextAt = RT.simTime + rand(26, 42); }

  function startGust() {
    const kind = RT.nextGustKind || 'gust';
    RT.gust = { kind, t: 0, dur: kind === 'gust' ? 9 : 11, bonus: false };
    RT.nextGustKind = Math.random() < 0.58 ? 'gust' : 'calm';
    if (kind === 'gust') { showToast('🌬️ 돌풍 예고! 바람이 세져요 — 돛을 접으면 안정 보너스', 'warn', 3200); SFX.warn(); }
    else { showToast('🌤️ 무풍 구간 — 돛이 잠잠해요. 전진(엔진)을 보태 보세요', '', 3200); }
  }
  function updateGust(dt) {
    if (RT.gust) {
      const g = RT.gust; g.t += dt;
      if (g.kind === 'gust' && !g.bonus && !S.sailOpen) {
        g.bonus = true; S.stress = clamp(S.stress - 6, 0, 100);
        showToast('⛵ 안정 보너스! 돛을 접어 배가 차분해졌어요 😌 -6', 'good', 2400); SFX.chime();
      }
      if (g.t >= g.dur) {
        RT.gust = null; RT.windSpeed = RT.windBase; RT.amp = 1;
        RT.gustNextAt = RT.simTime + rand(24, 40);
        showToast('🌤️ 바람이 잔잔해졌어요', '', 1600);
      }
    }
    if (RT.gust) { RT.windSpeed = RT.gust.kind === 'gust' ? 19 : 4; RT.amp = RT.gust.kind === 'gust' ? 1.22 : 0.78; }
    else { RT.windSpeed = RT.windBase; RT.amp = 1; }
    if (!RT.gust && RT.simTime > RT.gustNextAt && S.phase === 'sail' && !RT.enc && !RT.quiet) startGust();
  }

  function startRandomEncounter() {
    // 원산지·계절별 야생동물 (REGION_SEASON_SPECIES와 같은 규칙): 봄·여름 제주는 남방큰돌고래가, 가을·겨울은 혹등고래 회유기가 많다
    const season = (W.getSeason && W.getSeason()) || 'winter';
    const coldSea = season === 'autumn' || season === 'winter';
    const pool = coldSea
      ? ['whale', 'whale', 'dolphin', 'seal', 'coast']
      : ['dolphin', 'dolphin', 'dolphin', 'seal', 'whale', 'coast'];
    let pick = pool[randi(pool.length)];
    if (pick === RT.lastEncType) pick = pool[randi(pool.length)];
    RT.lastEncType = pick;
    if (pick === 'dolphin' || pick === 'seal') {
      const name = pick === 'dolphin' ? '남방큰돌고래 떼' : '점박이물개 떼';
      const em = pick === 'dolphin' ? '🐬' : '🦭';
      RT.enc = { type: pick, stage: 'meet', t: 0, calmT: 0, accT: 0, t0: RT.time };
      logJournal(pick, `${em} ${name}와 만났다`);
      showToast(`${em} ${name}를 만났어요! 속도를 줄이고 함께 머물러 보세요`, 'good', 3400);
      SFX.dolphin();
      setEventBar(`${em} ${name}를 만났어요! 속도를 줄이고 함께 머물러 보세요`, null);
    } else if (pick === 'whale') {
      RT.enc = { type: 'whale', stage: 'meet', t: 0, watchT: 0, done: false, t0: RT.time };
      logJournal('whale', '🐋 혹등고래가 수면으로 올라왔다');
      showToast('🐋 고래가 수면으로 올라와요! 배를 멈추고 바라보세요', 'good', 3600);
      SFX.whale();
    } else if (pick === 'coast') {
      RT.coast = { phase: 'approach', t: 0 };
      SFX.horn();
      showToast('🚔 해양경찰 경비정이 다가와요', '', 2400);
    }
  }

  function endEncounter(msg) {
    RT.enc = null; hideEventBar(); scheduleNextEvent();
    if (msg) showToast(msg, '', 2600);
  }

  function feedEncounter() {
    const E = RT.enc; if (!E || !['dolphin', 'seal'].includes(E.type) || E.stage !== 'meet') return;
    if (S.fishStock <= 0) { showToast('🍣 나눠 줄 물고기가 없어요 — 🎣 낚시로 한 마리 잡아 보세요', '', 2400); return; }
    S.fishStock -= 1;
    E.stage = 'fed'; E.accT = 0;
    const name = E.type === 'dolphin' ? '남방큰돌고래 떼' : '점박이물개 떼';
    const em = E.type === 'dolphin' ? '🐬' : '🦭';
    showToast(`💛 신뢰! ${em} ${name}가 물고기를 맛있게 먹었어요`, 'good', 2800);
    SFX.chime();
    logJournal(E.type, `${em} ${name}에게 잡은 물고기를 나눠 주었다 — 신뢰 💛`);
    S.stress = clamp(S.stress - 8, 0, 100);
    if (E.type === 'dolphin') addFriend('dolphin'); else registerSpecial('seal');
    save(); renderHud();
  }

  function updateEncounters(dt) {
    if (RT.enc) {
      const E = RT.enc; E.t += dt;
      if (E.type === 'dolphin' || E.type === 'seal') {
        const name = E.type === 'dolphin' ? '남방큰돌고래 떼' : '점박이물개 떼';
        const em = E.type === 'dolphin' ? '🐬' : '🦭';
        if (E.stage === 'meet') {
          if (S.speed < 2.2) E.calmT += dt;
          if (E.calmT > 0.7 && S.fishStock > 0) {
            setEventBar(`${em} ${name}가 곁을 맴돌아요 — 잡은 물고기 ${S.fishStock}마리를 나눠 주면 신뢰가 쌓여요`, '🐟 물고기 나눠 주기', feedEncounter);
          } else if (E.calmT > 0.7) {
            setEventBar(`${em} ${name}가 곁을 맴돌아요 — 🎣 낚시로 물고기를 잡아 나눠 주면 신뢰가 쌓여요`, null);
          } else {
            setEventBar(`${em} ${name}를 만났어요! 속도를 줄이고 함께 머물러 보세요 (${Math.max(0, Math.ceil(46 - E.t))}초)`, null);
          }
          if (E.t > 46) endEncounter(`${em} ${name}가 먼 바다로 돌아갔어요`);
        } else {
          E.accT += dt;
          if (E.stage === 'fed' && E.accT > 1.6) {
            E.stage = 'accompany'; E.t = 0;
            setEventBar(`${em} 동행 중 — ${name}가 배 옆을 함께 달려요!`, null);
            showToast(`${em} 동행 시작! ${name}가 배 옆을 함께 달려요 😌 -12`, 'good', 2800);
            logJournal(E.type, `${em} ${name}와 동행 시작 — 배 옆을 함께 달린다 😌 -12`);
            S.stress = clamp(S.stress - 12, 0, 100); SFX.dolphin();
            save(); renderHud();
          }
          if (E.t > 46) endEncounter(`${em} ${name}가 손을 흔들듯 떠나갔어요 — 다음에 또 만나요!`);
        }
      } else if (E.type === 'whale') {
        const wp = W.CRE.whalePos;
        const toW = _t1.set(wp.x - W.camera.position.x, 0, wp.z - W.camera.position.z);
        if (toW.lengthSq() > 0.01) toW.normalize();
        const fwd = W.cameraFwd(_t2); fwd.y = 0; if (fwd.lengthSq() > 0.0001) fwd.normalize();
        const looking = toW.dot(fwd) > 0.3;
        if (S.speed < 1.4 && looking) E.watchT += dt; else E.watchT = Math.max(0, E.watchT - dt * 0.4);
        if (!E.done && E.watchT > 3.0) {
          E.done = true;
          registerSpecial('whale');
          S.stress = clamp(S.stress - 12, 0, 100);
          logJournal('whale', '🐋 혹등고래의 분수를 바라보았다 — 😌 -12');
          showToast('🐋 혹등고래와 눈을 마주했어요! 😌 -12', 'good', 3200); SFX.whale();
          save(); renderHud();
        }
        if (!E.done) setEventBar('🐋 고래가 수면으로 올라와요 — 배를 멈추고(닻/속도↓) 바라보세요', null);
        else setEventBar('🐋 혹등고래가 천천히 깊은 바다로 돌아가요', null);
        // night whale encounters periodically perform a gentle bioluminescent breach
        if (W.cur.night > 0.4 && !RT.piCine.active && !(W.isBreachActive && W.isBreachActive())) {
          if (E.nextBreach == null) E.nextBreach = E.t + 7.5;
          if (E.t >= E.nextBreach) {
            E.nextBreach = E.t + 17;
            if (W.startBreach({ gentle: true })) {
              RT.piCine.active = true; RT.piCine.t = 0; RT.piCine.soft = true;
              SFX.whale();
              showToast('🌌 밤바다 — 발광하는 혹등고래가 솟구쳐요', '', 2600);
            }
          }
        }
        if (E.t > 42) endEncounter(E.done ? '🐋 혹등고래가 깊은 바다로 사라졌어요' : '🐋 고래가 멀어졌어요 — 다음에 또 만나요');
      }
    }
    // coast guard approach
    if (RT.coast) {
      const c = RT.coast;
      if (c.phase === 'approach') {
        c.t += dt / 6;
        if (c.t >= 1) {
          c.phase = 'halt'; c.t = 0;
          S.speed = 0; S.throttle = 0; RT.coastOpen = true;
          setPhase('coast');
          coastText.textContent = '“안녕하세요, 해양경찰입니다. 항해 목적과 선박 정보를 확인할게요. 잠시만요.”';
          coastChoices.hidden = false; btnCgClose.hidden = true;
          sheetCoast.hidden = false;
        }
      } else if (c.phase === 'leave') {
        c.t += dt * 0.8;
        if (c.t > 1.3) { RT.coast = null; scheduleNextEvent(); }
      }
    }
  }
  // tiny vector helpers for "is the camera looking at the whale?" checks
  // temp vectors for whale-gaze checks
  const _t1 = new THREE.Vector3(), _t2 = new THREE.Vector3();




  function coastChoice(wait) {
    if (!RT.coastOpen) return;
    initAudio(); SFX.click();
    coastChoices.hidden = true; btnCgClose.hidden = false;
    if (wait) {
      coastText.textContent = '“잠시 대기 — 확인되었습니다. 안전한 항해 되세요!”';
      logJournal('coast', '🚔 해양경찰 검문 — 잠시 대기 후 통과');
    } else {
      coastText.textContent = '“확인되었습니다. 통과하세요, 안전 항해 되세요!”';
      logJournal('coast', '🚔 해양경찰 검문 — 통과');
    }
  }
  function coastClose() {
    if (!RT.coastOpen) return;
    RT.coastOpen = false; sheetCoast.hidden = true;
    RT.coast = { phase: 'leave', t: 0 };
    setPhase('sail');
    showToast('🚔 안전 항해하세요!', '', 1800);
    save();
  }

  /* ---------------------------------------------------------------- fishing */
  function pickFish() {
    const tgt = currentTarget();
    const lIdx = tgt && tgt.id === 'chuja' ? 1 : 0;
    const boosts = LEGS[lIdx].boosts;
    const pool = FISH.map(f => {
      const boost = boosts.some(b => f.habitat.includes(b)) ? 1.7 : 1;
      return { f, w: RARITY_WEIGHT[f.rarity] * boost };
    });
    let total = pool.reduce((s, x) => s + x.w, 0), r = Math.random() * total;
    for (const x of pool) { r -= x.w; if (r <= 0) return x.f; }
    return FISH[0];
  }
  function currentSpot() {
    const tgt = currentTarget();
    if (!tgt) return '여울 낚시터 · 추자도';
    return legFor(tgt).spot;
  }

  function enterFishing() {
    if (S.phase !== 'sail') return;
    initAudio(); SFX.click();
    setPhase('fishing');
    RT.camMode = 'fishing'; W.setCamMode('fishing', 0.9);
    RT.reefAt = { x: S.x, z: S.z, heading: S.heading };
    S.throttle = 0; S.anchor = false; S.rudder = 0;
    FISHING.active = true; FISHING.t = 0; FISHING.lookYaw = 0; FISHING.lookPitch = 0;
    FISHING.shark = null; FISHING.sharkT = 0; FISHING.sharkLeave = 0;
    sharkWarn.hidden = true;
    fishSpot.textContent = currentSpot();
    startCast();
    hint.classList.add('off');
    SFX.splash();
  }
  function startCast() {
    FISHING.phase = 'wait'; FISHING.waitT = rand(0.8, 1.3); FISHING.combo = 0; FISHING.t = 0; FISHING.activeT = 0;
    FISHING.fish = pickFish();
    FISHING.speed = 0.66 + FISHING.fish.rarity * 0.14 + rand(-0.04, 0.08);
    const width = FISHING.fish.rarity === 1 ? 0.27 : FISHING.fish.rarity === 2 ? 0.21 : 0.16;
    FISHING.zoneStart = rand(0.26, 0.74 - width); FISHING.zoneEnd = FISHING.zoneStart + width;
    FISHING.marker = Math.random(); FISHING.dir = Math.random() < 0.5 ? 1 : -1;
    FISHING.shark = null; FISHING.sharkT = 0; FISHING.sharkLeave = 0; FISHING.sharkTimer = rand(1.6, 4.2);
    sharkWarn.hidden = true;
    fishResult.hidden = true; btnCast.hidden = true;
    rhythmPanel.hidden = false;
    rhythmTrack.classList.add('is-idle'); rhythmTrack.classList.remove('hit', 'miss');
    rhythmTitle.textContent = '… 입질을 기다리는 중';
    rhythmZone.style.left = (FISHING.zoneStart * 100).toFixed(1) + '%';
    rhythmZone.style.width = ((FISHING.zoneEnd - FISHING.zoneStart) * 100).toFixed(1) + '%';
    rhythmMarker.style.left = (FISHING.marker * 100).toFixed(1) + '%';
    rhythmCombo.textContent = '● ○ ○';
    rhythmHint.textContent = '민트 구간에서 게이지를 탭 · 스페이스바 · 놓쳐도 잃는 건 없어요';
  }
  function fishHit() {
    if (S.phase !== 'fishing' || FISHING.phase !== 'active') return;
    initAudio();
    const m = FISHING.marker;
    if (m >= FISHING.zoneStart && m <= FISHING.zoneEnd) {
      FISHING.combo++;
      SFX.hit(FISHING.combo);
      rhythmTrack.classList.remove('miss'); rhythmTrack.classList.add('hit');
      setTimeout(() => rhythmTrack.classList.remove('hit'), 220);
      if (FISHING.combo >= 3) { catchFish(); return; }
      rhythmCombo.textContent = '●'.repeat(FISHING.combo) + ' ○'.repeat(3 - FISHING.combo);
      rhythmTitle.textContent = `좋아요! ${FISHING.combo}/3 — 한 번 더!`;
      rhythmHint.textContent = '리듬을 이어가요 — 같은 구간에서 멈추면 성공!';
    } else {
      S.attempts++;
      FISHING.combo = 0;
      SFX.miss();
      rhythmTrack.classList.remove('hit'); rhythmTrack.classList.add('miss');
      setTimeout(() => rhythmTrack.classList.remove('miss'), 260);
      rhythmCombo.textContent = '● ○ ○';
      rhythmTitle.textContent = '살짝 빗나갔어요 — 다시! (잃는 건 없어요)';
      rhythmHint.textContent = '민트 구간에서 게이지를 탭 · 스페이스바';
    }
  }
  function catchFish() {
    const f = FISHING.fish;
    FISHING.phase = 'caught'; FISHING.combo = 3;
    S.catches++; S.fishStock++;
    addFriend(f.id);
    const gain = 12 + f.rarity * 3;
    S.food = clamp(S.food + gain, 0, 100); S.water = clamp(S.water + 2, 0, 100); S.stress = clamp(S.stress - 6, 0, 100);
    logJournal('fish', `🎣 ${f.name} 포획 — ${f.habitat} · ${stars(f.rarity)} · ${S.friends[f.id]}마리째 · 🐟+${gain} 😌-6`);
    frIcon.innerHTML = fishSVG(f);
    frTitle.textContent = `${f.name} 획득!`;
    frMeta.textContent = `희귀도 ${stars(f.rarity)} · ${f.habitat} · ${S.friends[f.id]}마리째`;
    frGain.textContent = `🐟 식량 +${gain} · 😌 스트레스 -6 · 🍽️ 나눠 줄 물고기 ${S.fishStock}마리`;
    fishResult.hidden = false; btnCast.hidden = false;
    rhythmPanel.hidden = true;
    sharkWarn.hidden = true; FISHING.shark = null;
    rhythmCombo.textContent = '● ● ●';
    SFX.catch();
    save(); renderHud();
  }
  function spawnShark() {
    FISHING.shark = { leaving: false }; FISHING.sharkT = 0; FISHING.sharkLeave = 0;
    sharkWarn.hidden = false;
    showToast('🦈 상어 지느러미가 보여요 — 놓아주면 조용히 물러나요', 'warn', 2600);
    SFX.warn();
  }
  function shooShark(auto) {
    if (!FISHING.shark || FISHING.shark.leaving) return;
    FISHING.shark.leaving = true; sharkWarn.hidden = true;
    if (!auto) SFX.click();
    showToast('🦈 상어가 조용히 물러났어요 — 오늘은 놓아주기', '', 2200);
  }
  function leaveFishing() {
    if (S.phase !== 'fishing') return;
    FISHING.active = false; FISHING.phase = 'idle'; FISHING.shark = null;
    sharkWarn.hidden = true;
    RT.camMode = 'sail'; W.setCamMode('sail', 0.7);
    setPhase('sail');
    S.anchor = false;
    hint.classList.add('off');
    save(); renderHud();
  }
  function updateFishing(dt) {
    if (S.phase !== 'fishing') return;
    FISHING.t += dt;
    const f = FISHING.fish;
    if (FISHING.phase === 'wait') {
      FISHING.waitT -= dt;
      if (FISHING.waitT <= 0) {
        FISHING.phase = 'active'; FISHING.activeT = 0;
        rhythmTrack.classList.remove('is-idle');
        rhythmTitle.textContent = `입질! ${f.name} — 민트 구간에서 멈추세요`;
        rhythmHint.textContent = '게이지를 탭 · 스페이스바 — 3번 성공하면 포획!';
        SFX.bite();
      }
      FISHING.dip = 0;
    } else if (FISHING.phase === 'active') {
      FISHING.activeT += dt; FISHING.t = FISHING.activeT;
      FISHING.marker += FISHING.dir * FISHING.speed * dt;
      if (FISHING.marker > 1) { FISHING.marker = 2 - FISHING.marker; FISHING.dir = -1; }
      if (FISHING.marker < 0) { FISHING.marker = -FISHING.marker; FISHING.dir = 1; }
      rhythmMarker.style.left = (FISHING.marker * 100).toFixed(1) + '%';
      FISHING.dip = Math.sin(FISHING.activeT * 7) * 0.12;
      // shark interference
      if (!FISHING.shark && FISHING.combo >= 1) {
        FISHING.sharkTimer -= dt;
        if (FISHING.sharkTimer <= 0) spawnShark();
      }
      if (FISHING.shark) {
        FISHING.sharkT += dt;
        if (!FISHING.shark.leaving && FISHING.sharkT > 8.5) shooShark(true);
        if (FISHING.shark.leaving) {
          FISHING.sharkLeave += dt * 0.4;
          if (FISHING.sharkLeave >= 1) { FISHING.shark = null; FISHING.sharkLeave = 0; }
        }
      }
    } else { FISHING.dip = 0; }
  }

  /* ---------------------------------------------------------------- swim */
  function enterSwim() {
    if (S.phase !== 'sail') return;
    initAudio(); SFX.click();
    setPhase('swim');
    RT.camMode = 'swim'; W.setCamMode('swim', 1.7);
    RT.reefAt = { x: S.x, z: S.z, heading: S.heading };
    S.throttle = 0; S.anchor = false; S.rudder = 0;
    const h = S.heading * DEG;
    const Fx = Math.sin(h), Fz = -Math.cos(h), Rx = Math.cos(h), Rz = Math.sin(h);
    SWIM.ax = S.x + Rx * 5.0 + Fx * 1.5; SWIM.az = S.z + Rz * 5.0 + Fz * 1.5;
    SWIM.cx = SWIM.ax; SWIM.cz = SWIM.az; SWIM.cy = -1.7;
    SWIM.yaw = -h; SWIM.pitch = -0.14; SWIM.roll = 0;
    SWIM.t = 0; SWIM.roamT = 0; SWIM.ox = 100; SWIM.turtleMet = false;
    swimChip.textContent = `🏊 수영 중 · ${currentSpot().split(' · ')[1] || '제주 앞바다'}`;
    swimHint.textContent = '화면을 드래그해 둘러보기 · 천천히 앞으로 헤엄쳐요';
    oxVal.textContent = '100%'; oxBar.style.width = '100%'; oxBar.classList.remove('ox-low');
    hint.classList.add('off');
    hideEventBar();
    SFX.splash();
  }
  function exitSwim(auto) {
    if (S.phase !== 'swim') return;
    const phase = DAY_PHASES[S.dayIdx];
    RT.camMode = 'sail'; W.setCamMode('sail', 0.7);
    setPhase('sail');
    S.anchor = false;
    S.stress = clamp(S.stress - 26, 0, 100); S.swims++;
    const msg = auto ? '🫧 숨이 차서 배로 돌아왔어요 — 🧘 힐링 완료! 😌 -26' : '🧘 힐링 완료! 😌 스트레스 -26';
    showToast(msg, 'good', 3000);
    logJournal('swim', `🏊 ${PHASE_KO[phase]} 바다 수영 — 힐링 완료 😌 -26`);
    SFX.chime();
    save(); renderHud();
  }
  function updateSwim(dt) {
    if (S.phase !== 'swim') return;
    SWIM.t += dt;
    if (SWIM.t < 1.5) { SWIM.cy = lerp(-1.2, -1.7, SWIM.t / 1.5); return; }
    SWIM.roamT += dt;
    SWIM.ox = Math.max(0, SWIM.ox - dt * 1.45);
    const cp = Math.cos(SWIM.pitch);
    let fx = -Math.sin(SWIM.yaw) * cp, fz = -Math.cos(SWIM.yaw) * cp;
    const fl = Math.hypot(fx, fz) || 1; fx /= fl; fz /= fl;
    let nx = SWIM.cx + fx * 1.5 * dt, nz = SWIM.cz + fz * 1.5 * dt;
    const ddx = nx - SWIM.ax, ddz = nz - SWIM.az, dd = Math.hypot(ddx, ddz);
    if (dd > 26) { nx = SWIM.ax + ddx / dd * 26; nz = SWIM.az + ddz / dd * 26; }
    SWIM.cx = nx; SWIM.cz = nz;
    SWIM.cy = -1.7 + Math.sin(SWIM.roamT * 0.8) * 0.22;
    SWIM.roll = Math.sin(SWIM.roamT * 0.45) * 0.035;
    // oxygen UI
    oxVal.textContent = Math.round(SWIM.ox) + '%';
    oxBar.style.width = SWIM.ox.toFixed(0) + '%';
    oxBar.classList.toggle('ox-low', SWIM.ox < 30);
    // turtle encounter
    if (!SWIM.turtleMet && RT.reefAt) {
      const tx = W.CRE.turtlePos.x, tz = W.CRE.turtlePos.z;
      if (Math.hypot(SWIM.cx - tx, SWIM.cz - tz) < 4.0) {
        SWIM.turtleMet = true;
        addFriend('turtle');
        logJournal('swim', '🐢 바다거북과 함께 헤엄쳤어요 — 도감 등록');
        showToast('🐢 바다거북과 눈이 마주쳤어요!', 'good', 2600);
        SFX.dolphin();
        save();
      }
    }
    // night glowing jellyfish
    if (W.cur.night > 0.6 && !S.specials.jelly && RT.reefAt) {
      const jx = W.CRE.jellyPos.x, jz = W.CRE.jellyPos.z;
      if (Math.hypot(SWIM.cx - jx, SWIM.cz - jz) < 3.6) {
        registerSpecial('jelly');
        logJournal('swim', '✨ 발광 해파리와 함께 밤바다를 헤엄쳤다 — 😌 -4');
        S.stress = clamp(S.stress - 4, 0, 100);
        SFX.chime();
      }
    }
    if (SWIM.ox <= 0) exitSwim(true);
  }

  /* ---------------------------------------------------------------- life sheet & panels */
  function openLife() {
    if (!['sail', 'fishing', 'swim'].includes(S.phase)) return;
    if (S.phase !== 'sail') return;
    RT.lifeOpen = true; sheetLife.hidden = false; lifePanel.hidden = true;
    syncPaused(); SFX.click(); renderHud();
  }
  function closeLife() { RT.lifeOpen = false; sheetLife.hidden = true; syncPaused(); }
  function showLifePanel(kind, extra) {
    lifePanel.hidden = false;
    if (kind === 'radio') {
      const names = ['북풍', '북동풍', '동풍', '남동풍', '남풍', '남서풍', '서풍', '북서풍'];
      const wname = names[Math.round(RT.windDir / 45) % 8];
      let fc;
      if (RT.gust) fc = `지금 <b>${RT.gust.kind === 'gust' ? '돌풍 19kt' : '무풍 4kt'}</b> 구간! 약 ${Math.ceil(RT.gust.dur - RT.gust.t)}초 뒤 풀려요.`;
      else {
        const sec = Math.max(1, Math.ceil(RT.gustNextAt - RT.simTime));
        const when = Math.floor((S.clock + sec / 60) % 1440); const hh = Math.floor(when / 60), mm = when % 60;
        fc = `약 ${sec}초 뒤(${pad2(hh)}:${pad2(mm)}경) <b>${RT.nextGustKind === 'gust' ? '돌풍 19kt' : '무풍 4kt'}</b> 예상 — 지금은 잔잔해요.`;
      }
      const tgt = currentTarget();
      const nm = tgt ? (Math.hypot(S.x - tgt.x, S.z - tgt.z) / NM_UNITS).toFixed(1) : '0.0';
      const eta = Math.ceil((nm === '0.0' ? 0 : nm / Math.max(1.5, RT.windSpeed * 0.5)) * 60);
      lifePanel.innerHTML = `<h4>📻 무전기 예보 · VHF 16</h4>
        <div class="radio-line"><b>지금</b> 바람 ${Math.round(RT.windSpeed)}kt · ${wname} · 파고 ${(0.4 + RT.amp * 0.35).toFixed(1)}m급</div>
        <div class="radio-line"><b>다음 예보</b> ${fc}</div>
        <div class="radio-line"><b>항로</b> ${tgt ? `${prevPortFor(tgt).name} → ${tgt.name} · 남은 거리 ${nm}해리 · 도착 예상 약 ${eta}초` : '모든 항구 완주 🎉'}</div>
        <div class="life-note">🌬️ 돌풍 땐 돛을 접으면 안정 보너스! 🌤️ 무풍 땐 전진(엔진)을 보태 보세요.</div>`;
      SFX.tick();
    } else if (kind === 'cook') {
      const rows = RECIPES.map(r => {
        const ok = S.fishStock >= r.fish && S.food >= r.food;
        return `<div class="cook-row"><div><b>${r.name}</b><small>${r.desc} → 😌 스트레스 -${r.stress}</small></div><button type="button" data-act="cook" data-id="${r.id}" ${ok ? '' : 'disabled'}>${ok ? '요리하기' : '재료 부족'}</button></div>`;
      }).join('');
      lifePanel.innerHTML = `<h4>🍲 요리 — 배 안의 따뜻한 한 끼</h4>${rows}<div class="life-note">보유: 물고기 ${S.fishStock}마리 · 식량 ${Math.round(S.food)}% · 스트레스 ${Math.round(S.stress)}</div>`;
      SFX.tick();
    } else if (kind === 'sleep') {
      lifePanel.innerHTML = `<h4>😴 수면 · 시간대</h4>
        <div class="phase-row">
          <button class="phase-btn ${S.dayIdx === 2 ? 'on' : ''}" type="button" data-act="phase" data-idx="2">☀️ 낮</button>
          <button class="phase-btn ${S.dayIdx === 0 ? 'on' : ''}" type="button" data-act="phase" data-idx="0">🔥 노을</button>
          <button class="phase-btn ${S.dayIdx === 1 ? 'on' : ''}" type="button" data-act="phase" data-idx="1">🌙 밤</button>
        </div>
        <button class="cta" type="button" data-act="sleep" style="width:100%;min-height:46px;font-size:14px;border-radius:16px">😴 눈 붙이기 — 스트레스 ${S.anchor ? '-30' : '-22'} · 시간이 흘러요</button>
        <div class="life-note">${S.anchor ? '⚓ 닻을 내려 안전하게 쉬고 있어요 — 푹 잘 수 있어요.' : '바다 위에서도 잠깐 눈을 붙일 수 있어요. 닻을 내리면 더 푹 자요.'}</div>`;
      SFX.tick();
    } else if (kind === 'photo') {
      const url = extra || RT.photoShown;
      lifePanel.innerHTML = `<h4>📸 사진을 항해 일지에 남겼어요</h4>${url ? `<img class="life-photo" src="${url}" alt="방금 찍은 항해 사진">` : ''}<div class="life-note">📔 항해 일지 탭에서 언제든 다시 볼 수 있어요. (최근 5장 보관)</div>`;
    }
  }
  function doCook(id) {
    const r = RECIPES.find(x => x.id === id); if (!r) return;
    if (S.fishStock < r.fish || S.food < r.food) { showToast('재료가 부족해요', 'warn', 1500); return; }
    S.fishStock -= r.fish; S.food = clamp(S.food - r.food + (r.food ? 0 : 0), 0, 100);
    S.water = clamp(S.water + r.water, 0, 100);
    S.stress = clamp(S.stress - r.stress, 0, 100);
    S.cooked++;
    logJournal('cook', `🍲 ${r.name.replace(/^[^ ]+ /, '')} 한 끼 — 😌 스트레스 -${r.stress}${r.fish ? ` (물고기 ${r.fish}마리 사용)` : ''}`);
    showToast(`🍲 ${r.name} 완성! 😌 스트레스 -${r.stress}`, 'good', 2600);
    SFX.sizzle(); SFX.chime();
    save(); renderHud(); showLifePanel('cook');
  }
  function doSleep() {
    const amt = S.anchor ? 30 : 22;
    S.dayIdx = (S.dayIdx + 1) % 3;
    S.stress = clamp(S.stress - amt, 0, 100);
    S.water = clamp(S.water - 3, 0, 100);
    S.clock += 75;
    logJournal('sleep', `😴 ${PHASE_KO[DAY_PHASES[S.dayIdx]]} 바다에서 눈을 붙였어요 — 😌 스트레스 -${amt}`);
    closeLife();
    onTimeChange(true);
    showToast(`😴 푹 잤어요! 😌 -${amt} → ${PHASE_ICON[DAY_PHASES[S.dayIdx]]} ${PHASE_KO[DAY_PHASES[S.dayIdx]]}`, 'good', 2800);
    SFX.sleep();
    save(); renderHud();
  }
  function takePhoto() {
    let url = null;
    try { url = W.capture(320, null, 0.7); } catch (e) { url = null; }
    S.photos++;
    RT.photoShown = url;
    logJournal('photo', `📸 ${PHASE_KO[DAY_PHASES[S.dayIdx]]} 바다 사진 한 장 — 항해 일지에 담았다`, url);
    flash.classList.add('go');
    setTimeout(() => flash.classList.remove('go'), 90);
    SFX.shutter();
    showToast('📸 사진을 항해 일지에 남겼어요', 'good', 2200);
    save(); renderHud();
    if (RT.lifeOpen) showLifePanel('photo', url);
  }

  /* ---------------------------------------------------------------- Life-of-Pi homage: 빛의 고래 */
  function triggerPiWhale(opts) {
    opts = opts || {};
    if (!RT.ready) return false;
    if (S.phase !== 'sail') return false;
    if (RT.piCine.active || (W.isBreachActive && W.isBreachActive())) return false;
    closeLife(); closeDrawer();
    initAudio();
    RT.recenter = false; RT.lastTap = 0;
    if (S.dayIdx !== 1) {
      // smoothly deepen dusk into a starry night — the palette tween blends it (a touch faster so the glow rises in darkness)
      S.dayIdx = 1; onTimeChange(true, 4.2);
    }
    RT.eventNextAt = Math.max(RT.eventNextAt, RT.simTime + 32);
    if (!W.startBreach({ gentle: !!opts.gentle })) return false;
    RT.piCine.active = true; RT.piCine.t = 0; RT.piCine.soft = !!opts.gentle;
    logJournal('night', '🌌 빛의 고래 — 밤바다에 발광하는 혹등고래가 솟구쳤다');
    showToast('🌌 빛의 고래가 밤바다로 솟구쳐요!', '', 2400);
    SFX.breach();
    save(); renderHud();
    return true;
  }

  /* ---------------------------------------------------------------- big modal */
  function openBig(tab) {
    RT.modalOpen = true; bigModal.hidden = false; bigModal.setAttribute('aria-hidden', 'false');
    setBigTab(tab || 'codex');
    syncPaused(); SFX.click();
  }
  function closeBig() {
    RT.modalOpen = false; bigModal.hidden = true; bigModal.setAttribute('aria-hidden', 'true');
    syncPaused();
  }
  function setBigTab(tab) {
    RT.bigTab = tab;
    $$('.tab', bigTabs).forEach(b => { b.classList.toggle('on', b.dataset.tab === tab); b.setAttribute('aria-selected', String(b.dataset.tab === tab)); });
    tabCodex.hidden = tab !== 'codex'; tabJournal.hidden = tab !== 'journal'; tabMap.hidden = tab !== 'map';
    bigTitle.textContent = tab === 'codex' ? '해양친구 도감' : tab === 'journal' ? '항해 일지' : '항해 지도';
    bigEyebrow.textContent = tab === 'codex' ? `만난 친구 ${foundCount()}/12` : tab === 'journal' ? `기록 ${S.logs.length}건` : `정박 ${visitedCount()}/3 · 지도가 곧 세이브 파일`;
    if (tab === 'codex') renderCodex();
    if (tab === 'journal') renderJournal();
    if (tab === 'map') renderMap();
  }

  /* ---------------------------------------------------------------- world state builder */
  function buildWorldState(dt) {
    // wake output: sample up to 20 most recent, evenly spaced
    RT.wake = RT.wake.filter(w => RT.time - w.t < 16);
    RT.wakeOut = [];
    const wk = RT.wake;
    if (wk.length) {
      const n = Math.min(20, wk.length);
      for (let i = 0; i < n; i++) {
        const w = wk[Math.floor(i * (wk.length - 1) / Math.max(1, n - 1))];
        RT.wakeOut.push({ x: w.x, z: w.z, age: Math.min(15, RT.time - w.t), strength: w.strength });
      }
    }
    const camMode = S.phase === 'swim' || (RT.camMode === 'swim' && S.phase === 'swim') ? 'swim' : (S.phase === 'fishing' ? 'fishing' : RT.camMode === 'swim' ? 'sail' : RT.camMode);
    return {
      time: RT.time, simTime: RT.simTime, phase: S.phase, camMode,
      boat: { x: S.x, z: S.z, headingRad: S.heading * DEG, speedKt: S.speed, rudder: S.rudder },
      lookYaw: S.lookYaw, lookPitch: S.lookPitch,
      jibOpen: RT.jibOpen, windSpeed: RT.windSpeed, amp: RT.amp, windFactor: clamp((RT.windSpeed - 2) / 16, 0.15, 1),
      oceanClear: RT.oceanClear, wake: RT.wakeOut, reefAt: RT.reefAt,
      fish: { active: S.phase === 'fishing', lookYaw: FISHING.lookYaw, lookPitch: FISHING.lookPitch, dip: FISHING.dip, shark: FISHING.shark, sharkPos: RT.fishSharkPos, sharkT: FISHING.sharkT, sharkLeave: FISHING.sharkLeave },
      swim: { x: SWIM.cx, y: SWIM.cy, z: SWIM.cz, yaw: SWIM.yaw, pitch: SWIM.pitch, roll: SWIM.roll },
      enc: RT.enc, coast: RT.coast, shake: RT.shake, night: W.cur.night,
    };
  }

  /* ---------------------------------------------------------------- sailing simulation */
  function updateSailing(dt) {
    // look recenter
    if (RT.recenter) {
      const k = 1 - Math.exp(-dt * 12);
      S.lookYaw += (0 - S.lookYaw) * k; S.lookPitch += (0 - S.lookPitch) * k;
      if (Math.abs(S.lookYaw) < 0.003 && Math.abs(S.lookPitch) < 0.003) { S.lookYaw = 0; S.lookPitch = 0; RT.recenter = false; }
    }
    // Life-of-Pi whale breach: tilt the gaze gently toward the bow-right horizon so the whole leap is framed
    if (RT.piCine.active) {
      if (W.isBreachActive && W.isBreachActive()) {
        RT.piCine.t += dt;
        const aim = W.breachAim ? W.breachAim() : null;
        if (aim) {
          const rate = RT.piCine.soft ? 1.8 : 4.6;
          const k = 1 - Math.exp(-dt * rate);
          S.lookYaw = angWrap(S.lookYaw + angWrap(aim.yaw - S.lookYaw) * k);
          S.lookPitch += (clamp(aim.pitch, -0.55, 0.9) - S.lookPitch) * k;
        }
      } else {
        RT.piCine.active = false;
      }
    }
    if (RT.impactCd > 0) RT.impactCd -= dt;
    if (RT.reefWarnT > 0) { RT.reefWarnT -= dt; if (RT.reefWarnT <= 0) reefWarn.hidden = true; }
    if (RT.shake > 0) RT.shake = Math.max(0, RT.shake - dt * 2.2);

    // coast approach / leave timers run even when paused-ish
    if (RT.coast) {
      const c = RT.coast;
      if (c.phase === 'leave') { c.t += dt * 0.8; if (c.t > 1.3) { RT.coast = null; scheduleNextEvent(); } }
    }

    // jib + oceanClear tweens always
    RT.jibOpen += ((S.sailOpen ? 1 : 0) - RT.jibOpen) * Math.min(1, dt * 3.2);
    const clearTarget = S.phase === 'fishing' ? 1 : 0;
    RT.oceanClear += (clearTarget - RT.oceanClear) * Math.min(1, dt * 3.2);

    if (S.phase === 'title') return;
    if (S.phase === 'arrival' || S.phase === 'victory' || S.phase === 'coast') { S.speed *= Math.exp(-dt * 2.4); return; }
    if (S.phase !== 'sail') return;
    if (RT.paused) return;

    // coast guard approach
    if (RT.coast && RT.coast.phase === 'approach') {
      RT.coast.t += dt / 6;
      if (RT.coast.t >= 1) {
        RT.coast.phase = 'halt'; RT.coast.t = 0;
        S.speed = 0; S.throttle = 0; RT.coastOpen = true;
        setPhase('coast');
        coastText.textContent = '“안녕하세요, 해양경찰입니다. 항해 목적과 선박 정보를 확인할게요. 잠시만요.”';
        coastChoices.hidden = false; btnCgClose.hidden = true;
        sheetCoast.hidden = false;
        return;
      }
    }

    // rudder
    if (!RT.wheelDragging) {
      let target = 0;
      if (RT.keys.left) target = -1; else if (RT.keys.right) target = 1;
      const rate = target === 0 ? 2.4 : 3.2;
      S.rudder += clamp(target - S.rudder, -rate * dt, rate * dt);
    }
    // speed
    const sailPower = S.sailOpen ? RT.windSpeed * 0.5 : 0;
    const enginePower = S.throttle * 3.3;
    const weak = (S.water <= 0.5 || S.food <= 0.5) ? 0.72 : 1;
    let targetSpeed = S.anchor ? 0 : (S.throttle < 0 ? S.throttle * 4.2 : (sailPower + enginePower)) * weak;
    const resp = S.anchor ? 2.4 : (S.throttle < 0 ? 1.6 : (targetSpeed * S.speed < 0 ? 1.2 : 0.6));
    if (RT.piCine.active) {
      // the yacht eases to a hush while the glowing whale leaps beside it
      S.speed += (0 - S.speed) * Math.min(1, dt * 2.2);
      if (Math.abs(S.speed) < 0.04) S.speed = 0;
    } else {
      S.speed += (targetSpeed - S.speed) * Math.min(1, dt * resp);
      if (Math.abs(S.speed) < 0.02 && Math.abs(targetSpeed) < 0.01) S.speed = 0;
    }
    // heading (stress makes steering slightly sluggish)
    if (!S.anchor) {
      const sluggish = 1 - 0.22 * (S.stress / 100);
      const steer = clamp(0.32 + Math.abs(S.speed) / 3.4, 0.32, 1);
      S.heading = wrap360(S.heading + S.rudder * 34 * sluggish * steer * dt);
    }
    // move
    const hrad = S.heading * DEG;
    const v = S.speed * TIME_UNITS_PER_KT;
    S.x += Math.sin(hrad) * v * dt; S.z += -Math.cos(hrad) * v * dt;
    S.distanceNm += Math.abs(S.speed) * dt / 20;
    // soft world boundary
    {
      const bx = S.x - 372, bz = S.z + 386, bd = Math.hypot(bx, bz);
      if (bd > 1150) {
        S.x = 372 + bx / bd * 1150; S.z = -386 + bz / bd * 1150;
        if (RT.simTime - RT.lastBoundToast > 6) { RT.lastBoundToast = RT.simTime; showToast('🌫️ 안개 너머 먼 바다예요 — 항로 쪽으로 돌아가요', '', 2400); }
      }
    }
    // land collisions
    for (const p of PORTS) {
      const d = Math.hypot(S.x - p.x, S.z - p.z); const rr = p.R + 3;
      if (d < rr && d > 0.01) { S.x = p.x + (S.x - p.x) / d * rr; S.z = p.z + (S.z - p.z) / d * rr; impact('육지'); }
    }
    // reef collisions
    for (const r of REEFS) {
      const d = Math.hypot(S.x - r.x, S.z - r.z);
      if (d < r.r + 2.2 && d > 0.01) {
        impact('암초');
        const push = r.r + 2.4 - d;
        S.x += (S.x - r.x) / d * push; S.z += (S.z - r.z) / d * push;
      }
    }
    // track recording (simplified)
    RT.trackAcc += dt;
    if (RT.trackAcc > 0.35) {
      const last = S.track[S.track.length - 1];
      if (!last || Math.hypot(S.x - last[0], S.z - last[1]) > 3.2) {
        S.track.push([+S.x.toFixed(1), +S.z.toFixed(1)]);
        if (S.track.length > 360) S.track = S.track.filter((_, i) => i % 2 === 0 || i === S.track.length - 1);
        RT.trackAcc = 0;
      }
    }
    // wake trail samples for ocean shader
    RT.wakeAcc += dt;
    if (RT.wakeAcc > 0.16) {
      RT.wakeAcc = 0;
      const strength = clamp(Math.abs(S.speed) / 6, 0, 1);
      if (Math.abs(S.speed) > 0.6) {
        RT.wake.push({ x: S.x - Math.sin(hrad) * 4.4, z: S.z + Math.cos(hrad) * 4.4, t: RT.time, strength });
      }
    }
    // resources
    if (!S.anchor && Math.abs(S.speed) > 0.4) {
      S.water = clamp(S.water - dt * 0.085, 0, 100);
      S.food = clamp(S.food - dt * 0.065, 0, 100);
    }
    if (S.water < 15 && !RT.warnWater) { RT.warnWater = true; showToast('💧 식수가 적어요 — 항구에서 보급하세요', 'warn', 2600); }
    if (S.water > 25) RT.warnWater = false;
    if (S.food < 15 && !RT.warnFood) { RT.warnFood = true; showToast('🐟 식량이 적어요 — 🎣 낚시로 채워 보세요', 'warn', 2600); }
    if (S.food > 25) RT.warnFood = false;
    // port approach hint
    const tgt = currentTarget();
    if (tgt) {
      const d = Math.hypot(S.x - tgt.x, S.z - tgt.z);
      if (d < tgt.dockR && !RT.anchorHint) { RT.anchorHint = true; showToast(`⚓ ${tgt.name} 정박지예요 — 닻을 내리면 입항!`, 'good', 2800); SFX.tick(); }
      if (d > tgt.dockR + 60) RT.anchorHint = false;
    }
    // events
    updateGust(dt);
    if (!RT.quiet && !RT.enc && !RT.coast && !RT.piCine.active && RT.simTime > RT.eventNextAt) startRandomEncounter();
    updateEncounters(dt);
    // night-sea gazing
    if (DAY_PHASES[S.dayIdx] === 'night' && W.cur.night > 0.7 && Math.abs(S.speed) < 7.5) {
      RT.nightGaze += dt;
      if (RT.nightGaze > 6) {
        RT.nightGaze = 0; S.stress = clamp(S.stress - 2, 0, 100);
        if (!RT.nightGazedToast) { RT.nightGazedToast = true; showToast('🌌 밤바다 감상 — 스트레스가 조금씩 내려가요', '', 2400); }
      }
    }
    // auto save
    RT.saveTimer += dt; if (RT.saveTimer > 4) { RT.saveTimer = 0; save(); }
  }

  /* ---------------------------------------------------------------- camera drag & inputs */
  function bindLook() {
    canvas.addEventListener('pointerdown', e => {
      if (RT.modalOpen || RT.lifeOpen || RT.coastOpen) return;
      if (!['sail', 'fishing', 'swim'].includes(S.phase)) return;
      // double-tap (without dragging) recenters the view
      if (S.phase === 'sail' && RT.lastTap && performance.now() - RT.lastTap < 340) { RT.recenter = true; RT.lastTap = 0; return; }
      RT.lookDrag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      RT.dragMoved = 0;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });
    canvas.addEventListener('pointermove', e => {
      const d = RT.lookDrag; if (!d || e.pointerId !== d.id) return;
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      d.x = e.clientX; d.y = e.clientY;
      RT.dragMoved = (RT.dragMoved || 0) + Math.abs(dx) + Math.abs(dy);
      if (S.phase === 'sail') {
        RT.recenter = false;
        S.lookYaw = angWrap(S.lookYaw + dx * 0.0056);
        S.lookPitch = clamp(S.lookPitch + dy * 0.0046, -1.2, 1.05);
      } else if (S.phase === 'swim') {
        SWIM.yaw += dx * 0.0052;
        SWIM.pitch = clamp(SWIM.pitch + dy * 0.0044, -1.1, 1.15);
      } else if (S.phase === 'fishing') {
        FISHING.lookYaw = clamp(FISHING.lookYaw + dx * 0.004, -0.55, 0.55);
        FISHING.lookPitch = clamp(FISHING.lookPitch + dy * 0.0035, -0.4, 0.45);
      }
    });
    const end = e => {
      if (!RT.lookDrag || e.pointerId !== RT.lookDrag.id) return;
      RT.lookDrag = null;
      if (S.phase === 'sail' && (RT.dragMoved || 0) < 10) RT.lastTap = performance.now();
    };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('wheel', e => {
      if (S.phase !== 'sail') return;
      e.preventDefault();
      RT.recenter = false;
      S.lookPitch = clamp(S.lookPitch + e.deltaY * 0.001, -1.2, 1.05);
    }, { passive: false });
  }

  function bindWheel() {
    const center = () => { const r = wheelEl.getBoundingClientRect(); return { cx: r.left + r.width / 2, cy: r.top + r.height / 2 }; };
    wheelEl.addEventListener('pointerdown', e => {
      if (S.phase !== 'sail') return;
      e.preventDefault(); initAudio();
      RT.wheelDragging = true; RT.wheelPid = e.pointerId;
      const { cx, cy } = center();
      RT.wheelA0 = Math.atan2(e.clientY - cy, e.clientX - cx); RT.wheelR0 = S.rudder;
      try { wheelEl.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      wheelEl.classList.add('drag'); SFX.tick();
    });
    wheelEl.addEventListener('pointermove', e => {
      if (!RT.wheelDragging || e.pointerId !== RT.wheelPid) return;
      const { cx, cy } = center();
      let a = Math.atan2(e.clientY - cy, e.clientX - cx) - RT.wheelA0;
      while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2;
      S.rudder = clamp(RT.wheelR0 + a / (Math.PI * 0.72), -1, 1);
    });
    const end = e => { if (e.pointerId !== RT.wheelPid) return; RT.wheelDragging = false; RT.wheelPid = null; wheelEl.classList.remove('drag'); };
    wheelEl.addEventListener('pointerup', end);
    wheelEl.addEventListener('pointercancel', end);
    wheelEl.addEventListener('lostpointercapture', e => { if (e.pointerId === RT.wheelPid) { RT.wheelDragging = false; RT.wheelPid = null; wheelEl.classList.remove('drag'); } });
    wheelEl.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') { S.rudder = clamp(S.rudder - 0.25, -1, 1); e.preventDefault(); }
      if (e.key === 'ArrowRight') { S.rudder = clamp(S.rudder + 0.25, -1, 1); e.preventDefault(); }
    });
  }

  function bindKeys() {
    window.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        if (RT.modalOpen) closeBig(); else if (RT.lifeOpen) closeLife(); else if (RT.coastOpen && !btnCgClose.hidden) coastClose(); else if (drawerOpen) setDrawer(false);
        return;
      }
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') { RT.keys.left = true; if (S.phase === 'sail') e.preventDefault(); }
      else if (k === 'arrowright' || k === 'd') { RT.keys.right = true; if (S.phase === 'sail') e.preventDefault(); }
      else if (k === 'w' || k === 'arrowup') { if (S.phase === 'sail' && !e.repeat) { S.throttle = 1; } }
      else if (k === 's' || k === 'arrowdown') { if (S.phase === 'sail' && !e.repeat) { S.throttle = -1; } }
      else if (e.code === 'Space' || k === ' ') {
        if (S.phase === 'fishing') { e.preventDefault(); if (!e.repeat) fishHit(); }
        else if (S.phase === 'sail') e.preventDefault();
      }
    });
    window.addEventListener('keyup', e => {
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') RT.keys.left = false;
      if (k === 'arrowright' || k === 'd') RT.keys.right = false;
      if ((k === 'w' || k === 'arrowup') && S.throttle === 1) S.throttle = 0;
      if ((k === 's' || k === 'arrowdown') && S.throttle === -1) S.throttle = 0;
    });
    window.addEventListener('blur', () => { RT.keys.left = false; RT.keys.right = false; });
  }

  function bindButtons() {
    btnStart.addEventListener('click', () => { initAudio(); SFX.click(); startVoyage(true); });
    btnContinue.addEventListener('click', () => { initAudio(); SFX.click(); startVoyage(false); });
    btnSound.addEventListener('click', toggleSound);
    btnAnchor.addEventListener('click', toggleAnchor);
    btnFwd.addEventListener('click', toggleFwd);
    btnRev.addEventListener('click', toggleRev);
    btnMenu.addEventListener('click', () => { initAudio(); SFX.click(); setDrawer(!drawerOpen); });
    btnSail.addEventListener('click', () => { toggleSail(); closeDrawer(); });
    btnTime.addEventListener('click', () => { initAudio(); SFX.click(); S.dayIdx = (S.dayIdx + 1) % 3; onTimeChange(); closeDrawer(); });
    btnFish.addEventListener('click', enterFishing);
    btnSwim.addEventListener('click', () => { closeDrawer(); enterSwim(); });
    btnCodex.addEventListener('click', () => { closeDrawer(); openBig('codex'); });
    btnLife.addEventListener('click', () => { closeDrawer(); openLife(); });
    // tapping the sea / helm (anything outside the drawer & its toggle) tucks the menu away
    stage.addEventListener('pointerdown', e => {
      if (!drawerOpen) return;
      const t = e.target;
      if (t && t.closest && (t.closest('#sailDrawer') || t.closest('#btnMenu'))) return;
      setDrawer(false);
    }, true);
    btnMinimap.addEventListener('click', () => { if (S.phase === 'sail') openBig('map'); });
    btnRecenter.addEventListener('click', () => { RT.recenter = true; SFX.tick(); });

    btnBackSail.addEventListener('click', () => { SFX.click(); leaveFishing(); });
    btnCast.addEventListener('click', () => { SFX.click(); startCast(); });
    rhythmTrack.addEventListener('pointerdown', e => { e.preventDefault(); fishHit(); });
    rhythmTrack.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fishHit(); } });
    btnShoo.addEventListener('click', () => shooShark(false));
    btnBoard.addEventListener('click', () => exitSwim(false));
    evBtn.addEventListener('click', () => { initAudio(); if (evCb) evCb(); });

    btnNextLeg.addEventListener('click', goNextLeg);
    btnSailAgain.addEventListener('click', sailAgain);
    btnVictoryMap.addEventListener('click', () => { sheetVictory.hidden = true; openBig('map'); });
    btnCgPass.addEventListener('click', () => coastChoice(false));
    btnCgWait.addEventListener('click', () => coastChoice(true));
    btnCgClose.addEventListener('click', coastClose);

    btnLifeClose.addEventListener('click', () => { SFX.click(); closeLife(); });
    sheetLife.addEventListener('click', e => { if (e.target === sheetLife) closeLife(); });
    lifeGrid.addEventListener('click', e => {
      const t = e.target.closest('.life-tile'); if (!t) return;
      const k = t.dataset.life; initAudio();
      if (k === 'piwhale') { SFX.click(); triggerPiWhale(); return; }
      if (k === 'map') { SFX.click(); closeLife(); openBig('map'); }
      else if (k === 'journal') { SFX.click(); closeLife(); openBig('journal'); }
      else if (k === 'photo') { SFX.click(); takePhoto(); }
      else showLifePanel(k);
    });
    lifePanel.addEventListener('click', e => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      const act = b.dataset.act;
      if (act === 'cook') doCook(b.dataset.id);
      else if (act === 'phase') { const idx = +b.dataset.idx; if (idx !== S.dayIdx) { S.dayIdx = idx; onTimeChange(true); showLifePanel('sleep'); } }
      else if (act === 'sleep') doSleep();
    });

    btnBigClose.addEventListener('click', () => { SFX.click(); closeBig(); });
    bigModal.addEventListener('click', e => { if (e.target === bigModal) closeBig(); });
    bigTabs.addEventListener('click', e => { const b = e.target.closest('.tab'); if (b) { SFX.tick(); setBigTab(b.dataset.tab); } });
  }

  /* ---------------------------------------------------------------- world update glue + main loop */
  let lastTs = 0;
  function tick(ts) {
    if (!lastTs) lastTs = ts;
    let dt = (ts - lastTs) / 1000; lastTs = ts;
    if (dt > 0.25) dt = 0.25; if (dt < 0) dt = 0;
    if (RT.freeze) dt = 0;
    RT.time += dt;
    RT._fpsAcc += dt; RT._fpsN++;
    if (RT._fpsAcc > 0.5) { RT.fps = Math.round(RT._fpsN / RT._fpsAcc); RT._fpsAcc = 0; RT._fpsN = 0; }
    syncPaused();
    if (!RT.paused) { RT.simTime += dt; S.clock += dt; }
    updateSailing(dt);
    updateFishing(dt);
    updateSwim(dt);
    // fishing bobber reference for shark
    if (S.phase === 'fishing') {
      const h = S.heading * DEG;
      RT.fishSharkPos = { x: S.x + Math.cos(h) * 4.6 + Math.sin(h) * -1.4, z: S.z + Math.sin(h) * 4.6 + Math.cos(h) * -1.4 };
    }
    updateAmbientAudio();
    const st = buildWorldState(dt);
    W.update(dt, st);
    const under = W.camera.position.y < 0.02;
    if (under !== RT.under) { RT.under = under; W.setUnderwater(under); }
    RT.hudAcc += dt;
    if (RT.hudAcc > 0.12) { RT.hudAcc = 0; renderHud(); }
    W.render();
    requestAnimationFrame(tick);
  }

  /* ---------------------------------------------------------------- boot */
  function boot() {
    // compass ticks
    const NS = 'http://www.w3.org/2000/svg';
    for (let i = 0; i < 24; i++) {
      const a = i * 15 * Math.PI / 180;
      const major = i % 6 === 0, mid = i % 3 === 0;
      const r1 = major ? 38.5 : mid ? 40.5 : 42.5, r2 = 46.2;
      const l = document.createElementNS(NS, 'line');
      l.setAttribute('x1', (50 + r1 * Math.sin(a)).toFixed(2)); l.setAttribute('y1', (50 - r1 * Math.cos(a)).toFixed(2));
      l.setAttribute('x2', (50 + r2 * Math.sin(a)).toFixed(2)); l.setAttribute('y2', (50 - r2 * Math.cos(a)).toFixed(2));
      l.setAttribute('class', 'cp-tick' + (major ? ' major' : ''));
      cpTicks.appendChild(l);
    }
    guideList.innerHTML = GUIDE.map(([t, d]) => `<li><div><b>${t}</b><span>${d}</span></div></li>`).join('');

    resizeWorld();
    // saved?
    const saved = readSave();
    if (saved) {
      applySaved(saved);
      btnContinue.hidden = false;
      const tgt = currentTarget();
      saveNote.textContent = `이 기기에 저장됨 · ${tgt ? tgt.name + '까지 ' + (Math.hypot(S.x - tgt.x, S.z - tgt.z) / NM_UNITS).toFixed(1) + '해리' : '완주'} · 친구 ${foundCount()}/12 · 정박 ${visitedCount()}/3`;
    } else {
      btnContinue.hidden = true;
      saveNote.textContent = '이 기기에 자동 저장 · 🐟 해양친구 12종 도감 · 🗺️ 정박 지도 · 📔 항해 일지';
    }
    applyMute();
    // title pose
    S.phase = 'title'; stage.dataset.phase = 'title';
    S.x = TITLE.x; S.z = TITLE.z; S.heading = TITLE.heading; S.lookYaw = 0; S.lookPitch = 0;
    S.dayIdx = 0;
    W.setPalette('sunset', true);
    RT.windSpeed = RT.windBase;
    setPhase('title');
    hudSail.hidden = true; hudFishing.hidden = true; hudSwim.hidden = true;
    sheetTitle.hidden = false; sheetArrival.hidden = true; sheetVictory.hidden = true; sheetCoast.hidden = true; sheetLife.hidden = true; bigModal.hidden = true;
    renderHud();

    bindLook(); bindWheel(); bindKeys(); bindButtons();
    window.addEventListener('pagehide', save);
    document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

    RT.ready = true;
    requestAnimationFrame(tick);
  }

  /* ---------------------------------------------------------------- QA hooks */
  function snapshot() {
    const tgt = currentTarget();
    return {
      ready: RT.ready, phase: S.phase, camMode: RT.camMode,
      x: +S.x.toFixed(2), z: +S.z.toFixed(2), heading: +S.heading.toFixed(2), speed: +S.speed.toFixed(2), throttle: S.throttle, anchor: S.anchor, sailOpen: S.sailOpen, rudder: +S.rudder.toFixed(3),
      water: +S.water.toFixed(1), food: +S.food.toFixed(1), stress: +S.stress.toFixed(1), fishStock: S.fishStock,
      dayPhase: DAY_PHASES[S.dayIdx], nightW: +W.cur.night.toFixed(3),
      season: W.getSeason ? W.getSeason() : null, region: W.getRegion ? W.getRegion() : null,
      target: tgt ? tgt.id : null, targetDist: tgt ? +Math.hypot(S.x - tgt.x, S.z - tgt.z).toFixed(1) : 0, nm: tgt ? +(Math.hypot(S.x - tgt.x, S.z - tgt.z) / NM_UNITS).toFixed(2) : 0,
      visited: JSON.parse(JSON.stringify(S.visited)), visitOrder: S.visitOrder,
      trackLen: S.track.length, trackHead: S.track.length ? S.track[S.track.length - 1] : null,
      friends: Object.assign({}, S.friends), specials: Object.assign({}, S.specials), logs: S.logs.length, photos: S.photos,
      lookYaw: +S.lookYaw.toFixed(3), lookPitch: +S.lookPitch.toFixed(3),
      fishing: { active: FISHING.active, phase: FISHING.phase, marker: +FISHING.marker.toFixed(3), zoneStart: +FISHING.zoneStart.toFixed(3), zoneEnd: +FISHING.zoneEnd.toFixed(3), combo: FISHING.combo, fishId: FISHING.fish ? FISHING.fish.id : null, shark: !!FISHING.shark },
      swim: { t: +SWIM.t.toFixed(2), cx: +SWIM.cx.toFixed(2), cy: +SWIM.cy.toFixed(2), cz: +SWIM.cz.toFixed(2), yaw: +SWIM.yaw.toFixed(3), ox: +SWIM.ox.toFixed(1), turtleMet: SWIM.turtleMet },
      cam: { x: +W.camera.position.x.toFixed(2), y: +W.camera.position.y.toFixed(2), z: +W.camera.position.z.toFixed(2) },
      modal: RT.modalOpen, bigTab: RT.bigTab, lifeOpen: RT.lifeOpen, paused: RT.paused,
      piCine: RT.piCine.active, breach: W.breachInfo ? W.breachInfo() : null,
      enc: RT.enc ? { type: RT.enc.type, stage: RT.enc.stage, t: +RT.enc.t.toFixed(1) } : null,
      gust: RT.gust ? { kind: RT.gust.kind, t: +RT.gust.t.toFixed(1) } : null,
      wind: +RT.windSpeed.toFixed(1), simTime: +RT.simTime.toFixed(1),
      render: { calls: W.renderer.info.render.calls, tris: W.renderer.info.render.triangles }, fps: RT.fps,
      storage: (() => { try { return (localStorage.getItem(STORE_KEY) || '').length; } catch (e) { return -1; } })(),
      logsText: S.logs.slice(-6).map(l => l.text),
    };
  }
  window.__yacht = {
    state: snapshot,
    three: W,
    api: {
      start(fresh = true) { startVoyage(fresh); },
      continue() { startVoyage(false); },
      teleport(x, z, heading) { S.x = x; S.z = z; if (heading != null) S.heading = wrap360(heading); S.speed = 0; S.throttle = 0; RT.wake = []; W.blendCam(0.01); },
      setDay(idx, instant) { setDayIdx(idx, instant); },
      anchor: toggleAnchor, fwd: toggleFwd, rev: toggleRev, sail: toggleSail,
      piWhale: triggerPiWhale,
      piInfo: () => W.breachInfo(),
      freeze(v) { RT.freeze = !!v; },
      setRudder(v) { S.rudder = clamp(v, -1, 1); },
      setLook(yaw, pitch) { S.lookYaw = yaw; S.lookPitch = pitch != null ? pitch : 0; },
      recenter() { RT.recenter = true; },
      openBig, closeBig, setTab(tab) { setBigTab(tab); }, openLife, closeLife, showLife: showLifePanel,
      fish: enterFishing, leaveFishing: leaveFishing, fishHit, fishCast: startCast, shooShark: () => shooShark(false),
      swim: enterSwim, board: () => exitSwim(false),
      swimTo(x, z) { SWIM.cx = x; SWIM.cz = z; },
      setOx(v) { SWIM.ox = clamp(v, 0, 100); },
      cook: doCook, sleep: doSleep, photo: takePhoto,
      forceEvent(type) {
        RT.enc = null; RT.coast = null; hideEventBar();
        if (type === 'dolphin' || type === 'seal') { RT.enc = { type, stage: 'meet', t: 0, calmT: 0, accT: 0, t0: RT.time }; setEventBar('…', null); }
        else if (type === 'whale') { RT.enc = { type: 'whale', stage: 'meet', t: 0, watchT: 0, done: false, t0: RT.time }; }
        else if (type === 'coast') { RT.coast = { phase: 'approach', t: 0 }; }
        else if (type === 'gust') { RT.nextGustKind = 'gust'; startGust(); }
        else if (type === 'calm') { RT.nextGustKind = 'calm'; startGust(); }
      },
      feed: feedEncounter,
      addFriend, setStress(v) { S.stress = clamp(v, 0, 100); },
      quiet(v) { RT.quiet = !!v; },
      addFish(n = 1) { S.fishStock += n; },
      spawnShark() { if (S.phase === 'fishing' && FISHING.phase === 'active') spawnShark(); },
      snapshot,
      palette: () => W.cur,
    },
  };

  window.YW_BREACH = (opts) => triggerPiWhale(opts);
  window.YW_BREACH_INFO = () => (W.breachInfo ? W.breachInfo() : null);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
