// 캔버스 벡터 아트: 캐릭터, 소품, 배경, 무기
const INK = '#1c1c24';
const Art = (() => {
  let g; // 현재 컨텍스트
  const use = c => { g = c; };

  function box(x, y, w, h, fill, r = 0, line = 3) {
    g.beginPath();
    if (r && g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (line) { g.lineWidth = line; g.strokeStyle = INK; g.stroke(); }
  }
  function oval(x, y, rx, ry, fill, line = 3, rot = 0) {
    g.beginPath(); g.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, Math.PI * 2);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (line) { g.lineWidth = line; g.strokeStyle = INK; g.stroke(); }
  }
  function line(pts, color = INK, w = 3) {
    g.beginPath(); g.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = color; g.lineWidth = w; g.stroke();
  }
  function poly(pts, fill, lw = 3) {
    g.beginPath(); g.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.closePath(); g.fillStyle = fill; g.fill();
    if (lw) { g.lineWidth = lw; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke(); }
  }
  function text(s, x, y, size = 20, color = INK, outline = null, align = 'center') {
    g.font = `900 ${size}px "Malgun Gothic","Apple SD Gothic Neo",sans-serif`;
    g.textAlign = align; g.textBaseline = 'middle';
    if (outline) { g.lineWidth = Math.max(3, size / 5); g.strokeStyle = outline; g.lineJoin = 'round'; g.strokeText(s, x, y); }
    g.fillStyle = color; g.fillText(s, x, y);
  }
  function emoji(s, x, y, size) {
    g.font = `${size}px "Segoe UI Emoji","Apple Color Emoji",sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = INK; g.fillText(s, x, y);
  }
  function say(s, x, y, size = 15) {
    g.font = `800 ${size}px "Malgun Gothic",sans-serif`;
    const w = g.measureText(s).width + 20;
    x = Math.max(w / 2 + 4, Math.min(956 - w / 2, x));
    box(x - w / 2, y - size, w, size * 2, '#fff', 12, 2.5);
    poly([x - 7, y + size - 2, x + 7, y + size - 2, x, y + size + 10], '#fff', 0);
    line([x - 7, y + size, x, y + size + 10, x + 7, y + size], INK, 2.5);
    text(s, x, y + 1, size);
  }

  // ───────── 사람 ─────────
  // 원점 = 발 사이 바닥. 키 약 300 (s=1)
  function head(L, face, t) {
    const skin = L.skin || '#f6c9a0', hc = L.hair || '#2b2320', st = L.style || 'short';
    if (st === 'long') box(-52, -40, 104, 130, hc, 36);
    if (st === 'perm') for (let i = 0; i < 9; i++) { const a = Math.PI * (.85 + i * .165); oval(Math.cos(a) * 44, Math.sin(a) * 40 - 2, 19, 19, hc); }
    if (st === 'bun') oval(0, -52, 22, 18, hc);
    oval(-45, 4, 9, 12, skin); oval(45, 4, 9, 12, skin);
    oval(0, 0, 45, 48, skin);
    // 머리카락
    g.fillStyle = hc; g.strokeStyle = INK; g.lineWidth = 3;
    if (st === 'bald') { line([-14, -46, -18, -58], hc, 3); line([0, -48, 0, -61], hc, 3); line([14, -46, 19, -57], hc, 3); oval(-18, -30, 8, 4, 'rgba(255,255,255,.55)', 0, -.5); }
    else if (st === 'spiky') poly([-46, -8, -50, -40, -30, -38, -28, -66, -8, -48, 6, -70, 18, -46, 40, -60, 36, -34, 52, -36, 46, -6, 28, -28, -20, -30], hc);
    else {
      g.beginPath(); g.ellipse(0, -8, 47, 43, 0, Math.PI, Math.PI * 2);
      if (st === 'part') { g.quadraticCurveTo(30, -34, 6, -40); g.quadraticCurveTo(-12, -16, -47, -8); }
      else g.quadraticCurveTo(0, -38, -47, -8);
      g.closePath(); g.fill(); g.stroke();
    }
    // 눈썹·눈·입
    const E = 17;
    if (face === 'smug') {
      line([-27, -12, -8, -9]); line([8, -16, 27, -19]);
      line([-24, 0, -10, 0], INK, 4); line([10, 0, 24, 0], INK, 4);
      oval(-15, 3, 3.5, 3.5, INK, 0); oval(19, 3, 3.5, 3.5, INK, 0);
      g.beginPath(); g.moveTo(-14, 24); g.quadraticCurveTo(4, 30, 20, 16); g.stroke();
    } else if (face === 'angry') {
      line([-29, -18, -7, -7], INK, 5); line([29, -18, 7, -7], INK, 5);
      oval(-E, 2, 5, 5, INK, 0); oval(E, 2, 5, 5, INK, 0);
      oval(0, 25, 15, 10 + Math.sin(t * 22) * 3, '#8c2b2b');
      line([30, -34, 40, -26, 30, -24, 40, -16], '#d62f2f', 4);
    } else if (face === 'hurt') {
      line([-28, -14, -10, -17]); line([28, -14, 10, -17]);
      line([-25, -7, -12, 1, -25, 8], INK, 4); line([25, -7, 12, 1, 25, 8], INK, 4);
      oval(0, 27, 13, 14, '#7a2020');
      oval(-28, 17, 9, 6, 'rgba(230,60,60,.55)', 0); oval(28, 17, 9, 6, 'rgba(230,60,60,.55)', 0);
      oval(20, -32, 10, 8, '#f08a8a', 2);
    } else if (face === 'sorry' || face === 'cry') {
      line([-27, -9, -9, -17]); line([27, -9, 9, -17]);
      line([-24, 2, -10, 2], INK, 4); line([10, 2, 24, 2], INK, 4);
      g.beginPath(); g.moveTo(-11, 28); g.quadraticCurveTo(0, 17, 11, 28); g.stroke();
      const d = (t * 40) % 22;
      oval(-20, 10 + d, 4, 7, '#6cc6ff', 1.5); oval(20, 10 + (d + 11) % 22, 4, 7, '#6cc6ff', 1.5);
      if (face === 'sorry') oval(40, -24, 6, 10, '#bfe8ff', 2);
    } else if (face === 'happy') {
      g.beginPath(); g.arc(-E, 3, 8, Math.PI, 0); g.stroke();
      g.beginPath(); g.arc(E, 3, 8, Math.PI, 0); g.stroke();
      g.beginPath(); g.arc(0, 17, 14, 0, Math.PI); g.closePath(); g.fillStyle = '#a63a3a'; g.fill(); g.stroke();
      oval(-28, 15, 8, 5, 'rgba(255,120,120,.45)', 0); oval(28, 15, 8, 5, 'rgba(255,120,120,.45)', 0);
    } else if (face === 'worry') {
      line([-26, -11, -9, -16]); line([26, -11, 9, -16]);
      oval(-E, 1, 4, 5, INK, 0); oval(E, 1, 4, 5, INK, 0);
      oval(0, 24, 7, 6, '#7a2020', 2);
    } else {
      line([-25, -13, -10, -13]); line([10, -13, 25, -13]);
      oval(-E, 1, 4, 5, INK, 0); oval(E, 1, 4, 5, INK, 0);
      line([-10, 23, 10, 23]);
    }
    const a = L.acc || [];
    if (a.includes('glasses')) { oval(-E, 1, 13, 11, null); oval(E, 1, 13, 11, null); line([-4, 0, 4, 0]); }
    if (a.includes('shades') && face !== 'hurt') { box(-33, -9, 29, 19, '#161616', 6); box(4, -9, 29, 19, '#161616', 6); line([-4, -3, 4, -3]); }
    if (a.includes('beard')) { g.fillStyle = 'rgba(60,45,35,.3)'; g.beginPath(); g.ellipse(0, 30, 30, 17, 0, 0, Math.PI); g.fill(); }
    if (a.includes('blush')) { oval(-27, 14, 11, 8, 'rgba(235,70,60,.5)', 0); oval(27, 14, 11, 8, 'rgba(235,70,60,.5)', 0); oval(0, 9, 8, 6, 'rgba(235,70,60,.6)', 0); }
    if (a.includes('earphones')) { oval(-46, 8, 7, 9, '#fff'); oval(46, 8, 7, 9, '#fff'); line([-46, 16, -30, 70], '#fff', 3); line([46, 16, 30, 70], '#fff', 3); }
    if (a.includes('cap')) { g.fillStyle = L.capColor || '#c2302b'; g.beginPath(); g.ellipse(0, -22, 48, 34, 0, Math.PI, Math.PI * 2); g.closePath(); g.fill(); g.strokeStyle = INK; g.stroke(); box(-8, -28, 68, 11, L.capColor || '#c2302b', 5); }
    if (a.includes('headband')) box(-46, -28, 92, 11, '#ff5a5a', 4, 2);
    if (a.includes('cig') && face !== 'sorry' && face !== 'cry') {
      box(12, 22, 30, 6, '#fff', 2, 2); box(40, 22, 5, 6, '#ff7b2e', 1, 0);
      for (let i = 0; i < 3; i++) { const k = (t * .8 + i / 3) % 1; oval(46 + Math.sin(k * 7) * 6, 18 - k * 55, 4 + k * 10, 4 + k * 10, `rgba(220,220,230,${.55 * (1 - k)})`, 0); }
    }
  }

  // 얼굴·옷에 묻은 것: 김치(빨간 양념+배춧잎), 대파, 검댕, 새우젓
  function drawSplats(list, part) {
    for (const p of list) {
      if (p.part !== part) continue;
      g.save(); g.translate(p.x, p.y); g.rotate(p.rot);
      if (p.kind === 'leek') { g.beginPath(); g.ellipse(0, 0, p.r, p.r * .75, 0, 0, 7); g.lineWidth = p.r * .65; g.strokeStyle = p.color; g.stroke(); }
      else if (p.kind === 'shrimp') { g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, p.r, 0, 3.9); g.lineWidth = p.r * .8; g.strokeStyle = p.color; g.stroke(); oval(p.r, 0, 1.6, 1.6, INK, 0); }
      else if (p.kind === 'leaf') { oval(0, 0, p.r * 1.7, p.r * .85, p.color, 1); line([-p.r, 0, p.r, 0], '#e4efb8', 1.5); }
      else { oval(0, 0, p.r, p.r * .7, p.color, 0); oval(p.r * .9, p.r * .5, p.r * .35, p.r * .35, p.color, 0); }
      g.restore();
    }
  }
  function fly(x, y, t) {
    g.save(); g.translate(x, y);
    const flap = Math.sin(t * 90) * 5;
    oval(-9, -7 - flap * .4, 9, 5, 'rgba(225,242,255,.85)', 1, -.6); oval(9, -7 - flap * .4, 9, 5, 'rgba(225,242,255,.85)', 1, .6);
    oval(0, 0, 8, 7, '#17171a', 0); oval(-3, -5, 2.6, 2.6, '#c22a20', 0); oval(3, -5, 2.6, 2.6, '#c22a20', 0);
    g.restore();
  }
  // 손에 들거나 날아가는 물건 (원점 = 가운데)
  function item(id) {
    if (id === 'yeontan') {
      box(-42, -20, 84, 58, '#1c1c1f', 14, 4); oval(0, -20, 42, 20, '#2b2b30', 4);
      for (const [hx, hy] of [[0, -20], [-22, -20], [22, -20], [-11, -30], [11, -30], [-11, -10], [11, -10]]) oval(hx, hy, 6, 4, '#000', 0);
    } else {
      box(-40, -28, 80, 66, '#f0b9a2', 14, 4);
      for (let i = 0; i < 9; i++) { g.lineCap = 'round'; g.beginPath(); g.arc(-26 + (i % 3) * 26 + (i % 2) * 5, -12 + Math.floor(i / 3) * 18, 7, i, i + 3.9); g.lineWidth = 5; g.strokeStyle = '#e06a52'; g.stroke(); }
      box(-44, -46, 88, 22, '#c9302c', 8, 4);
    }
  }

  function person(o) {
    const L = o.look || {}, t = o.t || 0, face = o.face || 'neutral';
    const top = L.top || '#4a78c2', bot = L.bottom || '#3a3f55', skin = L.skin || '#f6c9a0';
    const w = L.wide || 1, fl = o.flail || 0, bow = o.bow || 0, sit = o.sit || 0;
    const armL = o.armL != null ? o.armL : .25, armR = o.armR != null ? o.armR : .25;
    g.save();
    g.translate(o.x, o.y);
    g.scale(o.s || 1, o.s || 1);
    if (o.shadow !== false) oval(0, 2, 70 * w, 12, 'rgba(0,0,0,.22)', 0);
    if (o.rot) { g.translate(0, -130); g.rotate(o.rot); g.translate(0, 130); }
    if (o.squash) g.scale(1 + o.squash, 1 - o.squash);
    const hip = sit ? -78 : -110;
    // 다리
    const spread = (L.spread || 0) * 45;
    for (const sd of [-1, 1]) {
      const hx = sd * 18 * w, sw = Math.sin(t * 30 + sd) * fl * 26 + Math.sin(o.run || 0) * sd * 22;
      let kx = sd * (22 + spread) + sw * .5, ky = sit ? hip + 8 : hip / 2;
      let fx = sd * (24 + spread * 1.2) + sw, fy = -6 - Math.max(0, Math.sin(o.run || 0) * sd) * 28;
      line([hx, hip, kx, ky, fx, fy], INK, 30 * w); line([hx, hip, kx, ky, fx, fy], bot, 24 * w);
      oval(fx + sd * 7, fy + 1, 19, 10, L.shoe || '#2e2e36');
    }
    // 상체 (bow: 골반 기준으로 숙임)
    g.save();
    g.translate(0, hip);
    g.rotate(bow * 1.35 * (o.dir || 1));
    const breathe = Math.sin(t * 3) * 1.5;
    const arm = (sd, lift) => {
      const sx = sd * 40 * w, sy = -92;
      const a = lift + Math.sin(t * 34 + sd * 2) * fl * 1.3;
      const ex = sx + sd * Math.sin(a) * 46, ey = sy + Math.cos(a) * 46;
      const a2 = a * (o.fold ? -1.6 : 1.25);
      const hx = ex + sd * Math.sin(a2) * 42, hy = ey + Math.cos(a2) * 42;
      line([sx, sy, ex, ey, hx, hy], INK, 24); line([sx, sy, ex, ey, hx, hy], L.sleeve || top, 18);
      oval(hx, hy, 12, 12, skin);
      if (o.hold && sd === 1) emoji(o.hold, hx + 4, hy - 8, 30);
      if (o.thumbs && sd === 1) emoji('👍', hx + 6, hy - 12, 30);
    };
    if (!o.fold) { arm(-1, armL); arm(1, armR); }
    poly([-44 * w, -104 + breathe, 44 * w, -104 + breathe, 36 * w * (L.belly ? 1.45 : 1), -30, 34 * w, 8, -34 * w, 8, -36 * w * (L.belly ? 1.45 : 1), -30], top);
    const a = L.acc || [];
    if (a.includes('tie')) { poly([-12, -102, 0, -88, 12, -102], '#fff', 2); poly([-5, -90, 5, -90, 9, -40, 0, -28, -9, -40], '#c2302b', 2); }
    if (a.includes('apron')) { box(-27, -68, 54, 72, L.apron || '#2f9e6b', 8, 2.5); line([-20, -68, -30, -100], INK, 4); line([20, -68, 30, -100], INK, 4); }
    if (a.includes('uniform')) { poly([-18, -103, 0, -72, 18, -103], '#fff', 2); line([0, -72, 0, 6], '#c9c9d6', 3); box(16, -74, 20, 8, '#ffd23f', 2, 1.5); }
    if (a.includes('bib')) { box(-24, -76, 48, 42, '#fff', 4, 2); text(String(L.num || 1), 0, -54, 24); }
    if (a.includes('necklace')) { g.beginPath(); g.arc(0, -105, 22, .25, Math.PI - .25); g.lineWidth = 5; g.strokeStyle = '#ffce2e'; g.stroke(); }
    if (a.includes('pregnant')) oval(0, -34, 36, 32, top);
    if (o.fold) { arm(-1, .7); arm(1, .7); }
    // 머리
    g.save();
    g.translate(0, -148 + breathe);
    g.rotate((o.headRot || 0) - bow * .35 * (o.dir || 1));
    head(L, face, t);
    if (o.splats) drawSplats(o.splats, 'head');
    g.restore();
    if (o.splats) drawSplats(o.splats, 'body');
    g.restore();
    g.restore();
  }

  function dog(x, y, s, face, t, wag = 0) {
    g.save(); g.translate(x, y); g.scale(s, s);
    oval(0, 2, 55, 9, 'rgba(0,0,0,.2)', 0);
    line([38, -38, 58 + Math.sin(t * 18) * 14 * wag, -66], INK, 16); line([38, -38, 58 + Math.sin(t * 18) * 14 * wag, -66], '#e8a85c', 11);
    for (const lx of [-28, -10, 16, 32]) { box(lx - 6, -24, 12, 26, '#e8a85c', 5); }
    oval(6, -36, 42, 24, '#e8a85c');
    oval(-30, -62, 30, 27, '#e8a85c');
    oval(-54, -68, 10, 20, '#a86a32', 3, .4); oval(-8, -70, 10, 20, '#a86a32', 3, -.4);
    oval(-34, -52, 15, 11, '#fbe3c2', 2); oval(-36, -57, 5, 4, INK, 0);
    if (face === 'side') { line([-46, -70, -36, -70]); line([-24, -70, -14, -70]); oval(-38, -68, 2.5, 2.5, INK, 0); oval(-16, -68, 2.5, 2.5, INK, 0); line([-40, -46, -28, -46], INK, 2); }
    else if (face === 'sad') { oval(-42, -68, 3.5, 4, INK, 0); oval(-20, -68, 3.5, 4, INK, 0); line([-49, -78, -38, -74]); line([-13, -78, -24, -74]); oval(-44, -58, 3, 6, '#6cc6ff', 1); }
    else { oval(-42, -68, 4, 4.5, INK, 0); oval(-20, -68, 4, 4.5, INK, 0); oval(-32, -43, 6, 8, '#ff7d8a', 2); }
    g.restore();
  }

  function car(x, y, s, color, label) {
    g.save(); g.translate(x, y); g.scale(s, s);
    oval(0, 0, 120, 14, 'rgba(0,0,0,.25)', 0);
    box(-112, -34, 34, 36, '#222', 6); box(78, -34, 34, 36, '#222', 6);
    poly([-82, -80, -58, -136, 58, -136, 82, -80], color);
    poly([-66, -84, -50, -124, 50, -124, 66, -84], '#bfe3f5');
    box(-118, -84, 236, 64, color, 20);
    oval(-86, -56, 20, 13, '#fff3b0'); oval(86, -56, 20, 13, '#fff3b0');
    box(-40, -48, 80, 24, '#fff', 4, 2); text(label || '12가 3456', 0, -35, 13);
    g.restore();
  }

  function bus(x, y, s, color = '#2e9e5b', label = '143') {
    g.save(); g.translate(x, y); g.scale(s, s);
    box(-110, -30, 36, 40, '#222', 8); box(74, -30, 36, 40, '#222', 8);
    box(-125, -220, 250, 200, color, 22);
    box(-108, -188, 216, 90, '#bfe3f5', 8); line([0, -188, 0, -98]);
    box(-50, -216, 100, 24, '#111', 5); text(label, 0, -203, 18, '#ffd23f');
    oval(-90, -55, 14, 14, '#fff3b0'); oval(90, -55, 14, 14, '#fff3b0');
    g.restore();
  }

  // ───────── 배경 ─────────
  const sky = (a, b, h = 540) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(-40, -40, 1040, h + 40); };
  const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const floor = (y, c, stripe) => { rect(-40, y, 1040, 620 - y, c); line([-40, y, 1000, y]); if (stripe) for (let i = -6; i <= 6; i++) line([480 + i * 75, y, 480 + i * 220, 580], stripe, 2); };
  function buildings(base, night) {
    const c = night ? ['#1e2147', '#272a57', '#171a3a'] : ['#c9b8a8', '#a9bccb', '#d8c7a5'];
    for (let i = 0; i < 9; i++) {
      const x = i * 115 - 30, h = 130 + (i * 53) % 110;
      box(x, base - h, 108, h, c[i % 3], 0, 2);
      for (let r = 0; r < Math.floor(h / 36); r++) for (let k = 0; k < 3; k++)
        rect(x + 14 + k * 31, base - h + 14 + r * 34, 18, 18, night ? ((i + r * 2 + k) % 3 ? '#ffd966' : '#3b3f6b') : '#eef7ff');
    }
  }
  const windows = (y, h, n, t, speed = 120) => {
    for (let i = 0; i < n; i++) {
      const x = 40 + i * (900 / n);
      g.save(); g.beginPath(); g.rect(x, y, 900 / n - 40, h); g.clip();
      rect(x, y, 300, h, '#a8d8f0');
      for (let k = 0; k < 8; k++) { const bx = ((k * 150 - t * speed) % 1200 + 1200) % 1200; rect(bx, y + h - 40 - (k % 3) * 20, 70, 80, '#8fb39a'); }
      g.restore(); box(x, y, 900 / n - 40, h, null, 14, 4);
    }
  };

  const BG = {
    restaurant() {
      sky('#f4d9a6', '#e9bd83'); for (let i = 0; i < 4; i++) box(90 + i * 215, 70, 140, 90, '#7a4a2b', 6);
      ['김치찌개 9,000', '된장찌개 9,000', '제육볶음 11,000', '계란말이 7,000'].forEach((s, i) => text(s, 160 + i * 215, 115, 15, '#fff3d6'));
      floor(360, '#9c6a43', '#86572f');
    },
    busstop(t) {
      sky('#9fd4f5', '#e3f3fb'); buildings(330); floor(380, '#b9b9bd', '#a3a3a8'); rect(-40, 340, 1040, 40, '#d6d6da');
      box(60, 100, 14, 290, '#566', 0); box(20, 70, 96, 60, '#2367c9', 10); text('🚏 정류장', 68, 100, 15, '#fff');
      box(690, 130, 250, 24, '#566', 8); line([710, 154, 710, 380], '#566', 10); line([920, 154, 920, 380], '#566', 10); box(720, 170, 190, 120, 'rgba(180,220,255,.5)', 6);
    },
    park(t) {
      sky('#a9dcff', '#eafaf0'); for (let i = 0; i < 9; i++) { rect(i * 120 + 30, 230, 18, 110, '#7b5433'); oval(i * 120 + 39, 210 - (i % 3) * 22, 58, 68, ['#4e9e52', '#62b35c', '#3f8c49'][i % 3]); }
      floor(330, '#7cbf5e'); poly([330, 330, 630, 330, 920, 580, 40, 580], '#d9c49a');
    },
    playground(t) {
      sky('#0d1033', '#2c2f66'); oval(820, 90, 36, 36, '#fff4c2', 0); for (let i = 0; i < 50; i++) rect((i * 197) % 960, (i * 83) % 220, 2, 2, '#fff');
      floor(380, '#8a6f4d');
      line([90, 380, 150, 140, 210, 380], '#d95757', 10); line([270, 380, 330, 140, 390, 380], '#d95757', 10); line([150, 140, 330, 140], '#d95757', 10);
      for (const x of [200, 280]) { line([x, 140, x + Math.sin(t * 2 + x) * 24, 300], '#aaa', 4); box(x - 22 + Math.sin(t * 2 + x) * 24, 298, 44, 10, '#333', 3); }
      poly([680, 380, 700, 210, 750, 210, 880, 380, 840, 380, 735, 245, 720, 380], '#f2b134');
      line([560, 380, 560, 90], '#666', 8); oval(560, 90, 16, 12, '#ffeaa0'); oval(560, 250, 130, 190, 'rgba(255,230,150,.10)', 0);
    },
    cinema(t) {
      sky('#0b0b14', '#171426'); box(150, 40, 660, 230, '#cfd8e8', 8);
      oval(360 + Math.sin(t) * 60, 160, 50, 70, '#8190ad', 0); oval(600 - Math.sin(t * .7) * 50, 170, 40, 60, '#9aa9c4', 0); text('🎬 영화 상영 중', 480, 70, 18, '#445');
      floor(370, '#22111a'); for (let i = 0; i < 9; i++) box(i * 110 - 20, 330, 100, 90, '#8e2430', 22);
    },
    bus(t) {
      sky('#cdd6dd', '#b7c2cb'); windows(80, 160, 3, t); line([0, 55, 960, 55], '#e0a62a', 8);
      for (let i = 0; i < 12; i++) line([50 + i * 80, 55, 50 + i * 80 + Math.sin(t * 3 + i) * 5, 85], '#666', 4);
      floor(390, '#6c6f78', '#5d606a'); for (const x of [30, 800]) box(x, 260, 130, 180, '#35508f', 24);
    },
    plane(t) {
      sky('#e9ecf2', '#cfd4de'); for (let i = 0; i < 5; i++) { const x = 70 + i * 185; box(x, 80, 100, 140, '#8ec9f5', 48, 5); oval(x + 50 + Math.sin(t * .5 + i) * 16, 170, 34, 13, '#fff', 0); }
      box(-10, 0, 980, 48, '#dfe3ea'); floor(390, '#4c5578'); for (const x of [20, 190, 660, 830]) box(x, 250, 112, 190, '#2e4a9e', 30);
    },
    parking() {
      sky('#b8ddf5', '#eef6fb'); buildings(300); floor(300, '#6f7278');
      for (let i = 0; i <= 5; i++) line([160 + i * 160, 320, 480 + (i - 2.5) * 290, 540], '#f5f5f5', 6);
      box(850, 100, 70, 70, '#2367c9', 8); text('P', 885, 137, 46, '#fff'); line([885, 170, 885, 310], '#667', 8);
    },
    store() {
      sky('#f3f7ee', '#e2ebdd'); box(150, 20, 660, 46, '#2f9e6b', 8); text('24시 사이다마트', 480, 44, 24, '#fff');
      for (const x of [20, 690]) { box(x, 90, 250, 270, '#dfe5ea', 8); for (let r = 0; r < 4; r++) { line([x, 155 + r * 60, x + 250, 155 + r * 60]); for (let k = 0; k < 7; k++) box(x + 10 + k * 34, 118 + r * 60, 24, 36, ['#e4574f', '#f2b134', '#4a90d9', '#6ab04c'][(k + r) % 4], 4, 2); } }
      floor(390, '#d9d4c7', '#c6c0b1');
    },
    subway(t) {
      sky('#dfe4e8', '#c4ccd3'); windows(90, 150, 4, t, 420); line([0, 50, 960, 50], '#aaa', 8);
      for (let i = 0; i < 14; i++) { line([40 + i * 68, 50, 40 + i * 68 + Math.sin(t * 4) * 6, 78], '#777', 4); oval(40 + i * 68 + Math.sin(t * 4) * 6, 88, 10, 10, null); }
      box(-10, 275, 980, 75, '#3e8f7a', 20); box(-10, 340, 980, 40, '#356e60', 6); floor(390, '#8d9299', '#7d828a');
    },
    alley() {
      sky('#f0b37a', '#f7dcb0'); for (const [x, c] of [[-20, '#a8674b'], [720, '#8f7a68']]) { box(x, 30, 260, 360, c); for (let r = 0; r < 11; r++) for (let k = 0; k < 4; k++) box(x + k * 66 + (r % 2) * 30, 34 + r * 32, 60, 28, null, 2, 1.5); }
      box(240, 180, 480, 200, '#c9b8a2'); text('골 목 길 · 금 연', 480, 215, 22, '#a33'); floor(380, '#8a8580', '#7a756f');
    },
    bedroom(t) {
      sky('#232036', '#3a3355'); box(80, 60, 200, 150, '#10142e', 8); oval(240, 95, 18, 18, '#fff4c2', 0);
      for (let i = 0; i < 3; i++) { const x = 330 + i * 150; box(x, 190, 120, 80, '#111', 8); rect(x + 6, 196, 108, 68, '#3fd0ff'); for (let r = 0; r < 4; r++) rect(x + 14, 204 + r * 14, 30 + ((r * 37 + i * 23 + Math.floor(t * 3) * 11) % 60), 6, '#123'); }
      box(300, 270, 480, 20, '#6b4a34'); text('🍜 🥤 🍕', 820, 370, 30); floor(390, '#4d3d46');
    },
    shopfront() {
      sky('#aedcf7', '#eef8ff'); box(230, 60, 500, 300, '#f1d7b0', 8); poly([210, 110, 750, 110, 720, 60, 240, 60], '#d4483c');
      text('할머니 손만두', 480, 88, 26, '#fff'); box(270, 160, 180, 130, '#bfe3f5', 6); box(530, 160, 140, 200, '#7a4a2b', 6); text('영업 중', 600, 200, 18, '#ffe'); floor(360, '#a9a9ad', '#98989d');
    },
    office(t) {
      sky('#eef1f5', '#d9dee6'); for (let i = 0; i < 4; i++) { box(40 + i * 235, 50, 180, 150, '#a8d8f0', 6); line([130 + i * 235, 50, 130 + i * 235, 200]); }
      box(430, 210, 100, 100, '#fff', 50); line([480, 260, 480, 225], INK, 5); line([480, 260, 480, 290], INK, 4);
      floor(380, '#8d8fa0', '#7f8192'); for (const x of [30, 760]) { box(x, 320, 170, 20, '#8a6242'); box(x + 40, 260, 90, 60, '#222', 6); }
    },
    nightstreet(t) {
      sky('#120d2e', '#3b2466'); buildings(360, true);
      [['노래방', 70, '#ff4f9a'], ['호프', 320, '#35e0ff'], ['PC방', 590, '#8cff5a'], ['치킨', 820, '#ffb02e']].forEach(([s, x, c], i) => { box(x, 170 + i % 2 * 40, 90, 40, '#111', 8); text(s, x + 45, 190 + i % 2 * 40, 20, (Math.floor(t * 2) + i) % 5 ? c : '#666'); });
      floor(380, '#3d3a52', '#4a4762');
    },
    road(t) {
      sky('#8fc8f0', '#dcefff'); buildings(300); floor(300, '#5d6066');
      for (let i = 0; i < 6; i++) { const k = ((t * .5 + i / 6) % 1); const y = 300 + k * k * 260; rect(475 - k * 8, y, 10 + k * 16, 16 + k * 40, '#ffd23f'); }
      line([720, 300, 720, 90], '#555', 10); box(680, 60, 80, 36, '#222', 8); ['#e33', '#540', '#052'].forEach((c, i) => oval(696 + i * 24, 78, 10, 10, c, 2));
    },
    village() {
      sky('#b5e0ff', '#fff4d8'); for (let i = 0; i < 5; i++) { const x = i * 200 - 10; box(x, 200, 170, 160, ['#f6c6a0', '#cfe0b0', '#f2dd9a'][i % 3]); poly([x - 14, 200, x + 85, 130, x + 184, 200], '#b5533c'); box(x + 66, 280, 42, 80, '#7a4a2b'); }
      floor(360, '#b3aca0', '#a29b8f');
    },
    crosswalk(t, o) {
      sky('#9fd4f5', '#eaf6ff'); buildings(320); floor(320, '#5d6066'); for (let i = 0; i < 9; i++) poly([i * 120 + 20, 340, i * 120 + 80, 340, i * 160 - 120, 560, i * 160 - 220, 560], '#eee', 0);
      const green = o && o.green; line([880, 320, 880, 90], '#555', 10); box(850, 50, 60, 96, '#222', 8); oval(880, 75, 18, 18, green ? '#522' : '#ff4040'); oval(880, 122, 18, 18, green ? '#3dff7a' : '#153');
    },
    classroom() {
      sky('#f6efd9', '#eee2c2'); box(230, 60, 500, 190, '#2f5d46', 6, 8); text('쉬는 시간  ·  우리 반은 서로 존중', 480, 110, 22, '#eef');
      for (const x of [30, 780]) { box(x, 60, 150, 190, '#a8d8f0', 6); line([x + 75, 60, x + 75, 250]); }
      floor(360, '#c89a63', '#b4864f'); for (const x of [20, 170, 690, 840]) { box(x, 340, 110, 16, '#d9a86c'); line([x + 12, 356, x + 12, 420], '#667', 6); line([x + 98, 356, x + 98, 420], '#667', 6); }
    },
    marathon(t) {
      sky('#8fd0ff', '#e8f6ff'); buildings(250); floor(250, '#63666d');
      poly([380, 250, 580, 250, 900, 560, 60, 560], '#73767d', 0); line([380, 250, 60, 560], '#ffd23f', 6); line([580, 250, 900, 560], '#ffd23f', 6);
      box(280, 110, 400, 44, '#e4574f', 6); text('🏃 제1회 도심 통제 마라톤 🏃', 480, 133, 22, '#fff'); line([290, 154, 290, 250], '#888', 8); line([670, 154, 670, 250], '#888', 8);
      bus(150, 300, .45); car(820, 300, .5, '#e4574f'); car(930, 335, .55, '#4a90d9');
    }
  };

  // ───────── 1인칭 무기 ─────────
  function weapon(id, x, y, k, empty) { // k: 0(대기)~1(타격 순간), empty: 던진 뒤 빈손
    const skin = '#f2bd92';
    g.save(); g.translate(x, y);
    const sleeve = () => { line([60, 190, 18, 55], INK, 70); line([60, 190, 18, 55], '#33415c', 62); };
    const fist = () => { oval(8, 28, 34, 36, skin, 4); for (let i = 0; i < 3; i++) line([-18, 14 + i * 14, 6, 12 + i * 14]); };
    if (id === 'foot') {
      // 앞차기(1인칭): 엉덩이에서 뻗은 다리 끝에 운동화의 윗면과 뒤꿈치가 보인다. 발끝은 상대 쪽
      const r = -.3 - (1 - k) * .18, ax = -Math.sin(r) * 40, ay = Math.cos(r) * 40;   // 발목 위치
      const hx = 800 - x, hy = 660 - y, kx = (hx + ax) * .5 + 40 - k * 18, ky = (hy + ay) * .5 - 30 + k * 24;
      const limb = (x1, y1, x2, y2, wa, wb) => {
        const d = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / d, ny = (x2 - x1) / d;
        poly([x1 + nx * wa, y1 + ny * wa, x2 + nx * wb, y2 + ny * wb, x2 - nx * wb, y2 - ny * wb, x1 - nx * wa, y1 - ny * wa], '#34507a', 5);
      };
      const shape = (pts, fill, lw) => {
        g.beginPath(); g.moveTo(pts[0], pts[1]);
        for (let i = 2; i < pts.length; i += 6) g.bezierCurveTo(...pts.slice(i, i + 6));
        g.closePath(); g.fillStyle = fill; g.fill(); if (lw) { g.strokeStyle = INK; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke(); }
      };
      g.save(); g.rotate(r);
      // 흰 밑창 테두리 → 빨간 갑피 → 앞코 → 끈
      shape([0, 70,  44, 70, 50, 30, 46, 0,  42, -40, 40, -106, 0, -108,  -40, -106, -42, -40, -46, 0,  -50, 30, -44, 70, 0, 70], '#f4f1e6', 5);
      shape([0, 58,  36, 58, 40, 28, 37, 0,  34, -38, 32, -96, 0, -98,  -32, -96, -34, -38, -37, 0,  -40, 28, -36, 58, 0, 58], '#d8453c', 3);
      shape([-27, -68,  -24, -102, 24, -102, 27, -68,  10, -60, -10, -60, -27, -68], '#f4f1e6', 3);
      shape([-15, -58,  -8, -64, 8, -64, 15, -58,  19, -30, 20, -10, 20, 12,  6, 18, -6, 18, -20, 12,  -20, -10, -19, -30, -15, -58], '#b8322b', 3);
      for (let i = 0; i < 4; i++) { const yy = -48 + i * 15; line([-17, yy, 17, yy + 8], '#fff', 5); line([17, yy, -17, yy + 8], '#fff', 5); }
      line([-30, -8, -26, 40], '#f4f1e6', 5); line([30, -8, 26, 40], '#f4f1e6', 5);
      oval(0, 30, 29, 19, '#f2f2f2', 4);                          // 발목 구멍과 양말
      g.restore();
      // 정강이가 발목으로 들어간다 (다리가 운동화 뒤쪽 위에 놓인다)
      limb(hx, hy, kx, ky, 66, 42); oval(kx, ky, 41, 41, '#34507a', 0);
      limb(kx, ky, ax, ay, 42, 25);
      g.save(); g.translate(ax, ay); g.rotate(Math.atan2(ky - ay, kx - ax) - Math.PI / 2); box(-28, -8, 56, 17, '#2b4266', 7, 4); g.restore();   // 바짓단
    } else if (id === 'hand') {
      g.rotate(-.2 - k * .7); sleeve();
      for (let i = 0; i < 4; i++) box(-34 + i * 19, -76 + Math.abs(i - 1.5) * 9, 18, 70, skin, 9, 4);
      box(-34, -26, 76, 76, skin, 24, 4); box(-64, -6, 40, 22, skin, 11, 4);
    } else {
      const lift = id === 'hanger' ? 180 : id === 'pan' ? 140 : id === 'kimchi' ? 100 : 0;
      g.translate(0, -lift);
      g.rotate(.35 - k * 1.25);
      if (lift) { line([60, 190 + lift, 18, 55], INK, 70); line([60, 190 + lift, 18, 55], '#33415c', 62); } else sleeve();
      if (id === 'swatter') {
        line([8, 55, -14, -130], INK, 12); line([8, 55, -14, -130], '#2f9e57', 7);
        g.save(); g.translate(-20, -180); g.rotate(-.12); box(-42, -55, 84, 105, '#35b56a', 16, 4);
        for (let i = -2; i <= 2; i++) { line([i * 15, -46, i * 15, 42], '#1d6b3d', 3); line([-34, i * 18 - 3, 34, i * 18 - 3], '#1d6b3d', 3); }
        g.restore();
      } else if (id === 'pan') {
        // 후라이팬: 납작한 진회색 원판 + 짧은 목 + 끝에 구멍 뚫린 빨간 손잡이
        g.save(); g.translate(8, 28); g.rotate(-.35); g.translate(-8, -28);
        box(-6, -92, 28, 40, '#363641', 3, 0);                          // 목
        g.beginPath(); g.moveTo(-12, -62); g.quadraticCurveTo(-12, -70, -4, -70); g.lineTo(20, -70); g.quadraticCurveTo(28, -70, 28, -62);
        g.lineTo(28, 82); g.arc(8, 82, 20, 0, Math.PI); g.closePath(); g.fillStyle = '#f04c38'; g.fill();
        box(-6, -60, 8, 50, '#fa7360', 4, 0);                           // 손잡이 광택
        oval(8, 81, 11, 11, '#fff', 0);                                 // 걸이 구멍
        oval(8, -180, 96, 96, '#53525e', 0);                            // 테두리
        oval(8, -180, 87, 87, '#363641', 0);
        oval(8, -180, 71, 71, '#55535f', 0);                            // 바닥
        g.restore();
      } else if (id === 'hanger') {
        // 옷걸이: 삼각형이 모이는 목을 쥔다. 몸체는 위로 펼쳐지고 후크는 손 아래로 나온다
        g.save(); g.translate(8, 28); g.rotate(-.35 + .1); g.translate(-8, -28);
        const wire = () => {
          g.beginPath();
          g.moveTo(8, -6); g.quadraticCurveTo(-60, -66, -124, -112); g.quadraticCurveTo(-146, -140, -112, -142);
          g.lineTo(128, -142); g.quadraticCurveTo(162, -140, 140, -112); g.quadraticCurveTo(76, -66, 8, -6);
          g.lineTo(8, 66); g.bezierCurveTo(8, 78, 40, 80, 40, 106); g.bezierCurveTo(40, 140, -18, 142, -20, 108);
        };
        g.lineCap = 'round'; g.lineJoin = 'round';
        wire(); g.strokeStyle = INK; g.lineWidth = 17; g.stroke(); wire(); g.strokeStyle = '#3f8fe8'; g.lineWidth = 10; g.stroke();
        box(-3, -18, 22, 22, '#e9edf2', 7, 4);
        g.restore();
      } else if (id === 'belt') {
        const path = () => { g.beginPath(); g.moveTo(0, -10); g.bezierCurveTo(30 - k * 60, -170, -90 - k * 90, -250, -170 - k * 50, -120 - k * 90); };
        g.lineCap = 'butt'; path(); g.strokeStyle = INK; g.lineWidth = 32; g.stroke(); path(); g.strokeStyle = '#3a2618'; g.lineWidth = 24; g.stroke();
        g.setLineDash([3, 14]); path(); g.strokeStyle = '#c9a578'; g.lineWidth = 4; g.stroke(); g.setLineDash([]);
        g.save(); g.translate(-170 - k * 50, -120 - k * 90); box(-24, -22, 48, 44, '#e7c14a', 8, 4); box(-11, -10, 22, 20, '#3a2618', 3, 3); g.restore();
      } else if (id === 'kimchi') {
        // 포기김치: 옅은 주황 밑동을 쥐고, 흰 잎맥이 뻗어 나가 끝은 붉게 주름진 배춧잎
        g.save(); g.translate(10, 52); g.rotate(-Math.PI / 2 - .8);   // +x = 밑동에서 잎 끝 방향
        const path = d => new Path2D(d);
        const fill = (d, color, edge) => { const p = path(d); g.fillStyle = color; g.fill(p); if (edge) { g.lineJoin = 'round'; g.lineWidth = edge; g.strokeStyle = '#7a2f1c'; g.stroke(p); } };
        const curve = (d, color, w) => { g.lineCap = 'round'; g.lineWidth = w; g.strokeStyle = color; g.stroke(path(d)); };
        // 전체 윤곽: 납작한 밑동에서 벌어져 물결치는 잎 끝
        fill('M0,-22 C50,-34 90,-56 140,-66 Q160,-92 178,-72 Q204,-96 214,-66 Q246,-70 238,-40 Q272,-30 250,-6 Q278,14 248,30 Q262,60 228,58 Q224,86 194,70 Q174,92 154,70 C100,64 48,40 0,28 Z', '#c25833', 5);
        // 아래쪽 주황 잎, 밝은 속살
        fill('M0,28 C48,40 100,64 154,70 Q172,88 190,70 C150,50 70,36 0,16 Z', '#e8862c');
        fill('M2,-19 C50,-30 96,-46 150,-48 L172,-20 L156,4 L178,34 L148,56 C96,52 46,34 2,24 Z', '#eeb478');
        // 끝쪽에 겹겹이 접힌 진한 잎
        fill('M136,-62 Q160,-88 178,-68 Q204,-92 214,-62 Q242,-66 234,-40 Q214,-44 206,-30 Q192,-52 178,-36 Q160,-54 136,-62 Z', '#a9432c');
        fill('M150,-30 Q172,-40 184,-22 Q214,-38 222,-14 Q252,-18 248,-4 Q272,16 244,28 Q224,14 212,30 Q200,6 180,14 Q176,-8 150,-30 Z', '#ac452d');
        fill('M160,24 Q184,14 194,34 Q222,20 230,40 Q256,40 244,30 Q258,56 228,56 Q222,82 196,66 Q178,86 158,68 Q184,52 160,24 Z', '#a23d29');
        fill('M128,-44 Q164,-50 172,-22 Q200,-20 186,6 Q206,26 176,36 Q180,60 148,54 Q160,34 140,26 Q166,8 142,-6 Q160,-30 128,-44 Z', '#cd6838');
        // 흰 잎맥
        [['M6,-13 Q70,-30 156,-48', 6], ['M4,-5 Q80,-14 176,-22', 7], ['M4,3 Q84,0 162,4', 7], ['M4,11 Q80,16 174,32', 7], ['M6,18 Q64,34 140,52', 6]]
          .forEach(([d, w]) => { curve(d, '#c96a34', w + 4); curve(d, '#f8d7a6', w); });
        curve('M80,-22 Q116,-42 138,-52', '#f8d7a6', 4); curve('M92,8 Q130,20 148,14', '#f8d7a6', 4); curve('M70,24 Q96,42 126,44', '#f8d7a6', 4);
        curve('M178,-58 Q196,-48 206,-52 M200,-8 Q220,0 236,-2 M188,44 Q204,44 216,52', '#d9784a', 5);
        // 쪽파와 홍고추
        for (const d of ['M112,-38 Q130,-52 142,-34', 'M182,-30 Q204,-30 206,-10', 'M138,34 Q152,50 170,44']) { curve(d, '#2f7d46', 10); curve(d, '#6cc77a', 5); }
        for (const d of ['M84,14 Q98,2 108,16', 'M160,-4 Q178,4 174,18']) curve(d, '#c92f22', 6);
        g.restore();
      } else if (id === 'leek') {
        line([8, 55, -18, -110], INK, 34); line([8, 55, -18, -110], '#f1efd8', 27);
        for (const [tx, ty] of [[-80, -240], [-20, -265], [30, -225]]) { line([-18, -105, tx, ty], INK, 22); line([-18, -105, tx, ty], '#3f8a3a', 16); }
      } else if (id === 'yeontan' || id === 'saeujeot') {
        if (!empty) { g.save(); g.translate(2, -30); item(id); g.restore(); }
      } else if (id === 'broom') {
        line([8, 70, -6, -130], INK, 18); line([8, 70, -6, -130], '#d9a55c', 12);
        poly([-28, -128, 18, -134, 60, -240, -72, -226], '#e7c45a', 4);
        for (let i = 0; i < 9; i++) line([-18 + i * 4.5, -130, -62 + i * 14.5, -226], '#a8862a', 2);
        box(-30, -146, 52, 18, '#c2302b', 5);
      } else if (id === 'rod') {
        line([8, 45, -40, -215], INK, 15); line([8, 45, -40, -215], '#c98d4b', 9);
        for (let i = 0; i < 4; i++) oval(-4 - i * 9, -20 - i * 49, 7, 4, '#a96f33', 2, .2);
      } else if (id === 'bat') {
        poly([-2, 62, 20, 58, 6, -60, 0, -200, -28, -232, -58, -220, -62, -186, -20, -56], '#c88a4e', 4);
        box(-4, 20, 24, 44, '#2b2b30', 6); oval(10, 68, 17, 9, '#c88a4e');
      } else if (id === 'whip') {
        line([8, 45, -2, -30], INK, 24); line([8, 45, -2, -30], '#4a2a18', 17);
        g.beginPath(); g.moveTo(-2, -30);
        g.bezierCurveTo(-30 - k * 60, -200 - k * 80, 120 - k * 220, -260, 90 - k * 260, -120 - k * 140);
        g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 11; g.stroke(); g.strokeStyle = '#7a4526'; g.lineWidth = 6; g.stroke();
      } else if (id === 'hammer') {
        line([8, 66, -12, -170], INK, 28); line([8, 66, -12, -170], '#b9783f', 20);
        g.rotate(-.06); box(-108, -250, 180, 96, '#8d929c', 14, 5); box(-108, -250, 34, 96, '#656a74', 10, 5); box(38, -250, 34, 96, '#656a74', 10, 5); text('참교육', -18, -202, 26, '#fff', INK);
      }
      fist();
    }
    g.restore();
  }

  return { use, box, oval, line, poly, text, emoji, say, person, dog, car, bus, weapon, item, fly, BG, rect };
})();
