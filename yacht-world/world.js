/* =========================================================
   요트로 세계여행 · 3D — world.js
   Three.js (r149, local vendor bundle) procedural world:
   sky dome, Gerstner-style ocean shader, Jeju ports, 1st-person yacht,
   wake/spray particles, marine creatures, underwater reef garden.
   ========================================================= */
(function () {
  'use strict';
  const T = THREE;
  if (T.ColorManagement) T.ColorManagement.legacyMode = false;

  const DEG = Math.PI / 180;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  /* ---------------------------------------------------------------- shared world data */
  const PORTS = [
    { id: 'jeju', name: '제주항', x: -40, z: 60, R: 118, H: 12, dockR: 168 },
    { id: 'seongsan', name: '성산포', x: 792, z: 168, R: 104, H: 7, dockR: 165 },
    { id: 'chuja', name: '추자도', x: 387, z: -833, R: 98, H: 8, dockR: 165 },
  ];
  const REEFS = [
    // near Jeju harbor
    { x: 175, z: 105, r: 4.2 }, { x: 185, z: -20, r: 3.6 }, { x: 60, z: -85, r: 4.0 }, { x: -190, z: 120, r: 4.5 },
    // near Seongsanpo
    { x: 665, z: 235, r: 4.2 }, { x: 640, z: 120, r: 3.4 }, { x: 925, z: 215, r: 4.4 }, { x: 880, z: 60, r: 3.8 },
    // near Chujado
    { x: 445, z: -750, r: 4.0 }, { x: 500, z: -810, r: 3.4 }, { x: 300, z: -790, r: 4.4 }, { x: 420, z: -915, r: 4.0 },
  ];
  const WAVES = [
    [0.96, 0.28, 0.055, 62],
    [0.70, 0.71, 0.060, 38],
    [0.99, -0.14, 0.060, 27],
    [0.42, 0.91, 0.055, 19],
    [0.86, -0.50, 0.050, 13],
    [-0.20, 0.98, 0.045, 9.5],
    [0.55, 0.83, 0.040, 7.0],
    [0.99, 0.10, 0.035, 5.2],
  ].map(([x, z, s, l]) => {
    const n = Math.hypot(x, z);
    const k = 2 * Math.PI / l;
    return { x: x / n, z: z / n, s, l, k, om: Math.sqrt(9.8 * k) * 0.55 };
  });

  /* ---------------------------------------------------------------- palettes */
  const PAL = {
    sunset: {
      skyTop: '#223d79', skyMid: '#8a5f92', skyHorizon: '#ffbf86', skyWarm: '#ff8942', skyBottom: '#e39c6e',
      cloudLit: '#ffc79e', cloudDark: '#5a5388', cloudAmt: 0.62,
      sunColor: '#ffe0a2', sunGlow: 1.0, sunSize: 0.03, sunAz: 116, sunEl: 8.5,
      moonColor: '#dfe9ff', moonAmt: 0.0, moonAz: 142, moonEl: 28,
      stars: 0.0, fogColor: '#e2a07a',
      oceanDeep: '#063a4d', oceanShallow: '#33c0ae', oceanFoam: '#fff0de', oceanGlow: '#6fffe4',
      hemiSky: '#ffd2ac', hemiGround: '#184a5d', hemiInt: 0.88, dirColor: '#ffb178', dirInt: 1.28,
      horizonWarm: 0.95, night: 0.0, winGlow: 0.32, beam: 0.06, exposure: 1.06,
    },
    night: {
      skyTop: '#030817', skyMid: '#08152e', skyHorizon: '#123055', skyWarm: '#1c3f68', skyBottom: '#0a1a2c',
      cloudLit: '#3b4c72', cloudDark: '#101a30', cloudAmt: 0.42,
      sunColor: '#ffb178', sunGlow: 0.0, sunSize: 0.03, sunAz: 127, sunEl: -8,
      moonColor: '#e6f0ff', moonAmt: 1.0, moonAz: 106, moonEl: 24,
      stars: 1.0, fogColor: '#0b1d35',
      oceanDeep: '#03131f', oceanShallow: '#0d586b', oceanFoam: '#a9dceb', oceanGlow: '#5bffe6',
      hemiSky: '#2a4776', hemiGround: '#05131d', hemiInt: 0.6, dirColor: '#9cbcf8', dirInt: 0.62,
      horizonWarm: 0.22, night: 1.0, winGlow: 1.0, beam: 0.6, exposure: 1.12,
    },
    day: {
      skyTop: '#1658b0', skyMid: '#4691d9', skyHorizon: '#c2e8ff', skyWarm: '#ffe7c2', skyBottom: '#b0dcf0',
      cloudLit: '#ffffff', cloudDark: '#9db4cb', cloudAmt: 0.52,
      sunColor: '#fff6dc', sunGlow: 1.0, sunSize: 0.026, sunAz: 140, sunEl: 52,
      moonColor: '#dfe9ff', moonAmt: 0.0, moonAz: 143, moonEl: 30,
      stars: 0.0, fogColor: '#a9daee',
      oceanDeep: '#06527b', oceanShallow: '#2bd0bc', oceanFoam: '#ffffff', oceanGlow: '#6fffe4',
      hemiSky: '#e0f3ff', hemiGround: '#1a667c', hemiInt: 0.92, dirColor: '#fff3dd', dirInt: 1.4,
      horizonWarm: 0.3, night: 0.0, winGlow: 0.04, beam: 0.0, exposure: 0.98,
    },
  };
  const COLOR_KEYS = ['skyTop', 'skyMid', 'skyHorizon', 'skyWarm', 'skyBottom', 'cloudLit', 'cloudDark', 'sunColor', 'moonColor', 'fogColor', 'oceanDeep', 'oceanShallow', 'oceanFoam', 'oceanGlow', 'hemiSky', 'hemiGround', 'dirColor'];
  const NUM_KEYS = ['cloudAmt', 'sunGlow', 'sunSize', 'sunAz', 'sunEl', 'moonAmt', 'moonAz', 'moonEl', 'stars', 'hemiInt', 'dirInt', 'horizonWarm', 'night', 'winGlow', 'beam', 'exposure'];

  function buildPal(name) {
    const src = PAL[name];
    const o = {};
    for (const k of COLOR_KEYS) o[k] = new T.Color(src[k]);
    for (const k of NUM_KEYS) o[k] = src[k];
    return o;
  }
  function clonePal(p) {
    const o = {};
    for (const k of COLOR_KEYS) o[k] = p[k].clone();
    for (const k of NUM_KEYS) o[k] = p[k];
    return o;
  }
  function lerpPal(cur, tgt, k) {
    for (const key of COLOR_KEYS) cur[key].lerp(tgt[key], k);
    for (const key of NUM_KEYS) cur[key] = lerp(cur[key], tgt[key], k);
  }

  function dirFromAzEl(azDeg, elDeg) {
    const az = azDeg * DEG, el = elDeg * DEG;
    return new T.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
  }

  /* ---------------------------------------------------------------- texture helpers */
  function makeGlowTexture() {
    const s = 64; const c = document.createElement('canvas'); c.width = c.height = s;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.25, 'rgba(255,255,255,.75)');
    grd.addColorStop(0.55, 'rgba(255,255,255,.22)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, s, s);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
  }
  function makeCloudTexture() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const g = c.getContext('2d');
    let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 34; i++) {
      const x = 44 + rnd() * 168;
      const arch = Math.sin((x / 256) * Math.PI);
      const y = 86 - arch * (26 + rnd() * 20) + (rnd() - 0.5) * 14;
      const r = 13 + rnd() * 26 * (0.5 + arch * 0.5);
      const grd = g.createRadialGradient(x, y, 0, x, y, r);
      grd.addColorStop(0, 'rgba(255,255,255,.5)');
      grd.addColorStop(0.55, 'rgba(255,255,255,.22)');
      grd.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grd; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
  }
  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
  }
  function makeDeckTexture() {
    const W = 512, H = 1024; const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = '#f1ede3'; g.fillRect(0, 0, W, H);
    // teak gunwale bands
    const teakW = 30;
    [0, W - teakW].forEach(x => {
      g.fillStyle = '#b0773f'; g.fillRect(x, 0, teakW, H);
      g.strokeStyle = 'rgba(80,44,16,.35)'; g.lineWidth = 1.5;
      for (let i = 0; i < 15; i++) { const yy = i * 70 + 6; g.beginPath(); g.moveTo(x + 2, yy); g.lineTo(x + teakW - 2, yy + 5); g.stroke(); }
      g.fillStyle = 'rgba(255,235,205,.25)'; g.fillRect(x === 0 ? teakW - 4 : x, 0, 4, H);
    });
    function panel(u0, u1, v0, v1) {
      const x0 = u0 * W, x1 = u1 * W, y0 = v0 * H, y1 = v1 * H;
      g.fillStyle = '#b8bcbc'; roundRect(g, x0, y0, x1 - x0, y1 - y0, 18); g.fill();
      g.fillStyle = 'rgba(112,118,120,.55)';
      let row = 0;
      for (let y = y0 + 9; y < y1 - 6; y += 9, row++) {
        for (let x = x0 + 8; x < x1 - 6; x += 9) g.fillRect(x + ((row % 2) * 4), y, 2.2, 2.2);
      }
      g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 2; roundRect(g, x0, y0, x1 - x0, y1 - y0, 18); g.stroke();
    }
    panel(0.155, 0.345, 0.30, 0.58); panel(0.655, 0.845, 0.30, 0.58);
    panel(0.125, 0.36, 0.615, 0.88); panel(0.64, 0.875, 0.615, 0.88);
    panel(0.235, 0.405, 0.12, 0.26); panel(0.595, 0.765, 0.12, 0.26);
    g.strokeStyle = 'rgba(110,110,100,.32)'; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(W / 2, H * 0.30); g.lineTo(W / 2, H * 0.985); g.stroke();
    g.strokeStyle = 'rgba(110,110,100,.2)'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(0, H * 0.29); g.lineTo(W, H * 0.29); g.stroke();
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; t.flipY = false; return t;
  }
  function makeFlagTexture() {
    const c = document.createElement('canvas'); c.width = 96; c.height = 64; const g = c.getContext('2d');
    g.fillStyle = '#faf7f0'; g.fillRect(0, 0, 96, 64);
    g.save(); g.translate(48, 32); g.rotate(-0.55);
    g.fillStyle = '#d23b3b'; g.beginPath(); g.arc(0, 0, 15, Math.PI, 0); g.fill();
    g.fillStyle = '#25499c'; g.beginPath(); g.arc(0, 0, 15, 0, Math.PI); g.fill();
    g.restore();
    g.fillStyle = '#1d232a';
    [[14, 12], [70, 12], [14, 44], [70, 44]].forEach(([x, y]) => { for (let i = 0; i < 3; i++) g.fillRect(x + i * 4, y + (i % 2) * 2, 3, 10); });
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
  }

  /* ---------------------------------------------------------------- sky shader */
  const SKY_VS = `
    varying vec3 vWorldPos;
    void main(){
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `;
  const SKY_FS = `
    precision highp float;
    varying vec3 vWorldPos;
    uniform vec3 uCamPos, uTop, uMid, uHorizon, uWarm, uBottom, uSunDir, uSunColor, uMoonDir, uMoonColor, uCloudLit, uCloudDark;
    uniform float uTime, uStars, uSunGlow, uSunSize, uCloudAmt, uMoonAmt, uHorizonWarm;
    float hash21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
    float noise2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
      float a=hash21(i), b=hash21(i+vec2(1.,0.)), c=hash21(i+vec2(0.,1.)), d=hash21(i+vec2(1.,1.));
      return mix(mix(a,b,f.x), mix(c,d,f.x), f.y); }
    float fbm(vec2 p){ float v=0., a=.5; mat2 r=mat2(.8,.6,-.6,.8); for(int i=0;i<5;i++){ v+=a*noise2(p); p=r*p*2.03+11.7; a*=.5; } return v; }
    void main(){
      vec3 dir = normalize(vWorldPos - uCamPos);
      float h = dir.y;
      float t = clamp(h, 0.0, 1.0);
      vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.20, t));
      col = mix(col, uTop, smoothstep(0.08, 0.55, t));
      vec3 sunFlat = normalize(vec3(uSunDir.x, 0.0001, uSunDir.z));
      vec3 dirFlat = normalize(vec3(dir.x, 0.0001, dir.z));
      float az = max(dot(dirFlat, sunFlat), 0.0);
      float band = exp(-max(h, 0.0) * 7.5);
      col = mix(col, uWarm, band * (0.16 + 0.84 * pow(az, 2.2)) * uHorizonWarm);
      if (h < 0.0) col = mix(uHorizon, uBottom, clamp(-h * 3.0, 0.0, 1.0));

      float sd = max(dot(dir, normalize(uSunDir)), 0.0);
      col += uSunColor * (pow(sd, 8.0) * 0.30 + pow(sd, 64.0) * 0.55 + pow(sd, 480.0) * 1.1) * uSunGlow;
      float disc = smoothstep(cos(uSunSize), cos(uSunSize * 0.72), sd);
      col = mix(col, uSunColor * 2.4, disc * uSunGlow);

      float md = max(dot(dir, normalize(uMoonDir)), 0.0);
      col += uMoonColor * (pow(md, 26.0) * 0.10 + pow(md, 220.0) * 0.38) * uMoonAmt;
      float mdisc = smoothstep(cos(0.030), cos(0.022), md);
      col = mix(col, uMoonColor * 1.7, mdisc * uMoonAmt);

      if (uStars > 0.001 && h > 0.015) {
        vec2 sp = vec2(atan(dir.z, dir.x) * 57.3, asin(clamp(dir.y, -1.0, 1.0)) * 57.3) * 2.0;
        vec2 cell = floor(sp); vec2 f = fract(sp);
        float rnd = hash21(cell);
        vec2 off = vec2(hash21(cell + 3.1), hash21(cell + 7.7));
        float d = length(f - off);
        float star = smoothstep(0.085, 0.0, d) * step(0.80, rnd);
        float tw = 0.6 + 0.4 * sin(uTime * 2.4 + rnd * 40.0);
        col += vec3(0.86, 0.92, 1.0) * star * tw * uStars * (0.5 + rnd);
      }

      if (h > 0.004) {
        vec2 cuv = dir.xz / (dir.y + 0.17) * 1.15;
        cuv += vec2(uTime * 0.004, uTime * 0.0015);
        float n = fbm(cuv * 1.05);
        n += 0.32 * fbm(cuv * 3.2 + 5.0);
        float cov = smoothstep(0.79 - uCloudAmt * 0.20, 1.03 - uCloudAmt * 0.18, n);
        cov *= smoothstep(0.0, 0.09, h);
        vec3 ccol = mix(uCloudDark, uCloudLit, clamp(pow(sd, 2.2) * 0.8 + n * 0.35 - 0.08, 0.0, 1.0));
        ccol += uWarm * pow(az, 3.0) * 0.22 * (1.0 - smoothstep(0.08, 0.5, h));
        col = mix(col, ccol, cov * 0.86);
      }
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }
  `;

  /* ---------------------------------------------------------------- ocean shader */
  const OCEAN_VS = `
    uniform float uTime, uAmp;
    uniform vec4 uWaves[8];
    varying vec3 vWPos;
    varying float vH;
    void main(){
      vec4 wp = modelMatrix * vec4(position, 1.0);
      float h = 0.0;
      for (int i = 0; i < 5; i++) {
        vec4 w = uWaves[i];
        float k = 6.2831853 / w.w;
        float om = sqrt(9.8 * k) * 0.55;
        float ph = k * dot(w.xy, wp.xz) - om * uTime + float(i) * 1.7;
        h += (w.z / k) * sin(ph);
      }
      wp.y += h * uAmp;
      vH = h * uAmp;
      vWPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `;
  const OCEAN_FRAG = `
    precision highp float;
    uniform float uTime, uAmp, uNight, uClear, uWind;
    uniform vec3 uCamPos, uSunDir, uMoonDir, uSunColor, uMoonColor, uDeep, uShallow, uFoam, uSkyTop, uSkyHorizon, uFogColor, uGlowColor;
    uniform vec4 uWaves[8];
    uniform vec4 uIslands[3];
    uniform vec4 uWake[20];
    uniform int uWakeCount;
    varying vec3 vWPos;
    varying float vH;

    float hash21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    float noise2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
      float a=hash21(i), b=hash21(i+vec2(1.,0.)), c=hash21(i+vec2(0.,1.)), d=hash21(i+vec2(1.,1.));
      return mix(mix(a,b,f.x), mix(c,d,f.x), f.y); }
    float fbm(vec2 p){ float v=0., a=.5; mat2 r=mat2(.8,.6,-.6,.8); for(int i=0;i<4;i++){ v+=a*noise2(p); p=r*p*2.03+11.7; a*=.5; } return v; }

    void main(){
      vec2 p = vWPos.xz;
      vec2 g = vec2(0.0);
      for (int i=0;i<8;i++){
        vec4 w = uWaves[i];
        float k = 6.2831853 / w.w;
        float om = sqrt(9.8 * k) * 0.55;
        float ph = k * dot(w.xy, p) - om * uTime + float(i)*1.7;
        g += w.xy * (w.z * cos(ph));
      }
      float rx = noise2(p*0.85 + vec2(uTime*0.9, uTime*0.3)) - noise2(p*0.85 + vec2(5.2,1.3) + vec2(uTime*0.7, -uTime*0.4));
      float rz = noise2(p*0.85 + vec2(2.7,8.1) + vec2(-uTime*0.5, uTime*0.8)) - noise2(p*0.85 + vec2(9.1,4.4) + vec2(uTime*0.6, uTime*0.5));
      float fx = noise2(p*2.6 + vec2(uTime*1.35, -uTime*0.7)) - noise2(p*2.6 + vec2(3.1,7.2) + vec2(uTime*1.1, uTime*0.9));
      float fz = noise2(p*2.6 + vec2(6.3,1.9) + vec2(-uTime*0.8, uTime*1.2)) - noise2(p*2.6 + vec2(2.2,9.5) + vec2(uTime*0.9, uTime*0.8));
      vec3 N = normalize(vec3(-g.x * uAmp - rx*0.22 - fx*0.10, 1.0, -g.y * uAmp - rz*0.22 - fz*0.10));

      vec3 V = normalize(uCamPos - vWPos);
      float ndv = max(dot(N, V), 0.0);
      float fres = 0.02 + 0.98 * pow(1.0 - ndv, 5.0);

      float shore = 0.0;
      float shoreFoam = 0.0;
      for (int i=0;i<3;i++){
        vec4 isl = uIslands[i];
        float d = length(p - isl.xy) - isl.z;
        shore = max(shore, 1.0 - smoothstep(0.0, 95.0, d));
        float band = 1.0 - smoothstep(0.0, 13.0, abs(d - 2.0));
        float wave = 0.5 + 0.5*sin(d*0.42 - uTime*1.5 + isl.w);
        shoreFoam = max(shoreFoam, band * wave * 0.9);
      }

      float crest = clamp(vH / (1.25 * uAmp), -1.0, 1.0);
      float crestUp = smoothstep(0.18, 0.95, crest);
      vec3 water = mix(uDeep, uShallow, clamp(crestUp*0.62 + shore*0.82, 0.0, 1.0));
      vec3 flatSun = normalize(vec3(uSunDir.x, 0.0, uSunDir.z));
      float towardSun = pow(max(dot(normalize(vec3(V.x,0.0,V.z)), flatSun), 0.0), 3.0);
      water += uShallow * 0.26 * crestUp * towardSun;

      vec3 R = reflect(-V, N);
      R.y = abs(R.y);
      vec3 skyRefl = mix(uSkyHorizon * 0.72 + uSkyTop * 0.28, uSkyTop, pow(clamp(R.y, 0.0, 1.0), 0.55));
      vec3 col = mix(water, skyRefl, clamp(fres*0.54, 0.0, 1.0));

      vec3 sn = normalize(uSunDir);
      float sr = max(dot(R, sn), 0.0);
      float glit = noise2(p*1.5 + vec2(uTime*1.5, uTime*0.6));
      float sunPath = (pow(sr, 240.0) * 3.8 + pow(sr, 26.0) * 0.42) * (0.4 + 1.2*glit);
      col += uSunColor * sunPath * (1.0 - uNight*0.93);

      vec3 mn = normalize(uMoonDir);
      float mr = max(dot(R, mn), 0.0);
      float moonPath = (pow(mr, 160.0) * 2.8 + pow(mr, 16.0) * 0.22) * (0.35 + 1.2*glit);
      col += uMoonColor * moonPath * uNight;

      float fn = fbm(p*0.5 + vec2(uTime*0.22, -uTime*0.18));
      float white = smoothstep(0.70, 1.02, crestUp + fn*0.30 - 0.14) * (0.35 + 0.5*uWind) * (1.0 - uNight*0.78);
      float foam = clamp(white + shoreFoam, 0.0, 1.0);

      float wake = 0.0;
      float wakeCore = 0.0;
      for (int i=0;i<20;i++){
        if (i >= uWakeCount) break;
        vec4 wk = uWake[i];
        float d = length(p - wk.xy);
        float width = 1.6 + wk.z * 1.7;
        float band = 1.0 - smoothstep(width*0.25, width, d);
        float life = wk.w * exp(-wk.z * 0.10);
        wake = max(wake, band * life);
        wakeCore = max(wakeCore, (1.0 - smoothstep(0.0, width*0.55, d)) * life);
      }
      float wf = fbm(p*1.1 + vec2(uTime*0.5, uTime*0.2));
      wake *= 0.5 + 0.75*wf;
      wakeCore *= 0.55 + 0.65*wf;

      col = mix(col, uFoam, foam * 0.88);
      col = mix(col, uFoam, clamp(wakeCore, 0.0, 1.0) * 0.68);
      col += uFoam * wake * 0.28 * (1.0 - uNight);

      float glow = (wake * 1.35 + wakeCore * 1.15) * uNight;
      col += uGlowColor * glow * 2.0;

      if (uNight > 0.05) {
        float sp = noise2(p*2.4 + vec2(uTime*0.4, -uTime*0.33));
        float sp2 = noise2(p*0.6 + vec2(uTime*0.1, uTime*0.07));
        float speck = smoothstep(0.82, 0.96, sp) * smoothstep(0.42, 0.72, sp2);
        float nearFade = 1.0 - smoothstep(40.0, 200.0, length(p - uCamPos.xz));
        float twk = 0.6 + 0.4*sin(uTime*3.0 + sp2*20.0);
        col += uGlowColor * speck * uNight * nearFade * 1.9 * twk;
      }

      float dist = length(uCamPos - vWPos);
      float fog = 1.0 - exp(-pow(dist * 0.0019, 1.5));
      col = mix(col, uFogColor, clamp(fog, 0.0, 1.0));

      float alpha = 1.0;
      if (uClear > 0.001) {
        alpha = mix(1.0, 0.76, uClear);
        col = mix(col, mix(uShallow, uDeep, 0.4) * 1.0, 0.18 * uClear);
        // surface shimmer & caustic-like flicker for the clear water view
        float shim = pow(max(dot(R, sn), 0.0), 46.0) * (0.5 + 0.9 * glit);
        col += uSunColor * shim * 0.55 * uClear;
        float caust = noise2(p * 1.25 + vec2(uTime * 0.55, -uTime * 0.4)) * noise2(p * 2.3 - vec2(uTime * 0.45, uTime * 0.3));
        col += uShallow * 0.16 * (caust - 0.22) * uClear;
      }
      if (!gl_FrontFacing) {
        vec3 under = mix(uDeep*1.1 + uShallow*0.55, uShallow*1.55 + uSunColor*0.18, 0.5 + 0.25*sin(p.x*0.2 + p.y*0.15 + uTime));
        col = under + uShallow * 0.35 * crestUp;
        alpha = 0.72;
      }
      gl_FragColor = vec4(col, alpha);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }
  `;

  /* ---------------------------------------------------------------- boat shape */
  const DECK_Y = 0.95;
  const BEAM = [[-6.6, 0.05], [-6.25, 0.4], [-5.5, 0.82], [-4.5, 1.18], [-3.0, 1.5], [-1.0, 1.72], [0.8, 1.78], [2.4, 1.74], [4.4, 1.52]];
  function beamAt(z) {
    const P = BEAM;
    if (z <= P[0][0]) return P[0][1];
    for (let i = 1; i < P.length; i++) {
      if (z <= P[i][0]) {
        const t = (z - P[i - 1][0]) / (P[i][0] - P[i - 1][0]);
        const s = t * t * (3 - 2 * t);
        return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * s;
      }
    }
    return P[P.length - 1][1];
  }

  /* ================================================================ createWorld */
  function createWorld(canvas) {
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    const scene = new T.Scene();
    scene.fog = new T.Fog(0xe8aa83, 340, 1500);
    const camera = new T.PerspectiveCamera(70, 1, 0.08, 5000);
    camera.rotation.order = 'YXZ';
    scene.add(camera);

    const hemi = new T.HemisphereLight(0xffd6b0, 0x1b4d60, 0.9);
    scene.add(hemi);
    const sunLight = new T.DirectionalLight(0xffb178, 1.25);
    scene.add(sunLight);
    scene.add(sunLight.target);
    const uwLight = new T.PointLight(0x7fe3d8, 0, 30, 1.5);
    scene.add(uwLight);

    /* ---------- shared textures ---------- */
    const glowTex = makeGlowTexture();
    const cloudTex = makeCloudTexture();

    /* ---------- sky dome ---------- */
    const skyUni = {
      uCamPos: { value: new T.Vector3() },
      uTop: { value: new T.Color() }, uMid: { value: new T.Color() }, uHorizon: { value: new T.Color() },
      uWarm: { value: new T.Color() }, uBottom: { value: new T.Color() },
      uSunDir: { value: new T.Vector3(0, 0.2, -1) }, uSunColor: { value: new T.Color() },
      uMoonDir: { value: new T.Vector3(0, 0.5, -1) }, uMoonColor: { value: new T.Color() },
      uCloudLit: { value: new T.Color() }, uCloudDark: { value: new T.Color() },
      uTime: { value: 0 }, uStars: { value: 0 }, uSunGlow: { value: 1 }, uSunSize: { value: 0.03 },
      uCloudAmt: { value: 0.5 }, uMoonAmt: { value: 0 }, uHorizonWarm: { value: 1 },
    };
    const skyMat = new T.ShaderMaterial({ uniforms: skyUni, vertexShader: SKY_VS, fragmentShader: SKY_FS, side: T.BackSide, depthWrite: false, fog: false });
    const skyDome = new T.Mesh(new T.SphereGeometry(2200, 48, 24), skyMat);
    skyDome.renderOrder = -10; skyDome.frustumCulled = false;
    scene.add(skyDome);

    /* ---------- clouds (sprites) ---------- */
    const cloudGroup = new T.Group(); scene.add(cloudGroup);
    const cloudSprites = [];
    {
      let seed = 21; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2 + rnd() * 0.35;
        const r = 1250 + rnd() * 250;
        const el = (5 + rnd() * 16) * DEG;
        const mat = new T.SpriteMaterial({ map: cloudTex, transparent: true, depthWrite: false, fog: false, opacity: 0.9 });
        const sp = new T.Sprite(mat);
        const y = Math.sin(el) * r;
        sp.position.set(Math.sin(a) * Math.cos(el) * r, y, -Math.cos(a) * Math.cos(el) * r);
        const sc = 480 + rnd() * 420;
        sp.scale.set(sc, sc * 0.42, 1);
        sp.userData = { az: a, r, baseOpacity: 0.55 + rnd() * 0.35 };
        cloudGroup.add(sp); cloudSprites.push(sp);
      }
    }

    /* ---------- ocean ---------- */
    const oceanUni = {
      uTime: { value: 0 }, uAmp: { value: 1 }, uNight: { value: 0 }, uClear: { value: 0 }, uWind: { value: 0.7 },
      uCamPos: { value: new T.Vector3() },
      uSunDir: { value: new T.Vector3() }, uMoonDir: { value: new T.Vector3() },
      uSunColor: { value: new T.Color() }, uMoonColor: { value: new T.Color() },
      uDeep: { value: new T.Color() }, uShallow: { value: new T.Color() }, uFoam: { value: new T.Color() },
      uSkyTop: { value: new T.Color() }, uSkyHorizon: { value: new T.Color() }, uFogColor: { value: new T.Color() }, uGlowColor: { value: new T.Color() },
      uWaves: { value: WAVES.map(w => new T.Vector4(w.x, w.z, w.s, w.l)) },
      uIslands: { value: PORTS.map((p, i) => new T.Vector4(p.x, p.z, p.R, i * 2.1)) },
      uWake: { value: Array.from({ length: 20 }, () => new T.Vector4(0, 0, 0, 0)) },
      uWakeCount: { value: 0 },
    };
    const oceanMat = new T.ShaderMaterial({
      uniforms: oceanUni, vertexShader: OCEAN_VS, fragmentShader: OCEAN_FRAG,
      side: T.DoubleSide, transparent: true, depthWrite: true, fog: false,
    });
    const oceanGeo = new T.PlaneGeometry(1500, 1500, 170, 170);
    oceanGeo.rotateX(-Math.PI / 2);
    const ocean = new T.Mesh(oceanGeo, oceanMat);
    ocean.frustumCulled = false;
    scene.add(ocean);

    // deep abyss backdrop seen through clear water (fishing / underwater)
    const abyssMat = new T.MeshBasicMaterial({ color: 0x0c5f70, fog: true });
    const abyss = new T.Mesh(new T.CircleGeometry(90, 40), abyssMat);
    abyss.rotation.x = -Math.PI / 2; abyss.position.y = -11; abyss.visible = false;
    scene.add(abyss);

    /* ---------- sea-floor wave sampler ---------- */
    let ampRef = 1;
    function waveY(x, z, t) {
      let h = 0;
      for (let i = 0; i < 5; i++) {
        const w = WAVES[i];
        const ph = w.k * (w.x * x + w.z * z) - w.om * t + i * 1.7;
        h += (w.s / w.k) * Math.sin(ph);
      }
      return h * ampRef;
    }

    /* ---------- materials ---------- */
    const MAT = {
      hull: new T.MeshStandardMaterial({ color: 0xf3efe6, roughness: 0.5, metalness: 0.04 }),
      chrome: new T.MeshPhongMaterial({ color: 0xd4dbe1, specular: 0xffffff, shininess: 120 }),
      teak: new T.MeshStandardMaterial({ color: 0xa66e3c, roughness: 0.78 }),
      navy: new T.MeshStandardMaterial({ color: 0x1c3852, roughness: 0.85 }),
      dark: new T.MeshStandardMaterial({ color: 0x1c2c34, roughness: 0.6 }),
      glass: new T.MeshStandardMaterial({ color: 0x24404c, roughness: 0.18, metalness: 0.5 }),
      rope: new T.MeshStandardMaterial({ color: 0xe6d8bd, roughness: 0.9 }),
      rock: new T.MeshStandardMaterial({ color: 0x4c4a48, roughness: 0.95 }),
      jib: new T.MeshStandardMaterial({ color: 0xfbf4e4, roughness: 0.88, side: T.DoubleSide, emissive: 0x3a2a18, emissiveIntensity: 0.32 }),
    };

    function tubeBetween(a, b, r, mat, parent, seg) {
      const d = new T.Vector3().subVectors(b, a);
      const len = d.length();
      const geo = new T.CylinderGeometry(r, r, len, seg || 6);
      const m = new T.Mesh(geo, mat);
      m.position.copy(a).addScaledVector(d, 0.5);
      m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize());
      parent.add(m);
      return m;
    }

    /* ================================================================ ISLANDS */
    const islandGroup = new T.Group(); scene.add(islandGroup);
    const windowMats = [];
    const beaconSprites = [];
    const beamMats = [];
    const islandH = [];   // per-port height function
    const lighthouses = [];

    function landProfile(R, H, peak) {
      const pts = [];
      for (let i = 0; i <= 12; i++) {
        const t = i / 12;
        let rr, y;
        if (peak) { rr = R * (1 - t); y = H * Math.pow(Math.sin(t * Math.PI / 2), 1.35); }
        else { rr = R * Math.cos(t * Math.PI / 2); y = H * Math.pow(Math.sin(t * Math.PI / 2), 0.95); }
        y -= 0.3 * (1 - t);
        pts.push(new T.Vector2(Math.max(0.01, rr), Math.max(0, y)));
      }
      return pts;
    }
    function makeLand(R, H, colA, colB, seed, peak) {
      const geo = new T.LatheGeometry(landProfile(R, H, peak), 40);
      const pos = geo.attributes.position;
      // organic outlines: wobble the radius by angle
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), z = pos.getZ(i);
        const rr = Math.hypot(x, z);
        if (rr > 0.5) {
          const ang = Math.atan2(z, x);
          const kk = 1 + Math.sin(ang * 3 + seed) * 0.07 + Math.sin(ang * 5.7 + seed * 2.3) * 0.045 + Math.sin(ang * 9.1 + seed * 3.7) * 0.02;
          pos.setX(i, x * kk); pos.setZ(i, z * kk);
        }
      }
      const colors = new Float32Array(pos.count * 3);
      const cA = new T.Color(colA), cB = new T.Color(colB), tmp = new T.Color();
      for (let i = 0; i < pos.count; i++) {
        const y = Math.max(0, pos.getY(i));
        const ang = Math.atan2(pos.getZ(i), pos.getX(i));
        const n = 0.5 + 0.5 * Math.sin(ang * 5 + seed) * Math.sin(ang * 3.3 + seed * 2);
        const t = clamp(y / Math.max(1, H) + n * 0.12, 0, 1);
        tmp.copy(cA).lerp(cB, t);
        colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
      }
      geo.setAttribute('color', new T.BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      const m = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }));
      return m;
    }
    function landHeightFn(cx, cz, R, H) {
      return (x, z) => {
        const d = Math.hypot(x - cx, z - cz);
        const t = clamp(1 - d / R, 0, 1);
        return H * Math.pow(Math.sin(t * Math.PI / 2), 0.95) - 1.8;
      };
    }

    function buildVillage(parent, seed, cx, cz, count, rx, rz, groundH) {
      let s = seed; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      const bodyGeo = new T.BoxGeometry(1, 1, 1);
      const roofGeo = new T.ConeGeometry(0.82, 0.7, 4, 1); roofGeo.rotateY(Math.PI / 4);
      const bodyMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
      const roofMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });
      const bodies = new T.InstancedMesh(bodyGeo, bodyMat, count);
      const roofs = new T.InstancedMesh(roofGeo, roofMat, count);
      const dummy = new T.Object3D();
      const bodyCols = ['#f2e8d5', '#eadcc4', '#f7f1e4', '#e3e9ea', '#f5e3cf'];
      const roofCols = ['#d9693a', '#3f7f8c', '#b8553c', '#4a7a68', '#e39a4a', '#8a5a4a'];
      const lights = [];
      for (let i = 0; i < count; i++) {
        const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd());
        const x = cx + Math.cos(a) * rx * rr, z = cz + Math.sin(a) * rz * rr;
        const y0 = groundH(x, z);
        const w = 4.2 + rnd() * 2.8, h = 3.0 + rnd() * 2.4, d = 3.8 + rnd() * 2.4;
        const rot = (rnd() - 0.5) * 0.6;
        dummy.position.set(x, y0 + h * 0.5 - 0.4, z); dummy.rotation.set(0, rot, 0); dummy.scale.set(w, h, d); dummy.updateMatrix();
        bodies.setMatrixAt(i, dummy.matrix);
        bodies.setColorAt(i, new T.Color(bodyCols[Math.floor(rnd() * bodyCols.length)]));
        dummy.position.set(x, y0 + h + 1.05, z); dummy.scale.set(w * 0.86, 2.5, d * 0.86); dummy.rotation.set(0, rot + Math.PI / 4, 0); dummy.updateMatrix();
        roofs.setMatrixAt(i, dummy.matrix);
        roofs.setColorAt(i, new T.Color(roofCols[Math.floor(rnd() * roofCols.length)]));
        lights.push(x + (rnd() - 0.5) * w * 0.6, y0 + h * 0.55, z + d * 0.48);
      }
      bodies.instanceMatrix.needsUpdate = true; if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true;
      roofs.instanceMatrix.needsUpdate = true; if (roofs.instanceColor) roofs.instanceColor.needsUpdate = true;
      parent.add(bodies); parent.add(roofs);
      // window glow points
      const pg = new T.BufferGeometry();
      pg.setAttribute('position', new T.Float32BufferAttribute(lights, 3));
      const pm = new T.PointsMaterial({ map: glowTex, color: 0xffb45e, size: 8.5, sizeAttenuation: true, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: false });
      const pts = new T.Points(pg, pm);
      parent.add(pts); windowMats.push(pm);
      return { bodies, roofs, pts };
    }

    function buildTrees(parent, seed, cx, cz, count, rx, rz, groundH) {
      let s = seed; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      const geo = new T.IcosahedronGeometry(1, 1);
      const mat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
      const mesh = new T.InstancedMesh(geo, mat, count);
      const dummy = new T.Object3D();
      const cols = ['#3f6b45', '#4b7a4a', '#35603f', '#588450'];
      const oranges = [];
      for (let i = 0; i < count; i++) {
        const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd());
        const x = cx + Math.cos(a) * rx * rr, z = cz + Math.sin(a) * rz * rr;
        const y0 = groundH(x, z);
        const sc = 2.2 + rnd() * 2.6;
        dummy.position.set(x, y0 + sc * 0.8, z); dummy.rotation.set(0, rnd() * 6, 0); dummy.scale.set(sc, sc * 1.05, sc); dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        mesh.setColorAt(i, new T.Color(cols[Math.floor(rnd() * cols.length)]));
        if (rnd() < 0.6) oranges.push(x + (rnd() - 0.5) * sc, y0 + sc * 1.1 + rnd() * sc * 0.4, z + sc * 0.5);
      }
      mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      parent.add(mesh);
      if (oranges.length) {
        const og = new T.BufferGeometry(); og.setAttribute('position', new T.Float32BufferAttribute(oranges, 3));
        const om = new T.PointsMaterial({ color: 0xff8c2e, size: 1.6, sizeAttenuation: true, transparent: true, opacity: 0.95, fog: true });
        parent.add(new T.Points(og, om));
      }
    }

    function makeLighthouse(x, z, towerH, colorHex, parent) {
      const g = new T.Group();
      g.position.set(x, 0, z);
      const baseMat = new T.MeshStandardMaterial({ color: 0xb9b4ab, roughness: 0.9 });
      const towerMat = new T.MeshStandardMaterial({ color: colorHex, roughness: 0.7 });
      const base = new T.Mesh(new T.CylinderGeometry(3.6, 4.4, 4.2, 14), baseMat); base.position.y = 1.8; g.add(base);
      const tower = new T.Mesh(new T.CylinderGeometry(1.9, 2.8, towerH, 14), towerMat); tower.position.y = 3.9 + towerH / 2; g.add(tower);
      // red band for white towers
      if (colorHex === 0xf6f2e9) {
        const band = new T.Mesh(new T.CylinderGeometry(2.28, 2.52, towerH * 0.22, 14), new T.MeshStandardMaterial({ color: 0xe2503c, roughness: 0.7 }));
        band.position.y = 3.9 + towerH * 0.62; g.add(band);
      }
      const gallery = new T.Mesh(new T.CylinderGeometry(2.9, 2.9, 0.5, 16), MAT.dark); gallery.position.y = 3.9 + towerH + 0.2; g.add(gallery);
      const lantern = new T.Mesh(new T.CylinderGeometry(1.65, 1.65, 2.5, 12), new T.MeshBasicMaterial({ color: 0xffe9b0 })); lantern.position.y = 3.9 + towerH + 1.7; g.add(lantern);
      const roof = new T.Mesh(new T.ConeGeometry(2.2, 2.2, 12), new T.MeshStandardMaterial({ color: 0xd34a36, roughness: 0.6 })); roof.position.y = 3.9 + towerH + 4.0; g.add(roof);
      const topY = 3.9 + towerH + 1.7;
      // glow sprite
      const sm = new T.SpriteMaterial({ map: glowTex, color: 0xffdf9a, transparent: true, opacity: 0.25, depthWrite: false, blending: T.AdditiveBlending, fog: false });
      const sp = new T.Sprite(sm); sp.position.set(0, topY, 0); sp.scale.set(30, 30, 1); g.add(sp);
      beaconSprites.push(sm);
      // rotating beams (night)
      const beamGroup = new T.Group(); beamGroup.position.set(0, topY, 0);
      const cg = new T.ConeGeometry(3.2, 150, 12, 1, true); cg.translate(0, -75, 0); cg.rotateZ(Math.PI / 2);
      const bmA = new T.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending, fog: false });
      const bA = new T.Mesh(cg, bmA); beamGroup.add(bA);
      const bB = new T.Mesh(cg, bmA); bB.rotation.y = Math.PI; beamGroup.add(bB);
      g.add(beamGroup);
      beamMats.push(bmA);
      g.userData = { beamGroup, topY };
      parent.add(g);
      lighthouses.push(g);
      return g;
    }

    function buildRocks(parent, seed, pts, count, spread, sizeMin, sizeMax, yJitter) {
      let s = seed; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      const geo = new T.DodecahedronGeometry(1, 0);
      const mat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
      const mesh = new T.InstancedMesh(geo, mat, count);
      const dummy = new T.Object3D();
      const cols = ['#3d3f42', '#4a4a4a', '#55514c', '#3a3c40', '#5a554e'];
      for (let i = 0; i < count; i++) {
        const p = pts[i % pts.length];
        const x = p[0] + (rnd() - 0.5) * spread, z = p[1] + (rnd() - 0.5) * spread;
        const sc = sizeMin + rnd() * (sizeMax - sizeMin);
        dummy.position.set(x, (yJitter || 0) + sc * 0.35, z);
        dummy.rotation.set(rnd() * 3, rnd() * 6, rnd() * 3);
        dummy.scale.set(sc * (0.8 + rnd() * 0.5), sc * (0.55 + rnd() * 0.4), sc * (0.8 + rnd() * 0.5));
        dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
        mesh.setColorAt(i, new T.Color(cols[Math.floor(rnd() * cols.length)]));
      }
      mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      parent.add(mesh);
    }

    /* ---------- JEJU PORT ---------- */
    {
      const P = PORTS[0]; const cx = P.x, cz = P.z, R = P.R, H = P.H;
      const g = new T.Group(); islandGroup.add(g);
      const land = makeLand(R, H, '#6f7f52', '#42603f', 1.3); land.position.set(cx, -1.8, cz); g.add(land);
      const beach = new T.Mesh(new T.CylinderGeometry(R * 1.03, R * 1.05, 1.8, 40, 1, true), new T.MeshStandardMaterial({ color: 0xd8c49c, roughness: 1, side: T.DoubleSide }));
      beach.position.set(cx, -0.8, cz); g.add(beach);
      const gh = landHeightFn(cx, cz, R, H); islandH.push(gh);
      // Hallasan silhouette rising behind the harbor
      const halla = makeLand(150, 185, '#6d6d96', '#8e88b0', 4.4, true); halla.position.set(cx - 360, -4.5, cz); g.add(halla);
      const oreum1 = makeLand(48, 34, '#6c7a52', '#4a6a46', 2.2); oreum1.position.set(cx - 55, -2.2, cz - 25); g.add(oreum1);
      const oreum2 = makeLand(36, 24, '#6c7a52', '#48664a', 5.1); oreum2.position.set(cx - 80, -2.2, cz + 55); g.add(oreum2);
      // breakwater curving east toward harbor mouth
      buildRocks(g, 11, [[56, 66], [70, 48], [68, 30], [54, 16], [40, 9], [24, 5]], 90, 12, 3.2, 6.5, 0.3);
      buildRocks(g, 12, [[-30, 190], [-58, 150], [-40, 140]], 26, 10, 3, 5.5, 0.2);
      // pier
      const pier = new T.Mesh(new T.BoxGeometry(24, 1.8, 8), new T.MeshStandardMaterial({ color: 0xb8b2a6, roughness: 0.9 }));
      pier.position.set(30, 0.9, 46); pier.rotation.y = -0.4; g.add(pier);
      // lighthouses (placed facing the harbor mouth so the title view frames them)
      makeLighthouse(44, 24, 24, 0xf6f2e9, g);
      makeLighthouse(84, 56, 12, 0xe2503c, g);
      // village on east slope facing the sea
      buildVillage(g, 31, 6, 62, 42, 48, 38, gh);
      buildTrees(g, 41, cx - 20, cz + 6, 34, R * 0.7, R * 0.7, gh);
    }

    /* ---------- SEONGSANPO ---------- */
    {
      const P = PORTS[1]; const cx = P.x, cz = P.z, R = P.R, H = P.H;
      const g = new T.Group(); islandGroup.add(g);
      const land = makeLand(R, H, '#6a7e50', '#41603f', 2.7); land.position.set(cx, -1.8, cz); g.add(land);
      const gh = landHeightFn(cx, cz, R, H); islandH.push(gh);
      // Seongsan Ilchulbong tuff cone (lathe with crater)
      const prof = [
        new T.Vector2(108, 0), new T.Vector2(96, 14), new T.Vector2(78, 36), new T.Vector2(60, 60),
        new T.Vector2(50, 70), new T.Vector2(41, 71), new T.Vector2(35, 66), new T.Vector2(29, 54), new T.Vector2(0.01, 52),
      ];
      const coneGeo = new T.LatheGeometry(prof, 44);
      {
        const pos = coneGeo.attributes.position; const colors = new Float32Array(pos.count * 3);
        const rock = new T.Color('#6a5c4e'), rock2 = new T.Color('#8a7d68'), green = new T.Color('#4e7c46'), tmp = new T.Color();
        for (let i = 0; i < pos.count; i++) {
          const y = pos.getY(i), rr = Math.hypot(pos.getX(i), pos.getZ(i));
          const ang = Math.atan2(pos.getZ(i), pos.getX(i));
          const n = Math.sin(ang * 9 + y * 0.11) * 0.5 + 0.5;
          const t = clamp((y - 26) / 30 + n * 0.22, 0, 1);
          tmp.copy(rock).lerp(rock2, n * 0.55).lerp(green, t * (rr > 38 ? 0.9 : 0.6));
          colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
        }
        coneGeo.setAttribute('color', new T.BufferAttribute(colors, 3));
      }
      const ilchul = new T.Mesh(coneGeo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
      ilchul.position.set(cx + 44, -2.8, cz - 22); ilchul.scale.set(0.84, 0.84, 0.84); g.add(ilchul);
      const oreum = makeLand(46, 30, '#6e7d56', '#4d6d4a', 6.3); oreum.position.set(cx - 40, -2.2, cz - 55); g.add(oreum);
      // harbor on the west side (approached from Jeju)
      buildRocks(g, 21, [[cx - 82, cz + 44], [cx - 96, cz + 26], [cx - 94, cz + 6], [cx - 84, cz - 10], [cx - 68, cz - 18]], 70, 11, 3.2, 6.2, 0.3);
      // village south-west shore
      buildVillage(g, 23, cx - 36, cz + 46, 32, 40, 34, gh);
      buildTrees(g, 24, cx + 18, cz - 30, 26, 50, 46, (x, z) => Math.max(gh(x, z), 4));
      makeLighthouse(cx - 86, cz + 8, 22, 0xf6f2e9, g);
      makeLighthouse(cx - 58, cz + 76, 11, 0xe2503c, g);
      // second islet gap
    }

    /* ---------- CHUJADO ---------- */
    {
      const P = PORTS[2]; const cx = P.x, cz = P.z, R = P.R, H = P.H;
      const g = new T.Group(); islandGroup.add(g);
      const land = makeLand(R, H, '#6d7158', '#435d47', 3.3); land.position.set(cx, -1.8, cz); g.add(land);
      const gh = landHeightFn(cx, cz, R, H); islandH.push(gh);
      // steep rocky oreums
      const cliff1 = makeLand(56, 74, '#726b60', '#55735a', 8.1); cliff1.position.set(cx - 22, -2.5, cz - 18); g.add(cliff1);
      const cliff2 = makeLand(44, 54, '#6f6a62', '#51705a', 9.4); cliff2.position.set(cx + 34, -2.5, cz - 44); g.add(cliff2);
      const cliff3 = makeLand(36, 40, '#767066', '#557458', 10.2); cliff3.position.set(cx - 62, -2.5, cz - 48); g.add(cliff3);
      // second islet
      const islet = makeLand(52, 34, '#777063', '#4f6c4a', 12.5); islet.position.set(cx - 118, -2.2, cz + 58); g.add(islet);
      buildRocks(g, 31, [[cx + 28, cz + 72], [cx + 46, cz + 64], [cx + 58, cz + 46], [cx + 50, cz + 30]], 56, 10, 3, 6, 0.3);
      buildVillage(g, 33, cx + 18, cz + 52, 26, 32, 28, gh);
      buildTrees(g, 34, cx - 6, cz - 10, 40, 66, 60, (x, z) => Math.max(gh(x, z), 3));
      makeLighthouse(cx + 42, cz + 66, 17, 0xf6f2e9, g);
      makeLighthouse(cx + 4, cz + 88, 9, 0xe2503c, g);
    }

    /* ---------- reef rocks (hazards, visible) ---------- */
    {
      const g = new T.Group(); islandGroup.add(g);
      const geo = new T.DodecahedronGeometry(1, 0);
      const mat = new T.MeshStandardMaterial({ color: 0x4a4744, roughness: 0.95 });
      const mesh = new T.InstancedMesh(geo, mat, REEFS.length * 3);
      const dummy = new T.Object3D();
      REEFS.forEach((r, i) => {
        for (let k = 0; k < 3; k++) {
          const off = k === 0 ? [0, 0] : [-r.r * 0.9 + k * r.r * 0.9, (k - 1.5) * r.r * 0.7];
          dummy.position.set(r.x + off[0], k === 0 ? 1.2 : 0.3, r.z + off[1]);
          dummy.rotation.set(k, i, k * 2);
          const sc = k === 0 ? r.r * 0.85 : r.r * 0.5;
          dummy.scale.set(sc, sc * 0.8, sc); dummy.updateMatrix();
          mesh.setMatrixAt(i * 3 + k, dummy.matrix);
        }
      });
      mesh.instanceMatrix.needsUpdate = true;
      g.add(mesh);
    }

    /* ---------- buoys ---------- */
    const buoys = [];
    {
      const defs = [
        [70, 82, 0xd94a36], [38, -38, 0x3d9a6a], [668, 236, 0xd94a36], [660, 96, 0x3d9a6a],
        [452, -752, 0xd94a36], [320, -770, 0x3d9a6a],
      ];
      defs.forEach(([x, z, col]) => {
        const g = new T.Group();
        const body = new T.Mesh(new T.CylinderGeometry(0.9, 1.15, 2.0, 10), new T.MeshStandardMaterial({ color: col, roughness: 0.6 }));
        body.position.y = 0.6; g.add(body);
        const top = new T.Mesh(new T.ConeGeometry(0.85, 1.4, 10), new T.MeshStandardMaterial({ color: col, roughness: 0.6 }));
        top.position.y = 2.2; g.add(top);
        const sm = new T.SpriteMaterial({ map: glowTex, color: col === 0xd94a36 ? 0xff8a6a : 0x8affc8, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: false });
        const sp = new T.Sprite(sm); sp.position.y = 3.1; sp.scale.set(7, 7, 1); g.add(sp);
        beaconSprites.push(sm);
        g.position.set(x, 0, z);
        scene.add(g); buoys.push({ g, x, z, phase: Math.random() * 6 });
      });
    }

    /* ================================================================ YACHT */
    const boat = new T.Group();
    boat.rotation.order = 'YXZ';
    scene.add(boat);
    const deckTex = makeDeckTexture();
    let jibMesh, jibGeo, jibBase, jibFurlSleeve, rodGroup, wheelMesh, flagMesh, bobberGroup, fishLine;

    {
      // --- hull sides ---
      const zs = []; for (let z = 4.4; z >= -6.55; z -= 0.35) zs.push(z);
      const sidePos = [], sideIdx = [], sideUv = [];
      for (const sgn of [-1, 1]) {
        const base = sidePos.length / 3;
        zs.forEach((z, i) => {
          const w = beamAt(z);
          sidePos.push(sgn * w, DECK_Y, z, sgn * w * 0.86, -0.45, z);
          sideUv.push(i / zs.length, 1, i / zs.length, 0);
        });
        for (let i = 0; i < zs.length - 1; i++) {
          const a = base + i * 2, b = a + 1, c = a + 2, d = a + 3;
          if (sgn > 0) sideIdx.push(a, b, c, c, b, d); else sideIdx.push(a, c, b, c, d, b);
        }
      }
      const sideGeo = new T.BufferGeometry();
      sideGeo.setAttribute('position', new T.Float32BufferAttribute(sidePos, 3));
      sideGeo.setAttribute('uv', new T.Float32BufferAttribute(sideUv, 2));
      sideGeo.setIndex(sideIdx); sideGeo.computeVertexNormals();
      const hullSides = new T.Mesh(sideGeo, MAT.hull); boat.add(hullSides);

      // transom
      const tr = new T.Mesh(new T.PlaneGeometry(3.1, 1.42), MAT.hull);
      tr.position.set(0, 0.25, 4.4); tr.rotation.y = 0; boat.add(tr);

      // --- deck top ---
      const dPos = [], dIdx = [], dUv = [];
      const rows = [];
      for (let z = -6.5; z <= 4.41; z += 0.32) rows.push(z);
      rows.forEach((z, i) => {
        const w = beamAt(z);
        dPos.push(-w, DECK_Y, z, 0, DECK_Y + 0.07, z, w, DECK_Y, z);
        const v = (z + 6.5) / 10.9;
        dUv.push(0, v, 0.5, v, 1, v);
      });
      for (let i = 0; i < rows.length - 1; i++) {
        const a = i * 3, b = a + 3;
        dIdx.push(a, b, a + 1, a + 1, b, b + 1, a + 1, b + 1, a + 2, a + 2, b + 1, b + 2);
      }
      const deckGeo = new T.BufferGeometry();
      deckGeo.setAttribute('position', new T.Float32BufferAttribute(dPos, 3));
      deckGeo.setAttribute('uv', new T.Float32BufferAttribute(dUv, 2));
      deckGeo.setIndex(dIdx); deckGeo.computeVertexNormals();
      const deckMat = new T.MeshStandardMaterial({ map: deckTex, roughness: 0.62, metalness: 0.03 });
      const deck = new T.Mesh(deckGeo, deckMat); boat.add(deck);

      // --- teak toe rail ---
      for (const sgn of [-1, 1]) {
        const pts = [];
        for (let z = 4.36; z >= -6.4; z -= 0.45) pts.push(new T.Vector3(sgn * Math.max(0.05, beamAt(z) - 0.02), DECK_Y + 0.1, z));
        pts.push(new T.Vector3(sgn * 0.04, DECK_Y + 0.14, -6.52));
        const curve = new T.CatmullRomCurve3(pts);
        const tube = new T.Mesh(new T.TubeGeometry(curve, 90, 0.075, 6, false), MAT.teak);
        boat.add(tube);
      }

      // --- stainless rails: stanchions + top & mid lifelines + bow pulpit ---
      const stanZ = [-5.7, -4.6, -3.4, -2.1, -0.8, 0.5, 1.8, 3.0, 4.15];
      for (const sgn of [-1, 1]) {
        for (const z of stanZ) {
          const x = sgn * (beamAt(z) - 0.15);
          tubeBetween(new T.Vector3(x, DECK_Y + 0.05, z), new T.Vector3(x * 0.94, DECK_Y + 0.95, z), 0.028, MAT.chrome, boat, 5);
        }
      }
      // top rail (one sweeping curve port stern -> bow -> starboard stern)
      {
        const pts = [];
        pts.push(new T.Vector3(-(beamAt(4.3) - 0.2), DECK_Y + 0.95, 4.32));
        for (let i = stanZ.length - 1; i >= 0; i--) { const z = stanZ[i]; pts.push(new T.Vector3(-(beamAt(z) - 0.15) * 0.94, DECK_Y + 0.95, z)); }
        pts.push(new T.Vector3(-0.5, DECK_Y + 1.0, -5.95));
        pts.push(new T.Vector3(-0.28, DECK_Y + 1.12, -6.35));
        pts.push(new T.Vector3(0, DECK_Y + 1.14, -6.5));
        pts.push(new T.Vector3(0.28, DECK_Y + 1.12, -6.35));
        pts.push(new T.Vector3(0.5, DECK_Y + 1.0, -5.95));
        for (let i = 0; i < stanZ.length; i++) { const z = stanZ[i]; pts.push(new T.Vector3((beamAt(z) - 0.15) * 0.94, DECK_Y + 0.95, z)); }
        pts.push(new T.Vector3((beamAt(4.3) - 0.2), DECK_Y + 0.95, 4.32));
        const curve = new T.CatmullRomCurve3(pts);
        boat.add(new T.Mesh(new T.TubeGeometry(curve, 220, 0.03, 6, false), MAT.chrome));
      }
      // mid lifelines each side
      for (const sgn of [-1, 1]) {
        const pts = [];
        for (let i = stanZ.length - 1; i >= 0; i--) { const z = stanZ[i]; pts.push(new T.Vector3(sgn * (beamAt(z) - 0.15) * 0.94, DECK_Y + 0.5, z)); }
        const curve = new T.CatmullRomCurve3(pts);
        boat.add(new T.Mesh(new T.TubeGeometry(curve, 80, 0.02, 5, false), MAT.chrome));
      }
      // stern rail
      {
        const pts = [
          new T.Vector3(-(beamAt(4.1) - 0.15) * 0.94, DECK_Y + 0.95, 4.1),
          new T.Vector3(-1.25, DECK_Y + 1.12, 4.38), new T.Vector3(-0.6, DECK_Y + 1.16, 4.48),
          new T.Vector3(0, DECK_Y + 1.17, 4.5),
          new T.Vector3(0.6, DECK_Y + 1.16, 4.48), new T.Vector3(1.25, DECK_Y + 1.12, 4.38),
          new T.Vector3((beamAt(4.1) - 0.15) * 0.94, DECK_Y + 0.95, 4.1),
        ];
        const curve = new T.CatmullRomCurve3(pts);
        boat.add(new T.Mesh(new T.TubeGeometry(curve, 60, 0.03, 6, false), MAT.chrome));
      }

      // --- foredeck hatch, rope coils, windlass, cleats ---
      const hatchFrame = new T.Mesh(new T.BoxGeometry(1.36, 0.05, 1.0), new T.MeshStandardMaterial({ color: 0xcfd3d4, roughness: 0.5 }));
      hatchFrame.position.set(0, DECK_Y + 0.1, -2.55); boat.add(hatchFrame);
      const hatch = new T.Mesh(new T.BoxGeometry(1.18, 0.06, 0.82), MAT.glass);
      hatch.position.set(0, DECK_Y + 0.125, -2.55); boat.add(hatch);
      [[0.62, -4.55, 3], [-0.62, -3.9, 2], [0.5, 0.6, 2]].forEach(([x, z, n]) => {
        for (let i = 0; i < n; i++) {
          const t = new T.Mesh(new T.TorusGeometry(0.36 - i * 0.07, 0.06, 7, 18), MAT.rope);
          t.rotation.x = Math.PI / 2; t.position.set(x + i * 0.02, DECK_Y + 0.15 + i * 0.1, z);
          boat.add(t);
        }
      });
      const windlass = new T.Mesh(new T.CylinderGeometry(0.22, 0.28, 0.5, 10), MAT.chrome);
      windlass.position.set(0, DECK_Y + 0.3, -5.7); boat.add(windlass);
      // cleats
      [[-0.5, -5.7], [0.5, -5.7], [1.3, 0.4], [-1.3, 0.4], [1.3, 3.4], [-1.3, 3.4]].forEach(([x, z]) => {
        const c = new T.Mesh(new T.BoxGeometry(0.42, 0.08, 0.12), MAT.chrome);
        c.position.set(x, DECK_Y + 0.16, z); boat.add(c);
      });

      // --- mast, boom, rigging ---
      const mastBase = new T.Vector3(-0.72, DECK_Y, -2.0);
      const mastTop = new T.Vector3(-0.72, 13.5, -2.0);
      tubeBetween(mastBase, mastTop, 0.075, MAT.chrome, boat, 8);
      const spreader1 = new T.Mesh(new T.BoxGeometry(2.4, 0.05, 0.05), MAT.chrome); spreader1.position.set(-0.72, 7.4, -2.0); boat.add(spreader1);
      const spreader2 = new T.Mesh(new T.BoxGeometry(1.7, 0.05, 0.05), MAT.chrome); spreader2.position.set(-0.72, 10.2, -2.0); boat.add(spreader2);
      // boom (raised above the standing eye-line so the centre view stays open)
      tubeBetween(new T.Vector3(-0.72, 4.0, -2.0), new T.Vector3(-0.72, 4.0, 0.85), 0.06, MAT.chrome, boat, 8);
      // furled mainsail cover
      const cover = new T.Mesh(new T.CylinderGeometry(0.125, 0.15, 2.4, 10), MAT.navy);
      cover.rotation.x = Math.PI / 2; cover.position.set(-0.72, 4.06, -0.56); boat.add(cover);
      const capA = new T.Mesh(new T.SphereGeometry(0.125, 10, 8), MAT.navy); capA.position.set(-0.72, 4.06, 0.64); boat.add(capA);
      const capB = new T.Mesh(new T.SphereGeometry(0.15, 10, 8), MAT.navy); capB.position.set(-0.72, 4.06, -1.78); boat.add(capB);
      [-1.2, 0.1].forEach(z => {
        const strap = new T.Mesh(new T.TorusGeometry(0.145, 0.02, 6, 14), MAT.rope);
        strap.rotation.y = Math.PI / 2; strap.position.set(-0.72, 4.06, z); boat.add(strap);
      });
      // mainsheet rope (short drop below the boom end, out of the centre view)
      // standing rigging
      tubeBetween(new T.Vector3(0, DECK_Y + 0.2, -6.35), mastTop, 0.022, MAT.chrome, boat, 5);
      for (const sgn of [-1, 1]) {
        // split backstays to both stern corners (keeps the centre view clear)
        tubeBetween(new T.Vector3(sgn * 1.18, DECK_Y + 0.95, 4.35), mastTop, 0.013, MAT.chrome, boat, 5);
        tubeBetween(new T.Vector3(sgn * (beamAt(-2.0) - 0.12), DECK_Y + 0.05, -2.0), new T.Vector3(-0.72 + sgn * 1.15, 7.4, -2.0), 0.02, MAT.chrome, boat, 5);
        tubeBetween(new T.Vector3(-0.72 + sgn * 1.15, 7.4, -2.0), mastTop, 0.018, MAT.chrome, boat, 5);
      }

      // --- furling jib (animated grid) ---
      const NU = 9, NV = 15;
      jibGeo = new T.BufferGeometry();
      const jp = new Float32Array((NU + 1) * (NV + 1) * 3);
      jibBase = [];
      for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) jibBase.push([i / NU, j / NV]);
      jibGeo.setAttribute('position', new T.BufferAttribute(jp, 3));
      const ju = [], jidx = [];
      for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) ju.push(0.5, 0.5);
      jibGeo.setAttribute('uv', new T.Float32BufferAttribute(ju, 2));
      for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
        const a = j * (NU + 1) + i, b = a + 1, c = a + (NU + 1), d = c + 1;
        jidx.push(a, c, b, b, c, d);
      }
      jibGeo.setIndex(jidx);
      jibMesh = new T.Mesh(jibGeo, MAT.jib); jibMesh.frustumCulled = false; boat.add(jibMesh);
      // furled sail sleeve
      tubeBetween(new T.Vector3(0, DECK_Y + 0.35, -6.28), new T.Vector3(0, DECK_Y + 1.15, -6.05), 0.06, MAT.chrome, boat, 6);
      tubeBetween(new T.Vector3(0, DECK_Y + 1.15, -6.05), new T.Vector3(-0.72, 12.7, -2.03), 0.065, MAT.jib, boat, 6);
      jibFurlSleeve = boat.children[boat.children.length - 1];

      // --- cockpit ---
      const cFloor = new T.Mesh(new T.BoxGeometry(2.5, 0.08, 2.3), MAT.teak); cFloor.position.set(0, 0.56, 3.1); boat.add(cFloor);
      for (const sgn of [-1, 1]) {
        const bench = new T.Mesh(new T.BoxGeometry(0.55, 0.55, 2.4), MAT.hull); bench.position.set(sgn * 1.25, 0.8, 3.05); boat.add(bench);
        const back = new T.Mesh(new T.BoxGeometry(0.14, 0.5, 2.4), MAT.hull); back.position.set(sgn * 1.54, 1.2, 3.05); boat.add(back);
      }
      // helm pedestal + wheel
      const ped = new T.Mesh(new T.CylinderGeometry(0.16, 0.22, 1.15, 10), MAT.chrome); ped.position.set(0.86, 1.1, 3.9); boat.add(ped);
      const binnacle = new T.Mesh(new T.SphereGeometry(0.22, 10, 8), MAT.dark); binnacle.position.set(0.86, 1.78, 3.9); boat.add(binnacle);
      wheelMesh = new T.Group(); wheelMesh.position.set(0.86, 1.62, 3.68);
      const rim = new T.Mesh(new T.TorusGeometry(0.42, 0.045, 8, 22), MAT.chrome); wheelMesh.add(rim);
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 2 / 5;
        const sp = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, 0.8, 5), MAT.chrome);
        sp.rotation.z = a; sp.position.set(Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0); wheelMesh.add(sp);
      }
      const hub = new T.Mesh(new T.CylinderGeometry(0.09, 0.09, 0.12, 10), MAT.chrome); hub.rotation.x = Math.PI / 2; wheelMesh.add(hub);
      boat.add(wheelMesh);

      // --- stern flag ---
      tubeBetween(new T.Vector3(1.2, DECK_Y + 0.95, 4.35), new T.Vector3(1.25, 2.75, 4.42), 0.022, MAT.chrome, boat, 5);
      const fg = new T.PlaneGeometry(0.85, 0.56, 6, 1);
      flagMesh = new T.Mesh(fg, new T.MeshStandardMaterial({ map: makeFlagTexture(), side: T.DoubleSide, roughness: 0.8 }));
      flagMesh.position.set(1.25 + 0.44, 2.45, 4.42); flagMesh.userData.base = fg.attributes.position.array.slice();
      boat.add(flagMesh);

      // --- fishing rod (visible only in fishing mode) ---
      rodGroup = new T.Group();
      const rStart = new T.Vector3(1.45, DECK_Y + 0.3, -0.15);
      const rTip = new T.Vector3(2.95, DECK_Y + 2.15, -0.85);
      tubeBetween(rStart, rTip, 0.035, new T.MeshStandardMaterial({ color: 0x2c3b46, roughness: 0.4 }), rodGroup, 6);
      const reel = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 0.14, 8), MAT.chrome); reel.rotation.z = Math.PI / 2; reel.position.copy(rStart).lerp(rTip, 0.3); rodGroup.add(reel);
      rodGroup.visible = false; boat.add(rodGroup);
      rodGroup.userData.tip = rTip.clone();

      // bobber + fishing line (world space, shown in fishing mode)
      bobberGroup = new T.Group();
      const bTop = new T.Mesh(new T.SphereGeometry(0.17, 10, 8), new T.MeshStandardMaterial({ color: 0xe94b35, roughness: 0.4 })); bTop.position.y = 0.05; bobberGroup.add(bTop);
      const bBot = new T.Mesh(new T.SphereGeometry(0.16, 10, 8), new T.MeshStandardMaterial({ color: 0xf6f2ea, roughness: 0.4 })); bBot.position.y = -0.08; bobberGroup.add(bBot);
      bobberGroup.visible = false; scene.add(bobberGroup);
      const lineGeo = new T.BufferGeometry(); lineGeo.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(6), 3));
      fishLine = new T.Line(lineGeo, new T.LineBasicMaterial({ color: 0xf2f6f8, transparent: true, opacity: 0.85 })); fishLine.frustumCulled = false; fishLine.visible = false; scene.add(fishLine);
    }

    // jib corner points (boat local)
    const JIB = { A: new T.Vector3(0.04, DECK_Y + 1.2, -6.05), B: new T.Vector3(-0.72, 13.1, -2.03), C: new T.Vector3(-1.72, 5.2, -2.35) };

    /* ================================================================ PARTICLES (wake / spray / spout) */
    const P_N = 300;
    const pState = [];
    for (let i = 0; i < P_N; i++) pState.push({ alive: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, s0: 1, s1: 1, type: 0 });
    let pCursor = 0;
    const pGeo = new T.BufferGeometry();
    const pPos = new Float32Array(P_N * 3), pSize = new Float32Array(P_N), pAlpha = new Float32Array(P_N), pType = new Float32Array(P_N);
    pGeo.setAttribute('position', new T.BufferAttribute(pPos, 3));
    pGeo.setAttribute('aSize', new T.BufferAttribute(pSize, 1));
    pGeo.setAttribute('aAlpha', new T.BufferAttribute(pAlpha, 1));
    pGeo.setAttribute('aType', new T.BufferAttribute(pType, 1));
    const pMat = new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.NormalBlending,
      uniforms: { uColDay: { value: new T.Color('#fff6ea') }, uColNight: { value: new T.Color('#7dffe9') }, uNight: { value: 0 }, uTex: { value: glowTex } },
      vertexShader: `
        attribute float aSize; attribute float aAlpha; attribute float aType;
        varying float vA; varying float vT;
        void main(){
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = min(90.0, aSize * (420.0 / max(1.0, -mv.z)));
          gl_Position = projectionMatrix * mv;
          vA = aAlpha; vT = aType;
        }`,
      fragmentShader: `
        uniform vec3 uColDay, uColNight; uniform float uNight; uniform sampler2D uTex;
        varying float vA; varying float vT;
        void main(){
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float a = smoothstep(0.5, 0.12, d) * vA;
          vec3 c = mix(uColDay, uColNight, uNight * (vT < 0.5 ? 1.0 : 0.15));
          gl_FragColor = vec4(c, a);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }`,
    });
    const points = new T.Points(pGeo, pMat); points.frustumCulled = false; scene.add(points);
    function spawnParticle(x, y, z, vx, vy, vz, life, s0, s1, type) {
      const p = pState[pCursor]; pCursor = (pCursor + 1) % P_N;
      p.alive = true; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.life = 0; p.max = life; p.s0 = s0; p.s1 = s1; p.type = type;
    }
    let wakeSpawnAcc = 0, spraySpawnAcc = 0;
    function updateParticles(dt, time) {
      for (let i = 0; i < P_N; i++) {
        const p = pState[i];
        if (!p.alive) { pAlpha[i] = 0; continue; }
        p.life += dt;
        if (p.life >= p.max) { p.alive = false; pAlpha[i] = 0; continue; }
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.type === 1) p.vy -= 6.5 * dt; // spray gravity
        if (p.type === 2) { p.vy *= (1 - 0.6 * dt); p.vx *= (1 - 0.8 * dt); p.vz *= (1 - 0.8 * dt); }
        if (p.type === 0) p.y = waveY(p.x, p.z, time) + 0.08;
        const k = p.life / p.max;
        pPos[i * 3] = p.x; pPos[i * 3 + 1] = p.y; pPos[i * 3 + 2] = p.z;
        pSize[i] = lerp(p.s0, p.s1, k);
        pAlpha[i] = (p.type === 1 || p.type === 2) ? (1 - k) * 0.85 : smooth(1.0, 0.35, k) * 0.75;
        pType[i] = p.type;
      }
      pGeo.attributes.position.needsUpdate = true;
      pGeo.attributes.aSize.needsUpdate = true;
      pGeo.attributes.aAlpha.needsUpdate = true;
      pGeo.attributes.aType.needsUpdate = true;
    }

    /* ================================================================ SEAGULLS */
    const gulls = [];
    {
      const bodyMat = new T.MeshStandardMaterial({ color: 0xf6f3ec, roughness: 0.8 });
      const wingMat = new T.MeshStandardMaterial({ color: 0xebe8e0, roughness: 0.85, side: T.DoubleSide });
      const tipMat = new T.MeshStandardMaterial({ color: 0x5b6168, roughness: 0.8, side: T.DoubleSide });
      for (let i = 0; i < 6; i++) {
        const g = new T.Group();
        // body along -Z (forward)
        const body = new T.Mesh(new T.SphereGeometry(0.22, 8, 6), bodyMat); body.scale.set(0.7, 0.62, 2.6); g.add(body);
        const head = new T.Mesh(new T.SphereGeometry(0.16, 7, 5), bodyMat); head.position.set(0, 0.06, -0.62); g.add(head);
        const tail = new T.Mesh(new T.ConeGeometry(0.16, 0.5, 4), bodyMat); tail.rotation.x = -Math.PI / 2; tail.position.set(0, 0, 0.68); tail.scale.set(1.4, 1, 0.3); g.add(tail);
        // swept chevron wings (left = -X, right = +X), pivot at shoulder
        const wingGeo = new T.BufferGeometry();
        wingGeo.setAttribute('position', new T.Float32BufferAttribute([0, 0, -0.22, 0, 0, 0.26, -1.25, 0.05, 0.34, 0, 0, 0.26, -1.25, 0.05, 0.34, -0.72, 0, -0.02], 3));
        wingGeo.computeVertexNormals();
        const wl = new T.Mesh(wingGeo, wingMat); g.add(wl);
        const wr = new T.Mesh(wingGeo, wingMat); wr.scale.x = -1; g.add(wr);
        g.userData = { wl, wr, r: 17 + i * 4.2, h: 9 + (i % 4) * 3.6, sp: 0.2 + (i % 3) * 0.07, ph: i * 1.9, flap: 5.2 + (i % 3) };
        scene.add(g); gulls.push(g);
      }
    }

    /* ================================================================ CREATURES */
    // --- dolphins ---
    const dolphinGroup = new T.Group(); dolphinGroup.visible = false; scene.add(dolphinGroup);
    const dolphins = [];
    {
      const mat = new T.MeshStandardMaterial({ color: 0x7d95b6, roughness: 0.45 });
      const belly = new T.MeshStandardMaterial({ color: 0xdbe6f2, roughness: 0.5 });
      for (let i = 0; i < 6; i++) {
        const g = new T.Group();
        const body = new T.Mesh(new T.SphereGeometry(0.5, 12, 9), mat); body.scale.set(0.62, 0.6, 2.5); g.add(body);
        const bel = new T.Mesh(new T.SphereGeometry(0.46, 10, 8), belly); bel.scale.set(0.56, 0.42, 2.2); bel.position.y = -0.16; g.add(bel);
        const fin = new T.Mesh(new T.ConeGeometry(0.24, 0.62, 4), mat); fin.position.set(0, 0.5, 0.1); fin.rotation.x = 0.3; fin.scale.set(0.35, 1, 1); g.add(fin);
        const snout = new T.Mesh(new T.CylinderGeometry(0.1, 0.17, 0.55, 6), mat); snout.rotation.x = Math.PI / 2; snout.position.z = -1.42; g.add(snout);
        const tail = new T.Mesh(new T.ConeGeometry(0.55, 0.5, 4), mat); tail.rotation.x = -Math.PI / 2; tail.position.z = 1.35; tail.scale.set(1.4, 1, 0.25); g.add(tail);
        const fl = new T.Mesh(new T.ConeGeometry(0.2, 0.6, 4), mat); fl.rotation.z = 1.2; fl.position.set(0.42, -0.15, -0.35); fl.scale.z = 0.3; g.add(fl);
        const fr = new T.Mesh(new T.ConeGeometry(0.2, 0.6, 4), mat); fr.rotation.z = -1.2; fr.position.set(-0.42, -0.15, -0.35); fr.scale.z = 0.3; g.add(fr);
        g.visible = false; dolphinGroup.add(g);
        dolphins.push({ g, side: i % 2 ? 1 : -1, offset: 6.5 + i * 1.4, fwd: -4 + i * 2.4, phase: i * 1.15, speed: 1.0 + (i % 3) * 0.12 });
      }
    }

    // --- seals ---
    const sealGroup = new T.Group(); sealGroup.visible = false; scene.add(sealGroup);
    const seals = [];
    {
      const mat = new T.MeshStandardMaterial({ color: 0x6f6053, roughness: 0.65 });
      const mat2 = new T.MeshStandardMaterial({ color: 0x8a7868, roughness: 0.65 });
      for (let i = 0; i < 5; i++) {
        const g = new T.Group();
        const body = new T.Mesh(new T.SphereGeometry(0.42, 10, 8), mat); body.scale.set(0.9, 0.75, 1.35); g.add(body);
        const head = new T.Mesh(new T.SphereGeometry(0.3, 10, 8), mat2); head.position.set(0, 0.3, -0.55); head.scale.set(1, 0.95, 1.1); g.add(head);
        const snout = new T.Mesh(new T.SphereGeometry(0.13, 8, 6), mat2); snout.position.set(0, 0.22, -0.86); g.add(snout);
        [[-0.12, 0.42, -0.77], [0.12, 0.42, -0.77]].forEach(([x, y, z]) => {
          const eye = new T.Mesh(new T.SphereGeometry(0.045, 6, 5), new T.MeshBasicMaterial({ color: 0x0a0d10 })); eye.position.set(x, y, z); g.add(eye);
        });
        const fl = new T.Mesh(new T.ConeGeometry(0.16, 0.5, 4), mat); fl.rotation.z = 1.4; fl.position.set(0.4, -0.1, 0.2); fl.scale.z = 0.35; g.add(fl);
        const fr = new T.Mesh(new T.ConeGeometry(0.16, 0.5, 4), mat); fr.rotation.z = -1.4; fr.position.set(-0.4, -0.1, 0.2); fr.scale.z = 0.35; g.add(fr);
        g.visible = false; sealGroup.add(g);
        seals.push({ g, a: i * 1.3, r: 6.5 + (i % 3) * 1.8, ph: i * 1.9 });
      }
    }

    // --- whale ---
    const whaleGroup = new T.Group(); whaleGroup.visible = false; scene.add(whaleGroup);
    let whaleBody, whaleTail, whaleShadow, whaleSpoutY = 2.8;
    {
      const mat = new T.MeshStandardMaterial({ color: 0x384a5e, roughness: 0.55 });
      const mat2 = new T.MeshStandardMaterial({ color: 0x9aa8b8, roughness: 0.6 });
      whaleBody = new T.Mesh(new T.SphereGeometry(1, 20, 14), mat); whaleBody.scale.set(1.5, 2.2, 4.2); whaleGroup.add(whaleBody);
      const bel = new T.Mesh(new T.SphereGeometry(1, 16, 12), mat2); bel.scale.set(1.2, 1.2, 3.6); bel.position.y = -0.7; whaleGroup.add(bel);
      const f1 = new T.Mesh(new T.ConeGeometry(0.7, 2.4, 6), mat); f1.rotation.z = 1.15; f1.position.set(1.5, -0.5, -0.9); f1.scale.z = 0.3; whaleGroup.add(f1);
      const f2 = new T.Mesh(new T.ConeGeometry(0.7, 2.4, 6), mat); f2.rotation.z = -1.15; f2.position.set(-1.5, -0.5, -0.9); f2.scale.z = 0.3; whaleGroup.add(f2);
      whaleTail = new T.Group(); whaleTail.position.set(0, 0, 3.6);
      const stalk = new T.Mesh(new T.ConeGeometry(0.55, 1.4, 6), mat); stalk.rotation.x = -Math.PI / 2; whaleTail.add(stalk);
      const fl1 = new T.Mesh(new T.SphereGeometry(1, 8, 6), mat); fl1.scale.set(0.95, 0.12, 0.6); fl1.position.set(0.85, 0, 1.1); fl1.rotation.z = 0.15; whaleTail.add(fl1);
      const fl2 = new T.Mesh(new T.SphereGeometry(1, 8, 6), mat); fl2.scale.set(0.95, 0.12, 0.6); fl2.position.set(-0.85, 0, 1.1); fl2.rotation.z = -0.15; whaleTail.add(fl2);
      whaleGroup.add(whaleTail);
      whaleShadow = new T.Mesh(new T.CircleGeometry(7, 24), new T.MeshBasicMaterial({ color: 0x061c26, transparent: true, opacity: 0.35, depthWrite: false }));
      whaleShadow.rotation.x = -Math.PI / 2; whaleShadow.position.y = 0.06; scene.add(whaleShadow); whaleShadow.visible = false;
      whaleGroup.userData = { spoutT: 0 };
      scene.add(whaleGroup);
    }

    // --- shark (fishing interference) ---
    const sharkGroup = new T.Group(); sharkGroup.visible = false; scene.add(sharkGroup);
    {
      const mat = new T.MeshStandardMaterial({ color: 0x47525c, roughness: 0.5 });
      const body = new T.Mesh(new T.SphereGeometry(0.5, 10, 8), mat); body.scale.set(0.55, 0.55, 2.4); body.position.y = -0.35; sharkGroup.add(body);
      const fin = new T.Mesh(new T.ConeGeometry(0.36, 0.95, 4), mat); fin.position.set(0, 0.55, -0.1); fin.scale.set(0.28, 1, 1); fin.rotation.x = 0.25; sharkGroup.add(fin);
      const tail = new T.Mesh(new T.ConeGeometry(0.4, 0.8, 4), mat); tail.rotation.x = -Math.PI / 2; tail.position.set(0, -0.1, 1.5); tail.scale.set(0.3, 1, 1.2); sharkGroup.add(tail);
    }

    // --- coast guard patrol boat ---
    const coastGroup = new T.Group(); coastGroup.visible = false; scene.add(coastGroup);
    let coastLightMat;
    {
      const white = new T.MeshStandardMaterial({ color: 0xf1f2f0, roughness: 0.5 });
      const blue = new T.MeshStandardMaterial({ color: 0x2a5fa8, roughness: 0.5 });
      const hull = new T.Mesh(new T.BoxGeometry(2.6, 1.3, 8), white); hull.position.y = 0.35; coastGroup.add(hull);
      const bow = new T.Mesh(new T.ConeGeometry(1.3, 2.4, 4), white); bow.rotation.x = -Math.PI / 2; bow.rotation.y = Math.PI / 4; bow.scale.set(1, 1, 0.5); bow.position.set(0, 0.35, -5.2); coastGroup.add(bow);
      const stripe = new T.Mesh(new T.BoxGeometry(2.66, 0.34, 8.02), blue); stripe.position.y = 0.55; coastGroup.add(stripe);
      const cabin = new T.Mesh(new T.BoxGeometry(2.0, 1.5, 3.4), white); cabin.position.set(0, 1.7, 0.3); coastGroup.add(cabin);
      const stripe2 = new T.Mesh(new T.BoxGeometry(2.06, 0.3, 3.46), blue); stripe2.position.set(0, 1.5, 0.3); coastGroup.add(stripe2);
      const windshield = new T.Mesh(new T.BoxGeometry(1.7, 0.6, 0.1), MAT.glass); windshield.position.set(0, 2.1, -1.42); coastGroup.add(windshield);
      const mast = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 2.4, 6), white); mast.position.set(0, 3.5, 0.4); coastGroup.add(mast);
      coastLightMat = new T.SpriteMaterial({ map: glowTex, color: 0x4d8dff, transparent: true, opacity: 0.9, depthWrite: false, blending: T.AdditiveBlending, fog: false });
      const ls = new T.Sprite(coastLightMat); ls.position.set(0, 4.8, 0.4); ls.scale.set(9, 9, 1); coastGroup.add(ls);
    }

    // --- sea turtle + reef garden (underwater) ---
    const reefGroup = new T.Group(); reefGroup.visible = false; scene.add(reefGroup);
    let turtle, turtleParts, jellyGroups = [], weeds = [], bubblesPts, bubbleData, planktonPts, planktonMat, shafts = [], fishShapes = null;
    {
      // sea floor
      const floor = new T.Mesh(new T.CircleGeometry(46, 40), new T.MeshStandardMaterial({ color: 0x3f7f80, roughness: 1 }));
      floor.rotation.x = -Math.PI / 2; floor.position.y = -7.6; reefGroup.add(floor);
      const sand = new T.Mesh(new T.CircleGeometry(18, 30), new T.MeshStandardMaterial({ color: 0x7fa99a, roughness: 1 }));
      sand.rotation.x = -Math.PI / 2; sand.position.y = -7.55; reefGroup.add(sand);
      // corals
      let seed = 99; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      const coralCols = [0xff5d8f, 0xff8a2a, 0x8a4fe0, 0x12b8a0, 0xffd24a, 0xff6f5a];
      const rockMat = new T.MeshStandardMaterial({ color: 0x2f5e66, roughness: 0.95 });
      const coralGeos = [
        new T.SphereGeometry(1, 10, 8), new T.ConeGeometry(0.8, 2.2, 7), new T.TorusGeometry(0.8, 0.3, 7, 12), new T.CylinderGeometry(0.55, 0.75, 1.7, 8),
      ];
      function addCoral(x, z, sc, ci) {
        const base = new T.Mesh(new T.DodecahedronGeometry(1, 0), rockMat);
        base.position.set(x, -7.2, z); base.scale.set(sc * 1.5, sc * 0.8, sc * 1.5); base.rotation.y = rnd() * 6; reefGroup.add(base);
        const geo = coralGeos[ci % coralGeos.length];
        const ccol = new T.Color(coralCols[Math.floor(rnd() * coralCols.length)]);
        const m = new T.Mesh(geo, new T.MeshStandardMaterial({ color: ccol, emissive: ccol, emissiveIntensity: 0.3, roughness: 0.65 }));
        m.position.set(x, -7.0 + sc * 0.75, z);
        m.scale.set(sc, sc * (0.8 + rnd() * 0.7), sc); m.rotation.y = rnd() * 6;
        reefGroup.add(m);
        return m;
      }
      for (let i = 0; i < 44; i++) {
        const a = rnd() * Math.PI * 2, rr = 3.5 + Math.sqrt(rnd()) * 26;
        addCoral(Math.cos(a) * rr, Math.sin(a) * rr, 0.35 + rnd() * 0.75, i);
      }
      // a little coral cluster right under the fishing bobber view (starboard side)
      [[4.8, -2.4], [6.4, -0.6], [3.6, -4.4], [6.8, -3.6], [5.2, 0.8]].forEach(([x, z], i) => addCoral(x, z, 0.6 + i * 0.08, i + 1));
      // seaweed
      for (let i = 0; i < 16; i++) {
        const a = rnd() * Math.PI * 2, rr = 5 + rnd() * 20;
        const wg = new T.Group();
        const h = 2.4 + rnd() * 2.6;
        for (let k = 0; k < 3; k++) {
          const blade = new T.Mesh(new T.PlaneGeometry(0.5, h, 1, 5), new T.MeshStandardMaterial({ color: k % 2 ? 0x3f8f5a : 0x5aa868, roughness: 0.8, side: T.DoubleSide }));
          blade.position.y = h / 2; blade.rotation.y = k * 1.05; blade.geometry.translate(0, 0, 0);
          wg.add(blade);
        }
        wg.position.set(Math.cos(a) * rr, -7.5, Math.sin(a) * rr);
        wg.userData = { ph: rnd() * 6 };
        reefGroup.add(wg); weeds.push(wg);
      }
      // light shafts
      const shaftMat = new T.MeshBasicMaterial({ color: 0xbff8ff, transparent: true, opacity: 0.085, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending, fog: false });
      for (let i = 0; i < 6; i++) {
        const sg = new T.PlaneGeometry(3.4 + (i % 3), 9, 1, 1);
        const sm = new T.Mesh(sg, shaftMat);
        sm.position.set(-10 + i * 4.2, -3.6, -4 + (i % 4) * 3);
        sm.rotation.z = 0.28; sm.rotation.y = i * 0.7;
        sm.userData = { ph: i * 1.3 };
        reefGroup.add(sm); shafts.push(sm);
      }
      // bubbles
      const BN = 90; const bpos = new Float32Array(BN * 3); bubbleData = [];
      for (let i = 0; i < BN; i++) {
        bubbleData.push({ x: (rnd() - 0.5) * 26, z: (rnd() - 0.5) * 26, y: -7 + rnd() * 7, sp: 0.5 + rnd() * 0.9, ph: rnd() * 6 });
      }
      const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.BufferAttribute(bpos, 3));
      bubblesPts = new T.Points(bg, new T.PointsMaterial({ map: glowTex, color: 0xd8fbff, size: 7, sizeAttenuation: false, transparent: true, opacity: 0.65, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
      reefGroup.add(bubblesPts);
      // night plankton glow
      const PN = 300; const ppos = new Float32Array(PN * 3);
      for (let i = 0; i < PN; i++) {
        const a = rnd() * Math.PI * 2, rr = 1 + Math.sqrt(rnd()) * 24;
        ppos[i * 3] = Math.cos(a) * rr; ppos[i * 3 + 1] = -7 + rnd() * 6.6; ppos[i * 3 + 2] = Math.sin(a) * rr;
      }
      const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(ppos, 3));
      planktonMat = new T.PointsMaterial({ map: glowTex, color: 0x64ffe8, size: 11, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: false });
      planktonPts = new T.Points(pg, planktonMat); reefGroup.add(planktonPts);
      // glowing jellyfish
      const jcols = [0xff8fe0, 0x7fe6ff, 0xa68bff];
      for (let i = 0; i < 3; i++) {
        const jg = new T.Group();
        const dome = new T.Mesh(new T.SphereGeometry(0.75, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshBasicMaterial({ color: jcols[i], transparent: true, opacity: 0.42, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
        jg.add(dome);
        for (let k = 0; k < 5; k++) {
          const ten = new T.Mesh(new T.CylinderGeometry(0.03, 0.01, 1.6, 4), new T.MeshBasicMaterial({ color: jcols[i], transparent: true, opacity: 0.36, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
          ten.position.set(Math.cos(k * 1.26) * 0.35, -0.85, Math.sin(k * 1.26) * 0.35); jg.add(ten);
        }
        jg.position.set([1.4, 8.2, -3.0][i], [-2.6, -3.1, -3.2][i], [-10.0, -4.2, -16.0][i]); jg.scale.setScalar(0.7);
        jg.userData = { ph: i * 2.1, x: jg.position.x, y: jg.position.y, z: jg.position.z };
        reefGroup.add(jg); jellyGroups.push(jg);
      }
      // sea turtle
      turtle = new T.Group();
      const tShell = new T.Mesh(new T.SphereGeometry(0.75, 12, 9), new T.MeshStandardMaterial({ color: 0x5c7f4e, roughness: 0.6 }));
      tShell.scale.set(1.0, 0.5, 1.25); turtle.add(tShell);
      const tHead = new T.Mesh(new T.SphereGeometry(0.26, 9, 7), new T.MeshStandardMaterial({ color: 0x7a9a62, roughness: 0.6 })); tHead.position.set(0, 0.05, -1.05); turtle.add(tHead);
      [[-0.2, 0.14, -1.2], [0.2, 0.14, -1.2]].forEach(([x, y, z]) => { const e = new T.Mesh(new T.SphereGeometry(0.04, 5, 4), new T.MeshBasicMaterial({ color: 0x0a0d10 })); e.position.set(x, y, z); turtle.add(e); });
      turtleParts = [];
      [[-0.7, 0, -0.5, 1], [0.7, 0, -0.5, -1], [-0.6, 0, 0.7, 1], [0.6, 0, 0.7, -1]].forEach(([x, y, z, sgn]) => {
        const piv = new T.Group(); piv.position.set(x * 0.55, y, z);
        const fl = new T.Mesh(new T.SphereGeometry(0.5, 8, 6), new T.MeshStandardMaterial({ color: 0x6a8c58, roughness: 0.6 }));
        fl.scale.set(1.25, 0.14, 0.55); fl.position.x = sgn * 0.45; piv.add(fl);
        piv.userData.sgn = sgn; turtle.add(piv); turtleParts.push(piv);
      });
      turtle.visible = false; turtle.scale.setScalar(0.85); reefGroup.add(turtle);
      // fish silhouettes circling under the bobber (fishing view)
      fishShapes = new T.Group();
      { const sm = new T.MeshStandardMaterial({ color: 0x16505f, roughness: 0.6 });
        for (let i = 0; i < 5; i++) {
          const fg = new T.Group();
          const bd = new T.Mesh(new T.SphereGeometry(0.4, 10, 7), sm); bd.scale.set(0.42, 0.5, 1.5); fg.add(bd);
          const tl = new T.Mesh(new T.ConeGeometry(0.32, 0.5, 4), sm); tl.rotation.x = Math.PI / 2; tl.position.z = 0.85; tl.scale.set(0.3, 1, 1); fg.add(tl);
          fg.userData = { r: 1.4 + i * 0.55, sp: 0.55 + i * 0.08, ph: i * 1.3 };
          fishShapes.add(fg);
        }
        fishShapes.position.set(4.4, -1.15, -1.4); fishShapes.visible = false; reefGroup.add(fishShapes);
      }
    }

    /* ================================================================ CREATURE STATE */
    const CRE = {
      t: 0, enc: null,
      whalePos: new T.Vector3(), whaleSurf: 0, whaleSpoutAcc: 0,
      coastPhase: 'approach', coastT: 0, coastPos: new T.Vector3(),
      turtlePos: new T.Vector3(), jellyPos: new T.Vector3(),
    };

    function updateCreatures(dt, time, st, bpos, bquat) {
      const enc = st.enc;
      // dolphins
      const showD = enc && enc.type === 'dolphin';
      dolphinGroup.visible = !!showD;
      if (showD) {
        CRE.t = enc.t;
        const hrad = st.boat.headingRad;
        const F = _f.set(Math.sin(hrad), 0, -Math.cos(hrad));
        const R = _r.set(Math.cos(hrad), 0, Math.sin(hrad));
        const accompany = enc.stage === 'accompany' || enc.stage === 'fed';
        dolphins.forEach((d, i) => {
          const cyc = 4.4 + i * 0.25;
          const tt = (time + d.phase * 1.3) % cyc;
          const jumpP = tt < 1.9 ? tt / 1.9 : -1;
          let lat, fwdOff;
          if (accompany) {
            lat = d.side * (5.2 + i * 1.25) + Math.sin(time * 0.5 + i) * 0.6;
            fwdOff = -1.5 + Math.sin(time * 0.35 + i * 1.4) * 3.5 + (i % 2) * 1.6;
          } else {
            lat = d.side * (6.5 + Math.sin(time * 0.35 + d.phase) * 2.6) + Math.sin(time * 0.5 + i) * 0.5;
            fwdOff = d.fwd + Math.sin(time * 0.3 + d.phase) * 3.2;
          }
          const x = bpos.x + R.x * lat + F.x * fwdOff;
          const z = bpos.z + R.z * lat + F.z * fwdOff;
          d.g.visible = true;
          if (jumpP >= 0) {
            const y0 = waveY(x, z, time);
            const arc = Math.sin(jumpP * Math.PI);
            d.g.position.set(x, y0 - 0.5 + arc * 2.6 + 0.2, z);
            d.g.rotation.set(-Math.cos(jumpP * Math.PI) * 0.95, -hrad + (d.side > 0 ? 0 : Math.PI) + (accompany ? 0 : d.side * 0.3), d.side * 0.35);
          } else {
            d.g.position.set(x, -1.4, z);
            d.g.rotation.set(0, -hrad, 0);
          }
        });
      }
      // seals
      const showS = enc && enc.type === 'seal';
      sealGroup.visible = !!showS;
      if (showS) {
        const hrad = st.boat.headingRad;
        const F = _f.set(Math.sin(hrad), 0, -Math.cos(hrad));
        const R = _r.set(Math.cos(hrad), 0, Math.sin(hrad));
        const accompany = enc.stage === 'accompany' || enc.stage === 'fed';
        seals.forEach((s, i) => {
          let lat, fwdOff;
          if (accompany) {
            const ang = time * 0.55 + s.a;
            lat = Math.sin(ang) * 8.5;
            fwdOff = Math.cos(ang) * 9 + 2;
          } else {
            const ang = time * 0.32 + s.a;
            lat = Math.cos(ang) * s.r;
            fwdOff = Math.sin(ang) * s.r - 2;
          }
          const x = bpos.x + R.x * lat + F.x * fwdOff;
          const z = bpos.z + R.z * lat + F.z * fwdOff;
          const y = waveY(x, z, time);
          s.g.visible = true;
          s.g.position.set(x, y + 0.05 + Math.sin(time * 1.6 + s.ph) * 0.14, z);
          s.g.rotation.y = Math.atan2(-(bpos.x - x), -(bpos.z - z)) + Math.sin(time * 0.8 + s.ph) * 0.4;
        });
      }
      // whale
      const showW = enc && enc.type === 'whale';
      whaleGroup.visible = !!showW; whaleShadow.visible = !!showW;
      if (showW) {
        const hrad = st.boat.headingRad;
        const F = _f.set(Math.sin(hrad), 0, -Math.cos(hrad));
        const R = _r.set(Math.cos(hrad), 0, Math.sin(hrad));
        const lat = 26 + Math.sin(time * 0.12) * 3;
        const fwdOff = 34;
        const x = bpos.x + R.x * lat + F.x * fwdOff;
        const z = bpos.z + R.z * lat + F.z * fwdOff;
        const surfT = (time - (enc.t0 || time)) % 26;
        let surf = 0;
        if (surfT < 9) surf = Math.sin(Math.min(1, surfT / 3.5) * Math.PI / 2) * Math.sin(Math.min(1, (9 - surfT) / 2.5) * Math.PI / 2);
        else surf = 0;
        CRE.whaleSurf = surf;
        const y = -4.2 + surf * 5.4;
        whaleGroup.position.set(x, y, z);
        whaleGroup.rotation.y = Math.atan2(-R.x, -R.z) * 0 - hrad + Math.PI * 0.5 + 0.35 + Math.sin(time * 0.1) * 0.1;
        whaleTail.rotation.x = Math.sin(time * 0.7) * 0.25;
        whaleShadow.position.set(x, 0.06, z);
        whaleShadow.material.opacity = 0.32 * (1 - surf * 0.4);
        CRE.whalePos.set(x, y, z);
        // spout when surfacing high
        if (surf > 0.72) {
          CRE.whaleSpoutAcc += dt;
          if (CRE.whaleSpoutAcc > 0.05) {
            CRE.whaleSpoutAcc = 0;
            for (let k = 0; k < 3; k++) {
              spawnParticle(x + (Math.random() - 0.5) * 0.5, y + 2.6, z + (Math.random() - 0.5) * 0.5,
                (Math.random() - 0.5) * 1.6, 5.5 + Math.random() * 2.5, (Math.random() - 0.5) * 1.6, 1.5 + Math.random() * 0.6, 1.2, 3.4, 2);
            }
          }
        }
      }
      // shark
      const showSh = st.fish && st.fish.shark;
      sharkGroup.visible = !!showSh;
      if (showSh) {
        const target = st.fish.sharkPos || _v3.set(bpos.x + 4.5, 0, bpos.z);
        const a = time * 0.55 + (st.fish.sharkT || 0);
        const rad = 4.2 + (st.fish.sharkLeave || 0) * 9;
        const x = target.x + Math.cos(a) * rad;
        const z = target.z + Math.sin(a) * rad;
        sharkGroup.position.set(x, waveY(x, z, time) + 0.18, z);
        sharkGroup.rotation.y = -a + Math.PI; // tangent
        sharkGroup.rotation.z = 0.05;
        sharkGroup.visible = (st.fish.sharkLeave || 0) < 1.0;
      }
      // coastguard
      const showC = st.coast;
      coastGroup.visible = !!showC;
      if (showC) {
        const hrad = st.boat.headingRad;
        const F = _f.set(Math.sin(hrad), 0, -Math.cos(hrad));
        const R = _r.set(Math.cos(hrad), 0, Math.sin(hrad));
        let dist, lat = 7;
        if (showC.phase === 'approach') dist = lerp(150, 15, smooth(0, 1, showC.t));
        else if (showC.phase === 'halt') dist = 15 + Math.sin(time * 0.8) * 0.6;
        else dist = 15 + showC.t * 90;
        const x = bpos.x + F.x * dist + R.x * lat;
        const z = bpos.z + F.z * dist + R.z * lat;
        coastGroup.position.set(x, waveY(x, z, time) - 0.15, z);
        coastGroup.rotation.y = -hrad + Math.PI + Math.sin(time * 0.5) * 0.06;
        coastGroup.rotation.z = Math.sin(time * 1.1) * 0.03;
        coastLightMat.opacity = 0.35 + 0.65 * (Math.sin(time * 6) > 0 ? 1 : 0.15);
        CRE.coastPos.set(x, 1.5, z);
      }
      // turtle + jelly (reef group, local coords; group positioned at anchor)
      const turtleOn = st.reefAt && (st.camMode === 'swim' || st.camMode === 'fishing' || st.phase === 'swim');
      if (turtleOn) {
        const a = time * 0.16;
        const tx = Math.cos(a) * 9.5, tz = Math.sin(a) * 7.5;
        turtle.visible = true;
        turtle.position.set(tx, -2.1 + Math.sin(time * 0.7) * 0.25, tz);
        turtle.rotation.y = Math.atan2(Math.sin(a) * 9.5, -Math.cos(a) * 7.5);
        turtleParts.forEach((p, i) => { p.rotation.z = Math.sin(time * (i < 2 ? 1.8 : 1.2) + i) * (i < 2 ? 0.55 : 0.3) * p.userData.sgn; });
        CRE.turtlePos.set(reefGroup.position.x + tx * Math.cos(reefGroup.rotation.y) + tz * Math.sin(reefGroup.rotation.y), -2.0, reefGroup.position.z - tx * Math.sin(reefGroup.rotation.y) + tz * Math.cos(reefGroup.rotation.y));
      } else turtle.visible = false;
      const nightGlow = st.night > 0.5;
      planktonMat.opacity = nightGlow ? 0.95 : 0.0;
      jellyGroups.forEach((jg) => {
        jg.visible = nightGlow;
        const u = jg.userData;
        jg.position.set(u.x + Math.sin(time * 0.22 + u.ph) * 1.6, u.y + Math.sin(time * 0.6 + u.ph) * 0.5, u.z + Math.cos(time * 0.18 + u.ph) * 1.2);
        jg.rotation.z = Math.sin(time * 0.5 + u.ph) * 0.15;
      });
      {
        const jp = jellyGroups[0].position, ry = reefGroup.rotation.y;
        CRE.jellyPos.set(reefGroup.position.x + jp.x * Math.cos(ry) + jp.z * Math.sin(ry), jp.y, reefGroup.position.z - jp.x * Math.sin(ry) + jp.z * Math.cos(ry));
      }
      // spray/wake self emission
      if (st.camMode === 'sail' && st.phase !== 'title' && st.phase !== 'arrival' && st.phase !== 'victory' && st.phase !== 'coast' && Math.abs(st.boat.speedKt) > 0.5) {
        const sp = st.boat.speedKt;
        wakeSpawnAcc += dt * (3 + Math.abs(sp) * 2.4);
        while (wakeSpawnAcc >= 1) {
          wakeSpawnAcc -= 1;
          const hrad = st.boat.headingRad;
          const sx = bpos.x - Math.sin(hrad) * 4.3 + (Math.random() - 0.5) * 1.4;
          const sz = bpos.z + Math.cos(hrad) * 4.3 + (Math.random() - 0.5) * 1.4;
          spawnParticle(sx, 0.1, sz, (Math.random() - 0.5) * 0.6, 0, (Math.random() - 0.5) * 0.6, 2.2 + Math.random() * 1.4, 1.4, 3.8, 0);
        }
        if (sp > 3) {
          spraySpawnAcc += dt * sp * 1.8;
          while (spraySpawnAcc >= 1) {
            spraySpawnAcc -= 1;
            const hrad = st.boat.headingRad;
            const side = Math.random() < 0.5 ? 1 : -1;
            const bx = bpos.x + Math.sin(hrad) * 6.1 + Math.cos(hrad) * side * 0.45;
            const bz = bpos.z - Math.cos(hrad) * 6.1 + Math.sin(hrad) * side * 0.45;
            spawnParticle(bx, 0.6, bz, Math.cos(hrad) * side * (1.2 + Math.random() * 1.2), 1.4 + Math.random() * 2.0, Math.sin(hrad) * side * (1.2 + Math.random() * 1.2), 0.55 + Math.random() * 0.3, 0.55, 0.18, 1);
          }
        }
      }
    }

    /* ================================================================ camera helper objects */
    const _v1 = new T.Vector3(), _v2 = new T.Vector3(), _v3 = new T.Vector3();
    const _f = new T.Vector3(), _r = new T.Vector3();
    const _q1 = new T.Quaternion(), _q2 = new T.Quaternion();
    const _e1 = new T.Euler();

    /* ================================================================ WORLD API */
    const cur = buildPal('sunset');
    let tgt = buildPal('sunset');
    let palName = 'sunset';
    const boatPos = new T.Vector3();
    const boatQuat = new T.Quaternion();
    let pitchS = 0, rollS = 0, heaveS = 0;
    let camMode = 'sail';
    let underwaterMode = false;
    const camBlend = { active: false, t: 0, dur: 0.9, fromPos: new T.Vector3(), fromQuat: new T.Quaternion(), fromFov: 70 };
    function blendCam(dur) {
      camBlend.active = true; camBlend.t = 0; camBlend.dur = dur || 0.8;
      camBlend.fromPos.copy(camera.position); camBlend.fromQuat.copy(camera.quaternion); camBlend.fromFov = camera.fov;
    }

    function setPalette(name, instant) {
      if (!PAL[name]) return;
      tgt = buildPal(name); palName = name;
      if (instant) { const n = buildPal(name); for (const k in cur) { if (cur[k] && cur[k].copy) cur[k].copy(n[k]); else cur[k] = n[k]; } }
    }
    function setCamMode(mode, dur) {
      if (mode === camMode) return;
      camBlend.active = true; camBlend.t = 0; camBlend.dur = dur || 0.9;
      camBlend.fromPos.copy(camera.position); camBlend.fromQuat.copy(camera.quaternion); camBlend.fromFov = camera.fov;
      camMode = mode;
    }

    function resize(w, h, dpr) {
      renderer.setPixelRatio(dpr || 1);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = camera.aspect < 0.8 ? 76 : (camera.aspect < 1.25 ? 66 : 58);
      camera.updateProjectionMatrix();
    }

    function updateJib(open, windSpeed, time) {
      const pos = jibGeo.attributes.position;
      const arr = pos.array;
      const A = JIB.A, B = JIB.B, C = JIB.C;
      const windF = 0.72 + windSpeed / 26;
      const uMax = 0.055 + 0.945 * open;
      let k = 0;
      for (let j = 0; j <= 15; j++) {
        for (let i = 0; i <= 9; i++) {
          const u = jibBase[k][0] * uMax, v = jibBase[k][1]; k++;
          // luff point
          const lx = A.x + (B.x - A.x) * v, ly = A.y + (B.y - A.y) * v, lz = A.z + (B.z - A.z) * v;
          // leech point (clew -> head)
          const ex = C.x + (B.x - C.x) * v, ey = C.y + (B.y - C.y) * v, ez = C.z + (B.z - C.z) * v;
          let px = lx + (ex - lx) * u, py = ly + (ey - ly) * u, pz = lz + (ez - lz) * u;
          const belly = Math.sin(Math.PI * clamp(u / Math.max(0.001, uMax), 0, 1)) * Math.pow(Math.sin(Math.PI * clamp(v, 0, 1)), 0.8) * (1.0 * windF) * open;
          const flut = (Math.sin(time * 5.0 + v * 8.5 + u * 3.0) * 0.075 + Math.sin(time * 8.3 + v * 15.0) * 0.03) * u * (1 - v * 0.45) * windF * open
            + Math.sin(time * 10 + v * 26) * 0.02 * (1 - open);
          px += -0.86 * (belly + flut); py += 0.1 * belly; pz += 0.48 * (belly + flut);
          arr[k * 3 - 3] = px; arr[k * 3 - 2] = py; arr[k * 3 - 1] = pz;
        }
      }
      pos.needsUpdate = true; jibGeo.computeVertexNormals();
    }

    function update(dt, st) {
      ampRef = st.amp;
      const time = st.time;

      /* palette tween */
      lerpPal(cur, tgt, 1 - Math.exp(-dt * 1.8));

      /* sun / moon dirs */
      const sunDir = dirFromAzEl(cur.sunAz, cur.sunEl);
      const moonDir = dirFromAzEl(cur.moonAz, cur.moonEl);

      /* boat buoyancy & transform */
      const hrad = st.boat.headingRad;
      const hx = st.boat.x, hz = st.boat.z;
      const Fx = Math.sin(hrad), Fz = -Math.cos(hrad);
      const Rx = Math.cos(hrad), Rz = Math.sin(hrad);
      const hBow = waveY(hx + Fx * 5.6, hz + Fz * 5.6, time);
      const hStern = waveY(hx - Fx * 3.6, hz - Fz * 3.6, time);
      const hStbd = waveY(hx + Rx * 1.7, hz + Rz * 1.7, time);
      const hPort = waveY(hx - Rx * 1.7, hz - Rz * 1.7, time);
      const hCenter = (hBow + hStern + hStbd + hPort) / 4;
      const pitchT = Math.atan2(hBow - hStern, 9.2) * 0.62;
      const rollT = Math.atan2(hStbd - hPort, 3.4) * 0.62 + st.boat.rudder * 0.05 * clamp(st.boat.speedKt / 5, 0, 1);
      const k = 1 - Math.exp(-dt * 4.5);
      pitchS = lerp(pitchS, pitchT, k); rollS = lerp(rollS, rollT, k); heaveS = lerp(heaveS, hCenter, k);
      boatPos.set(hx, heaveS, hz);
      _e1.set(pitchS, -hrad, rollS, 'YXZ');
      boatQuat.setFromEuler(_e1);
      boat.position.copy(boatPos); boat.quaternion.copy(boatQuat);
      boat.visible = true;

      /* jib & rod & flag & wheel */
      updateJib(st.jibOpen, st.windSpeed, time);
      jibMesh.visible = st.jibOpen > 0.02;
      jibFurlSleeve.visible = st.jibOpen < 0.5;
      rodGroup.visible = !!(st.fish && st.fish.active);
      // bobber & line (fishing mode)
      if (bobberGroup) {
        const fishOn = !!(st.fish && st.fish.active);
        bobberGroup.visible = fishOn; fishLine.visible = fishOn;
        if (fishOn) {
          const bw = _v3.set(4.6, 0, -1.4).applyQuaternion(boatQuat).add(boatPos);
          const by = waveY(bw.x, bw.z, time) + 0.08 - (st.fish.dip || 0);
          bobberGroup.position.set(bw.x, by, bw.z);
          bobberGroup.rotation.z = Math.sin(time * 2.2) * 0.16;
          const tip = _v2.copy(rodGroup.userData.tip).applyQuaternion(boatQuat).add(boatPos);
          const lp = fishLine.geometry.attributes.position;
          lp.array[0] = tip.x; lp.array[1] = tip.y; lp.array[2] = tip.z;
          lp.array[3] = bw.x; lp.array[4] = by; lp.array[5] = bw.z;
          lp.needsUpdate = true;
        }
      }
      wheelMesh.rotation.z = st.boat.rudder * (st.rudderVisual != null ? st.rudderVisual : 1) * 2.4;
      // flag flutter
      if (flagMesh) {
        const fp = flagMesh.geometry.attributes.position; const base = flagMesh.userData.base;
        for (let i = 0; i < fp.count; i++) {
          const x = base[i * 3];
          fp.array[i * 3 + 2] = Math.sin(time * 7 + x * 6) * 0.1 * (x + 0.42) + Math.sin(time * 11 + x * 11) * 0.04;
        }
        fp.needsUpdate = true;
      }

      /* sky + ocean follow camera */
      skyUni.uCamPos.value.copy(camera.position);
      skyUni.uTime.value = time;
      skyUni.uTop.value.copy(cur.skyTop); skyUni.uMid.value.copy(cur.skyMid); skyUni.uHorizon.value.copy(cur.skyHorizon);
      skyUni.uWarm.value.copy(cur.skyWarm); skyUni.uBottom.value.copy(cur.skyBottom);
      skyUni.uSunDir.value.copy(sunDir); skyUni.uSunColor.value.copy(cur.sunColor);
      skyUni.uMoonDir.value.copy(moonDir); skyUni.uMoonColor.value.copy(cur.moonColor);
      skyUni.uCloudLit.value.copy(cur.cloudLit); skyUni.uCloudDark.value.copy(cur.cloudDark);
      skyUni.uStars.value = cur.stars; skyUni.uSunGlow.value = cur.sunGlow; skyUni.uSunSize.value = cur.sunSize;
      skyUni.uCloudAmt.value = cur.cloudAmt; skyUni.uMoonAmt.value = cur.moonAmt; skyUni.uHorizonWarm.value = cur.horizonWarm;
      skyDome.position.set(camera.position.x, 0, camera.position.z);
      cloudGroup.position.set(camera.position.x, 0, camera.position.z);
      cloudGroup.rotation.y += dt * 0.002;
      cloudSprites.forEach(sp => {
        const az = sp.userData.az;
        const sunAzR = cur.sunAz * DEG;
        const d = Math.cos(az - sunAzR);
        const b = 0.62 + 0.38 * Math.max(0, d);
        sp.material.color.copy(cur.cloudLit).multiplyScalar(b);
        sp.material.opacity = cur.cloudAmt * sp.userData.baseOpacity * 1.35;
      });

      /* ocean uniforms */
      ocean.position.set(camera.position.x, 0, camera.position.z);
      oceanUni.uTime.value = time; oceanUni.uAmp.value = st.amp;
      oceanUni.uNight.value = cur.night; oceanUni.uClear.value = st.oceanClear; oceanUni.uWind.value = st.windFactor;
      oceanUni.uCamPos.value.copy(camera.position);
      oceanUni.uSunDir.value.copy(sunDir); oceanUni.uMoonDir.value.copy(moonDir);
      oceanUni.uSunColor.value.copy(cur.sunColor); oceanUni.uMoonColor.value.copy(cur.moonColor);
      oceanUni.uDeep.value.copy(cur.oceanDeep); oceanUni.uShallow.value.copy(cur.oceanShallow);
      oceanUni.uFoam.value.copy(cur.oceanFoam); oceanUni.uSkyTop.value.copy(cur.skyTop); oceanUni.uSkyHorizon.value.copy(cur.skyHorizon);
      oceanUni.uFogColor.value.copy(cur.fogColor); oceanUni.uGlowColor.value.copy(cur.oceanGlow);
      const wk = st.wake || [];
      const n = Math.min(20, wk.length);
      oceanUni.uWakeCount.value = n;
      for (let i = 0; i < n; i++) { const w = wk[i]; oceanUni.uWake.value[i].set(w.x, w.z, w.age, w.strength); }
      // transparent clear water / underwater handling
      const camUnder = camera.position.y < 0.02;
      const clear = Math.max(st.oceanClear, 0);
      oceanMat.transparent = true;
      oceanMat.depthWrite = !(camUnder || clear > 0.02);
      abyss.visible = (camUnder || clear > 0.02);
      abyss.position.set(st.reefAt ? st.reefAt.x : camera.position.x, -11, st.reefAt ? st.reefAt.z : camera.position.z);

      /* lights + fog */
      hemi.color.copy(cur.hemiSky); hemi.groundColor.copy(cur.hemiGround); hemi.intensity = cur.hemiInt;
      const lightDir = cur.night > 0.5 ? moonDir : sunDir;
      sunLight.position.copy(lightDir).multiplyScalar(400);
      sunLight.color.copy(cur.dirColor); sunLight.intensity = cur.dirInt;
      scene.fog.color.copy(cur.fogColor);
      if (underwaterMode) { scene.fog.color.copy(cur.oceanDeep).lerp(cur.oceanShallow, 0.6); scene.fog.density = 0.045; }
      renderer.toneMappingExposure = cur.exposure;
      // soft fill light for the underwater garden
      uwLight.intensity = underwaterMode ? (6 + cur.night * 2.5) : 0;
      uwLight.color.copy(cur.oceanShallow).lerp(new T.Color(0xffffff), 0.35);
      uwLight.position.copy(camera.position);

      /* night lights */
      windowMats.forEach(m => { m.opacity = cur.winGlow; });
      beaconSprites.forEach(m => { m.opacity = 0.15 + cur.beam * 1.3; });
      beamMats.forEach(m => { m.opacity = cur.beam * 0.16; });
      lighthouses.forEach(g => { if (g.userData.beamGroup) g.userData.beamGroup.rotation.y += dt * 0.55; });
      pMat.uniforms.uNight.value = cur.night;

      // gulls follow the boat in loose circles
      gulls.forEach((g, i) => {
        const u = g.userData;
        const a = time * u.sp + u.ph;
        const cx = boatPos.x + Math.sin(time * 0.05 + i) * 12;
        const cz = boatPos.z + Math.cos(time * 0.06 + i) * 12;
        g.position.set(cx + Math.cos(a) * u.r, u.h + Math.sin(time * 0.6 + i) * 1.4, cz + Math.sin(a) * u.r);
        g.rotation.y = Math.PI - a;
        const fl = Math.sin(time * u.flap + i) * 0.5;
        u.wl.rotation.z = -0.12 - fl * 0.55; u.wr.rotation.z = 0.12 + fl * 0.55;
        g.rotation.z = Math.sin(time * u.flap + i) * 0.1;
      });

      /* buoys bob */
      buoys.forEach(b => {
        b.g.position.y = waveY(b.x, b.z, time) - 0.1;
        b.g.rotation.z = Math.sin(time * 0.9 + b.phase) * 0.09;
        b.g.rotation.x = Math.cos(time * 0.7 + b.phase) * 0.07;
      });

      /* underwater garden follow */
      if (st.reefAt) {
        reefGroup.position.set(st.reefAt.x, 0, st.reefAt.z);
        reefGroup.rotation.y = -(st.reefAt.heading || 0) * DEG;
      }
      reefGroup.visible = (st.phase === 'fishing' || st.phase === 'swim');
      if (reefGroup.visible) {
        if (fishShapes) {
          const fishingNow = st.phase === 'fishing';
          fishShapes.visible = st.phase === 'fishing' || st.phase === 'swim';
          if (fishShapes.visible) {
            if (fishingNow) { fishShapes.position.set(4.4, -1.15, -1.4); fishShapes.scale.setScalar(0.8); }
            else { fishShapes.position.set(4.0, -3.0, -13.5); fishShapes.scale.setScalar(1.15); }
            fishShapes.children.forEach((fg, i) => {
              const u = fg.userData; const a = time * u.sp + u.ph;
              fg.position.set(Math.cos(a) * u.r, Math.sin(time * 0.8 + i) * 0.15, Math.sin(a) * u.r);
              fg.rotation.y = -a + Math.PI * 0.5 + Math.sin(time * 6 + i) * 0.12;
            });
          }
        }
        weeds.forEach(w => { w.rotation.x = Math.sin(time * 1.1 + w.userData.ph) * 0.16; w.rotation.z = Math.cos(time * 0.8 + w.userData.ph) * 0.12; });
        shafts.forEach(s => { s.material.opacity = (cur.night > 0.5 ? 0.035 : 0.085) * (0.75 + 0.25 * Math.sin(time * 0.5 + s.userData.ph)); });
        const bp = bubblesPts.geometry.attributes.position;
        bubbleData.forEach((b, i) => {
          const yy = ((b.y + time * b.sp) % 7.6) - 7.4;
          bp.array[i * 3] = b.x + Math.sin(time * 1.5 + b.ph) * 0.3;
          bp.array[i * 3 + 1] = yy;
          bp.array[i * 3 + 2] = b.z + Math.cos(time * 1.2 + b.ph) * 0.3;
        });
        bp.needsUpdate = true;
        bubblesPts.material.opacity = 0.55 + 0.2 * Math.sin(time);
        const pp = planktonPts.geometry.attributes.position;
        for (let i = 0; i < pp.count; i++) {
          pp.array[i * 3] += Math.sin(time * 0.35 + i) * 0.0022;
          pp.array[i * 3 + 1] += Math.sin(time * 0.5 + i * 1.3) * 0.0018;
        }
        pp.needsUpdate = true;
      }

      /* flight & creatures */
      updateCreatures(dt, time, st, boatPos, boatQuat);
      updateParticles(dt, time);

      /* ---------- camera pose ---------- */
      let tp = _v1, tq = _q1, tfov = camera.aspect < 0.8 ? 76 : (camera.aspect < 1.25 ? 66 : 58);
      if (camMode === 'swim' && st.swim) {
        const sw = st.swim;
        tp.set(sw.x, sw.y, sw.z);
        _e1.set(sw.pitch, sw.yaw, 0, 'YXZ');
        tq.setFromEuler(_e1);
        tfov = camera.aspect < 0.8 ? 78 : 66;
        if (sw.roll) { _q2.setFromAxisAngle(new T.Vector3(0, 0, 1), sw.roll); tq.multiply(_q2); }
      } else if (camMode === 'fishing' && st.fish) {
        const localPos = _v2.set(1.55, DECK_Y + 1.95, 0.95);
        _e1.set(-0.72 + (st.fish.lookPitch || 0), -0.98 + (st.fish.lookYaw || 0), 0, 'YXZ');
        _q2.setFromEuler(_e1);
        tp.copy(localPos).applyQuaternion(boatQuat).add(boatPos);
        tq.copy(boatQuat).multiply(_q2);
        tfov = camera.aspect < 0.8 ? 70 : 60;
      } else {
        const eye = _v2.set(0.78, DECK_Y + 1.45, 3.35);
        const ly = st.lookYaw || 0, lp = st.lookPitch || 0;
        _e1.set(lp + pitchS * 0.35, ly, 0, 'YXZ');
        _q2.setFromEuler(_e1);
        tp.copy(eye).applyQuaternion(boatQuat).add(boatPos);
        tq.copy(boatQuat).multiply(_q2);
      }
      if (camBlend.active) {
        camBlend.t += dt / camBlend.dur;
        const kk = smooth(0, 1, camBlend.t);
        camera.position.lerpVectors(camBlend.fromPos, tp, kk);
        camera.quaternion.copy(camBlend.fromQuat).slerp(tq, kk);
        camera.fov = lerp(camBlend.fromFov, tfov, kk);
        camera.updateProjectionMatrix();
        if (camBlend.t >= 1) camBlend.active = false;
      } else {
        camera.position.copy(tp);
        camera.quaternion.copy(tq);
        if (Math.abs(camera.fov - tfov) > 0.01) { camera.fov = tfov; camera.updateProjectionMatrix(); }
      }
      if (st.shake > 0) {
        camera.position.x += (Math.random() - 0.5) * st.shake * 0.35;
        camera.position.y += (Math.random() - 0.5) * st.shake * 0.35;
        camera.rotation.z += (Math.random() - 0.5) * st.shake * 0.02;
      }
      // camera underwater dimming handled by scene fog switch externally via setUnderwater
      return cur;
    }

    function setUnderwater(on) {
      underwaterMode = !!on;
      if (on) {
        scene.fog = new T.FogExp2(cur.oceanDeep.getHex(), 0.05);
        scene.fog.color.copy(cur.oceanDeep).lerp(cur.oceanShallow, 0.55);
      } else {
        scene.fog = new T.Fog(cur.fogColor.getHex(), 340, 1500);
      }
    }

    function capture(w, h, quality) {
      renderer.render(scene, camera);
      const src = renderer.domElement;
      const cw = w || 320; const ch = Math.round(cw * src.height / src.width);
      const c = document.createElement('canvas'); c.width = cw; c.height = ch;
      c.getContext('2d').drawImage(src, 0, 0, cw, ch);
      return c.toDataURL('image/jpeg', quality || 0.72);
    }

    function render() { renderer.render(scene, camera); }

    return {
      renderer, scene, camera, boatPos, boatQuat, cur,
      resize, update, render, setPalette, setCamMode, blendCam, setUnderwater, capture, waveY,
      getCamMode: () => camMode,
      CRE,
      cameraFwd(out) {
        return (out || new T.Vector3()).set(0, 0, -1).applyQuaternion(camera.quaternion);
      },
    };
  }

  window.YW = {
    create: createWorld,
    PORTS, REEFS, WAVES, PAL, dirFromAzEl,
  };
})();
