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
    { id: 'jeju', name: '제주항', x: -40, z: 60, R: 118, H: 12, dockR: 174, lat: 33.5240, lon: 126.5430 },
    { id: 'seongsan', name: '성산포', x: 792, z: 168, R: 104, H: 7, dockR: 165, lat: 33.4706, lon: 126.9350 },
    { id: 'chuja', name: '추자도', x: 387, z: -833, R: 98, H: 8, dockR: 165, lat: 33.9532, lon: 126.3220 },
  ];
  const REEFS = [
    // near Jeju harbor
    { x: 175, z: 105, r: 4.2 }, { x: 185, z: -20, r: 3.6 }, { x: 60, z: -85, r: 4.0 }, { x: -190, z: 120, r: 4.5 },
    // near Seongsanpo
    { x: 665, z: 235, r: 4.2 }, { x: 640, z: 120, r: 3.4 }, { x: 925, z: 215, r: 4.4 }, { x: 880, z: 60, r: 3.8 },
    // near Chujado
    { x: 445, z: -750, r: 4.0 }, { x: 500, z: -810, r: 3.4 }, { x: 300, z: -790, r: 4.4 }, { x: 420, z: -915, r: 4.0 },
  ];
  /* ---- 2구간 · 오키나와 (stage 2) — real lat/lon (나하항 → 자마미섬 → 이시가키섬), sailing world laid out
     in its own far-away stretch of ocean (x ≈ 18600–20500) so Jeju and Okinawa never share water. ---- */
  const OKINAWA_PORTS = [
    { id: 'naha', name: '나하항', x: 20400, z: 600, R: 112, H: 9, dockR: 168, lat: 26.2124, lon: 127.6792 },
    { id: 'zamami', name: '자마미섬', x: 19590, z: 490, R: 92, H: 7, dockR: 165, lat: 26.2312, lon: 127.3028 },
    { id: 'ishigaki', name: '이시가키섬', x: 18570, z: 1210, R: 108, H: 10, dockR: 168, lat: 24.3407, lon: 124.1556 },
  ];
  const OKINAWA_REEFS = [
    { x: 20120, z: 760, r: 4.2 }, { x: 19880, z: 330, r: 3.6 }, { x: 19230, z: 800, r: 4.0 }, { x: 18840, z: 960, r: 4.4 },
    { x: 19020, z: 1350, r: 4.0 }, { x: 18240, z: 1120, r: 4.2 }, { x: 20010, z: 560, r: 3.4 }, { x: 18790, z: 1480, r: 3.6 },
  ];
  /* ---- 3구간 · 타이완 해협 (stage 3) — real lat/lon (화롄항 → 지룽항 → 타이베이 단수이), its own far sea
     (x ≈ 38100–40500) so Jeju and Okinawa never share water with Taiwan. ---- */
  const TAIWAN_PORTS = [
    { id: 'hualien', name: '화롄항', x: 40200, z: 640, R: 112, H: 12, dockR: 168, lat: 23.9872, lon: 121.6015 },
    { id: 'keelung', name: '지룽항', x: 39360, z: 300, R: 104, H: 9, dockR: 166, lat: 25.1276, lon: 121.7392 },
    { id: 'taipei', name: '타이베이(단수이)', x: 38380, z: 860, R: 108, H: 8, dockR: 168, lat: 25.1695, lon: 121.4408 },
  ];
  const TAIWAN_REEFS = [
    { x: 40360, z: 700, r: 4.2 }, { x: 40460, z: 520, r: 3.6 }, { x: 40040, z: 900, r: 4.0 }, { x: 39850, z: 560, r: 4.4 },
    { x: 39500, z: 180, r: 4.2 }, { x: 39180, z: 160, r: 3.6 }, { x: 39560, z: 440, r: 4.0 },
    { x: 38200, z: 960, r: 4.4 }, { x: 38560, z: 990, r: 3.8 }, { x: 38240, z: 640, r: 4.0 },
  ];
  /* ---- 4구간 · 남중국해 (stage 4) — real lat/lon (다낭항 → 호이안(참섬) → 리썬섬), its own far sea
     (x ≈ 58000–60500) so Jeju, Okinawa and Taiwan never share water with the Vietnamese coast. ---- */
  const SOUTHCHINA_PORTS = [
    { id: 'danang', name: '다낭항', x: 60200, z: 600, R: 112, H: 11, dockR: 168, lat: 16.0544, lon: 108.2022 },
    { id: 'hoian', name: '호이안(참섬)', x: 59280, z: 340, R: 104, H: 9, dockR: 166, lat: 15.9553, lon: 108.5162 },
    { id: 'lyson', name: '리썬섬', x: 58220, z: 820, R: 110, H: 12, dockR: 168, lat: 15.3833, lon: 109.1167 },
  ];
  const SOUTHCHINA_REEFS = [
    { x: 60365, z: 664, r: 4.2 }, { x: 60440, z: 500, r: 3.6 }, { x: 60040, z: 860, r: 4.0 }, { x: 59640, z: 700, r: 3.8 },
    { x: 59420, z: 268, r: 4.4 }, { x: 59170, z: 430, r: 4.0 },
    { x: 58060, z: 900, r: 4.4 }, { x: 58420, z: 940, r: 3.8 }, { x: 58200, z: 600, r: 4.0 }, { x: 58600, z: 1120, r: 3.4 },
  ];
  /* ---- 5구간 · 인도양 (stage 5) — real lat/lon (포트루이스(모리셔스) → 레위니옹 → 노시베(마다가스카르)), its own far sea
     (x ≈ 78000–80550) so the four earlier seas never share water with the Indian Ocean. World x/z are a linear
     projection of the real coordinates (x = 80450 + (lon − 57.5012)·260, z = 1660 − (lat + 20.1609)·250). ---- */
  const INDIAN_PORTS = [
    { id: 'mauritius', name: '포트루이스', x: 80450, z: 1660, R: 112, H: 10, dockR: 168, lat: -20.1609, lon: 57.5012 },
    { id: 'reunion', name: '레위니옹', x: 79917, z: 1840, R: 106, H: 18, dockR: 166, lat: -20.8823, lon: 55.4504 },
    { id: 'nosybe', name: '노시베', x: 78049, z: -51, R: 114, H: 10, dockR: 170, lat: -13.3167, lon: 48.2667 },
  ];
  const INDIAN_REEFS = [
    { x: 80590, z: 1730, r: 4.2 }, { x: 80560, z: 1560, r: 3.6 }, { x: 80230, z: 1610, r: 4.0 },
    { x: 80050, z: 1905, r: 4.2 }, { x: 79760, z: 1885, r: 3.8 }, { x: 79900, z: 1650, r: 4.4 },
    { x: 78185, z: -20, r: 4.2 }, { x: 77900, z: 40, r: 3.8 }, { x: 78260, z: 225, r: 4.0 }, { x: 77850, z: 350, r: 3.4 },
  ];
  /* ---- 6구간 · 남아프리카 (stage 6) — real lat/lon (리차즈베이 → 더반 → 케이프타운(희망봉)), its own far sea
     (x ≈ 98150–100400) so the five earlier seas never share water with South Africa. World x/z are a linear
     projection of the real coordinates (x = 100150 + (lon − 31.0218)·155, z = 1050 − (lat + 29.8587)·400). ---- */
  const SA_PORTS = [
    { id: 'richardsbay', name: '리차즈베이', x: 100308, z: 619, R: 112, H: 10, dockR: 168, lat: -28.7807, lon: 32.0383 },
    { id: 'durban', name: '더반', x: 100150, z: 1050, R: 110, H: 12, dockR: 166, lat: -29.8587, lon: 31.0218 },
    { id: 'capetown', name: '케이프타운', x: 98197, z: 2676, R: 118, H: 12, dockR: 174, lat: -33.9249, lon: 18.4241 },
  ];
  const SA_REEFS = [
    { x: 100468, z: 690, r: 4.2 }, { x: 100430, z: 520, r: 3.6 }, { x: 100140, z: 640, r: 4.0 },
    { x: 100300, z: 1112, r: 4.2 }, { x: 100020, z: 1096, r: 3.8 }, { x: 100170, z: 916, r: 4.4 },
    { x: 98118, z: 2742, r: 4.2 }, { x: 98062, z: 2576, r: 3.8 }, { x: 98318, z: 2690, r: 4.0 }, { x: 98030, z: 2828, r: 3.4 },
  ];
  /* ---- 7구간 · 남대서양 (stage 7) — real lat/lon (세인트헬레나 → 페르난두 지 노로냐 → 헤시피(레시피)), its own far sea
     (x ≈ 118050–120500, z ≈ 60–2070) so the six earlier seas never share water with the South Atlantic. World x/z are a linear
     projection of the real coordinates (x = 119400 + (lon + 18.5)·80, z = 1000 − (lat + 9.5)·160). ---- */
  const SAT_PORTS = [
    { id: 'sthelena', name: '세인트헬레나', x: 120423, z: 2034, R: 108, H: 15, dockR: 168, lat: -15.9650, lon: -5.7089 },
    { id: 'fernando', name: '페르난두 지 노로냐', x: 118286, z: 97, R: 100, H: 11, dockR: 165, lat: -3.8549, lon: -32.4237 },
    { id: 'recife', name: '헤시피', x: 118090, z: 768, R: 114, H: 9, dockR: 170, lat: -8.0476, lon: -34.8770 },
  ];
  const SAT_REEFS = [
    { x: 120560, z: 2080, r: 4.2 }, { x: 120540, z: 1900, r: 3.6 }, { x: 120280, z: 1920, r: 4.0 },
    { x: 118420, z: 170, r: 4.2 }, { x: 118130, z: 190, r: 3.8 }, { x: 118400, z: -20, r: 4.0 },
    { x: 118220, z: 810, r: 4.2 }, { x: 118020, z: 900, r: 3.8 }, { x: 118180, z: 640, r: 4.4 }, { x: 117950, z: 700, r: 3.4 },
  ];
  /* ---- 8구간 · 카리브해 (stage 8) — real lat/lon (그레나다 → 세인트루시아 → 파나마(콜론·산블라스)), its own far sea
     (x ≈ 137400–140400, z ≈ 400–1350) so the seven earlier seas never share water with the Caribbean. World x/z are a linear
     projection of the real coordinates (x = 139300 + (lon + 67.5)·145, z = 900 − (lat − 11.6)·170). ---- */
  const CB_PORTS = [
    { id: 'grenada', name: '그레나다', x: 140134, z: 822, R: 106, H: 11, dockR: 166, lat: 12.0561, lon: -61.7488 },
    { id: 'stlucia', name: '세인트루시아', x: 140246, z: 507, R: 112, H: 13, dockR: 168, lat: 13.9094, lon: -60.9789 },
    { id: 'panama', name: '파나마(산블라스)', x: 137502, z: 1281, R: 110, H: 10, dockR: 170, lat: 9.3590, lon: -79.9016 },
  ];
  const CB_REEFS = [
    { x: 140270, z: 870, r: 4.2 }, { x: 140258, z: 754, r: 3.6 }, { x: 140018, z: 838, r: 4.0 },
    { x: 140366, z: 470, r: 4.2 }, { x: 140330, z: 582, r: 3.8 }, { x: 140140, z: 512, r: 4.4 },
    { x: 137646, z: 1232, r: 4.2 }, { x: 137620, z: 1342, r: 3.8 }, { x: 137378, z: 1272, r: 4.0 }, { x: 137706, z: 1402, r: 3.4 },
  ];
  /* ---- 9구간 · 동태평양 (stage 9) — real lat/lon (파나마 운하(발보아) → 갈라파고스 → 마르키즈(누쿠히바)), its own far sea
     (x ≈ 158000–161200, z ≈ 60–3280) so the eight earlier seas never share water with the East Pacific. World x/z are a linear
     projection of the real coordinates (x = 158200 + (−79.5646 − lon)·45, z = 250 + (8.9495 − lat)·160). ---- */
  const EPAC_PORTS = [
    { id: 'balboa', name: '발보아(파나마 운하)', x: 158200, z: 250, R: 110, H: 10, dockR: 170, lat: 8.9495, lon: -79.5646 },
    { id: 'galapagos', name: '갈라파고스', x: 158684, z: 1802, R: 108, H: 12, dockR: 168, lat: -0.7478, lon: -90.3138 },
    { id: 'marquesas', name: '마르키즈(누쿠히바)', x: 160924, z: 3108, R: 112, H: 15, dockR: 170, lat: -8.9114, lon: -140.1011 },
  ];
  const EPAC_REEFS = [
    { x: 158330, z: 300, r: 4.2 }, { x: 158120, z: 140, r: 3.6 }, { x: 158050, z: 320, r: 4.0 },
    { x: 158800, z: 1740, r: 4.2 }, { x: 158570, z: 1840, r: 3.8 }, { x: 158840, z: 1990, r: 4.0 }, { x: 158560, z: 1690, r: 3.4 },
    { x: 161060, z: 3050, r: 4.2 }, { x: 160800, z: 3160, r: 3.8 }, { x: 160760, z: 2980, r: 4.4 }, { x: 161120, z: 3150, r: 3.4 },
  ];
  /* ---- 10구간 · 남태평양 (stage 10) — real lat/lon (보라보라(프렌치 폴리네시아) → 통가(바바우) → 피지(난디)), its own far sea
     (x ≈ 178500–182000, z ≈ 250–950) so the nine earlier seas never share water with the South Pacific. World x/z are a linear
     projection of the real coordinates (x = 178800 + (−151.7415 − lon)*90, lon unwrapped across the date line; z = 400 + (−16.5004 − lat)*170). ---- */
  const SPAC_PORTS = [
    { id: 'borabora', name: '보라보라', x: 178800, z: 400, R: 112, H: 14, dockR: 170, lat: -16.5004, lon: -151.7415 },
    { id: 'tonga', name: '통가(바바우)', x: 180802, z: 766, R: 110, H: 12, dockR: 168, lat: -18.6512, lon: -173.9810 },
    { id: 'fiji', name: '피지(난디)', x: 181574, z: 617, R: 114, H: 13, dockR: 172, lat: -17.7765, lon: 177.4356 },
  ];
  const SPAC_REEFS = [
    { x: 178934, z: 452, r: 4.2 }, { x: 178736, z: 288, r: 3.6 }, { x: 178668, z: 474, r: 4.0 },
    { x: 180924, z: 824, r: 4.2 }, { x: 180678, z: 860, r: 3.8 }, { x: 180944, z: 690, r: 4.0 }, { x: 180668, z: 742, r: 3.4 },
    { x: 181722, z: 662, r: 4.2 }, { x: 181442, z: 702, r: 3.8 }, { x: 181418, z: 560, r: 4.4 }, { x: 181742, z: 590, r: 3.4 },
  ];
  const REGION_PORTS = { jeju: PORTS, okinawa: OKINAWA_PORTS, taiwan: TAIWAN_PORTS, southchinasea: SOUTHCHINA_PORTS, indian: INDIAN_PORTS, southafrica: SA_PORTS, southatlantic: SAT_PORTS, caribbean: CB_PORTS, eastpacific: EPAC_PORTS, southpacific: SPAC_PORTS };
  const REGION_REEFS = { jeju: REEFS, okinawa: OKINAWA_REEFS, taiwan: TAIWAN_REEFS, southchinasea: SOUTHCHINA_REEFS, indian: INDIAN_REEFS, southafrica: SA_REEFS, southatlantic: SAT_REEFS, caribbean: CB_REEFS, eastpacific: EPAC_REEFS, southpacific: SPAC_REEFS };
  const REGION_BOUND = { jeju: { x: 372, z: -386, r: 1150 }, okinawa: { x: 19520, z: 770, r: 1150 }, taiwan: { x: 39300, z: 700, r: 1300 }, southchinasea: { x: 59210, z: 710, r: 1300 }, indian: { x: 79250, z: 895, r: 1740 }, southafrica: { x: 99252, z: 1648, r: 1830 }, southatlantic: { x: 119400, z: 1120, r: 1750 }, caribbean: { x: 138874, z: 894, r: 1900 }, eastpacific: { x: 159562, z: 1679, r: 2200 }, southpacific: { x: 180190, z: 583, r: 1900 } };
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
      hemiSky: '#ffd2ac', hemiGround: '#1a5063', hemiInt: 0.94, dirColor: '#ffb178', dirInt: 1.28,
      horizonWarm: 0.95, night: 0.0, winGlow: 0.32, beam: 0.06, exposure: 1.06,
      uwFog: '#4d9da6', uwDeep: '#2e7c8c', uwShallow: '#9fded6', uwSun: '#ffe6bc', uwHemi: 0.42, uwDir: 0.4,
    },
    dawn: {
      skyTop: '#2a4f8f', skyMid: '#7c6f9e', skyHorizon: '#ffcf8f', skyWarm: '#ff9a52', skyBottom: '#e8a673',
      cloudLit: '#ffd3a4', cloudDark: '#63597f', cloudAmt: 0.55,
      sunColor: '#ffe2a8', sunGlow: 0.95, sunSize: 0.03, sunAz: 98, sunEl: 11,
      moonColor: '#dfe9ff', moonAmt: 0.0, moonAz: 142, moonEl: 28,
      stars: 0.0, fogColor: '#e6b184',
      oceanDeep: '#083c52', oceanShallow: '#36bfa8', oceanFoam: '#fff1dd', oceanGlow: '#6fffe4',
      hemiSky: '#ffd9b4', hemiGround: '#1a4d5f', hemiInt: 0.8, dirColor: '#ffbb80', dirInt: 1.02,
      horizonWarm: 0.95, night: 0.0, winGlow: 0.25, beam: 0.04, exposure: 0.94,
      uwFog: '#4d9da6', uwDeep: '#2e7c8c', uwShallow: '#9fded6', uwSun: '#ffedc8', uwHemi: 0.4, uwDir: 0.38,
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
      uwFog: '#12344b', uwDeep: '#0a2233', uwShallow: '#3e7e91', uwSun: '#dfe9ff', uwHemi: 0.18, uwDir: 0.11,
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
      uwFog: '#4d9da6', uwDeep: '#2e7c8c', uwShallow: '#a6e6da', uwSun: '#fff4d8', uwHemi: 0.44, uwDir: 0.42,
    },
  };
  /* ---- 오키나와 아열대 바다: 제주 청록 바다를 에메랄드 여울 + 코발트 깊은 바다 투톤으로 (낮·노을·밤 모두) ---- */
  const OKI_OVERRIDE = {
    sunset: {
      oceanDeep: '#0a3b8c', oceanShallow: '#3fe2c6', oceanFoam: '#fff4e4', oceanGlow: '#7dffe8', fogColor: '#e6b78e',
      uwFog: '#35b9bd', uwDeep: '#1d7fae', uwShallow: '#a8f7e6', uwSun: '#ffeccb',
    },
    dawn: {
      oceanDeep: '#0b3e96', oceanShallow: '#43e5c9', oceanFoam: '#fff5e6', oceanGlow: '#80ffe8', fogColor: '#e8bb92',
      uwFog: '#38bec0', uwDeep: '#2083b2', uwShallow: '#adf8e8', uwSun: '#fff0d0',
    },
    night: {
      oceanDeep: '#03182e', oceanShallow: '#0e9a98', oceanFoam: '#bff2ee', oceanGlow: '#63ffe6', fogColor: '#09203a',
      uwFog: '#10415e', uwDeep: '#0a2d4a', uwShallow: '#4aa8bc', uwSun: '#e2eeff',
    },
    day: {
      oceanDeep: '#0c53ac', oceanShallow: '#3ff0cf', oceanFoam: '#ffffff', oceanGlow: '#7dffe6', fogColor: '#a9e6f2',
      uwFog: '#2cc8c8', uwDeep: '#1589b8', uwShallow: '#b8fcec', uwSun: '#fff6dc',
    },
  };
  for (const k of Object.keys(OKI_OVERRIDE)) { PAL[k + 'Oki'] = Object.assign({}, PAL[k], OKI_OVERRIDE[k]); }
  /* ---- 타이완 해협(3구간): 짙은 청록·사파이어 바다 + 황금빛 등대 노을/맑은 낮 (제주 쪽빛·오키나와 에메랄드와 구분) ---- */
  const TW_OVERRIDE = {
    sunset: {
      skyTop: '#1b356b', skyMid: '#7a5a8f', skyHorizon: '#ffc078', skyWarm: '#ff8a3c', skyBottom: '#e0a070',
      oceanDeep: '#032b4d', oceanShallow: '#1c8a94', oceanFoam: '#ffe9c8', oceanGlow: '#79ffe4', fogColor: '#f0c090',
      sunColor: '#ffe0a0', dirColor: '#ffb070', hemiSky: '#ffd4a8', hemiGround: '#0f4458',
      uwFog: '#2f8f9c', uwDeep: '#1a6688', uwShallow: '#9be2d6', uwSun: '#ffe8c0',
    },
    dawn: {
      skyTop: '#21417a', skyMid: '#6f6796', skyHorizon: '#ffd08c', skyWarm: '#ff9a4e', skyBottom: '#e5a874',
      oceanDeep: '#063359', oceanShallow: '#22959f', oceanFoam: '#ffecd0', oceanGlow: '#7fffe6', fogColor: '#f2c898',
      uwFog: '#3396a2', uwDeep: '#1c6d90', uwShallow: '#a0e8dc', uwSun: '#ffefd0',
    },
    night: {
      oceanDeep: '#021b33', oceanShallow: '#0c6d86', oceanFoam: '#bfe8f2', oceanGlow: '#63ffe6', fogColor: '#071a33',
      uwFog: '#0e3a58', uwDeep: '#092846', uwShallow: '#4698b2', uwSun: '#e2eeff',
    },
    day: {
      skyTop: '#1452a6', skyMid: '#3f86cf', skyHorizon: '#c6e6f8', skyWarm: '#ffe4ba', skyBottom: '#aed8ea',
      oceanDeep: '#043a68', oceanShallow: '#1f9eac', oceanFoam: '#ffffff', oceanGlow: '#7dffe6', fogColor: '#aee0ec',
      uwFog: '#2596a6', uwDeep: '#116e9a', uwShallow: '#aaeadf', uwSun: '#fff4d8',
    },
  };
  for (const k of Object.keys(TW_OVERRIDE)) { PAL[k + 'Tw'] = Object.assign({}, PAL[k], TW_OVERRIDE[k]); }
  /* ---- 남중국해(4구간 · 베트남 다낭~호이안~리썬): 따뜻한 터쿼이즈 여울 + 딥 블루-그린 두 톤 바다,
     열대 맑은 하늘과 황금빛 해질녘 노을 (제주 쪽빛 · 오키나와 에메랄드 · 타이완 사파이어와 구분) ---- */
  const SCS_OVERRIDE = {
    sunset: {
      skyTop: '#1c3a76', skyMid: '#8a5f8e', skyHorizon: '#ffc67e', skyWarm: '#ff8e3e', skyBottom: '#e5a678',
      oceanDeep: '#064460', oceanShallow: '#35d6c0', oceanFoam: '#fff3e1', oceanGlow: '#7cffe6', fogColor: '#f2bd8e',
      sunColor: '#ffe2a4', dirColor: '#ffb274', hemiSky: '#ffd7ae', hemiGround: '#0e525f',
      uwFog: '#33b6b6', uwDeep: '#19738f', uwShallow: '#a3efe1', uwSun: '#ffecc6',
    },
    dawn: {
      skyTop: '#22427e', skyMid: '#7a6498', skyHorizon: '#ffd190', skyWarm: '#ff9c4e', skyBottom: '#e8ab76',
      oceanDeep: '#084a66', oceanShallow: '#3bdac4', oceanFoam: '#fff5e4', oceanGlow: '#80ffe8', fogColor: '#f3c494',
      uwFog: '#38bcbc', uwDeep: '#1c7a96', uwShallow: '#a8f2e5', uwSun: '#fff0d0',
    },
    night: {
      oceanDeep: '#03202f', oceanShallow: '#0e8f8c', oceanFoam: '#c2f1ec', oceanGlow: '#63ffe6', fogColor: '#081f32',
      uwFog: '#0f4558', uwDeep: '#0a2e42', uwShallow: '#4aa6b2', uwSun: '#e2eeff',
    },
    day: {
      skyTop: '#1460bd', skyMid: '#3f97de', skyHorizon: '#cbf1ff', skyWarm: '#ffeec8', skyBottom: '#b5e6f3',
      oceanDeep: '#07587c', oceanShallow: '#38e0cb', oceanFoam: '#ffffff', oceanGlow: '#7dffe6', fogColor: '#b4e9ef',
      uwFog: '#2ababa', uwDeep: '#137a9c', uwShallow: '#b5f7ea', uwSun: '#fff6dc',
    },
  };
  for (const k of Object.keys(SCS_OVERRIDE)) { PAL[k + 'Scs'] = Object.assign({}, PAL[k], SCS_OVERRIDE[k]); }
  /* ---- 인도양(5구간 · 모리셔스~레위니옹~마다가스카르): 맑고 찬란한 에메랄드·아쿠아 라군 + 짙은 인디고·사파이어 외해,
     남반구의 눈부신 한낮과 보랏빛 금빛 노을 (제주 쪽빛 · 오키나와 에메랄드 · 타이완 사파이어 · 남중국해 터쿼이즈와 구분) ---- */
  const INDIAN_OVERRIDE = {
    sunset: {
      skyTop: '#1b2a78', skyMid: '#7d4f9a', skyHorizon: '#ffbe86', skyWarm: '#ff8a46', skyBottom: '#e6a27c',
      oceanDeep: '#0a2468', oceanShallow: '#45efcf', oceanFoam: '#fff5e8', oceanGlow: '#8affea', fogColor: '#f2b992',
      sunColor: '#ffe3a8', dirColor: '#ffb276', hemiSky: '#ffd8b4', hemiGround: '#0c3f6a',
      uwFog: '#1fa6b8', uwDeep: '#0d4f86', uwShallow: '#aef7ea', uwSun: '#ffeec8',
    },
    dawn: {
      skyTop: '#203680', skyMid: '#7a5c9c', skyHorizon: '#ffd094', skyWarm: '#ff9c52', skyBottom: '#e8ab78',
      oceanDeep: '#0b2a70', oceanShallow: '#48f2d2', oceanFoam: '#fff6ea', oceanGlow: '#8cffec', fogColor: '#f3c296',
      uwFog: '#22acbe', uwDeep: '#10558e', uwShallow: '#b2faee', uwSun: '#fff2d4',
    },
    night: {
      oceanDeep: '#04102f', oceanShallow: '#0e7f96', oceanFoam: '#c8f4ee', oceanGlow: '#69ffe8', fogColor: '#07152e',
      uwFog: '#0e4058', uwDeep: '#0a2a48', uwShallow: '#46a2b6', uwSun: '#e2eeff',
    },
    day: {
      skyTop: '#0c54b8', skyMid: '#2c8fde', skyHorizon: '#d4f6ff', skyWarm: '#fff1cc', skyBottom: '#bceef5',
      oceanDeep: '#0b2c7a', oceanShallow: '#4df5d6', oceanFoam: '#ffffff', oceanGlow: '#8cffec', fogColor: '#c2f0f4',
      uwFog: '#1da8ba', uwDeep: '#0f5c98', uwShallow: '#bcfff2', uwSun: '#fff8dc',
    },
  };
  for (const k of Object.keys(INDIAN_OVERRIDE)) { PAL[k + 'Ind'] = Object.assign({}, PAL[k], INDIAN_OVERRIDE[k]); }
  /* ---- 남아프리카(6구간 · 리차즈베이~더반~케이프타운/희망봉): 서늘하고 드라마틱한 코발트·슬레이트 블루 바다 + 짙은 파도(흰 거품),
     희망봉의 청명한 남반구 하늘과 금빛·보랏빛 황혼 (제주 쪽빛 · 오키나와 에메랄드 · 타이완 사파이어 · 남중국해 터쿼이즈 · 인도양 라군과 구분) ---- */
  const SA_OVERRIDE = {
    sunset: {
      skyTop: '#152a66', skyMid: '#7d4a78', skyHorizon: '#ffb066', skyWarm: '#ff7a3a', skyBottom: '#e39a70',
      cloudLit: '#ffc79e', cloudDark: '#54406e', cloudAmt: 0.58,
      sunColor: '#ffdfa0', sunGlow: 1.06, sunSize: 0.032, sunAz: 118, sunEl: 6.0, fogColor: '#e8a47c',
      oceanDeep: '#071c4a', oceanShallow: '#2f8aa4', oceanFoam: '#fff0e0', oceanGlow: '#8fe0e8',
      hemiSky: '#ffd0ae', hemiGround: '#0a2d54', dirColor: '#ffab6a', dirInt: 1.26,
      uwFog: '#1a7394', uwDeep: '#0c3f6a', uwShallow: '#9cdde0', uwSun: '#ffe9c4',
    },
    dawn: {
      skyTop: '#1b3470', skyMid: '#6a6296', skyHorizon: '#ffd298', skyWarm: '#ff9a52', skyBottom: '#e6ab7a',
      fogColor: '#ecb78e', oceanDeep: '#082054', oceanShallow: '#2f93aa', oceanFoam: '#fff2e4', oceanGlow: '#8fe4ec',
      uwFog: '#1c7a9a', uwDeep: '#0d4470', uwShallow: '#a2e2e4', uwSun: '#ffeed0',
    },
    night: {
      skyTop: '#030a1c', skyMid: '#071430', skyHorizon: '#12305c', skyWarm: '#1b3f6c', skyBottom: '#0a1a2e',
      oceanDeep: '#03102c', oceanShallow: '#0d5e80', oceanFoam: '#c2e4f2', oceanGlow: '#66ffe8', fogColor: '#06142c',
      hemiSky: '#28477a', hemiGround: '#05131f', uwFog: '#0d3c56', uwDeep: '#082744', uwShallow: '#4396ae', uwSun: '#e2eeff',
    },
    day: {
      skyTop: '#0b3a7c', skyMid: '#2a6fb8', skyHorizon: '#cfe6f4', skyWarm: '#fff0cc', skyBottom: '#b4d6e8', cloudAmt: 0.46,
      cloudLit: '#ffffff', cloudDark: '#8fa6c0', fogColor: '#b7d2e4',
      oceanDeep: '#0a1f52', oceanShallow: '#2f7f9c', oceanFoam: '#eef6fb', oceanGlow: '#8fd8ec',
      hemiSky: '#dcecf8', hemiGround: '#123a54', dirColor: '#fff2da', dirInt: 1.42,
      uwFog: '#1c6484', uwDeep: '#0b3558', uwShallow: '#8fcfd8', uwSun: '#fff4dc',
    },
  };
  for (const k of Object.keys(SA_OVERRIDE)) { PAL[k + 'Za'] = Object.assign({}, PAL[k], SA_OVERRIDE[k]); }
  /* ---- 남대서양(7구간 · 세인트헬레나~페르난두 지 노로냐~헤시피): 따뜻한 적도 무역풍 바다 — 맑은 사파이어·터콰이즈 바다 + 화사한 열대 하늘 & 황금빛 노을
     (제주 쪽빛 · 오키나와 에메랄드 · 남아프리카 코발트와 구분되는 로열 사파이어·터콰이즈) ---- */
  const SAT_OVERRIDE = {
    sunset: {
      skyTop: '#1c3a8a', skyMid: '#c26a8a', skyHorizon: '#ffd27a', skyWarm: '#ff9a3e', skyBottom: '#f2b47a',
      cloudLit: '#ffd9a8', cloudDark: '#6a4a86', cloudAmt: 0.54,
      sunColor: '#ffe6a8', sunGlow: 1.10, sunSize: 0.034, sunAz: 196, sunEl: 5.0, fogColor: '#f6c088',
      oceanDeep: '#0a2f86', oceanShallow: '#22c8d6', oceanFoam: '#fff6e4', oceanGlow: '#9afff0',
      hemiSky: '#ffd9b0', hemiGround: '#0b3a72', dirColor: '#ffb46c', dirInt: 1.28,
      uwFog: '#1f9fc0', uwDeep: '#0f5a9a', uwShallow: '#aef7f2', uwSun: '#ffeecb',
    },
    dawn: {
      skyTop: '#213f92', skyMid: '#b2709a', skyHorizon: '#ffd692', skyWarm: '#ffa45a', skyBottom: '#f0b680',
      fogColor: '#f4c290', oceanDeep: '#0c3390', oceanShallow: '#26cfd8', oceanFoam: '#fff8ea', oceanGlow: '#9cfff2',
      uwFog: '#229fc4', uwDeep: '#115ea0', uwShallow: '#b2f9f4', uwSun: '#fff2d4',
    },
    night: {
      skyTop: '#030c24', skyMid: '#071a3e', skyHorizon: '#123c6e', skyWarm: '#1c4a7c', skyBottom: '#0a1e38',
      oceanDeep: '#04143a', oceanShallow: '#0e7a9a', oceanFoam: '#c8ecf6', oceanGlow: '#6afff0', fogColor: '#071a36',
      hemiSky: '#2a4f86', hemiGround: '#051726', uwFog: '#0d4664', uwDeep: '#082e50', uwShallow: '#43a0ba', uwSun: '#e2eeff',
    },
    day: {
      skyTop: '#0a54c2', skyMid: '#2c96e2', skyHorizon: '#d8f4ff', skyWarm: '#fff0c4', skyBottom: '#b8ecf6',
      cloudLit: '#ffffff', cloudDark: '#93b9d6', cloudAmt: 0.42, fogColor: '#bfeaf4',
      oceanDeep: '#0c3ea6', oceanShallow: '#22d2dc', oceanFoam: '#ffffff', oceanGlow: '#8ffff4',
      hemiSky: '#e4f6ff', hemiGround: '#125a86', dirColor: '#fff3d6', dirInt: 1.46,
      uwFog: '#18a8c8', uwDeep: '#0b5fa6', uwShallow: '#b6fff4', uwSun: '#fff6dc',
    },
  };
  for (const k of Object.keys(SAT_OVERRIDE)) { PAL[k + 'Sat'] = Object.assign({}, PAL[k], SAT_OVERRIDE[k]); }
  /* ---- 카리브해(8구간 · 그레나다~세인트루시아~파나마): 눈부신 카리브 크리스탈 아쿠아(#1fe5e0) & 코발트 블루 + 화사한 햇살 하늘 ---- */
  const CB_OVERRIDE = {
    sunset: {
      skyTop: '#16379a', skyMid: '#c4689a', skyHorizon: '#ffd27e', skyWarm: '#ff8e3a', skyBottom: '#f6b878',
      cloudLit: '#ffe2b0', cloudDark: '#6a4a98', cloudAmt: 0.50,
      sunColor: '#ffe9b0', sunGlow: 1.16, sunSize: 0.035, sunAz: 200, sunEl: 5.5, fogColor: '#fbc98e',
      oceanDeep: '#0a2f9a', oceanShallow: '#1fe5e0', oceanFoam: '#fff8ea', oceanGlow: '#a8fff8',
      hemiSky: '#ffe0b8', hemiGround: '#0a3a86', dirColor: '#ffb870', dirInt: 1.30,
      uwFog: '#18b6d8', uwDeep: '#0b5ab0', uwShallow: '#b8fff8', uwSun: '#fff0cc',
    },
    dawn: {
      skyTop: '#1b3ea0', skyMid: '#b06da4', skyHorizon: '#ffdc96', skyWarm: '#ff9e52', skyBottom: '#f4bc82',
      fogColor: '#f9cb94', oceanDeep: '#0c36a4', oceanShallow: '#22e8e0', oceanFoam: '#fffaf0', oceanGlow: '#a8fffa',
      uwFog: '#1bb8dc', uwDeep: '#0d60b8', uwShallow: '#bcfffa', uwSun: '#fff4d8',
    },
    night: {
      skyTop: '#020b2c', skyMid: '#06194a', skyHorizon: '#0f4080', skyWarm: '#1a4e8a', skyBottom: '#081f40',
      oceanDeep: '#03134a', oceanShallow: '#0a80b0', oceanFoam: '#c8f0fa', oceanGlow: '#6afff8', fogColor: '#061a40',
      hemiSky: '#2a4f90', hemiGround: '#04172a', uwFog: '#0a4a70', uwDeep: '#062e58', uwShallow: '#40a8c4', uwSun: '#e2eeff',
    },
    day: {
      skyTop: '#0a58dc', skyMid: '#2ea2f4', skyHorizon: '#e4fcff', skyWarm: '#fff6c8', skyBottom: '#baf4ff',
      cloudLit: '#ffffff', cloudDark: '#8fc2e4', cloudAmt: 0.34, fogColor: '#c2f2ff',
      oceanDeep: '#0a3cc4', oceanShallow: '#1fe5e0', oceanFoam: '#ffffff', oceanGlow: '#9bfff8',
      hemiSky: '#eafaff', hemiGround: '#0f6ca8', dirColor: '#fff8dc', dirInt: 1.54,
      uwFog: '#15c0e0', uwDeep: '#0a64b8', uwShallow: '#c0fff8', uwSun: '#fff8e0',
    },
  };
  for (const k of Object.keys(CB_OVERRIDE)) { PAL[k + 'Cb'] = Object.assign({}, PAL[k], CB_OVERRIDE[k]); }
  /* ---- 동태평양(9구간 · 파나마운하~갈라파고스~마르키즈): 깊은 사파이어 대양(#07248a) & 에메랄드 터콰이즈 여울(#1bd4b6) + 화사한 태평양 하늘 ---- */
  const EPAC_OVERRIDE = {
    sunset: {
      skyTop: '#142f8e', skyMid: '#b0568e', skyHorizon: '#ffcf76', skyWarm: '#ff8a3a', skyBottom: '#f4b274',
      cloudLit: '#ffe0ac', cloudDark: '#5c448f', cloudAmt: 0.48,
      sunColor: '#ffe6a8', sunGlow: 1.14, sunSize: 0.036, sunAz: 205, sunEl: 5.0, fogColor: '#f7c084',
      oceanDeep: '#082472', oceanShallow: '#1ad2b4', oceanFoam: '#fff6e4', oceanGlow: '#9cffee',
      hemiSky: '#ffe0b8', hemiGround: '#082e6e', dirColor: '#ffb468', dirInt: 1.28,
      uwFog: '#12a8b8', uwDeep: '#0a4a94', uwShallow: '#b0fff0', uwSun: '#fff0cc',
    },
    dawn: {
      skyTop: '#16359a', skyMid: '#a8609c', skyHorizon: '#ffd78e', skyWarm: '#ff9a4c', skyBottom: '#f2b87e',
      fogColor: '#f5c58c', oceanDeep: '#0a2a84', oceanShallow: '#1ed6b8', oceanFoam: '#fff8ec', oceanGlow: '#9cfff2',
      uwFog: '#14acca', uwDeep: '#0c50a0', uwShallow: '#b4fff2', uwSun: '#fff4d8',
    },
    night: {
      skyTop: '#010a26', skyMid: '#04153f', skyHorizon: '#0d3a72', skyWarm: '#15467e', skyBottom: '#06203c',
      oceanDeep: '#021240', oceanShallow: '#0a76a0', oceanFoam: '#c4ecf6', oceanGlow: '#62fff0', fogColor: '#05173a',
      hemiSky: '#24478a', hemiGround: '#03152a', uwFog: '#084468', uwDeep: '#052a50', uwShallow: '#3aa0bc', uwSun: '#e2eeff',
    },
    day: {
      skyTop: '#0838b8', skyMid: '#2a8ae8', skyHorizon: '#dcf8ff', skyWarm: '#fff4c4', skyBottom: '#b0efff',
      cloudLit: '#ffffff', cloudDark: '#86b4da', cloudAmt: 0.32, fogColor: '#b8e8fa',
      oceanDeep: '#07248a', oceanShallow: '#1bd4b6', oceanFoam: '#ffffff', oceanGlow: '#8ffff0',
      hemiSky: '#e6f8ff', hemiGround: '#0c5a98', dirColor: '#fff8dc', dirInt: 1.52,
      uwFog: '#10a8c0', uwDeep: '#084e98', uwShallow: '#b6fff0', uwSun: '#fff8e0',
    },
  };
  for (const k of Object.keys(EPAC_OVERRIDE)) { PAL[k + 'Epac'] = Object.assign({}, PAL[k], EPAC_OVERRIDE[k]); }
  /* ---- 남태평양(10구간 · 보라보라~통가~피지): 눈부신 터콰이즈 라군 — 민트빛 얕은 여울(#3af0d2)과 깊은 남태평양 코발트(#0a3fb2),
     맑고 화사한 폴리네시아 하늘과 진한 주황빛 노을 (동태평양 사파이어·에메랄드와 구분되는 밝은 터콰이즈·민트) ---- */
  const SPAC_OVERRIDE = {
    sunset: {
      skyTop: '#16399e', skyMid: '#c2629a', skyHorizon: '#ffd98a', skyWarm: '#ff9442', skyBottom: '#f7bc80',
      cloudLit: '#ffe6b6', cloudDark: '#5f4a96', cloudAmt: 0.46,
      sunColor: '#ffe9b0', sunGlow: 1.18, sunSize: 0.036, sunAz: 208, sunEl: 5.5, fogColor: '#fbc98e',
      oceanDeep: '#0a2f9a', oceanShallow: '#34eed4', oceanFoam: '#fff8ec', oceanGlow: '#a8fff6',
      hemiSky: '#ffe4be', hemiGround: '#08347e', dirColor: '#ffb86e', dirInt: 1.30,
      uwFog: '#18c0d4', uwDeep: '#0a54a4', uwShallow: '#bcfff6', uwSun: '#fff0cc',
    },
    dawn: {
      skyTop: '#1a3ea6', skyMid: '#b06ca4', skyHorizon: '#ffe09a', skyWarm: '#ffa256', skyBottom: '#f6c086',
      fogColor: '#f9cf96', oceanDeep: '#0c36a6', oceanShallow: '#3cf2d8', oceanFoam: '#fffaf0', oceanGlow: '#a8fffa',
      uwFog: '#1ac4d8', uwDeep: '#0c5ab0', uwShallow: '#c0fffa', uwSun: '#fff4d8',
    },
    night: {
      skyTop: '#020c2e', skyMid: '#051a4c', skyHorizon: '#0f4484', skyWarm: '#1a528c', skyBottom: '#082248',
      oceanDeep: '#02154a', oceanShallow: '#0a84b4', oceanFoam: '#c8f2fc', oceanGlow: '#66fff4', fogColor: '#061c44',
      hemiSky: '#264f94', hemiGround: '#03182c', uwFog: '#084c74', uwDeep: '#052e5a', uwShallow: '#3eacc8', uwSun: '#e2eeff',
    },
    day: {
      skyTop: '#0a52d2', skyMid: '#2e9cf0', skyHorizon: '#e2fcff', skyWarm: '#fff6c8', skyBottom: '#b8f6ff',
      cloudLit: '#ffffff', cloudDark: '#8cc0e6', cloudAmt: 0.30, fogColor: '#c0f2fb',
      oceanDeep: '#0a3fb2', oceanShallow: '#3af0d2', oceanFoam: '#ffffff', oceanGlow: '#a2fff4',
      hemiSky: '#ecfcff', hemiGround: '#0f68a4', dirColor: '#fffae0', dirInt: 1.56,
      uwFog: '#12b4cc', uwDeep: '#0a52a2', uwShallow: '#c0fff6', uwSun: '#fff8e2',
    },
  };
  for (const k of Object.keys(SPAC_OVERRIDE)) { PAL[k + 'Spac'] = Object.assign({}, PAL[k], SPAC_OVERRIDE[k]); }
  const COLOR_KEYS = ['skyTop', 'skyMid', 'skyHorizon', 'skyWarm', 'skyBottom', 'cloudLit', 'cloudDark', 'sunColor', 'moonColor', 'fogColor', 'oceanDeep', 'oceanShallow', 'oceanFoam', 'oceanGlow', 'hemiSky', 'hemiGround', 'dirColor', 'uwFog', 'uwDeep', 'uwShallow', 'uwSun'];
  const NUM_KEYS = ['cloudAmt', 'sunGlow', 'sunSize', 'sunAz', 'sunEl', 'moonAmt', 'moonAz', 'moonEl', 'stars', 'hemiInt', 'dirInt', 'horizonWarm', 'night', 'winGlow', 'beam', 'exposure', 'uwHemi', 'uwDir'];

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

  /* ---------------------------------------------------------------- asset cache-busting + CC0 GLB helpers */
  // Cache-busting query so phone Chrome always fetches the fresh build on a single refresh.
  const ASSET_V = '20270102-5';
  const assetUrl = (p) => p + '?v=' + ASSET_V;

  // linear THREE.Color -> soft matte Ghibli pastel (slightly desaturated, lifted, warm-tinted)
  function glbPastel(lin, o) {
    o = o || {};
    const c = new T.Color().copy(lin);
    c.convertLinearToSRGB();
    c.offsetHSL(o.hue || 0, -(o.desat == null ? 0.10 : o.desat), (o.lift == null ? 0.16 : o.lift));
    if (o.mix != null) {
      const m = new T.Color(o.mix); m.convertLinearToSRGB();
      c.lerp(m, o.mixAmt == null ? 0.18 : o.mixAmt);
    }
    const hsl = {}; c.getHSL(hsl);
    if (o.minL != null && hsl.l < o.minL) c.offsetHSL(0, 0, o.minL - hsl.l);
    if (o.maxL != null && hsl.l > o.maxL) c.offsetHSL(0, 0, o.maxL - hsl.l);
    c.r = clamp(c.r, 0, 1); c.g = clamp(c.g, 0, 1); c.b = clamp(c.b, 0, 1);
    c.convertSRGBToLinear();
    return c;
  }

  // Merge every mesh under a loaded GLTF into one non-indexed BufferGeometry with baked vertex colours.
  // colorFor(mesh, material) -> THREE.Color (linear). matrix optionally applied to the vertices.
  function glbMergeColored(root, colorFor, matrix) {
    root.updateMatrixWorld(true);
    const parts = [];
    root.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const g0 = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      g0.applyMatrix4(o.matrixWorld);
      if (matrix) g0.applyMatrix4(matrix);
      const pos = g0.attributes.position, nrm = g0.attributes.normal;
      const n = pos.count;
      const colArr = new Float32Array(n * 3);
      const c = colorFor(o, o.material) || new T.Color(1, 1, 1);
      for (let i = 0; i < n; i++) { colArr[i * 3] = c.r; colArr[i * 3 + 1] = c.g; colArr[i * 3 + 2] = c.b; }
      g0.setAttribute('color', new T.BufferAttribute(colArr, 3));
      if (!nrm) g0.computeVertexNormals();
      for (const k of Object.keys(g0.attributes)) { if (k !== 'position' && k !== 'normal' && k !== 'color') g0.deleteAttribute(k); }
      parts.push(g0);
    });
    if (!parts.length) return null;
    const out = new T.BufferGeometry();
    let total = 0; for (const g of parts) total += g.attributes.position.count;
    for (const nm of ['position', 'normal', 'color']) {
      const size = parts[0].attributes[nm].itemSize;
      const arr = new Float32Array(total * size); let off = 0;
      for (const g of parts) { arr.set(g.attributes[nm].array, off); off += g.attributes[nm].array.length; }
      out.setAttribute(nm, new T.BufferAttribute(arr, size));
    }
    return out;
  }

  // Normalise a geometry: centre x/z, put its lowest point on y=0, scale so its largest dimension = 1.
  function glbNormalize(geo) {
    geo.computeBoundingBox();
    const b = geo.boundingBox, size = new T.Vector3(); b.getSize(size);
    const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
    const s = 1 / Math.max(size.x, size.y, size.z, 0.0001);
    geo.translate(-cx, -b.min.y, -cz);
    geo.scale(s, s, s);
    geo.computeBoundingBox();
    const sz = new T.Vector3(); geo.boundingBox.getSize(sz);
    return { geometry: geo, height: sz.y, width: sz.x, depth: sz.z };
  }

  const _glbEuler = new T.Euler(), _glbQuat = new T.Quaternion(), _glbPos = new T.Vector3(), _glbScale = new T.Vector3(), _glbMat = new T.Matrix4();
  function glbComposeMatrix(x, y, z, rx, ry, rz, sx, sy, sz) {
    _glbEuler.set(rx || 0, ry || 0, rz || 0, 'YXZ');
    _glbQuat.setFromEuler(_glbEuler);
    _glbPos.set(x, y, z); _glbScale.set(sx, sy == null ? sx : sy, sz == null ? sx : sz);
    return _glbMat.compose(_glbPos, _glbQuat, _glbScale);
  }

  /* ---------------------------------------------------------------- REGION × SEASON species table
     Biogeographic spawning for the world tour. Each region lists the CC0 models & native species that
     belong in its waters, split by season. Stage 1 ('jeju' — 제주 · 성산포 · 추자도) spawns from this table.
     • Season defaults to the real current month: new Date().getMonth() -> seasonFromMonth().
     • Console testing helpers:  YW_SET_SEASON('spring'|'summer'|'autumn'|'winter'),  YW_SET_REGION('okinawa').
     • Schools entry: [modelKey, count, orbitR, y0, speed, phase, dir, bodyLenMeters, extras]
       extras: { flatRoll, near0, near1, wig, wigAmt, rollAmt }  (see addGlbSchool / updateFishSchools) */
  const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
  const SEASON_KO = { spring: '봄', summer: '여름', autumn: '가을', winter: '겨울' };
  function seasonFromMonth(m) {
    if (m >= 2 && m <= 4) return 'spring';     // 3–5월
    if (m >= 5 && m <= 7) return 'summer';     // 6–8월
    if (m >= 8 && m <= 10) return 'autumn';    // 9–11월
    return 'winter';                           // 12–2월
  }
  function autoSeason() { return seasonFromMonth(new Date().getMonth()); }
  let seasonOverride = null, regionOverride = null, applySpeciesHook = null, worldRegionHook = null;
  function resolveSeason() { return seasonOverride || autoSeason(); }
  function resolveRegion() { return regionOverride || 'jeju'; }
  function allSeasons(def) { return { spring: def, summer: def, autumn: def, winter: def }; }
  const SUNFISH_ENTRY = ['ocean-sunfish', 1, 33.0, -3.5, 0.035, 0.8, 1, 1.65, { near0: 8.0, near1: 12.0, wig: 0.85, wigAmt: 0.26, rollAmt: 0.16 }];
  const TURBOT_ENTRY = ['turbot', 4, 8.6, -6.35, 0.055, 1.1, 1, 0.82, { flatRoll: 1.40, near0: 2.4, near1: 5.0, wig: 1.6, wigAmt: 0.10, rollAmt: 0.05 }];

  const REGION_SEASON_SPECIES = {
    jeju: {
      label: '제주 · 성산포 · 추자도', climate: '온대~난대 혼합 바다 (제주 난류 · 쿠로시오 지류)',
      seasons: {
        spring: {
          title: '봄 — 다금바리·자리돔·참돔·돌돔 무리, 개복치, 바다거북, 남방큰돌고래',
          species: ['다금바리(자바리)', '자리돔·참돔·돌돔 무리', '개복치', '바다거북', '남방큰돌고래'],
          wildlife: ['turtle', 'dolphin'],
          schools: [
            ['coral-grouper', 5, 12.5, -2.8, 0.14, 0.4, 1, 0.95, {}],
            ['cardinalfish', 10, 17.5, -3.5, 0.17, 2.3, -1, 0.44, {}],
            ['cardinalfish', 7, 24.5, -2.4, 0.08, 5.2, 1, 0.40, {}],
            SUNFISH_ENTRY,
          ],
          bobber: [['cardinalfish', 3, 0.42], ['coral-grouper', 1, 0.85]],
        },
        summer: {
          title: '여름 — 다금바리·자리돔 무리, 개복치, 바다거북, 남방큰돌고래',
          species: ['다금바리(자바리)', '자리돔·참돔·돌돔 무리', '개복치', '바다거북', '남방큰돌고래'],
          wildlife: ['turtle', 'dolphin'],
          schools: [
            ['coral-grouper', 5, 12.5, -2.8, 0.14, 0.4, 1, 0.95, {}],
            ['cardinalfish', 11, 17.5, -3.5, 0.17, 2.3, -1, 0.44, {}],
            ['cardinalfish', 8, 24.5, -2.4, 0.08, 5.2, 1, 0.40, {}],
            ['ocean-sunfish', 2, 33.0, -3.5, 0.035, 0.8, 1, 1.65, { near0: 8.0, near1: 12.0, wig: 0.85, wigAmt: 0.26, rollAmt: 0.16 }],
          ],
          bobber: [['cardinalfish', 3, 0.42], ['coral-grouper', 1, 0.85]],
        },
        autumn: {
          title: '가을 — 방어·고등어 떼, 광어, 다금바리, 혹등고래',
          species: ['방어·고등어 무리', '광어(넙치)', '다금바리(자바리)', '혹등고래', '바다거북'],
          wildlife: ['turtle', 'whale'],
          schools: [
            ['coral-grouper', 4, 12.5, -2.8, 0.14, 0.4, 1, 0.95, {}],
            ['cardinalfish', 12, 17.0, -3.4, 0.19, 2.3, -1, 0.50, {}],
            ['cardinalfish', 8, 25.0, -2.2, 0.09, 5.2, 1, 0.46, {}],
            TURBOT_ENTRY,
            SUNFISH_ENTRY,
          ],
          bobber: [['cardinalfish', 3, 0.48], ['coral-grouper', 1, 0.85], ['turbot', 1, 0.62]],
        },
        winter: {
          title: '겨울 — 방어·고등어 떼, 광어, 다금바리, 혹등고래',
          species: ['방어·고등어 무리', '광어(넙치)', '다금바리(자바리)', '혹등고래'],
          wildlife: ['whale', 'turtle'],
          schools: [
            ['coral-grouper', 4, 12.5, -2.8, 0.14, 0.4, 1, 0.95, {}],
            ['cardinalfish', 12, 17.0, -3.4, 0.19, 2.3, -1, 0.50, {}],
            ['cardinalfish', 9, 25.0, -2.2, 0.09, 5.2, 1, 0.46, {}],
            ['turbot', 5, 8.6, -6.35, 0.055, 1.1, 1, 0.82, { flatRoll: 1.40, near0: 2.4, near1: 5.0, wig: 1.6, wigAmt: 0.10, rollAmt: 0.05 }],
          ],
          bobber: [['cardinalfish', 3, 0.48], ['coral-grouper', 1, 0.85], ['turbot', 1, 0.62]],
        },
      },
    },
    /* ---- future world-tour legs: data only, never spawned in Stage 1 ---- */
    okinawa: {
      label: '오키나와 · 동중국해 산호초', climate: '아열대 산호초',
      seasons: allSeasons({
        title: '오키나와 — 노랑양쏨(yellow tang)·거북복(cowfish)·만다린피시·줄무늬 열대어 떼',
        species: ['노랑양쏨(yellow tang)', '거북복(cowfish)', '만다린피시', '노랑·주황 줄무늬 열대어 떼', '다금바리'],
        wildlife: ['turtle'],
        schools: [
          ['yellow-tang', 12, 11.5, -3.0, 0.14, 0.4, 1, 0.60, {}],
          ['yellow-tang', 8, 18.5, -4.2, 0.10, 3.3, -1, 0.54, {}],
          ['cowfish', 4, 14.0, -3.6, 0.11, 2.1, -1, 0.55, {}],
          ['mandarinfish', 7, 7.4, -2.4, 0.19, 4.1, 1, 0.42, {}],
          ['cardinalfish', 14, 16.0, -3.2, 0.18, 2.6, -1, 0.46, {}],
          ['coral-grouper', 3, 13.0, -2.4, 0.16, 1.2, -1, 0.85, {}],
        ],
        bobber: [['yellow-tang', 2, 0.60], ['cowfish', 1, 0.55], ['mandarinfish', 1, 0.44]],
      }),
    },
    /* ---- 3구간 · 타이완 해협: 사파이어·청록 바다, 대만흰살농어·황다랑어·은갈치·날치·자주복·부시리 ----
       수중 어종: 산호초 열대어(만다린피시·거북복 떼) 대신 은빛·청색·황금 회유어 조합 —
       은빛 카디널피시 떼(은갈치·대만흰살농어 무리), 푸른 등에 금빛 옆줄의 카디널피시 떼(황다랑어·부시리),
       금빛 옐로탱(황금 회유어), 은회색 그루퍼(대만흰살농어), 작은 자줏빛 복어(자주복)만 남긴다. */
    taiwan: {
      label: '타이완 해협 · 화롄 · 지룽 · 단수이', climate: '아열대 해협 (쿠로시오 지류 · 타이완 해협)',
      seasons: allSeasons({
        title: '타이완 해협 — 황다랑어·부시리 떼, 대만흰살농어, 자주복, 날치, 은갈치',
        species: ['황다랑어·부시리 무리', '대만흰살농어', '은갈치', '날치', '자주복'],
        wildlife: ['turtle', 'whale'],
        schools: [
          ['cardinalfish', 14, 13.5, -3.0, 0.22, 0.5, 1, 0.92, {}],
          ['cardinalfish', 10, 21.5, -4.1, 0.16, 2.8, -1, 0.84, {}],
          ['cardinalfish', 8, 9.0, -2.2, 0.12, 3.9, -1, 0.72, {}],
          ['coral-grouper', 4, 14.0, -2.6, 0.16, 1.2, -1, 1.05, {}],
          ['yellow-tang', 6, 16.0, -3.4, 0.18, 4.1, 1, 0.72, {}],
          ['cowfish', 3, 10.0, -2.9, 0.12, 1.7, -1, 0.50, {}],
        ],
        bobber: [['cardinalfish', 3, 0.62], ['yellow-tang', 1, 0.60], ['cowfish', 1, 0.50]],
      }),
    },
    /* ---- 4구간 · 남중국해 / 베트남 해안: 산호초 + 열대 해협 — 노랑양쏨·만다린피시·나폴레옹피시·큰바리·줄무늬 열대어 떼 ---- */
    southchinasea: {
      label: '남중국해 · 다낭 · 호이안(참섬) · 리썬섬', climate: '열대 남중국해 (베트남 해안 산호초 · 강어귀)',
      seasons: allSeasons({
        title: '남중국해 — 노랑양쏨·만다린피시 산호초, 나폴레옹피시, 큰바리, 화려한 열대어 떼',
        species: ['노랑양쏨(yellow tang)', '만다린피시', '나폴레옹피시(혹돔)', '큰바리(자이언트 그루퍼)', '노랑꼬리 스내퍼·줄무늬 열대어 떼', '거북복(cowfish)'],
        wildlife: ['turtle', 'whale'],
        schools: [
          ['yellow-tang', 11, 11.0, -2.9, 0.15, 0.4, 1, 0.64, {}],
          ['yellow-tang', 7, 17.5, -4.0, 0.11, 3.3, -1, 0.58, {}],
          ['mandarinfish', 7, 7.4, -2.4, 0.19, 4.1, 1, 0.42, {}],
          ['humphead-wrasse', 2, 15.5, -3.1, 0.10, 1.7, -1, 1.45, {}],
          ['coral-grouper', 4, 12.6, -2.6, 0.15, 1.2, -1, 1.15, {}],
          ['cardinalfish', 12, 16.5, -3.3, 0.18, 2.6, -1, 0.46, {}],
          ['cowfish', 3, 9.6, -2.9, 0.12, 1.9, 1, 0.52, {}],
        ],
        bobber: [['yellow-tang', 2, 0.62], ['cowfish', 1, 0.52], ['mandarinfish', 1, 0.44]],
      }),
    },
    /* ---- 5구간 · 인도양: 모리셔스 라군 · 레위니옹 화산 · 마다가스카르 — 노랑양쏨·만다린피시 산호초, 자이언트 트레발리(은빛 떼), 혹돔, 큰바리, 나비고기·거북복 ---- */
    indian: {
      label: '인도양 · 모리셔스 · 레위니옹 · 마다가스카르', climate: '열대 인도양 (모리셔스 라군 · 레위니옹 화산섬 · 마다가스카르)',
      seasons: allSeasons({
        title: '인도양 — 노랑양쏨·만다린피시 산호초, 자이언트 트레발리 떼, 혹돔, 큰바리, 나비고기·거북복',
        species: ['노랑양쏨(yellow tang)', '만다린피시', '자이언트 트레발리 떼', '혹돔(나폴레옹피시)', '큰바리(자이언트 그루퍼)', '거북복(cowfish)'],
        wildlife: ['turtle', 'whale'],
        schools: [
          ['yellow-tang', 11, 11.2, -2.8, 0.15, 0.5, 1, 0.66, {}],
          ['yellow-tang', 7, 17.8, -4.0, 0.11, 3.3, -1, 0.60, {}],
          ['cardinalfish', 12, 9.4, -2.2, 0.19, 4.0, 1, 0.82, {}],
          ['cardinalfish', 8, 19.6, -4.4, 0.13, 1.3, -1, 0.76, {}],
          ['mandarinfish', 7, 7.4, -2.4, 0.19, 4.1, 1, 0.42, {}],
          ['humphead-wrasse', 2, 15.5, -3.1, 0.10, 1.7, -1, 1.45, {}],
          ['coral-grouper', 4, 12.6, -2.6, 0.15, 1.2, -1, 1.15, {}],
          ['cowfish', 3, 9.4, -2.9, 0.12, 1.9, 1, 0.52, {}],
        ],
        bobber: [['yellow-tang', 2, 0.62], ['cardinalfish', 1, 0.82], ['mandarinfish', 1, 0.44]],
      }),
    },
    /* ---- 6구간 · 남아프리카: 아열대 하구(리차즈베이) · 인도양 연안(더반) · 황금빛 해변 · 희망봉 벵겔라 한류 켈프 숲 —
       사딘(정어리) 떼 · 옐로테일(방어) · 케이프브림 · 코볼트 · 레드스텀프노즈 · 스누크 ---- */
    southafrica: {
      label: '남아프리카 · 리차즈베이 · 더반 · 케이프타운', climate: '남아프리카 온대 바다 (아열대 하구 · 인도양 연안 · 희망봉 한류)',
      seasons: allSeasons({
        title: '남아프리카 — 사딘(정어리) 떼, 옐로테일, 케이프브림, 코볼트, 레드스텀프노즈, 스누크',
        species: ['사딘(정어리) 떼', '옐로테일(방어)', '케이프브림', '코볼트(남아공민어)', '레드스텀프노즈', '스누크'],
        wildlife: ['turtle', 'whale'],
        schools: [
          ['cardinalfish', 14, 9.2, -2.2, 0.17, 0.7, 1, 0.55, {}],
          ['cardinalfish', 12, 18.4, -4.2, 0.12, 2.9, -1, 0.50, {}],
          ['yellow-tang', 8, 11.6, -2.9, 0.14, 3.8, 1, 0.66, {}],
          ['yellow-tang', 6, 19.2, -4.2, 0.10, 1.5, -1, 0.60, {}],
          ['coral-grouper', 3, 13.4, -2.8, 0.11, 1.9, -1, 1.22, {}],
          ['humphead-wrasse', 2, 16.2, -3.4, 0.09, 3.2, -1, 1.30, {}],
          ['cowfish', 2, 9.8, -3.0, 0.10, 4.3, 1, 0.50, {}],
        ],
        bobber: [['cardinalfish', 2, 0.55], ['yellow-tang', 1, 0.62]],
      }),
    },
    /* ---- 7구간 · 남대서양: 세인트헬레나 현무암섬 여울 · 페르난두 지 노로냐 터콰이즈 라군 · 헤시피(레시피) 황금 해변 —
       노랑양쏨·만다린피시·카디널피시 산호초, 혹돔, 큰바리, 거북복, 그리고 남대서양 전용 푸른바다거북 ---- */
    southatlantic: {
      label: '남대서양 · 세인트헬레나 · 페르난두 지 노로냐 · 헤시피', climate: '적도 남대서양 (화산섬 여울 · 터콰이즈 보호 라군 · 브라질 황금 해변)',
      seasons: allSeasons({
        title: '남대서양 — 노랑양쏨·만다린피시 산호초, 카디널피시 떼, 혹돔, 큰바리, 거북복, 푸른바다거북',
        species: ['노랑양쏨(yellow tang)', '만다린피시', '카디널피시 떼', '혹돔(나폴레옹피시)', '큰바리(자이언트 그루퍼)', '거북복(cowfish)'],
        wildlife: ['turtle', 'whale'],
        schools: [
          ['yellow-tang', 12, 10.8, -2.8, 0.15, 0.5, 1, 0.66, {}],
          ['yellow-tang', 7, 18.0, -4.0, 0.11, 3.3, -1, 0.60, {}],
          ['cardinalfish', 13, 9.0, -2.2, 0.19, 4.0, 1, 0.82, {}],
          ['cardinalfish', 8, 19.8, -4.4, 0.13, 1.3, -1, 0.76, {}],
          ['mandarinfish', 8, 7.2, -2.4, 0.19, 4.1, 1, 0.42, {}],
          ['humphead-wrasse', 2, 15.5, -3.1, 0.10, 1.7, -1, 1.45, {}],
          ['coral-grouper', 4, 12.6, -2.6, 0.15, 1.2, -1, 1.15, {}],
          ['cowfish', 3, 9.4, -2.9, 0.12, 1.9, 1, 0.52, {}],
        ],
        bobber: [['yellow-tang', 2, 0.62], ['cardinalfish', 1, 0.82], ['mandarinfish', 1, 0.44]],
      }),
    },
    southeast_asia: {
      label: '남중국해 · 동남아 산호초', climate: '열대 산호초',
      seasons: allSeasons({
        title: '동남아 — 만다린피시·다금바리 산호초',
        species: ['만다린피시', '다금바리'],
        wildlife: ['turtle'],
        schools: [
          ['mandarinfish', 6, 8.0, -2.8, 0.18, 0.9, 1, 0.42, {}],
          ['coral-grouper', 5, 12.0, -2.6, 0.15, 2.4, -1, 0.95, {}],
          ['cardinalfish', 8, 18.5, -3.8, 0.12, 4.4, 1, 0.48, {}],
        ],
        bobber: [['mandarinfish', 2, 0.44], ['coral-grouper', 1, 0.85]],
      }),
    },
    /* ---- 10구간 · 남태평양: 보라보라 터콰이즈 라군 · 통가 산호 여울 · 피지 마마누다 앞바다 —
       민트빛 여울과 코발트 대양, 노랑양쏨·만다린피시·카디널피시 떼, 큰바리, 거북복, 개복치, 그리고 남태평양 전용 세일피시 ---- */
    southpacific: {
      label: '남태평양 · 보라보라 · 통가(바바우) · 피지(난디)', climate: '열대 남태평양 (터콰이즈 라군 · 산호 환초 · 화산섬)',
      seasons: allSeasons({
        title: '남태평양 — 터콰이즈 라군, 노랑양쏨·만다린피시·카디널피시 떼, 큰바리, 개복치, 거북복',
        species: ['노랑양쏨(yellow tang) 떼', '만다린피시', '카디널피시 떼', '큰바리(자이언트 그루퍼)', '거북복(cowfish)', '개복치(ocean sunfish)'],
        wildlife: ['turtle', 'whale'],
        schools: [
          ['yellow-tang', 12, 10.8, -2.9, 0.15, 0.6, 1, 0.64, {}],
          ['cardinalfish', 13, 9.2, -2.3, 0.18, 3.9, 1, 0.80, {}],
          ['cardinalfish', 8, 19.4, -4.2, 0.12, 1.6, -1, 0.74, {}],
          ['mandarinfish', 8, 7.4, -2.4, 0.19, 4.0, 1, 0.42, {}],
          ['humphead-wrasse', 2, 15.8, -3.0, 0.10, 1.8, -1, 1.42, {}],
          ['coral-grouper', 4, 12.8, -2.7, 0.14, 1.3, -1, 1.16, {}],
          ['cowfish', 3, 9.6, -2.8, 0.12, 2.0, 1, 0.54, {}],
          ['ocean-sunfish', 2, 30.0, -3.4, 0.035, 0.9, 1, 1.60, { near0: 8.0, near1: 12.0, wig: 0.8, wigAmt: 0.24, rollAmt: 0.15 }],
        ],
        bobber: [['yellow-tang', 2, 0.62], ['cardinalfish', 1, 0.80], ['mandarinfish', 1, 0.44], ['cowfish', 1, 0.52]],
      }),
    },
    /* ---- 8구간 · 카리브해: 그레나다 산호초 여울 · 세인트루시아 피통 산 앞바다 · 파나마 산블라스 라군 —
       크리스탈 아쿠아 산호초, 노랑양쏨·카디널피시 산호초, 블루탕·프렌치엔젤피시, 큰바리, 그리고 카리브 전용 귀상어 ---- */
    caribbean: {
      label: '카리브해 · 그레나다 · 세인트루시아 · 파나마(산블라스)', climate: '열대 카리브해 (크리스탈 아쿠아 산호초 · 화산섬 · 백사장 라군)',
      seasons: allSeasons({
        title: '카리브해 — 크리스탈 아쿠아 산호초, 블루탕·프렌치엔젤피시, 노랑양쏨 떼, 큰바리, 거북복',
        species: ['블루탕(blue tang)', '프렌치엔젤피시', '노랑양쏨(yellow tang) 떼', '카디널피시 떼', '큰바리(자이언트 그루퍼)', '거북복(cowfish)'],
        wildlife: ['turtle', 'whale'],
        schools: [
          ['yellow-tang', 12, 10.8, -2.8, 0.15, 0.5, 1, 0.66, {}],
          ['yellow-tang', 7, 18.0, -4.0, 0.11, 3.3, -1, 0.60, {}],
          ['cardinalfish', 13, 9.0, -2.2, 0.19, 4.0, 1, 0.82, {}],
          ['cardinalfish', 8, 19.8, -4.4, 0.13, 1.3, -1, 0.76, {}],
          ['mandarinfish', 7, 7.6, -2.4, 0.19, 4.1, 1, 0.42, {}],
          ['humphead-wrasse', 2, 15.5, -3.1, 0.10, 1.7, -1, 1.45, {}],
          ['coral-grouper', 4, 12.6, -2.6, 0.15, 1.2, -1, 1.15, {}],
          ['cowfish', 3, 9.4, -2.9, 0.12, 1.9, 1, 0.52, {}],
        ],
        bobber: [['yellow-tang', 2, 0.62], ['cardinalfish', 1, 0.82], ['mandarinfish', 1, 0.44]],
      }),
    },
    /* ---- 9구간 · 동태평양: 발보아 갑문 여울 · 갈라파고스 현무암 바다 · 마르키즈 화산섬 앞바다 —
       사파이어 대양과 에메랄드 여울, 큰바리·노랑양쏨 떼, 거북복, 개복치, 그리고 동태평양 전용 황새치 ---- */
    eastpacific: {
      label: '동태평양 · 파나마(발보아) · 갈라파고스 · 마르키즈', climate: '적도 동태평양 (사파이어 대양 · 에메랄드 여울 · 현무암 화산섬)',
      seasons: allSeasons({
        title: '동태평양 — 사파이어 대양, 노랑양쏨·카디널피시 떼, 큰바리, 개복치, 거북복',
        species: ['노랑양쏨(yellow tang) 떼', '카디널피시 떼', '큰바리(자이언트 그루퍼)', '거북복(cowfish)', '개복치(ocean sunfish)', '범꼬리돔'],
        wildlife: ['turtle', 'whale'],
        schools: [
          ['yellow-tang', 11, 10.6, -2.9, 0.14, 0.7, 1, 0.64, {}],
          ['cardinalfish', 12, 9.2, -2.3, 0.18, 3.8, 1, 0.80, {}],
          ['cardinalfish', 8, 19.4, -4.2, 0.12, 1.5, -1, 0.74, {}],
          ['coral-grouper', 4, 12.8, -2.7, 0.14, 1.4, -1, 1.18, {}],
          ['cowfish', 3, 9.6, -2.8, 0.12, 2.1, 1, 0.54, {}],
          ['ocean-sunfish', 2, 30.0, -3.4, 0.035, 0.9, 1, 1.60, { near0: 8.0, near1: 12.0, wig: 0.8, wigAmt: 0.24, rollAmt: 0.15 }],
          ['humphead-wrasse', 2, 15.8, -3.0, 0.10, 1.9, -1, 1.40, {}],
        ],
        bobber: [['yellow-tang', 2, 0.62], ['cardinalfish', 1, 0.80], ['cowfish', 1, 0.52]],
      }),
    },
  };

  window.YW_SET_SEASON = function (s) {
    if (s == null) seasonOverride = null;
    else if (SEASONS.indexOf(s) >= 0) seasonOverride = s;
    if (applySpeciesHook) applySpeciesHook();
    return resolveSeason();
  };
  window.YW_SET_REGION = function (r) {
    if (r == null) regionOverride = null;
    else if (REGION_SEASON_SPECIES[r]) regionOverride = r;
    if (applySpeciesHook) applySpeciesHook();
    if (worldRegionHook) worldRegionHook(resolveRegion());
    return resolveRegion();
  };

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
    uniform vec3 uUwFog, uUwDeep, uUwShallow;
    uniform float uUnder;
    uniform sampler2D uPanoSunset, uPanoNight, uPanoUnder;
    uniform float uPanoSunsetAmt, uPanoNightAmt, uPanoUnderAmt;
    uniform float uPanoNightMix, uPanoDayMix, uUnderNightMix;
    uniform vec3 uPanoWarmTint, uPanoDayTint, uUnderTint;
    uniform float uPanoShiftSunset, uPanoShiftNight, uPanoShiftUnder;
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
      float md = max(dot(dir, normalize(uMoonDir)), 0.0);

      // ---- Studio Ghibli watercolor 360° sky panoramas (equirect on the BackSide dome) ----
      float eqU = atan(dir.z, dir.x) * 0.15915494 + 0.5;
      float eqV = asin(clamp(dir.y, -1.0, 1.0)) * 0.31830989 + 0.5;
      float panoSky = max(uPanoSunsetAmt, uPanoNightAmt);
      if (panoSky > 0.001) {
        vec3 pSun = pow(texture2D(uPanoSunset, vec2(fract(eqU + uPanoShiftSunset), eqV)).rgb, vec3(2.2));
        vec3 pNight = pow(texture2D(uPanoNight, vec2(fract(eqU + uPanoShiftNight), eqV)).rgb, vec3(2.2));
        vec3 sunPano = mix(pSun * uPanoWarmTint, pSun * uPanoDayTint, uPanoDayMix);
        vec3 panoCol = mix(sunPano, pNight, uPanoNightMix);
        // soft horizon feather so the painted horizon melts into the ocean fog band
        float hb = exp(-abs(h) * 34.0);
        panoCol = mix(panoCol, mix(uHorizon, uWarm, 0.4), hb * 0.30);
        col = mix(col, panoCol, panoSky * (1.0 - uUnder * 0.0));
      }

      // sun glow kept on top of the painting (soft additive) ; sun disc only when no pano
      col += uSunColor * (pow(sd, 8.0) * 0.30 + pow(sd, 64.0) * 0.55 + pow(sd, 480.0) * 1.1) * uSunGlow * mix(1.0, 0.55, panoSky);
      float disc = smoothstep(cos(uSunSize), cos(uSunSize * 0.72), sd);
      col = mix(col, uSunColor * 2.4, disc * uSunGlow * (1.0 - panoSky * 0.92));

      // moon disc fades when the night panorama already paints the crescent
      col += uMoonColor * (pow(md, 26.0) * 0.10 + pow(md, 220.0) * 0.38) * uMoonAmt * (1.0 - panoSky * 0.9);
      float mdisc = smoothstep(cos(0.030), cos(0.022), md);
      col = mix(col, uMoonColor * 1.7, mdisc * uMoonAmt * (1.0 - panoSky * 0.95));

      if (uStars > 0.001 && h > 0.015) {
        vec2 sp = vec2(atan(dir.z, dir.x) * 57.3, asin(clamp(dir.y, -1.0, 1.0)) * 57.3) * 2.0;
        vec2 cell = floor(sp); vec2 f = fract(sp);
        float rnd = hash21(cell);
        vec2 off = vec2(hash21(cell + 3.1), hash21(cell + 7.7));
        float d = length(f - off);
        float star = smoothstep(0.085, 0.0, d) * step(0.80, rnd);
        float tw = 0.6 + 0.4 * sin(uTime * 2.4 + rnd * 40.0);
        col += vec3(0.86, 0.92, 1.0) * star * tw * uStars * mix(1.0, 0.5, panoSky) * (0.5 + rnd);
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
        col = mix(col, ccol, cov * 0.86 * (1.0 - panoSky));
      }
      vec3 uwOut = col;
      if (uUnder > 0.001) {
        // underwater water-column backdrop: soft watercolor teal, no sunset band
        float uy = dir.y;
        vec3 ucol = mix(uUwFog, mix(uUwShallow, uUwDeep, 0.35), smoothstep(0.0, 0.6, uy));
        ucol = mix(ucol, uUwDeep * 0.78, 1.0 - smoothstep(-0.55, -0.03, uy));
        vec3 sunFlatU = normalize(vec3(uSunDir.x, 0.001, uSunDir.z));
        float azU = max(dot(normalize(vec3(dir.x, 0.001, dir.z)), sunFlatU), 0.0);
        ucol += uUwShallow * pow(azU, 4.0) * 0.12 * (0.4 + 0.6 * uSunGlow) * smoothstep(0.02, 0.3, uy);
        ucol += uSunColor * pow(max(dot(dir, normalize(uSunDir)), 0.0), 20.0) * 0.10 * uSunGlow * smoothstep(0.02, 0.25, uy);
        if (uPanoUnderAmt > 0.001) {
          // 360° Ghibli watercolor coral lagoon behind the 3D reef
          vec2 uuv = vec2(fract(eqU + uPanoShiftUnder + sin(uTime * 0.06) * 0.0025), eqV);
          vec3 pu = pow(texture2D(uPanoUnder, uuv).rgb, vec3(2.2));
          pu *= uUnderTint;
          // let the lagoon melt softly into the water-column fog near eye level (seamless with the ocean surface edge)
          float hfog = exp(-abs(uy + 0.02) * 7.0);
          pu = mix(pu, uUwFog, clamp(hfog * 0.62, 0.0, 0.92));
          ucol = mix(ucol, pu, uPanoUnderAmt * 0.94);
          // gentle sun shafts from above over the painting
          ucol += uUwShallow * pow(azU, 4.0) * 0.07 * (0.4 + 0.6 * uSunGlow) * smoothstep(0.02, 0.3, uy) * (1.0 - uUnderNightMix * 0.75);
        }
        uwOut = ucol;
      }
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      // underwater dome is emitted in display space so its horizon matches the water-column fog exactly
      if (uUnder > 0.001) gl_FragColor.rgb = mix(gl_FragColor.rgb, uwOut, uUnder);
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
    uniform float uTime, uAmp, uNight, uClear, uWind, uUnder, uUwFogDensity, uShoal;
    uniform vec3 uCamPos, uSunDir, uMoonDir, uSunColor, uMoonColor, uDeep, uShallow, uFoam, uSkyTop, uSkyHorizon, uFogColor, uGlowColor, uUwFogColor, uUwShallow, uUwDeep;
    uniform vec3 uShore;   // xy = 1st-person island centre (world xz), z = shore cut radius (0 = off)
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
      if (uShore.z > 0.0 && distance(vWPos.xz, uShore.xy) < uShore.z) discard;   // keep the ocean from covering the walkable shore terrain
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

      // ---- depth fade + shore foam: distance beyond each island's shoreline drives a clear emerald lagoon → deep indigo ocean ----
      float shoreDist = 1e5;
      float shoreFoam = 0.0;
      float shoreEdge = 0.0;
      for (int i=0;i<3;i++){
        vec4 isl = uIslands[i];
        float d = length(p - isl.xy) - isl.z;
        shoreDist = min(shoreDist, d);
        float band = 1.0 - smoothstep(0.0, 13.0, abs(d - 2.0));
        float wave = 0.5 + 0.5*sin(d*0.42 - uTime*1.5 + isl.w);
        shoreFoam = max(shoreFoam, band * wave * 0.9);
        // second, softer foam line rolling in behind the first + bright lacy waterline
        float band2 = 1.0 - smoothstep(0.0, 20.0, abs(d - 9.5 - 3.0 * sin(isl.w * 2.7)));
        float wave2 = 0.5 + 0.5 * sin(d * 0.27 - uTime * 1.02 + isl.w * 1.7);
        shoreFoam = max(shoreFoam, band2 * wave2 * 0.52);
        shoreEdge = max(shoreEdge, (1.0 - smoothstep(0.0, 3.6, abs(d - 0.4))) * (0.62 + 0.38 * sin(d * 1.3 - uTime * 1.9)));
      }
      float shoalN = fbm(p * 0.032 + vec2(3.7, 1.2)) - 0.5;
      float shoalT = clamp((shoreDist + shoalN * 34.0 - 1.5) / uShoal, 0.0, 1.0);
      float depthT = shoalT * shoalT * (3.0 - 2.0 * shoalT);   // 0 at the waterline → 1 in the open sea
      float shoalW = 1.0 - depthT;                              // 1 in the shallow lagoon → 0 offshore

      float crest = clamp(vH / (1.25 * uAmp), -1.0, 1.0);
      float crestUp = smoothstep(0.18, 0.95, crest);
      vec3 sn = normalize(uSunDir);
      vec3 water = mix(uDeep, mix(uShallow, uFoam, 0.04), clamp(shoalW * 0.82 + crestUp * 0.24, 0.0, 1.0));
      vec3 flatSun = normalize(vec3(uSunDir.x, 0.0, uSunDir.z));
      float towardSun = pow(max(dot(normalize(vec3(V.x,0.0,V.z)), flatSun), 0.0), 3.0);
      water += uShallow * 0.24 * crestUp * towardSun * (0.35 + 0.65 * depthT);

      // ---- refraction + depth fade: a virtual lagoon floor seen through the bent (Snell) surface ray ----
      //   coral patches, sand ripples and caustic light webs are sampled at the refracted floor point, so the
      //   seabed wobbles and bends with every wave; the deeper the water, the more the floor fades into uDeep.
      float caustW = 0.0;
      float dayK = 1.0 - uNight * 0.82;
      if (shoalW > 0.012 || uClear > 0.002) {
        float depthM = 0.7 + depthT * depthT * 11.5;                      // virtual floor depth (m)
        vec3 Tdir = refract(-V, N, 0.75);                                  // air → water (n = 1.33)
        if (dot(Tdir, Tdir) < 0.01) Tdir = normalize(vec3(-V.x * 0.75, -0.55, -V.z * 0.75));
        float drop = max(-Tdir.y, 0.18);
        vec2 rp = p + Tdir.xz * (min(depthM, 9.5) / drop) * 0.46;         // refracted hit point on the lagoon floor
        // lagoon floor: bright coral sand with ripples
        float sandRipple = 0.5 + 0.5 * sin(rp.x * 0.52 + sin(rp.y * 0.31 + uTime * 0.24) * 1.9 + fbm(rp * 0.11) * 3.0);
        vec3 sandCol = mix(uShallow * 1.02, vec3(1.0, 0.92, 0.76), 0.24) * (0.88 + 0.16 * sandRipple);
        // coral heads & seagrass patches (two scales) — teal / deep blue-green, with a few warm coral flecks
        float reef1 = smoothstep(0.52, 0.72, fbm(rp * 0.075 + vec2(4.1, 7.7)));
        float reef2 = smoothstep(0.60, 0.80, fbm(rp * 0.17 + vec2(-2.3, 1.1) + vec2(uTime * 0.015, 0.0)));
        float warm = smoothstep(0.78, 0.92, noise2(rp * 0.9 + vec2(uTime * 0.05, 2.2)));
        vec3 coralCol = mix(uDeep * 1.25 + uShallow * 0.38, uShallow * 0.48, 0.28);
        vec3 seabed = mix(sandCol, coralCol, reef1 * 0.78);
        seabed = mix(seabed, uDeep * 1.15 + uShallow * 0.42, reef2 * 0.55);
        seabed = mix(seabed, vec3(1.0, 0.62, 0.48) * (0.62 + 0.38 * uShallow), warm * reef1 * 0.26 * dayK);
        // caustics: bright sweeping light web on the floor + soft surface sparkle
        float ca1 = fbm(rp * 0.15 + vec2(uTime * 0.22, -uTime * 0.17));
        float ca2 = fbm(rp * 0.22 + vec2(-uTime * 0.19, uTime * 0.15) + vec2(5.3, 2.1));
        caustW = (1.0 - smoothstep(0.0, 0.075, abs(ca1 - ca2))) * (0.45 + 0.55 * noise2(rp * 0.55 + vec2(uTime * 0.3, uTime * 0.21)));
        seabed *= 1.0 + (0.20 + 0.38 * dayK) * caustW;
        seabed *= mix(0.34, 1.0, dayK);                                    // moonlight lagoon is dim blue, not white
        // attenuation with depth + boosted see-through in the clear-water view (uClear)
        float see = pow(shoalW, 1.35) * (0.22 + 0.78 * ndv) * (1.0 - 0.35 * depthT);
        see = max(see, uClear * (0.34 + 0.50 * ndv));
        float seeK = clamp(see * 0.72, 0.0, 0.66);
        water = mix(water, seabed, seeK);
        water += (uShallow * 0.08 + uSunColor * 0.04) * caustW * (shoalW * 0.45 + uClear * 0.30) * dayK;
      }

      // ---- Fresnel reflection: grazing angles pick up the sky, warm horizon glow and soft sun tint ----
      float fresW = clamp(fres * 0.52 + 0.04 + 0.04 * (1.0 - ndv), 0.0, 0.74);
      vec3 R = reflect(-V, N);
      R.y = abs(R.y);
      vec3 skyRefl = mix(uSkyHorizon * 0.72 + uSkyTop * 0.28, uSkyTop, pow(clamp(R.y, 0.0, 1.0), 0.55));
      vec3 Rflat = normalize(vec3(R.x, 0.0, R.z) + vec3(1e-4, 0.0, 0.0));
      float rimGlow = pow(max(dot(Rflat, flatSun), 0.0), 4.0) * (1.0 - clamp(R.y, 0.0, 1.0));
      skyRefl += uSunColor * rimGlow * 0.20 * (1.0 - uNight * 0.9);
      float colMix = clamp(fresW + uClear * 0.14, 0.0, 0.92);
      vec3 col = mix(water, skyRefl, colMix);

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
      float foam = clamp(white + shoreFoam + shoreEdge * 0.72, 0.0, 1.0);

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

      float alpha = 1.0;
      if (uClear > 0.001) {
        alpha = mix(1.0, 0.76, uClear);
        col = mix(col, mix(uShallow, uDeep, 0.4) * 1.0, 0.08 * uClear);
        // surface shimmer & caustic-like flicker for the clear water view
        float shim = pow(max(dot(R, sn), 0.0), 46.0) * (0.5 + 0.9 * glit);
        col += uSunColor * shim * 0.55 * uClear;
        float caust = noise2(p * 1.25 + vec2(uTime * 0.55, -uTime * 0.4)) * noise2(p * 2.3 - vec2(uTime * 0.45, uTime * 0.3));
        col += uShallow * 0.16 * (caust - 0.22) * uClear;
      }

      float ufg = 0.0;
      if (uUnder > 0.001) {
        // ---- water surface seen from below: soft watercolor Snell window + emerald ripples ----
        vec3 Vup = normalize(vWPos - uCamPos);
        float dirY = clamp(Vup.y, 0.0, 1.0);
        float rip1 = fbm(p * 0.42 + vec2(uTime * 0.11, -uTime * 0.085));
        float rip2 = fbm(p * 1.15 + vec2(-uTime * 0.19, uTime * 0.14) + 7.3);
        float rip = clamp(rip1 * 0.65 + rip2 * 0.55, 0.0, 1.0);
        float npm = step(0.5, uNight);
        vec3 ldir = normalize(mix(uSunDir, uMoonDir, npm));
        vec3 lcol = mix(uSunColor, uMoonColor, npm);
        float win = smoothstep(0.46, 0.84, dirY + (rip1 - 0.5) * 0.18);
        vec3 skyThru = mix(uSkyHorizon, uSkyTop, 0.4);
        vec3 winCol = mix(uUwShallow * 0.82 + uUwDeep * 0.28, skyThru * 0.6 + uUwShallow * 0.45, 0.2 + 0.2 * rip);
        float toL = max(dot(Vup, ldir), 0.0);
        winCol += lcol * (pow(toL, 5.0) * 0.36 + pow(toL, 28.0) * 0.62 + pow(toL, 150.0) * 0.85) * (1.0 - npm * 0.55);
        winCol += uUwShallow * 0.2 * (rip - 0.32);
        vec3 tirCol = mix(uUwDeep * 0.95, uUwFogColor * 0.92, 0.3 + 0.5 * rip);
        float cells = smoothstep(0.5, 0.82, rip) * smoothstep(0.34, 0.66, rip2);
        tirCol += uUwShallow * cells * 0.3;
        tirCol += uShallow * 0.06 * crestUp;
        vec3 surf = mix(tirCol, winCol, win);
        surf = mix(surf, uUwFogColor, (1.0 - smoothstep(0.02, 0.3, dirY)) * 0.92);
        col = mix(col, surf, uUnder);
        alpha = mix(alpha, 1.0, uUnder);
        ufg = 1.0 - exp(-(dist * uUwFogDensity) * (dist * uUwFogDensity));
      } else if (!gl_FrontFacing) {
        vec3 under = mix(uDeep*1.1 + uShallow*0.55, uShallow*1.55 + uSunColor*0.18, 0.5 + 0.25*sin(p.x*0.2 + p.y*0.15 + uTime));
        col = under + uShallow * 0.35 * crestUp;
        alpha = 0.72;
      }

      float fogAir = 1.0 - exp(-pow(dist * 0.0019, 1.5));
      col = mix(col, uFogColor, clamp(fogAir * (1.0 - uUnder), 0.0, 1.0));
      gl_FragColor = vec4(col, alpha);
      #include <tonemapping_fragment>
      // underwater fog blends after tone mapping so the surface matches the scene's water-column fog
      if (uUnder > 0.001) gl_FragColor.rgb = mix(gl_FragColor.rgb, uUwFogColor, clamp(ufg * uUnder, 0.0, 1.0));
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
    // (v20270102-4) WebGL 컨텍스트가 한 번 끊겼다 돌아오면(모바일 백그라운드·GPU 리셋·소프트웨어 렌더러 메모리) 캔버스 텍스처가
    // 검게 남지 않도록 모든 머티리얼·텍스처를 다시 올리게 표시한다.
    canvas.addEventListener('webglcontextrestored', () => {
      try {
        scene.traverse((o) => {
          const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : null;
          if (!mats) return;
          for (const m of mats) {
            for (const k in m) { const v = m[k]; if (v && v.isTexture) v.needsUpdate = true; }
            m.needsUpdate = true;
          }
        });
      } catch (e) { /* ignore */ }
    }, false);

    const scene = new T.Scene();
    const UW_FOG_DENSITY = 0.032;
    const airFog = new T.Fog(0xe8aa83, 340, 1500);
    const uwFog = new T.FogExp2(0x4d9da6, UW_FOG_DENSITY);
    const uwFogCol = new T.Color(0x4d9da6);
    scene.fog = airFog;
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

    /* ---------- CC0 GLB model loading (async, graceful fallback to procedural meshes) ---------- */
    const GLB = {
      models: {}, pending: 0, loaded: 0, failed: [],
      fishReady: false, treeReady: false, boatReady: false, whaleReady: false, whaleSharkReady: false,
      dolphinReady: false, sealReady: false, sharkReady: false, spermWhaleReady: false, dugongReady: false, mantaReady: false, orcaReady: false, seaTurtleReady: false, hammerheadReady: false,
      kinds: {}, treeGeos: {}, treeMat: null, boatGeo: null, boatMat: null, boats: [], treeCount: 0, fishCount: 0,
    };
    const gltfLoader = new T.GLTFLoader();
    // Eager pack: what the sailing world needs right away (fish, pastel sailing trees, rowboat, humpback whale).
    const GLB_FILES = {
      'yellow-tang': 'yellow-tang.glb', 'royal-gramma': 'royal-gramma.glb', 'mandarinfish': 'mandarinfish.glb',
      'cardinalfish': 'cardinalfish.glb', 'coral-grouper': 'coral-grouper.glb', 'humphead-wrasse': 'humphead-wrasse.glb',
      'ocean-sunfish': 'ocean-sunfish.glb', 'turbot': 'turbot.glb', 'cowfish': 'cowfish.glb',
      'palm-curved': 'low-poly-curved-palm-tree.glb', 'palm-tall': 'low-poly-tall-palm-tree.glb',
      'oak': 'low-poly-game-oak-tree.glb', 'pine': 'low-poly-game-pine-tree.glb', 'pine-round': 'low-poly-round-pine-tree.glb',
      'rowboat': 'pirate-rowboat.glb',
      'humpback-whale': 'humpback-whale.glb',
      'whale-shark': 'whale-shark.glb',
      'sperm-whale': 'sperm-whale.glb',
      'dugong': 'dugong.glb',
      'manta-ray': 'manta-ray.glb',
      'orca': 'orca.glb',
      'sea-turtle': 'sea-turtle.glb',
      'hammerhead': 'hammerhead-shark.glb',
      'dolphin': 'dolphin.glb',
      'seal': 'seal.glb',
      'shark': 'shark.glb',
    };
    // Lazy island pack (mint.gg CC0 PBR .glb, embedded textures resampled 2048→512 + uint16 indices, ~9 MB total).
    // Loaded on demand (prefetch after setting sail / when landing) so the first sail is never blocked by it.
    const SHORE_GLB_FILES = {
      'shore-lighthouse': 'white-stone-lighthouse.glb',
      'shore-pier': 'wooden-dock-pier.glb',
      'shore-wall': 'stacked-stone-garden-wall.glb',
      'shore-palm': 'coconut-palm-tree.glb',
      'shore-cottage': 'blue-seaside-cottage.glb',
      'shore-bench': 'wooden-garden-bench.glb',
      'shore-well': 'medieval-stone-well.glb',
      'shore-campfire': 'burning-campfire.glb',
      'shore-pine': 'japanese-black-pine-tree.glb',
      'shore-penguin': 'penguin.glb',
      'shiba': 'low-poly-shiba-inu.glb',
      // 7구간 남대서양 항구별 고유 육지·해안 생물 (v20270102-1 · mint.gg CC0 원본 무변형)
      'shore-tortoise': 'giant-tortoise.glb',       // 세인트헬레나 장수 거북 (조너선 모티브)
      'shore-toucan': 'toucan.glb',                 // 헤시피(브라질) 투칸
      'shore-turtle': 'sea-turtle.glb',             // 페르난두 지 노로냐 보호 해변 아기 바다거북 (이미 로드한 GLB.models['sea-turtle'] 재사용 — 중복 다운로드·텍스처 없음)
      // 8구간 카리브해 항구별 고유 육상 생물 (v20270102-2 · mint.gg CC0 원본 무변형)
      'shore-iguana': 'iguana.glb',                 // 그레나다 그린 이구아나
      'shore-flamingo': 'flamingo.glb',             // 세인트루시아 카리브 홍학(플라밍고)
      'shore-pelican': 'pelican.glb',               // 세인트루시아 갈색 펠리컨
      'shore-sloth': 'sloth.glb',                   // 파나마(산블라스) 나무늘보
      'shore-hermitcrab': 'hermit-crab.glb',        // 파나마 산블라스 백사장 소라게
      // 5구간 노시베(마다가스카르) 여우원숭이 (v20270102-3 · mint.gg CC0 원본 무변형)
      'shore-lemur': 'ring-tailed-lemur.glb',        // 마다가스카르 갈기꼬리여우원숭이
      // 9구간 동태평양 갈라파고스 고유 육상 생물 (v20270102-4 · mint.gg CC0 원본 무변형)
      'shore-sealion': 'sea-lion.glb',               // 갈라파고스 바다사자
      'shore-marineiguana': 'marine-iguana.glb',     // 갈라파고스 바다이구아나(현무암 검정)
      // 10구간 남태평양 고유 육상 생물 (v20270102-5 · mint.gg CC0 원본 무변형)
      'shore-seagull': 'seagull.glb',                // 남태평양 바다새(갈매기) — 보라보라·통가·피지 백사장
      'shore-anole': 'anole-lizard.glb',             // 열대 도마뱀(아놀리도마뱀) — 초록 몸·분홍 목주머니
    };
    // (v20270102-4) 구간별 온디맨드 로딩 — 한 번에 21종(합 ~30MB)을 모두 디코드하면 저사양·소프트웨어 렌더러에서
    // 임베디드 텍스처 디코드가 실패("Couldn't load texture blob")하고 모델이 무텍스처로 남는다.
    // 공통 소품 11종 + 현재 구간 전용 생물만 내려받는다(예: 동태평양 = 바다사자·바다이구아나).
    const SHORE_KEY_REGIONS = {
      'shore-tortoise': ['southatlantic', 'eastpacific'], 'shore-toucan': ['southatlantic', 'eastpacific'], 'shore-turtle': ['southatlantic'],
      'shore-iguana': ['caribbean'], 'shore-flamingo': ['caribbean'], 'shore-pelican': ['caribbean'], 'shore-sloth': ['caribbean'], 'shore-hermitcrab': ['caribbean', 'eastpacific', 'southpacific'],
      'shore-lemur': ['indian'],
      'shore-sealion': ['eastpacific'], 'shore-marineiguana': ['eastpacific'],
      'shore-seagull': ['southpacific'], 'shore-anole': ['southpacific'],
    };
    const SHORE_REGION_ISLANDS = {
      jeju: ['jeju', 'seongsan', 'chuja'], okinawa: ['naha', 'zamami', 'ishigaki'], taiwan: ['hualien', 'keelung', 'taipei'],
      southchinasea: ['danang', 'hoian', 'lyson'], indian: ['mauritius', 'reunion', 'nosybe'], southafrica: ['richardsbay', 'durban', 'capetown'],
      southatlantic: ['sthelena', 'fernando', 'recife'], caribbean: ['grenada', 'stlucia', 'panama'], eastpacific: ['balboa', 'galapagos', 'marquesas'],
      southpacific: ['borabora', 'tonga', 'fiji'],
    };
    GLB.shorePending = 0; GLB.shoreLoaded = 0; GLB.shoreFailed = []; GLB.shoreReady = false; GLB.shoreStarted = false;
    GLB.shoreBuiltRegions = {};
    const shoreDoneKeys = {};
    const shoreRegionPromises = {};
    function loadShoreModels() {
      const reg = (typeof resolveRegion === 'function' && resolveRegion()) || 'jeju';
      GLB.shoreStarted = true;
      if (shoreRegionPromises[reg]) return shoreRegionPromises[reg];
      const want = Object.keys(SHORE_GLB_FILES).filter(k => k !== 'shore-turtle' && (!SHORE_KEY_REGIONS[k] || SHORE_KEY_REGIONS[k].includes(reg)));
      const need = want.filter(k => !shoreDoneKeys[k]);
      GLB.shorePending = need.length;
      GLB.shoreReady = false;
      const loadOneShore = (k) => {
        if (shoreDoneKeys[k] === 'done' || shoreDoneKeys[k] === 'fail') return Promise.resolve();
        shoreDoneKeys[k] = 'loading';
        return gltfLoader.loadAsync(assetUrl('assets/models/' + SHORE_GLB_FILES[k])).then((gltf) => {
          GLB.models[k] = gltf; GLB.shoreLoaded++; shoreDoneKeys[k] = 'done'; return gltf;
        }).catch(() => {
          GLB.shoreFailed.push(k); shoreDoneKeys[k] = 'fail'; console.warn('shore CC0 model load failed: ' + SHORE_GLB_FILES[k]); return null;
        });
      };
      const shoreQueue = need.slice();
      const shoreWorkers = [];
      for (let w = 0; w < 3; w++) shoreWorkers.push((async () => { while (shoreQueue.length) { await loadOneShore(shoreQueue.shift()); } })());
      const swordLoad = GLB.models['swordfish'] ? Promise.resolve(null) : gltfLoader.loadAsync(assetUrl('assets/models/swordfish.glb')).then((g) => { GLB.models['swordfish'] = g; setupSwordfishGlb(g); return g; }).catch(() => null);
      const sailLoad = (reg === 'southpacific' && !GLB.models['sailfish']) ? gltfLoader.loadAsync(assetUrl('assets/models/sailfish.glb')).then((g) => { GLB.models['sailfish'] = g; setupSailfishGlb(g); return g; }).catch(() => null) : Promise.resolve(null);
      shoreRegionPromises[reg] = Promise.all(shoreWorkers).then(() => swordLoad).then(() => sailLoad).then(() => Promise.all([glbPromises['sea-turtle'] || Promise.resolve(null), glbPromises['giant-tortoise'] || Promise.resolve(null), glbPromises['toucan'] || Promise.resolve(null), glbPromises['hammerhead'] || Promise.resolve(null)])).then(() => {
        if (!GLB.shoreBuiltRegions[reg]) {
          for (const id of (SHORE_REGION_ISLANDS[reg] || [])) { const d = shoreDefs[id]; if (d && d.glbBuild) { try { d.glbBuild(d); } catch (e) { console.warn('shore glb build failed: ' + id + ' ' + (e && e.message)); } } }
          GLB.shoreBuiltRegions[reg] = true;
        }
        GLB.shoreReady = ((typeof resolveRegion === 'function' ? resolveRegion() : reg) === reg);
        return true;
      });
      return shoreRegionPromises[reg];
    }
    const glbPromises = {};
    for (const key in GLB_FILES) {
      GLB.pending++;
      glbPromises[key] = gltfLoader.loadAsync(assetUrl('assets/models/' + GLB_FILES[key])).then((gltf) => {
        GLB.models[key] = gltf; GLB.loaded++; return gltf;
      }).catch(() => {
        GLB.failed.push(key); console.warn('CC0 model load failed: ' + GLB_FILES[key]);
        return null;
      });
    }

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
      uUnder: { value: 0 }, uUwFog: { value: new T.Color(0x4d9da6) }, uUwDeep: { value: new T.Color(0x2e7c8c) }, uUwShallow: { value: new T.Color(0x9fded6) },
      uPanoSunset: { value: null }, uPanoNight: { value: null }, uPanoUnder: { value: null },
      uPanoSunsetAmt: { value: 0 }, uPanoNightAmt: { value: 0 }, uPanoUnderAmt: { value: 0 },
      uPanoNightMix: { value: 0 }, uPanoDayMix: { value: 0 }, uUnderNightMix: { value: 0 },
      uPanoWarmTint: { value: new T.Color(1.12, 1.03, 0.92) },
      uPanoDayTint: { value: new T.Color(0.86, 1.02, 1.24) },
      uUnderTint: { value: new T.Color(1.0, 1.0, 1.0) },
      uPanoShiftSunset: { value: -0.075 }, uPanoShiftNight: { value: 0.065 }, uPanoShiftUnder: { value: 0.0 },
    };
    const skyMat = new T.ShaderMaterial({ uniforms: skyUni, vertexShader: SKY_VS, fragmentShader: SKY_FS, side: T.BackSide, depthWrite: false, fog: false });
    const skyDome = new T.Mesh(new T.SphereGeometry(2200, 48, 24), skyMat);
    skyDome.renderOrder = -10; skyDome.frustumCulled = false;
    scene.add(skyDome);

    /* ---------- Ghibli watercolor 360° panoramas (cache-busted, local only) ---------- */
    const blankTex = new T.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1, T.RGBAFormat);
    blankTex.needsUpdate = true;
    skyUni.uPanoSunset.value = blankTex; skyUni.uPanoNight.value = blankTex; skyUni.uPanoUnder.value = blankTex;
    const panoReady = { sunset: false, night: false, under: false };
    const panoTexLoader = new T.TextureLoader();
    function loadPano(url, onReady) {
      const tex = panoTexLoader.load(assetUrl(url), (t) => { onReady(); }, undefined, () => { console.warn('pano load failed: ' + url); });
      tex.wrapS = T.RepeatWrapping; tex.wrapT = T.ClampToEdgeWrapping;
      tex.minFilter = T.LinearMipmapLinearFilter; tex.magFilter = T.LinearFilter;
      tex.generateMipmaps = true; tex.anisotropy = 4; tex.encoding = T.LinearEncoding;
      return tex;
    }
    skyUni.uPanoSunset.value = loadPano('assets/pano/pano-sky-sunset.jpg', () => { panoReady.sunset = true; });
    skyUni.uPanoNight.value = loadPano('assets/pano/pano-sky-night.jpg', () => { panoReady.night = true; });
    skyUni.uPanoUnder.value = loadPano('assets/pano/pano-underwater.jpg', () => { panoReady.under = true; });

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
      uShoal: { value: 130 },
      uUnder: { value: 0 }, uUwFogDensity: { value: UW_FOG_DENSITY }, uUwFogColor: { value: new T.Color(0x4d9da6) },
      uUwShallow: { value: new T.Color(0x9fded6) }, uUwDeep: { value: new T.Color(0x2e7c8c) },
      uCamPos: { value: new T.Vector3() }, uShore: { value: new T.Vector3(0, 0, 0) },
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
    ocean.renderOrder = 20;   // draw the water surface after other transparent things (beams, glows)
    scene.add(ocean);

    // deep abyss backdrop seen through clear water (fishing / underwater)
    const abyssMat = new T.MeshBasicMaterial({ color: 0x4d9da6, fog: true });
    const abyss = new T.Mesh(new T.CircleGeometry(260, 40), abyssMat);
    abyss.rotation.x = -Math.PI / 2; abyss.position.y = -9.6; abyss.visible = false;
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
    // (v20270102-3) actual rendered sea surface height: the ocean grid is 1500 m / 170 segments centred on the camera, so a bilinear interpolation of the shader wave at the 4 grid vertices gives the visible water height (waveY alone over-estimates troughs between coarse vertices)
    function oceanSurfaceY(x, z, t) {
      const SPAN = 1500, N = 170, STEP = SPAN / N;
      const ox = camera.position.x - SPAN / 2, oz = camera.position.z - SPAN / 2;
      const gx = (x - ox) / STEP, gz = (z - oz) / STEP;
      const i0 = Math.floor(gx), j0 = Math.floor(gz), fx = clamp(gx - i0, 0, 1), fz = clamp(gz - j0, 0, 1);
      const h00 = waveY(ox + i0 * STEP, oz + j0 * STEP, t), h10 = waveY(ox + (i0 + 1) * STEP, oz + j0 * STEP, t);
      const h01 = waveY(ox + i0 * STEP, oz + (j0 + 1) * STEP, t), h11 = waveY(ox + (i0 + 1) * STEP, oz + (j0 + 1) * STEP, t);
      return lerp(lerp(h00, h10, fx), lerp(h01, h11, fx), fz);
    }

    /* ---------- 크롬 반사용 환경맵 (v20261230-2: 노을 하늘 + 바다빛을 은은하게 반사) ---------- */
    function buildChromeEnv() {
      try {
        const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
        const g2 = cv.getContext('2d');
        const sky = g2.createLinearGradient(0, 0, 0, 132);
        sky.addColorStop(0, '#93a9c2'); sky.addColorStop(.36, '#dfcbb4'); sky.addColorStop(.72, '#ffd39a'); sky.addColorStop(1, '#fff3da');
        g2.fillStyle = sky; g2.fillRect(0, 0, 512, 132);
        const sea = g2.createLinearGradient(0, 132, 0, 256);
        sea.addColorStop(0, '#3a7c88'); sea.addColorStop(.4, '#1f5d6e'); sea.addColorStop(1, '#0b2b38');
        g2.fillStyle = sea; g2.fillRect(0, 132, 512, 124);
        const sun = g2.createRadialGradient(352, 118, 2, 352, 118, 96);
        sun.addColorStop(0, '#fffdf2'); sun.addColorStop(.32, 'rgba(255,226,168,.80)'); sun.addColorStop(1, 'rgba(255,200,140,0)');
        g2.fillStyle = sun; g2.fillRect(0, 0, 512, 256);
        g2.globalAlpha = .15;
        for (let i = 0; i < 6; i++) { g2.fillStyle = '#fff6e6'; g2.fillRect(0, 20 + i * 40, 512, 6); }
        g2.globalAlpha = 1;
        const tex = new T.CanvasTexture(cv);
        tex.mapping = T.EquirectangularReflectionMapping;
        if (T.sRGBEncoding) tex.encoding = T.sRGBEncoding;
        const pm = new T.PMREMGenerator(renderer);
        if (pm.compileEquirectangularShader) pm.compileEquirectangularShader();
        const env = pm.fromEquirectangular(tex).texture;
        tex.dispose(); pm.dispose();
        return env;
      } catch (e) { return null; }
    }
    const CHROME_ENV = buildChromeEnv();
    // 환경맵이 없으면(구형 GPU/생성 실패) 밝은 브러시드 실버로 자연스럽게 대체
    const chromeMat = CHROME_ENV
      ? new T.MeshStandardMaterial({ color: 0xe2e6ea, metalness: 0.87, roughness: 0.21, envMap: CHROME_ENV, envMapIntensity: 1.3, emissive: 0x232c35, emissiveIntensity: 0.10 })
      : new T.MeshStandardMaterial({ color: 0xe4e8ec, metalness: 0.45, roughness: 0.30, emissive: 0x2a333c, emissiveIntensity: 0.18 });

    /* ---------- materials ---------- */
    const MAT = {
      hull: new T.MeshStandardMaterial({ color: 0xf3efe6, roughness: 0.5, metalness: 0.04 }),
      chrome: chromeMat,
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
    const treeSlots = [];     // every procedural tree spot -> replaced by CC0 GLB trees when loaded
    const treeProc = [];      // procedural blob-tree handles to hide after GLB swap
    const rowboatSpots = [    // moored CC0 rowboats near Jeju / Seongsanpo / Okinawa piers: [x, z, rotY]
      [96, 41, -0.5], [87, 71, 0.8], [676, 149, -0.9],
      [20538, 512, -0.6], [20472, 700, 0.9], [19656, 532, 0.5], [18662, 1290, -0.5],
      [40330, 618, -0.5], [39488, 286, 0.8], [38508, 842, -0.6],
      [60332, 578, -0.5], [59412, 318, 0.8], [58352, 798, -0.6],
      [80452, 1692, -0.5], [79818, 1870, 0.8], [77960, 6, -0.6],
    ];
    const windowMats = [];
    const lanternGlowMats = [];
    const beaconSprites = [];
    const beamMats = [];
    let beamBreachDim = 1;   // lighthouse beams softly fade out while the bioluminescent breach plays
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

    function buildVillage(parent, seed, cx, cz, count, rx, rz, groundH, style) {
      let s = seed; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      const bodyGeo = new T.BoxGeometry(1, 1, 1);
      const roofGeo = new T.ConeGeometry(0.82, 0.7, 4, 1); roofGeo.rotateY(Math.PI / 4);
      const bodyMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
      const roofMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: style === 'oki' ? 0.58 : 0.8 });
      const bodies = new T.InstancedMesh(bodyGeo, bodyMat, count);
      const roofs = new T.InstancedMesh(roofGeo, roofMat, count);
      const dummy = new T.Object3D();
      // 류큐풍 붉은 기와지붕(오키나와) — 주황빛이 도는 테라코타 붉은 기와만 사용, 담은 흰 회벽
      const bodyCols = style === 'oki' ? ['#fbf5e6', '#f7efdd', '#fff9ec', '#f2e9d6', '#faf1e0']
        : (style === 'tw' ? ['#f1e7d4', '#eadbc2', '#f6eee0', '#e5e2d8', '#f2e0cc']
        : (style === 'scs' ? ['#f2c94c', '#f7d66a', '#eab944', '#fae08a', '#f0c050']
        : (style === 'ind' ? ['#f6e7c8', '#f7d9a8', '#e9c8a6', '#f3b9a6', '#a9dcd4', '#fbe9b8']
        : (style === 'za' ? ['#f7b9c4', '#a9dcd4', '#fbe9a8', '#f6c7a0', '#c9b6f0', '#a8d8f0', '#f7e7c4']
        : (style === 'sat' ? ['#ffd23e', '#ff7a5a', '#3f8fe0', '#4fd2b0', '#ff9a3c', '#ffd66a', '#f25a6a', '#7a6ae0']
        : (style === 'cbpastel' ? ['#ff9a8a', '#7fe0c4', '#ffe066', '#5fd8e0', '#ffb0c8', '#b8f0a0', '#ffd28a', '#8fd0ff']
        : (style === 'cb' ? ['#2fb8b0', '#ff7a5a', '#ffd23e', '#3f8fe0', '#4fd2b0', '#ff9a3c', '#f25a6a', '#7a6ae0']
        : (style === 'cbpanama' ? ['#ff7a2e', '#e23c3c', '#ffd23e', '#1fa8a0', '#ff4f9a', '#2f4fc0', '#ff9a3c', '#ffffff']
        : (style === 'epacbalboa' ? ['#ff6a5a', '#3f7fe0', '#ffd23e', '#f4f0e4', '#2fa8a0', '#ff9a3c', '#c8e6f0']
        : (style === 'epacgal' ? ['#f4f0e6', '#e8e2d2', '#dbe4e4', '#f7f3ea', '#cfd8d4']
        : (style === 'epacmarq' ? ['#f6e6c8', '#e8c78e', '#c98a4a', '#f2d9a8', '#a86a3a', '#4f9a6a']
        : (style === 'spacborabora' ? ['#fff8ec', '#f4f8f6', '#ffe9d2', '#d8f6f0', '#fff4dc', '#fbe3c8']
        : (style === 'spactonga' ? ['#fbf4e2', '#f6ead0', '#fff8ea', '#efe3c8', '#f9ecd8']
        : (style === 'spacfiji' ? ['#ffe066', '#ff8a6a', '#7fe0d4', '#ffb6c8', '#c8f0a0', '#ffb347', '#f6f0e4']
        : ['#f2e8d5', '#eadcc4', '#f7f1e4', '#e3e9ea', '#f5e3cf']))))))))))))));
      const roofCols = style === 'oki' ? ['#c8402e', '#bd3829', '#d24c36', '#b03026', '#c94732']
        : (style === 'tw' ? ['#b8553c', '#8a5a4a', '#c9704a', '#7a6a5c', '#a94a3a']
        : (style === 'scs' ? ['#a9492f', '#8c3d2a', '#b8563a', '#7e3a2c', '#9a4632']
        : (style === 'ind' ? ['#c0553a', '#a8483a', '#d2694a', '#8e4a3c', '#b54c3a', '#3f8a8a']
        : (style === 'za' ? ['#e2503c', '#3f8a9a', '#f2a23a', '#7a6ab0', '#c0553a', '#2f7a72']
        : (style === 'sat' ? ['#d9603c', '#c24a30', '#e2724a', '#b84a36', '#3f8a9a', '#2f8a84']
        : (style === 'cbpastel' ? ['#e2604a', '#d9704a', '#f08a5a', '#3f9aa8', '#c25a3a', '#2f8a84']
        : (style === 'cb' ? ['#d9603c', '#e2724a', '#b84a36', '#2f8a8a', '#f0a03c', '#c24a30']
        : (style === 'cbpanama' ? ['#b84a2a', '#c24a30', '#d9603c', '#8a5a2a', '#e2724a', '#2f7a8a']
        : (style === 'epacbalboa' ? ['#c24a30', '#b84a36', '#2f6a9a', '#d9603c', '#8a5a2a', '#1f8a84']
        : (style === 'epacgal' ? ['#5a6468', '#4a5458', '#6a7478', '#3f4a4e', '#7a8488']
        : (style === 'epacmarq' ? ['#b98a4a', '#a86a3a', '#c49a5a', '#8a5a34', '#5a8a5a', '#3f7a6a']
        : (style === 'spacborabora' ? ['#2f8a9a', '#3fa0a8', '#2f9a8a', '#4f7f9a', '#3a8fa0', '#2f7a8a']
        : (style === 'spactonga' ? ['#c0553a', '#b84a32', '#d2694a', '#a8483a', '#c96a4a', '#8e4a3c']
        : (style === 'spacfiji' ? ['#d94f4a', '#2f8a9a', '#e29a3a', '#3f7a5a', '#c85a8a', '#4a6ab0']
        : ['#d9693a', '#3f7f8c', '#b8553c', '#4a7a68', '#e39a4a', '#8a5a4a']))))))))))))));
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

    function buildTrees(parent, seed, cx, cz, count, rx, rz, groundH, islandIdx, oki, tw, scs, ind, za, sat, cb, epac, spac) {
      let s = seed; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      const geo = new T.IcosahedronGeometry(1, 1);
      const mat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
      const mesh = new T.InstancedMesh(geo, mat, count);
      const dummy = new T.Object3D();
      const cols = oki ? ['#3f8a52', '#4b9a56', '#357a4a', '#5aa862'] : ['#3f6b45', '#4b7a4a', '#35603f', '#588450'];
      const oranges = [];
      for (let i = 0; i < count; i++) {
        let x, z;
        if (oki && !tw) {
          // 오키나와: 무작위 흩뿌림 대신 해안선을 따라 황금각 간격으로 정돈된 야자수 숲 (0.56R ~ 0.92R 띠)
          const a = i * 2.399963 + (rnd() - 0.5) * 0.14;
          const rr = 0.56 + 0.36 * (((i * 0.618034) % 1)) + (rnd() - 0.5) * 0.04;
          x = cx + Math.cos(a) * rx * rr; z = cz + Math.sin(a) * rz * rr;
        } else {
          const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd());
          x = cx + Math.cos(a) * rx * rr; z = cz + Math.sin(a) * rz * rr;
        }
        const y0 = groundH(x, z);
        const sc = 2.2 + rnd() * 2.6;
        dummy.position.set(x, y0 + sc * 0.8, z); dummy.rotation.set(0, rnd() * 6, 0); dummy.scale.set(sc, sc * 1.05, sc); dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        mesh.setColorAt(i, new T.Color(cols[Math.floor(rnd() * cols.length)]));
        const orangeHere = !oki && rnd() < 0.6;
        if (orangeHere) oranges.push(x + (rnd() - 0.5) * sc, y0 + sc * 1.1 + rnd() * sc * 0.4, z + sc * 0.5);
        treeSlots.push({ x, y0, z, sc, island: islandIdx || 0, rot: rnd() * Math.PI * 2, pick: rnd(), pick2: rnd(), oki: !!oki, tw: !!tw, scs: !!scs, ind: !!ind, za: !!za, sat: !!sat, cb: !!cb, epac: !!epac, spac: !!spac });
      }
      mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      parent.add(mesh);
      let orangePts = null;
      if (oranges.length) {
        const og = new T.BufferGeometry(); og.setAttribute('position', new T.Float32BufferAttribute(oranges, 3));
        const om = new T.PointsMaterial({ color: 0xff8c2e, size: 1.6, sizeAttenuation: true, transparent: true, opacity: 0.95, fog: true });
        orangePts = new T.Points(og, om); parent.add(orangePts);
      }
      treeProc.push({ mesh, oranges: orangePts });
      return mesh;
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

    function buildRocks(parent, seed, pts, count, spread, sizeMin, sizeMax, yJitter, pal) {
      let s = seed; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      const geo = new T.DodecahedronGeometry(1, 0);
      const mat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
      const mesh = new T.InstancedMesh(geo, mat, count);
      const dummy = new T.Object3D();
      const cols = pal || ['#3d3f42', '#4a4a4a', '#55514c', '#3a3c40', '#5a554e'];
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

    /* ---------- regional scenery helpers (v20270101-5) — 현지에 꼭 맞는 섬 배경 소품 ---------- */
    // 제주 현무암(화산석): 검고 푸른기 도는 돌판 색
    const BASALT_COLS = ['#25272b', '#2c2e33', '#33353a', '#212327', '#3a393c', '#2a2c30'];
    // 제주 돌담 — 현무암 돌을 두어 켜 쌓은 낮은 밭담/마을 담 (땅 위에만, 물에 잔 길면 건너뜄다)
    function buildBasaltWall(parent, seed, pts, gh, h) {
      let s = seed; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      const blocks = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const ax = pts[i][0], az = pts[i][1], bx = pts[i + 1][0], bz = pts[i + 1][1];
        const ang = Math.atan2(bz - az, bx - ax);
        const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 2.4));
        for (let k = 0; k < n; k++) {
          const t = (k + 0.5) / n;
          const x = ax + (bx - ax) * t + (rnd() - 0.5) * 0.5, z = az + (bz - az) * t + (rnd() - 0.5) * 0.5;
          const y = gh(x, z); if (y < 0.4) continue;
          blocks.push([x, y, z, ang + (rnd() - 0.5) * 0.12]);
        }
      }
      if (!blocks.length) return null;
      const geo = new T.BoxGeometry(1, 1, 1);
      const mat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.98 });
      const mesh = new T.InstancedMesh(geo, mat, blocks.length * 2);
      const d = new T.Object3D();
      const H = h || 1.25;
      blocks.forEach((b, i) => {
        const [x, y, z, ang] = b;
        d.position.set(x, y + H * 0.30, z); d.rotation.set(0, ang, 0); d.scale.set(2.35 + rnd() * 0.3, H * 0.62, 0.78 + rnd() * 0.14); d.updateMatrix();
        mesh.setMatrixAt(i * 2, d.matrix); mesh.setColorAt(i * 2, new T.Color(BASALT_COLS[Math.floor(rnd() * BASALT_COLS.length)]));
        d.position.set(x + (rnd() - 0.5) * 0.3, y + H * 0.80, z + (rnd() - 0.5) * 0.3); d.rotation.set(0, ang + (rnd() - 0.5) * 0.1, 0); d.scale.set(1.7 + rnd() * 0.4, H * 0.45, 0.66 + rnd() * 0.12); d.updateMatrix();
        mesh.setMatrixAt(i * 2 + 1, d.matrix); mesh.setColorAt(i * 2 + 1, new T.Color(BASALT_COLS[Math.floor(rnd() * BASALT_COLS.length)]));
      });
      mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      parent.add(mesh);
      return mesh;
    }
    // 제주 유채꽃 밭 — 노란 꽃 점무리 + 잎/줄기 초록 바탕 (작은 클러스터로만, 과하지 않게)
    function buildFlowerField(parent, seed, cx, cz, rx, rz, count, gh, cols, size) {
      let s = seed; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      const leaf = [], petal = [];
      const colArr = [];
      const palette = cols || ['#ffe14a', '#ffd23c', '#fff07c', '#ffdd45'];
      const sc = size || 2.5;
      for (let i = 0; i < count; i++) {
        const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd());
        const x = cx + Math.cos(a) * rx * rr, z = cz + Math.sin(a) * rz * rr;
        const y = gh(x, z); if (y < 0.25) continue;
        leaf.push(x, y + 0.32 + rnd() * 0.22, z);
        petal.push(x + (rnd() - 0.5) * 0.3, y + 0.72 + rnd() * 0.28, z + (rnd() - 0.5) * 0.3);
        const c = new T.Color(palette[Math.floor(rnd() * palette.length)]); colArr.push(c.r, c.g, c.b);
      }
      const mk = (arr, colHex, size, opacity) => {
        if (!arr.length) return null;
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(arr, 3));
        const m = new T.PointsMaterial({ map: glowTex, alphaTest: 0.08, color: colHex, size, sizeAttenuation: true, transparent: true, opacity, depthWrite: false });
        const p = new T.Points(g, m); p.frustumCulled = false; parent.add(p); return p;
      };
      mk(leaf, '#5f9a48', sc * 0.85, 0.72);
      // 멀리서도 유채밭으로 읽히도록 작은 노란 꽃 무더기(낮게 깔린 클러스터)를 드문드문 — 근경용(size 지정)은 생략
      if (!size) {
        const nBlob = Math.max(5, Math.round(count / 16));
        const blobGeo = new T.IcosahedronGeometry(1, 0);
        const blobMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
        const blobs = new T.InstancedMesh(blobGeo, blobMat, nBlob);
        const d = new T.Object3D(); let bi = 0;
        const bcols = ['#f6d928', '#eed026', '#fbe23a', '#e2c62c'];
        for (let i = 0; i < nBlob; i++) {
          const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * 0.78;
          const x = cx + Math.cos(a) * rx * rr, z = cz + Math.sin(a) * rz * rr;
          const y = gh(x, z); if (y < 0.3) continue;
          d.position.set(x, y + 0.30, z); d.rotation.set(0, rnd() * 6, 0);
          const bs = Math.min(rx, rz) * 0.40;
          d.scale.set(bs * (0.55 + rnd() * 0.45), bs * 0.20 + 0.16, bs * (0.45 + rnd() * 0.40)); d.updateMatrix();
          blobs.setMatrixAt(bi, d.matrix); blobs.setColorAt(bi, new T.Color(bcols[bi % bcols.length])); bi++;
        }
        blobs.count = bi; blobs.instanceMatrix.needsUpdate = true; if (blobs.instanceColor) blobs.instanceColor.needsUpdate = true;
        if (bi) parent.add(blobs);
      }
      return mk(petal, '#ffe14a', sc, 0.95);
    }
    // 제주 감귤나무 군데 — 둥근 짙은 잎 수관 + 주황 감귤 점
    function buildCitrusGrove(parent, seed, cx, cz, rx, rz, count, gh) {
      let s = seed; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      const geo = new T.IcosahedronGeometry(1, 1);
      const mat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
      const mesh = new T.InstancedMesh(geo, mat, count);
      const d = new T.Object3D(); const dots = [];
      for (let i = 0; i < count; i++) {
        const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd());
        const x = cx + Math.cos(a) * rx * rr, z = cz + Math.sin(a) * rz * rr;
        const y = gh(x, z); const sc = 2.4 + rnd() * 1.2;
        d.position.set(x, Math.max(y, 0.2) + sc * 0.85, z); d.rotation.set(0, rnd() * 6, 0); d.scale.set(sc, sc * 0.95, sc); d.updateMatrix();
        mesh.setMatrixAt(i, d.matrix); mesh.setColorAt(i, new T.Color(rnd() < 0.5 ? '#2f6b3f' : '#3b7a45'));
        for (let k = 0; k < 6; k++) dots.push(x + (rnd() - 0.5) * sc * 1.5, y + sc * 0.85 + (rnd() - 0.3) * sc, z + (rnd() - 0.5) * sc * 1.5);
      }
      mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      parent.add(mesh);
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(dots, 3));
      const om = new T.PointsMaterial({ map: glowTex, alphaTest: 0.08, color: 0xff9226, size: 2.9, sizeAttenuation: true, transparent: true, opacity: 0.95, depthWrite: false });
      const pts = new T.Points(g, om); pts.frustumCulled = false; parent.add(pts);
      return mesh;
    }
    // 한라산·오름 같은 완만한 방패형 화산 실루엣 (밑이 넓고 꼭대기가 둥근 유순한 곡선 — 완만한 S자 능선)
    function makeShield(R, H, colA, colB, seed, round) {
      const pts = [];
      const N = 20;
      for (let i = 0; i <= N; i++) {
        const u = 1 - i / N;                        // 1 = 바깥 기슭 → 0 = 정상 (LatheGeometry는 바깥에서 중심 순서)
        const rr = R * u;
        const s = u * u * (3 - 2 * u);             // 양쪽 끝이 완만한 S자 능선
        const y = H * (1 - Math.pow(s, round || 1));
        pts.push(new T.Vector2(Math.max(0.01, rr), Math.max(0, y - 0.35 * u)));
      }
      const geo = new T.LatheGeometry(pts, 44);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), z = pos.getZ(i); const rr = Math.hypot(x, z);
        if (rr > 0.5) {
          const ang = Math.atan2(z, x);
          const kk = 1 + Math.sin(ang * 3 + seed) * 0.06 + Math.sin(ang * 5.3 + seed * 2.1) * 0.035;
          pos.setX(i, x * kk); pos.setZ(i, z * kk);
        }
      }
      const colors = new Float32Array(pos.count * 3);
      const cA = new T.Color(colA), cB = new T.Color(colB), tmp = new T.Color();
      for (let i = 0; i < pos.count; i++) {
        const y = Math.max(0, pos.getY(i));
        const t = clamp(y / Math.max(1, H), 0, 1);
        tmp.copy(cA).lerp(cB, t);
        colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
      }
      geo.setAttribute('color', new T.BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      return new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.97, metalness: 0 }));
    }
    // 타이베이 101 원경 — 8단 역피라미드 대나무 마디 + 유리 커튼월 + 금빛 마디 밴드 (v20270101-5)
    function makeTaipei101() {
      const g = new T.Group();
      const glassA = new T.MeshStandardMaterial({ color: '#4f9aa3', roughness: 0.26, metalness: 0.35, emissive: new T.Color('#1c555c'), emissiveIntensity: 0.30 });
      const glassB = new T.MeshStandardMaterial({ color: '#68b5b8', roughness: 0.22, metalness: 0.40, emissive: new T.Color('#2a6a6e'), emissiveIntensity: 0.34 });
      const gold = new T.MeshStandardMaterial({ color: '#e8c26a', roughness: 0.42, metalness: 0.5, emissive: new T.Color('#ffcf6a'), emissiveIntensity: 0.62 });
      const stone = new T.MeshStandardMaterial({ color: '#93a9aa', roughness: 0.82 });
      const R2 = Math.SQRT2;
      // 기단부(쇼핑몰·타워 베이스): 넓은 4각 플린스
      const plinth = new T.Mesh(new T.CylinderGeometry(11.5 * R2, 13.6 * R2, 14, 4, 1), stone);
      plinth.rotation.y = Math.PI / 4; plinth.position.y = 7; g.add(plinth);
      // 8개 마디: 각 마디는 아래가 좁고 위로 갈수록 살짝 벌어지는 역피라미드(대나무 마디) — 위로 갈수록 전체 폭은 좁아진다
      let y = 14;
      for (let k = 0; k < 8; k++) {
        const wb = 7.8 - k * 0.34;         // 마디 아래 반폭
        const wt = wb + 0.85;               // 마디 위 반폭 (역피라미드 = 위가 넓다)
        const h = 14.2;
        const seg = new T.Mesh(new T.CylinderGeometry(wt * R2, wb * R2, h, 4, 1), k % 2 ? glassB : glassA);
        seg.rotation.y = Math.PI / 4; seg.position.y = y + h / 2; g.add(seg);
        // 마디 이음부: 금빛 밴드(야간 금빛 포인트)
        const band = new T.Mesh(new T.CylinderGeometry((wt + 0.32) * R2, (wt + 0.32) * R2, 1.0, 4, 1), gold);
        band.rotation.y = Math.PI / 4; band.position.y = y + h + 0.15; g.add(band);
        y += h + 0.72;
      }
      // 상단 관측대(금빛 왕관) + 첨탑
      const crown = new T.Mesh(new T.CylinderGeometry(3.6 * R2, 4.9 * R2, 4.6, 4, 1), gold);
      crown.rotation.y = Math.PI / 4; crown.position.y = y + 2.3; g.add(crown);
      const needle = new T.Mesh(new T.CylinderGeometry(0.26, 1.4, 30, 8), stone); needle.position.y = y + 4.6 + 15; g.add(needle);
      const tipBall = new T.Mesh(new T.SphereGeometry(0.8, 8, 6), gold); tipBall.position.y = y + 4.6 + 10.5; g.add(tipBall);
      return g;
    }

    /* ---------- 4구간 · 남중국해 현지 소품 helpers (v20270101-6) ---------- */
    // 다낭 용다리(Dragon Bridge) 원경 — 파도치는 3개 아치로 이어진 황금빛 용 몸통 + 용머리 + 꼬리 + 교각
    function makeDragonBridge() {
      const g = new T.Group();
      const gold = new T.MeshStandardMaterial({ color: '#f2b637', roughness: 0.42, metalness: 0.28, emissive: new T.Color('#c97a12'), emissiveIntensity: 0.46 });
      const goldDark = new T.MeshStandardMaterial({ color: '#d99522', roughness: 0.5, metalness: 0.22, emissive: new T.Color('#9a5a0e'), emissiveIntensity: 0.36 });
      const deckMat = new T.MeshStandardMaterial({ color: '#d8d0bd', roughness: 0.88 });
      const pierMat = new T.MeshStandardMaterial({ color: '#c2bcae', roughness: 0.9 });
      // bridge deck
      const deck = new T.Mesh(new T.BoxGeometry(164, 0.9, 9.2), deckMat); deck.position.y = 9.0; g.add(deck);
      const rail = new T.Mesh(new T.BoxGeometry(164, 0.34, 0.4), deckMat); rail.position.set(0, 9.95, 4.4); g.add(rail);
      const rail2 = rail.clone(); rail2.position.z = -4.4; g.add(rail2);
      // supporting piers
      for (const px of [-78, -58, -39, -19.5, 0, 19.5, 39, 58, 78]) {
        const pier = new T.Mesh(new T.BoxGeometry(px === 0 ? 4.4 : 3.0, 9.6, 7.4), pierMat);
        pier.position.set(px, 4.4, 0); g.add(pier);
      }
      // dragon body weaving over the deck in three graceful arches
      const bodyPts = [];
      for (let i = 0; i <= 64; i++) {
        const x = -60 + (120 * i) / 64;
        const arch = Math.pow(Math.abs(Math.sin(((x + 60) * Math.PI) / 40)), 0.82);
        bodyPts.push(new T.Vector3(x, 11.3 + arch * 6.6, 0));
      }
      const curve = new T.CatmullRomCurve3(bodyPts);
      const tube = new T.Mesh(new T.TubeGeometry(curve, 96, 1.55, 10, false), gold); g.add(tube);
      // head (east end) — boxy dragon snout with open jaws, horns, crest and glowing eyes
      const head = new T.Group(); head.position.set(61.5, 12.6, 0);
      const skull = new T.Mesh(new T.BoxGeometry(6.2, 3.8, 3.9), gold); skull.position.set(1.4, 0.5, 0); head.add(skull);
      const snout = new T.Mesh(new T.BoxGeometry(4.4, 2.0, 2.9), gold); snout.position.set(6.0, 0.9, 0); head.add(snout);
      const jaw = new T.Mesh(new T.BoxGeometry(4.6, 0.9, 2.7), goldDark); jaw.position.set(5.6, -1.0, 0); jaw.rotation.z = -0.24; head.add(jaw);
      const crest = new T.Mesh(new T.BoxGeometry(2.6, 1.3, 2.2), goldDark); crest.position.set(0.2, 2.9, 0); crest.rotation.z = 0.35; head.add(crest);
      for (const sz of [-1, 1]) {
        const horn = new T.Mesh(new T.ConeGeometry(0.42, 3.2, 6), goldDark); horn.position.set(-1.4, 3.6, sz * 1.1); horn.rotation.z = 0.85; head.add(horn);
        const eye = new T.Mesh(new T.SphereGeometry(0.46, 8, 6), new T.MeshBasicMaterial({ color: 0xfff0b0 })); eye.position.set(3.4, 1.4, sz * 1.85); head.add(eye);
        const whisker = new T.Mesh(new T.CylinderGeometry(0.09, 0.06, 3.4, 5), goldDark); whisker.position.set(6.4, 0.5, sz * 1.9); whisker.rotation.x = sz * 0.75; whisker.rotation.z = 0.5; head.add(whisker);
      }
      g.add(head);
      // tail (west end) — fan of flattened spikes
      const tail = new T.Group(); tail.position.set(-62.0, 12.2, 0);
      for (let i = -2; i <= 2; i++) {
        const sp = new T.Mesh(new T.ConeGeometry(0.6, 4.6, 5), goldDark);
        sp.rotation.z = Math.PI / 2 + i * 0.32; sp.position.set(-1.8, i * 0.48, 0); sp.scale.z = 0.42; tail.add(sp);
      }
      g.add(tail);
      // warm lantern glow points strung along the dragon body (night gold glow)
      const glowPos = [];
      for (let i = 0; i < 40; i++) { const p = curve.getPoint(i / 39); glowPos.push(p.x, p.y + 1.7, (i % 2 ? 1 : -1) * 1.2); }
      for (const px of [-78, -58, -39, -19.5, 0, 19.5, 39, 58, 78]) { glowPos.push(px, 10.6, 4.7); glowPos.push(px, 10.6, -4.7); }
      const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(glowPos, 3));
      const gm = new T.PointsMaterial({ map: glowTex, color: 0xffc860, size: 6.4, sizeAttenuation: true, transparent: true, opacity: 0.5, depthWrite: false, blending: T.AdditiveBlending, fog: false });
      const gp = new T.Points(gg, gm); gp.frustumCulled = false; g.add(gp);
      lanternGlowMats.push(gm);
      return g;
    }
    // 리썬 화산 분화구 능선 — 현무암 사면 + 푸른 분화구 테두리 (봉긋한 라테 라인)
    function makeVolcanoCrater(R, H, seed) {
      const prof = [
        new T.Vector2(R, 0), new T.Vector2(R * 0.90, H * 0.22), new T.Vector2(R * 0.72, H * 0.55),
        new T.Vector2(R * 0.55, H * 0.82), new T.Vector2(R * 0.46, H * 0.97), new T.Vector2(R * 0.38, H),
        new T.Vector2(R * 0.33, H * 0.94), new T.Vector2(R * 0.27, H * 0.80), new T.Vector2(0.01, H * 0.76),
      ];
      const geo = new T.LatheGeometry(prof, 44);
      const pos = geo.attributes.position; const colors = new Float32Array(pos.count * 3);
      const basalt = new T.Color('#2c2e33'), basalt2 = new T.Color('#434a4c'), green = new T.Color('#3f7a5e'), rim = new T.Color('#2f9bb2'), tmp = new T.Color();
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i); let px = pos.getX(i), pz = pos.getZ(i); const rr = Math.hypot(px, pz);
        const ang = Math.atan2(pz, px);
        if (rr > 0.5) {
          const wob = 1 + Math.sin(ang * 3 + seed) * 0.11 + Math.sin(ang * 7.3 + seed * 2.1) * 0.07 + Math.sin(ang * 13 + y * 0.16) * 0.035;
          pos.setX(i, px * wob); pos.setZ(i, pz * wob);
        }
        const n = Math.sin(ang * 8 + y * 0.13 + seed) * 0.5 + 0.5;
        const t = clamp(y / H, 0, 1);
        tmp.copy(basalt).lerp(basalt2, n * 0.5);
        if (t < 0.58) tmp.lerp(green, ((0.58 - t) / 0.58) * (0.35 + n * 0.35));
        else if (t < 0.86) tmp.lerp(rim, ((t - 0.58) / 0.28) * (0.35 + n * 0.3));
        else tmp.copy(rim).lerp(basalt, 0.18 + (1 - n) * 0.12);
        colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
      }
      geo.setAttribute('color', new T.BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      return new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.97, metalness: 0 }));
    }
    // 호이안 입체 등불 (v20270101-7) — 참외/호박 모양의 볼록한 3D 등불 몸통(세로 골 6개 + 가운데가 환한 발광 그라데이션),
    // 상·하단 금색 캡, 하단 짧은 술. 공유 지오메트리로 인스턴스 렌더링한다.
    let _lanternParts = null;
    function lanternParts() {
      if (_lanternParts) return _lanternParts;
      const prof = [
        [0.16, -0.70], [0.40, -0.66], [0.66, -0.52], [0.86, -0.30], [0.97, -0.08],
        [1.00, 0.10], [0.93, 0.32], [0.76, 0.52], [0.48, 0.65], [0.17, 0.70],
      ].map(([r, y]) => new T.Vector2(r, y));
      const body = new T.LatheGeometry(prof, 36);
      const bp = body.attributes.position; const bc = new Float32Array(bp.count * 3);
      for (let i = 0; i < bp.count; i++) {
        const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i);
        const ang = Math.atan2(z, x);
        const rib = 1 + 0.065 * Math.cos(ang * 6);                  // 세로로 부드러운 6개의 골
        bp.setX(i, x * rib); bp.setZ(i, z * rib);
        const t = clamp((y + 0.70) / 1.40, 0, 1);                 // 0 bottom → 1 top
        const ribShade = 1 + 0.16 * Math.cos(ang * 6);            // 세로 골을 색으로 한 번 더 또렷하게
        const glow = (0.60 + 0.50 * Math.pow(Math.sin(Math.PI * t), 0.72)) * ribShade;  // 가운데가 환한 발광 그라데이션
        bc[i * 3] = Math.min(1.22, glow * 1.04); bc[i * 3 + 1] = Math.min(1.14, glow * 0.97); bc[i * 3 + 2] = Math.min(1.06, glow * 0.86);
      }
      body.setAttribute('color', new T.BufferAttribute(bc, 3));
      body.computeVertexNormals();
      // 금색 캡: 위·아래로 살짝 삐져나오는 금속 기둥 (몸통 안쪽은 가려져 상·하단 금색 캡처럼만 보인다)
      const cap = new T.CylinderGeometry(0.235, 0.265, 1.64, 12);
      // 술: 등불 아래 짧게 늘어지는 가는 술 다발 (로컬 y −0.52…−1.48)
      const tassel = new T.LatheGeometry([[0.02, 0.50], [0.055, 0.36], [0.085, 0.05], [0.11, -0.16], [0.03, -0.46]].map(([r, y]) => new T.Vector2(r, y)), 8);
      _lanternParts = { body, cap, tassel };
      return _lanternParts;
    }
    // 낱개 등불 오브젝트(집 처마 등불용) — 몸통 + 금색 캡 + 짧은 술
    function makeLantern(colHex, r) {
      const LP = lanternParts();
      const g = new T.Group();
      const body = new T.Mesh(LP.body, new T.MeshBasicMaterial({ color: colHex, vertexColors: true }));
      const cap = new T.Mesh(LP.cap, new T.MeshStandardMaterial({ color: '#f6c45a', roughness: 0.4, metalness: 0.4, emissive: new T.Color('#8a5a12'), emissiveIntensity: 0.4 }));
      const tassel = new T.Mesh(LP.tassel, new T.MeshBasicMaterial({ color: '#ffcf6a' })); tassel.position.y = -1.04;
      g.add(body); g.add(cap); g.add(tassel); g.scale.setScalar(r * 1.08);
      return g;
    }
    // 호이안 등불 줄 — 대나무 장대 두 그루 사이로 처지는 곡선을 따라 색색의 입체 등불 + 은은한 발광
    function buildLanternStrings(parent, strings, seed, poleCols, glowSize) {
      let s = seed; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      const cols = ['#ff5a46', '#ffb23a', '#ffe066', '#ff8a3a', '#46d8c4', '#ff7aa8', '#ffd23e', '#ff6e5a'];
      const items = [];
      const poleMat = new T.MeshStandardMaterial({ color: '#5a4632', roughness: 0.86 });
      for (const st of strings) {
        const [ax, ay, az] = st.a, [bx, by, bz] = st.b;
        if (st.pole) {
          for (const [px, py, pz, base] of [[ax, ay, az, st.baseA], [bx, by, bz, st.baseB]]) {
            const gy = base != null ? base : py - 3.4;
            const top = py + 0.6;
            const pole = new T.Mesh(new T.CylinderGeometry(0.10, 0.15, Math.max(0.6, top - gy), 6), poleMat);
            pole.position.set(px, (top + gy) / 2, pz); parent.add(pole);
            if (poleCols) poleCols.push({ x: px, z: pz, r: 0.24, kind: 'lanternpole' });
          }
        }
        const n = st.n || 6, sag = st.sag == null ? 1.4 : st.sag, size = st.size || 0.6;
        const pal = st.cols || cols;
        for (let i = 0; i < n; i++) {
          const t = (i + 0.5) / n;
          const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
          const y = ay + (by - ay) * t - Math.sin(Math.PI * t) * sag - 0.42;
          items.push({ x, y, z, r: size * (0.86 + rnd() * 0.28), c: pal[Math.floor(rnd() * pal.length)], tc: ['#ffd27a', '#ff6a4a', '#ffcf6a', '#ffe08a'][Math.floor(rnd() * 4)] });
        }
      }
      if (!items.length) return null;
      const LP = lanternParts();
      const im = new T.InstancedMesh(LP.body, new T.MeshBasicMaterial({ color: 0xffffff, vertexColors: true }), items.length); im.frustumCulled = false;
      const caps = new T.InstancedMesh(LP.cap, new T.MeshStandardMaterial({ color: '#f6c45a', roughness: 0.4, metalness: 0.42, emissive: new T.Color('#8a5a12'), emissiveIntensity: 0.42 }), items.length); caps.frustumCulled = false;
      const tassels = new T.InstancedMesh(LP.tassel, new T.MeshBasicMaterial({ color: 0xffffff }), items.length); tassels.frustumCulled = false;
      const d = new T.Object3D();
      const glowPos = [], glowCol = [];
      items.forEach((it, i) => {
        const sc = it.r * 1.08;
        d.position.set(it.x, it.y, it.z); d.rotation.set(0, rnd() * 6.28, 0); d.scale.setScalar(sc); d.updateMatrix();
        im.setMatrixAt(i, d.matrix); im.setColorAt(i, new T.Color(it.c));
        caps.setMatrixAt(i, d.matrix);
        d.position.set(it.x, it.y - 1.04 * sc, it.z); d.updateMatrix();
        tassels.setMatrixAt(i, d.matrix); tassels.setColorAt(i, new T.Color(it.tc));
        glowPos.push(it.x, it.y, it.z); const c = new T.Color(it.c); glowCol.push(c.r, c.g, c.b);
      });
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
      caps.instanceMatrix.needsUpdate = true;
      tassels.instanceMatrix.needsUpdate = true; if (tassels.instanceColor) tassels.instanceColor.needsUpdate = true;
      parent.add(im); parent.add(caps); parent.add(tassels);
      const gg = new T.BufferGeometry();
      gg.setAttribute('position', new T.Float32BufferAttribute(glowPos, 3));
      gg.setAttribute('color', new T.Float32BufferAttribute(glowCol, 3));
      const gm = new T.PointsMaterial({ map: glowTex, vertexColors: true, size: glowSize || 5.2, sizeAttenuation: true, transparent: true, opacity: 0.55, depthWrite: false, blending: T.AdditiveBlending, fog: false });
      const gp = new T.Points(gg, gm); gp.frustumCulled = false; parent.add(gp);
      lanternGlowMats.push(gm);
      return im;
    }
    // 베트남 원형 바구니배 (thung chai) — 엮은 대나무 통 모양을 깔끔하게
    function shBasketBoat(parent, x, y, z, s, rot) {
      const sc = s || 1;
      const g = new T.Group();
      const weave = new T.MeshStandardMaterial({ color: '#b27d3c', roughness: 0.92, side: T.DoubleSide });
      const rimMat = new T.MeshStandardMaterial({ color: '#7d5427', roughness: 0.86 });
      const dark = new T.MeshStandardMaterial({ color: '#4a3520', roughness: 0.95 });
      const hull = new T.Mesh(new T.CylinderGeometry(1.28 * sc, 0.84 * sc, 0.95 * sc, 20, 1, true), weave); hull.position.y = 0.5 * sc; g.add(hull);
      const bottom = new T.Mesh(new T.CircleGeometry(0.84 * sc, 20), dark); bottom.rotation.x = -Math.PI / 2; bottom.position.y = 0.05 * sc; g.add(bottom);
      const inside = new T.Mesh(new T.CircleGeometry(1.1 * sc, 20), dark); inside.rotation.x = -Math.PI / 2; inside.position.y = 0.62 * sc; g.add(inside);
      const rim = new T.Mesh(new T.TorusGeometry(1.28 * sc, 0.085 * sc, 8, 28), rimMat); rim.rotation.x = Math.PI / 2; rim.position.y = 0.97 * sc; g.add(rim);
      const paddle = new T.Mesh(new T.CylinderGeometry(0.035 * sc, 0.035 * sc, 2.3 * sc, 6), rimMat); paddle.rotation.z = Math.PI / 2; paddle.rotation.y = 0.4; paddle.position.set(0, 1.1 * sc, 0); g.add(paddle);
      g.position.set(x, y, z); g.rotation.y = rot || 0; parent.add(g); return g;
    }

    /* ---------- 5구간 · 인도양 현지 소품 helpers (v20270101-7) ---------- */
    // 화산 봉우리 — flat=true 면 모리셔스 르 모른(평평한 현무암 모노리스), false 면 레위니옹의 날카로운 푸른 봉우리
    function makeIndianPeak(R, H, colA, colB, seed, flat) {
      const pts = [];
      const N = 16;
      for (let i = 0; i <= N; i++) {
        const t = i / N;
        let rr, y;
        if (flat) { rr = R * Math.pow(1 - t, 0.52) * (1 - 0.42 * smooth(0.62, 0.97, t)); y = H * Math.pow(t, 0.80); }
        else { rr = R * Math.pow(1 - t, 1.06); y = H * Math.pow(Math.sin(t * Math.PI / 2), 1.28); }
        pts.push(new T.Vector2(Math.max(0.02, rr), Math.max(0, y - 0.3 * (1 - t))));
      }
      const geo = new T.LatheGeometry(pts, 36);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); const rr = Math.hypot(x, z);
        if (rr > 0.5) {
          const ang = Math.atan2(z, x);
          const kk = 1 + Math.sin(ang * 4 + seed) * (flat ? 0.07 : 0.11) + Math.sin(ang * 9.1 + seed * 2.1) * (flat ? 0.04 : 0.06);
          pos.setX(i, x * kk); pos.setZ(i, z * kk);
        }
      }
      const colors = new Float32Array(pos.count * 3);
      const cA = new T.Color(colA), cB = new T.Color(colB), tmp = new T.Color();
      for (let i = 0; i < pos.count; i++) {
        const y = Math.max(0, pos.getY(i)); const ang = Math.atan2(pos.getZ(i), pos.getX(i));
        const n = 0.5 + 0.5 * Math.sin(ang * 7 + y * 0.09 + seed) * Math.sin(ang * 3 + seed * 1.7);
        const t = clamp(y / Math.max(1, H) + (n - 0.5) * 0.10, 0, 1);
        tmp.copy(cA).lerp(cB, t * (0.82 + n * 0.22));
        colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
      }
      geo.setAttribute('color', new T.BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      return new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0 }));
    }
    // 바오밥나무 — 굵은 원통 줄기 + 버팀목 뿌리 + 짧고 굵은 가지 + 납작한 우산형 수관 (마다가스카르의 상징)
    function makeBaobab(h, seed) {
      let s = Math.floor(seed * 7919) + 13; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      const g = new T.Group();
      const bark = new T.MeshStandardMaterial({ color: '#a0785a', roughness: 0.95 });
      const bark2 = new T.MeshStandardMaterial({ color: '#8a664e', roughness: 0.95 });
      const leaf = new T.MeshStandardMaterial({ color: '#4f8f54', roughness: 0.95 });
      const leaf2 = new T.MeshStandardMaterial({ color: '#3f7d4c', roughness: 0.95 });
      const th = h * 0.62, tr = h * 0.088;
      const trunk = new T.Mesh(new T.CylinderGeometry(tr * 0.70, tr * 1.12, th, 10, 3), bark); trunk.position.y = th / 2; g.add(trunk);
      for (let i = 0; i < 5; i++) {
        const a = i * 1.257 + 0.3 + rnd() * 0.3;
        const rt = new T.Mesh(new T.ConeGeometry(tr * 0.46, th * 0.34, 6), bark2);
        rt.position.set(Math.cos(a) * tr * 0.82, th * 0.14, Math.sin(a) * tr * 0.82);
        rt.rotation.z = Math.cos(a) * 0.42; rt.rotation.x = -Math.sin(a) * 0.42; g.add(rt);
      }
      const topY = th * 0.96;
      for (let i = 0; i < 5; i++) {
        const a = i * 1.257 + 0.55, len = h * (0.20 + rnd() * 0.10);
        const br = new T.Mesh(new T.CylinderGeometry(tr * 0.26, tr * 0.48, len, 6), bark);
        br.position.set(Math.cos(a) * len * 0.26, topY + len * 0.32, Math.sin(a) * len * 0.26);
        br.rotation.z = -Math.cos(a) * 0.72; br.rotation.x = Math.sin(a) * 0.72; g.add(br);
      }
      const crown = new T.Mesh(new T.IcosahedronGeometry(1, 1), leaf);
      crown.scale.set(h * 0.47, h * 0.125, h * 0.42); crown.position.y = topY + h * 0.30; crown.rotation.y = rnd() * 6; g.add(crown);
      const crown2 = new T.Mesh(new T.IcosahedronGeometry(1, 1), leaf2);
      crown2.scale.set(h * 0.30, h * 0.10, h * 0.34); crown2.position.set(h * 0.12, topY + h * 0.40, -h * 0.04); g.add(crown2);
      const crown3 = new T.Mesh(new T.IcosahedronGeometry(1, 1), leaf2);
      crown3.scale.set(h * 0.26, h * 0.09, h * 0.24); crown3.position.set(-h * 0.15, topY + h * 0.37, h * 0.08); g.add(crown3);
      return g;
    }
    // 폭포 — 절벽 위에서 하얗게 쏟아지는 물줄기 (그라데이션 캔버스 평면)
    let _fallTex = null;
    function makeFallsMesh(h, w) {
      if (!_fallTex) {
        const c = document.createElement('canvas'); c.width = 32; c.height = 128; const x = c.getContext('2d');
        const gr = x.createLinearGradient(0, 0, 0, 128);
        gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.10, 'rgba(255,255,255,0.92)'); gr.addColorStop(0.62, 'rgba(238,250,255,0.95)'); gr.addColorStop(0.86, 'rgba(230,248,255,0.72)'); gr.addColorStop(1, 'rgba(230,248,255,0)');
        x.fillStyle = gr; x.fillRect(0, 0, 32, 128);
        x.globalCompositeOperation = 'destination-out';
        for (let i = 0; i < 5; i++) { x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(4 + i * 6, 0, 1.4, 128); }
        _fallTex = new T.CanvasTexture(c); _fallTex.encoding = T.sRGBEncoding; _fallTex.needsUpdate = true;
      }
      const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: _fallTex, transparent: true, opacity: 0.93, depthWrite: false, side: T.DoubleSide, fog: true }));
      return m;
    }
    /* ---------- 6구간 · 남아프리카 현지 소품 helpers (v20270101-8) ---------- */
    // 테이블 마운틴 — 평평한 탁자형 거대 절벽 산 (케이프타운의 상징): 넓은 평정(plateau) + 가파른 사암 절벽 + 초록 산자락
    function makeTableMountain(width, height, depth, seed) {
      const nx = 64, nz = 26;
      const geo = new T.BufferGeometry();
      const pos = new Float32Array((nx + 1) * (nz + 1) * 3);
      const cols = new Float32Array((nx + 1) * (nz + 1) * 3);
      const idx = [];
      const cLow = new T.Color('#2f5a44');      // 초록 산자락
      const cCliff = new T.Color('#4f544e');    // 그늘 진 회색 사암 절벽
      const cMid = new T.Color('#6e675a');      // 밝은 바위 능선
      const cTop = new T.Color('#96795a');      // 햇볕 든 평정(탁자 위)
      const tmp = new T.Color();
      for (let j = 0; j <= nz; j++) {
        const v = (j / nz) * 2 - 1;             // −1..1 (앞뒤 깊이)
        for (let i = 0; i <= nx; i++) {
          const u = (i / nx) * 2 - 1;           // −1..1 (좌우 길이)
          const au = Math.abs(u), av = Math.abs(v);
          // 길이 방향: 넓은 평정(0.58 안쪽) → 가파른 절벽 → 산자락 끝(1.0)
          const plateau = 1 - smooth(0.58, 0.76, au);
          const skirt = 1 - smooth(0.58, 1.0, au);
          // 깊이 방향: 탁자 상판처럼 넓게 평평, 가장자리에서 바다로 떨어지는 능선
          const ridge = 1 - smooth(0.55, 1.0, av);
          const f = (0.84 * plateau + 0.16 * smooth(0.35, 1.0, skirt)) * ridge;
          // 살짝 기울어진 탁자 위 + 가장자리 미세한 물결
          const wob = 1 + 0.022 * Math.sin(u * 7.3 + seed) * Math.cos(v * 4.1 + seed * 1.7) + 0.012 * Math.sin(u * 15.1 + seed * 2.3);
          const y = Math.max(0, height * f * wob);
          const k = (j * (nx + 1) + i) * 3;
          pos[k] = u * width * 0.5; pos[k + 1] = y - 1.2; pos[k + 2] = v * depth * 0.5;
          const t = clamp(y / Math.max(1, height), 0, 1);
          const n = 0.5 + 0.5 * Math.sin(u * 11 + seed) * Math.sin(v * 6.3 + seed * 2.1);
          tmp.copy(cLow).lerp(cCliff, smooth(0.12, 0.45, t));
          tmp.lerp(cMid, smooth(0.50, 0.72, t) * (0.55 + 0.35 * n));
          tmp.lerp(cTop, smooth(0.78, 0.97, t) * 0.85);
          cols[k] = tmp.r; cols[k + 1] = tmp.g; cols[k + 2] = tmp.b;
        }
      }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
      geo.setAttribute('position', new T.BufferAttribute(pos, 3));
      geo.setAttribute('color', new T.BufferAttribute(cols, 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      const m = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.97, metalness: 0 }));
      m.frustumCulled = false;
      return m;
    }
    // 서핑 파도 — 해변 앞바다에 하야게 부서지는 파도 줄 (도넛 조각을 수면에 놀인 것). θ=0 → +x, θ=π/2 → −z
    function makeSurfArc(cx, cz, r, startAng, lenAng, width, y, op) {
      const geo = new T.RingGeometry(r, r + width, 36, 1, startAng, lenAng);
      const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: op == null ? 0.55 : op, depthWrite: false, side: T.DoubleSide, fog: true }));
      m.rotation.x = -Math.PI / 2; m.position.set(cx, y == null ? 0.34 : y, cz);
      return m;
    }
    /* ---------- JEJU PORT ---------- */
    {
      const P = PORTS[0]; const cx = P.x, cz = P.z, R = P.R, H = P.H;
      const g = new T.Group(); islandGroup.add(g);
      const land = makeLand(R, H, '#66794f', '#3d5a3d', 1.3); land.position.set(cx, -1.8, cz); g.add(land);
      const beach = new T.Mesh(new T.CylinderGeometry(R * 1.03, R * 1.05, 1.8, 40, 1, true), new T.MeshStandardMaterial({ color: '#cdb894', roughness: 1, side: T.DoubleSide }));
      beach.position.set(cx, -0.8, cz); g.add(beach);
      const gh = landHeightFn(cx, cz, R, H); islandH.push(gh);
      // Hallasan — 겹겹이 완만한 방패형 능선(뒤 주봉 + 앞 어깨 능선)이 수평선 너머로 완만하게
      const hallaBack = makeShield(330, 165, '#547f78', '#8fa9ae', 4.4); hallaBack.position.set(cx - 500, -1.6, cz - 40); g.add(hallaBack);
      const hallaShoulder = makeShield(190, 88, '#587e68', '#8ea79f', 5.7); hallaShoulder.position.set(cx - 300, -1.4, cz + 96); g.add(hallaShoulder);
      const oreum1 = makeShield(52, 26, '#5d7c50', '#3f6a44', 2.2); oreum1.position.set(cx - 55, -1.2, cz - 25); g.add(oreum1);
      const oreum2 = makeShield(40, 19, '#5f7e52', '#40684a', 5.1); oreum2.position.set(cx - 80, -1.2, cz + 55); g.add(oreum2);
      const oreum3 = makeShield(34, 15, '#607d50', '#446b49', 7.8); oreum3.position.set(cx + 20, -1.0, cz - 78); g.add(oreum3);
      // breakwater curving east toward harbor mouth — 검은 현무암 돌
      buildRocks(g, 11, [[56, 66], [70, 48], [68, 30], [54, 16], [40, 9], [24, 5]], 90, 12, 3.2, 6.5, 0.3, BASALT_COLS);
      buildRocks(g, 12, [[-30, 190], [-58, 150], [-40, 140]], 26, 10, 3, 5.5, 0.2, BASALT_COLS);
      // pier
      const pier = new T.Mesh(new T.BoxGeometry(24, 1.8, 8), new T.MeshStandardMaterial({ color: 0xb8b2a6, roughness: 0.9 }));
      pier.position.set(30, 0.9, 46); pier.rotation.y = -0.4; g.add(pier);
      // lighthouses (placed facing the harbor mouth so the title view frames them)
      makeLighthouse(44, 24, 24, 0xf6f2e9, g);
      makeLighthouse(84, 56, 12, 0xe2503c, g);
      // village on east slope facing the sea
      buildVillage(g, 31, 6, 62, 42, 48, 38, gh);
      buildTrees(g, 41, cx - 20, cz + 6, 34, R * 0.7, R * 0.7, gh, 0);
      // 현무암 돌담 — 마을 앞 밭담·해안 담 (땅 위로만 이어지고, 물에 잠기는 구간은 건넌다)
      buildBasaltWall(g, 14, [[18, 18], [44, 30], [64, 52], [62, 80], [40, 100], [8, 106]], gh, 1.35);
      buildBasaltWall(g, 15, [[-52, 22], [-26, 16], [-2, 18]], gh, 1.1);
      buildBasaltWall(g, 16, [[-84, 78], [-60, 96], [-34, 104]], gh, 1.1);
      // 유채꽃 작은 클러스터 + 감귤나무 군데 — 과하지 않게 작은 점으로
      buildFlowerField(g, 17, cx - 34, cz - 8, 16, 9, 280, gh);
      buildFlowerField(g, 18, cx - 22, cz + 66, 15, 8, 280, gh);
      buildFlowerField(g, 19, cx - 10, cz - 50, 13, 8, 190, gh);
      buildFlowerField(g, 22, cx + 26, cz + 58, 11, 7, 190, gh);
      buildFlowerField(g, 23, cx + 58, cz + 42, 12, 7, 200, gh);
      buildFlowerField(g, 24, cx + 40, cz + 70, 10, 6, 170, gh);
      buildCitrusGrove(g, 20, cx + 6, cz + 82, 13, 7, 11, gh);
      buildCitrusGrove(g, 21, cx - 62, cz + 30, 10, 7, 9, gh);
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
      buildRocks(g, 21, [[cx - 82, cz + 44], [cx - 96, cz + 26], [cx - 94, cz + 6], [cx - 84, cz - 10], [cx - 68, cz - 18]], 70, 11, 3.2, 6.2, 0.3, BASALT_COLS);
      // village south-west shore
      buildVillage(g, 23, cx - 36, cz + 46, 32, 40, 34, gh);
      buildTrees(g, 24, cx + 18, cz - 30, 26, 50, 46, (x, z) => Math.max(gh(x, z), 4), 1);
      makeLighthouse(cx - 86, cz + 8, 22, 0xf6f2e9, g);
      makeLighthouse(cx - 58, cz + 76, 11, 0xe2503c, g);
      // 제주 현무암 돌담 · 유채꽃 · 감귤나무 군데
      buildBasaltWall(g, 25, [[cx - 62, cz + 30], [cx - 42, cz + 16], [cx - 18, cz + 10], [cx + 6, cz + 14]], gh, 1.2);
      buildBasaltWall(g, 26, [[cx + 30, cz - 44], [cx + 44, cz - 24], [cx + 46, cz + 2]], gh, 1.1);
      buildFlowerField(g, 27, cx - 8, cz - 26, 15, 9, 200, gh);
      buildFlowerField(g, 28, cx + 34, cz + 34, 12, 8, 140, gh);
      buildCitrusGrove(g, 29, cx + 12, cz + 6, 10, 7, 7, gh);
      // second islet gap
    }

    /* ---------- CHUJADO ---------- */
    {
      const P = PORTS[2]; const cx = P.x, cz = P.z, R = P.R, H = P.H;
      const g = new T.Group(); islandGroup.add(g);
      const land = makeLand(R, H, '#6d7158', '#435d47', 3.3); land.position.set(cx, -1.8, cz); g.add(land);
      const gh = landHeightFn(cx, cz, R, H); islandH.push(gh);
      // steep rocky oreums — 검은 현무암 절벽
      const cliff1 = makeLand(56, 74, '#575754', '#4c6a56', 8.1); cliff1.position.set(cx - 22, -2.5, cz - 18); g.add(cliff1);
      const cliff2 = makeLand(44, 54, '#545450', '#4a6654', 9.4); cliff2.position.set(cx + 34, -2.5, cz - 44); g.add(cliff2);
      const cliff3 = makeLand(36, 40, '#5a5852', '#4e6a56', 10.2); cliff3.position.set(cx - 62, -2.5, cz - 48); g.add(cliff3);
      // second islet
      const islet = makeLand(52, 34, '#5c5955', '#4a6549', 12.5); islet.position.set(cx - 118, -2.2, cz + 58); g.add(islet);
      buildRocks(g, 31, [[cx + 28, cz + 72], [cx + 46, cz + 64], [cx + 58, cz + 46], [cx + 50, cz + 30]], 56, 10, 3, 6, 0.3, BASALT_COLS);
      buildVillage(g, 33, cx + 18, cz + 52, 26, 32, 28, gh);
      buildTrees(g, 34, cx - 6, cz - 10, 40, 66, 60, (x, z) => Math.max(gh(x, z), 3), 2);
      makeLighthouse(cx + 42, cz + 66, 17, 0xf6f2e9, g);
      makeLighthouse(cx + 4, cz + 88, 9, 0xe2503c, g);
      // 추자도 현무암 돌담 · 작은 유채꽃 클러스터
      buildBasaltWall(g, 35, [[cx - 8, cz + 30], [cx + 10, cz + 22], [cx + 30, cz + 24], [cx + 46, cz + 36]], gh, 1.15);
      buildFlowerField(g, 36, cx - 6, cz + 14, 12, 7, 130, gh);
      buildCitrusGrove(g, 37, cx + 42, cz + 8, 8, 6, 5, gh);
    }

    /* ---------- OKINAWA (2구간) — subtropical emerald islands in their own far sea ---------- */
    const okiGroup = new T.Group();
    okiGroup.visible = false;
    scene.add(okiGroup);
    {
      // NAHA — harbor town with white-red lighthouse, wide coral-sand beach, dense palms
      const P = OKINAWA_PORTS[0]; const cx = P.x, cz = P.z, R = P.R, H = P.H;
      const g = new T.Group(); okiGroup.add(g);
      const land = makeLand(R, H, '#66b25c', '#2f805a', 4.9); land.position.set(cx, -1.8, cz); g.add(land);
      const beach = new T.Mesh(new T.CylinderGeometry(R * 1.08, R * 1.13, 1.8, 44, 1, true), new T.MeshStandardMaterial({ color: 0xfffaf0, roughness: 1, side: T.DoubleSide }));
      beach.position.set(cx, -0.8, cz); g.add(beach);
      const gh = landHeightFn(cx, cz, R, H); islandH.push(gh);
      const hill1 = makeLand(54, 26, '#6aae5c', '#3d8660', 6.1); hill1.position.set(cx - 78, -2.2, cz - 42); g.add(hill1);
      const hill2 = makeLand(40, 18, '#69aa5c', '#3b8262', 8.3); hill2.position.set(cx + 96, -2.2, cz + 58); g.add(hill2);
      // breakwater curving west toward harbor mouth
      buildRocks(g, 11, [[cx + 56, cz + 56], [cx + 70, cz + 40], [cx + 66, cz + 24], [cx + 50, cz + 12], [cx + 34, cz + 6], [cx + 20, cz + 3]], 80, 11, 2.8, 5.4, 0.3);
      const pier = new T.Mesh(new T.BoxGeometry(24, 1.8, 8), new T.MeshStandardMaterial({ color: 0xd9d2c2, roughness: 0.9 }));
      pier.position.set(cx + 30, 0.9, cz + 46); pier.rotation.y = -0.4; g.add(pier);
      makeLighthouse(cx + 48, cz + 26, 20, 0xf6f2e9, g);
      makeLighthouse(cx + 88, cz + 60, 11, 0xe2503c, g);
      buildVillage(g, 51, cx + 4, cz + 56, 40, 46, 36, gh, 'oki');
      buildTrees(g, 61, cx + 4, cz + 4, 52, R * 0.78, R * 0.78, gh, 3, true);
      // white coral sand islet offshore
      const isletA = makeLand(34, 4.5, '#fdf7e6', '#93d196', 11.2); isletA.position.set(cx - 40, -1.4, cz + 168); g.add(isletA);

      // ZAMAMI — small coral island, many palms, rocky cape, quiet pier
      const P2 = OKINAWA_PORTS[1]; const cx2 = P2.x, cz2 = P2.z, R2 = P2.R, H2 = P2.H;
      const g2 = new T.Group(); okiGroup.add(g2);
      const land2 = makeLand(R2, H2, '#69b65e', '#33895f', 7.2); land2.position.set(cx2, -1.8, cz2); g2.add(land2);
      const beach2 = new T.Mesh(new T.CylinderGeometry(R2 * 1.09, R2 * 1.15, 1.8, 44, 1, true), new T.MeshStandardMaterial({ color: 0xfffbf2, roughness: 1, side: T.DoubleSide }));
      beach2.position.set(cx2, -0.8, cz2); g2.add(beach2);
      const gh2 = landHeightFn(cx2, cz2, R2, H2); islandH.push(gh2);
      const cape = makeLand(36, 20, '#6eab5e', '#3f8662', 9.9); cape.position.set(cx2 - 54, -2.2, cz2 - 34); g2.add(cape);
      const isletB = makeLand(30, 8, '#6aa95c', '#3a8160', 12.4); isletB.position.set(cx2 + 118, -2.0, cz2 + 46); g2.add(isletB);
      buildRocks(g2, 23, [[cx2 + 34, cz2 + 50], [cx2 + 44, cz2 + 34], [cx2 + 40, cz2 + 16]], 46, 9, 2.6, 5.0, 0.3);
      const pier2 = new T.Mesh(new T.BoxGeometry(18, 1.6, 6), new T.MeshStandardMaterial({ color: 0xd9d2c2, roughness: 0.9 }));
      pier2.position.set(cx2 + 16, 0.8, cz2 + 42); pier2.rotation.y = 0.3; g2.add(pier2);
      makeLighthouse(cx2 + 30, cz2 + 40, 14, 0xf6f2e9, g2);
      buildVillage(g2, 53, cx2 + 6, cz2 + 44, 18, 30, 24, gh2, 'oki');
      buildTrees(g2, 63, cx2, cz2, 46, R2 * 0.8, R2 * 0.8, gh2, 4, true);

      // ISHIGAKI — largest island: green hills, lighthouse, village, palm groves, long white beach
      const P3 = OKINAWA_PORTS[2]; const cx3 = P3.x, cz3 = P3.z, R3 = P3.R, H3 = P3.H;
      const g3 = new T.Group(); okiGroup.add(g3);
      const land3 = makeLand(R3, H3, '#62ad5a', '#2c7f58', 5.6); land3.position.set(cx3, -1.8, cz3); g3.add(land3);
      const beach3 = new T.Mesh(new T.CylinderGeometry(R3 * 1.08, R3 * 1.13, 1.8, 44, 1, true), new T.MeshStandardMaterial({ color: 0xfffaf0, roughness: 1, side: T.DoubleSide }));
      beach3.position.set(cx3, -0.8, cz3); g3.add(beach3);
      const gh3 = landHeightFn(cx3, cz3, R3, H3); islandH.push(gh3);
      const mt1 = makeLand(66, 44, '#5f9e6a', '#3a7f66', 7.7); mt1.position.set(cx3 - 34, -2.4, cz3 - 44); g3.add(mt1);
      const mt2 = makeLand(48, 28, '#63a45c', '#3a8360', 10.5); mt2.position.set(cx3 + 70, -2.2, cz3 - 30); g3.add(mt2);
      buildRocks(g3, 31, [[cx3 + 30, cz3 + 66], [cx3 + 46, cz3 + 54], [cx3 + 52, cz3 + 34], [cx3 + 40, cz3 + 18]], 56, 10, 2.8, 5.6, 0.3);
      const pier3 = new T.Mesh(new T.BoxGeometry(22, 1.8, 7), new T.MeshStandardMaterial({ color: 0xd9d2c2, roughness: 0.9 }));
      pier3.position.set(cx3 + 18, 0.9, cz3 + 46); pier3.rotation.y = 0.35; g3.add(pier3);
      makeLighthouse(cx3 + 40, cz3 + 44, 18, 0xf6f2e9, g3);
      makeLighthouse(cx3 - 60, cz3 + 70, 10, 0xe2503c, g3);
      buildVillage(g3, 55, cx3 + 10, cz3 + 50, 30, 38, 30, gh3, 'oki');
      buildTrees(g3, 65, cx3 - 4, cz3 + 2, 54, R3 * 0.78, R3 * 0.78, gh3, 5, true);
      const coralCay = makeLand(30, 3.6, '#f2ead4', '#8ed0a0', 13.6); coralCay.position.set(cx3 - 96, -1.4, cz3 + 120); g3.add(coralCay);
    }

    /* ---------- TAIWAN (3구간) — deep teal/sapphire strait islands in their own far sea ---------- */
    const twGroup = new T.Group();
    twGroup.visible = false;
    scene.add(twGroup);
    {
      // HUALIEN — eastern coast harbour under a towering Pacific cliff, big white-red lighthouse
      const P = TAIWAN_PORTS[0]; const cx = P.x, cz = P.z, R = P.R, H = P.H;
      const g = new T.Group(); twGroup.add(g);
      const land = makeLand(R, H, '#5f9f6a', '#2f7a63', 7.1); land.position.set(cx, -1.8, cz); g.add(land);
      const beach = new T.Mesh(new T.CylinderGeometry(R * 1.04, R * 1.08, 1.8, 44, 1, true), new T.MeshStandardMaterial({ color: '#f0e2be', roughness: 1, side: T.DoubleSide }));
      beach.position.set(cx, -0.8, cz); g.add(beach);
      const gh = landHeightFn(cx, cz, R, H); islandH.push(gh);
      // Pacific cliff wall rising behind the harbour — 화롄 대리석 절벽: 회백색 대리석 면
      const cliffA = makeLand(92, 82, '#849390', '#e0e5dd', 5.3, true); cliffA.position.set(cx - 88, -3.0, cz - 62); g.add(cliffA);
      const cliffB = makeLand(66, 52, '#8c9a96', '#d8ded6', 8.8, true); cliffB.position.set(cx + 66, -2.6, cz - 80); g.add(cliffB);
      buildRocks(g, 13, [[cx + 58, cz + 58], [cx + 72, cz + 42], [cx + 68, cz + 26], [cx + 52, cz + 13], [cx + 36, cz + 7], [cx + 22, cz + 4]], 86, 11, 3.0, 5.8, 0.3);
      const pier = new T.Mesh(new T.BoxGeometry(24, 1.8, 8), new T.MeshStandardMaterial({ color: 0xd6cdb8, roughness: 0.9 }));
      pier.position.set(cx + 30, 0.9, cz + 46); pier.rotation.y = -0.4; g.add(pier);
      makeLighthouse(cx + 50, cz + 28, 22, 0xf6f2e9, g);
      makeLighthouse(cx + 90, cz + 62, 11, 0xe2503c, g);
      buildVillage(g, 71, cx + 5, cz + 56, 36, 44, 34, gh, 'tw');
      buildTrees(g, 81, cx + 2, cz + 4, 58, R * 0.78, R * 0.78, gh, 6, true, true);
      const isletT1 = makeLand(32, 5, '#efe4c4', '#5e9f74', 12.2); isletT1.position.set(cx - 46, -1.4, cz + 168); g.add(isletT1);

      // KEELUNG — northern harbour, crowded hillside houses, twin lighthouses (golden night-market glow)
      const P2 = TAIWAN_PORTS[1]; const cx2 = P2.x, cz2 = P2.z, R2 = P2.R, H2 = P2.H;
      const g2 = new T.Group(); twGroup.add(g2);
      const land2 = makeLand(R2, H2, '#61a068', '#307c62', 8.4); land2.position.set(cx2, -1.8, cz2); g2.add(land2);
      const beach2 = new T.Mesh(new T.CylinderGeometry(R2 * 1.05, R2 * 1.10, 1.8, 44, 1, true), new T.MeshStandardMaterial({ color: '#f2e6c6', roughness: 1, side: T.DoubleSide }));
      beach2.position.set(cx2, -0.8, cz2); g2.add(beach2);
      const gh2 = landHeightFn(cx2, cz2, R2, H2); islandH.push(gh2);
      const hill1 = makeLand(52, 30, '#659f6c', '#377c66', 6.1); hill1.position.set(cx2 - 70, -2.2, cz2 - 40); g2.add(hill1);
      const hill2 = makeLand(42, 22, '#68a46e', '#367c68', 9.3); hill2.position.set(cx2 + 84, -2.2, cz2 + 52); g2.add(hill2);
      buildRocks(g2, 11, [[cx2 + 54, cz2 + 54], [cx2 + 68, cz2 + 38], [cx2 + 64, cz2 + 22], [cx2 + 48, cz2 + 11], [cx2 + 32, cz2 + 6], [cx2 + 19, cz2 + 3]], 78, 11, 2.8, 5.4, 0.3);
      const pier2 = new T.Mesh(new T.BoxGeometry(22, 1.8, 7), new T.MeshStandardMaterial({ color: 0xd6cdb8, roughness: 0.9 }));
      pier2.position.set(cx2 + 28, 0.9, cz2 + 44); pier2.rotation.y = -0.35; g2.add(pier2);
      makeLighthouse(cx2 + 46, cz2 + 26, 19, 0xf6f2e9, g2);
      makeLighthouse(cx2 + 86, cz2 + 58, 10, 0xe2503c, g2);
      buildVillage(g2, 73, cx2 + 4, cz2 + 54, 46, 46, 36, gh2, 'tw');
      buildTrees(g2, 83, cx2 + 4, cz2 + 4, 50, R2 * 0.78, R2 * 0.78, gh2, 7, true, true);

      // TAIPEI / TANSHUI — river-mouth sunset harbour, prominent red lighthouse, distant Taipei 101 silhouette
      const P3 = TAIWAN_PORTS[2]; const cx3 = P3.x, cz3 = P3.z, R3 = P3.R, H3 = P3.H;
      const g3 = new T.Group(); twGroup.add(g3);
      const land3 = makeLand(R3, H3, '#629e66', '#337a62', 9.6); land3.position.set(cx3, -1.8, cz3); g3.add(land3);
      const beach3 = new T.Mesh(new T.CylinderGeometry(R3 * 1.05, R3 * 1.09, 1.8, 44, 1, true), new T.MeshStandardMaterial({ color: '#f4e4bc', roughness: 1, side: T.DoubleSide }));
      beach3.position.set(cx3, -0.8, cz3); g3.add(beach3);
      const gh3 = landHeightFn(cx3, cz3, R3, H3); islandH.push(gh3);
      const hill3 = makeLand(58, 28, '#679f6a', '#397c66', 7.7); hill3.position.set(cx3 - 72, -2.3, cz3 - 48); g3.add(hill3);
      const hill4 = makeLand(44, 20, '#69a46c', '#387c68', 10.5); hill4.position.set(cx3 + 80, -2.2, cz3 + 46); g3.add(hill4);
      buildRocks(g3, 31, [[cx3 + 52, cz3 + 52], [cx3 + 66, cz3 + 38], [cx3 + 60, cz3 + 22], [cx3 + 46, cz3 + 12], [cx3 + 32, cz3 + 6], [cx3 + 20, cz3 + 3]], 74, 11, 2.8, 5.4, 0.3);
      const pier3 = new T.Mesh(new T.BoxGeometry(24, 1.8, 8), new T.MeshStandardMaterial({ color: 0xd6cdb8, roughness: 0.9 }));
      pier3.position.set(cx3 + 30, 0.9, cz3 + 46); pier3.rotation.y = -0.4; g3.add(pier3);
      makeLighthouse(cx3 + 48, cz3 + 26, 30, 0xe23a2a, g3);
      makeLighthouse(cx3 + 88, cz3 + 60, 10, 0xf6f2e9, g3);
      buildVillage(g3, 75, cx3 + 4, cz3 + 56, 38, 44, 34, gh3, 'tw');
      buildTrees(g3, 85, cx3 + 2, cz3 + 4, 56, R3 * 0.78, R3 * 0.78, gh3, 8, true, true);
      // 단수이 붉은 벽돌 성채(홍마오청) — 낮게 앉은 붉은 벽돌 건물 + 붉은 기와 지붕
      {
        const fort = new T.Group();
        const brick = new T.MeshStandardMaterial({ color: '#b04636', roughness: 0.86 });
        const tile = new T.MeshStandardMaterial({ color: '#8f3328', roughness: 0.7 });
        const wallF = new T.Mesh(new T.BoxGeometry(22, 7.2, 11), brick); wallF.position.y = 3.6; fort.add(wallF);
        const roofF = new T.Mesh(new T.ConeGeometry(16.5, 4.4, 4, 1), tile); roofF.rotation.y = Math.PI / 4; roofF.position.y = 7.2 + 2.2; fort.add(roofF);
        const arch = new T.Mesh(new T.BoxGeometry(2.4, 8.6, 12.2), new T.MeshStandardMaterial({ color: '#e9dcc4', roughness: 0.9 })); arch.position.set(-6, 4.3, 0); fort.add(arch);
        const fy = gh3(cx3 + 40, cz3 + 28);
        fort.position.set(cx3 + 40, Math.max(0.2, fy), cz3 + 28); fort.rotation.y = -0.35; g3.add(fort);
      }
      // 타이베이 101 원경 — 8단 역피라미드 대나무 마디 + 유리 커튼월 + 금빛 마디 밴드
      {
        const t101 = makeTaipei101();
        t101.position.set(cx3 - 78, -3.0, cz3 - 250); t101.scale.setScalar(1.05); g3.add(t101);
      }
      const isletT2 = makeLand(28, 4, '#f0e4c4', '#5e9c72', 13.1); isletT2.position.set(cx3 + 112, -1.4, cz3 + 118); g3.add(isletT2);
    }

    /* ---------- SOUTH CHINA SEA (4구간 · 남중국해) — Vietnamese coast: Da Nang · Hoi An (Cham) · Ly Son, in their own far sea ---------- */
    const scsGroup = new T.Group();
    scsGroup.visible = false;
    scene.add(scsGroup);
    {
      // DA NANG — wide My Khe beach, yellow-walled tiled town, coconut palms, Dragon Bridge far silhouette across the river
      const P = SOUTHCHINA_PORTS[0]; const cx = P.x, cz = P.z, R = P.R, H = P.H;
      const g = new T.Group(); scsGroup.add(g);
      const land = makeLand(R, H, '#5aa862', '#2f7f58', 4.7); land.position.set(cx, -1.8, cz); g.add(land);
      const beach = new T.Mesh(new T.CylinderGeometry(R * 1.10, R * 1.15, 1.8, 46, 1, true), new T.MeshStandardMaterial({ color: '#f8ebc8', roughness: 1, side: T.DoubleSide }));
      beach.position.set(cx, -0.8, cz); g.add(beach);
      const gh = landHeightFn(cx, cz, R, H); islandH.push(gh);
      const hillA = makeLand(56, 22, '#5ea467', '#337f5c', 6.3); hillA.position.set(cx - 60, -2.2, cz - 60); g.add(hillA);
      const hillB = makeLand(36, 15, '#62a869', '#357f60', 8.1); hillB.position.set(cx + 70, -2.2, cz - 50); g.add(hillB);
      buildRocks(g, 13, [[cx + 56, cz + 56], [cx + 70, cz + 40], [cx + 66, cz + 24], [cx + 50, cz + 12], [cx + 34, cz + 6], [cx + 20, cz + 3]], 80, 11, 2.8, 5.4, 0.3);
      const pier = new T.Mesh(new T.BoxGeometry(24, 1.8, 8), new T.MeshStandardMaterial({ color: 0xd9cfb6, roughness: 0.9 }));
      pier.position.set(cx + 30, 0.9, cz + 46); pier.rotation.y = -0.4; g.add(pier);
      makeLighthouse(cx + 48, cz + 26, 21, 0xf6f2e9, g);
      makeLighthouse(cx + 88, cz + 60, 11, 0xe2503c, g);
      buildVillage(g, 91, cx + 4, cz + 56, 44, 48, 36, gh, 'scs');
      buildTrees(g, 101, cx + 4, cz + 4, 56, R * 0.78, R * 0.78, gh, 9, true, false, true);
      // far river bank the Dragon Bridge spans in front of (soft low hazy green headlands, lower than the bridge)
      const bank1 = makeShield(72, 9, '#4f8c7c', '#7fb8a6', 3.1); bank1.position.set(cx - 98, -1.8, cz - 290); g.add(bank1);
      const bank2 = makeShield(64, 8, '#4f8c7c', '#7fb8a6', 5.4); bank2.position.set(cx + 104, -1.8, cz - 295); g.add(bank2);
      // 다낭 용다리 원경 — golden undulating dragon bridge silhouette
      const bridge = makeDragonBridge(); bridge.position.set(cx - 26, 0.4, cz - 235); bridge.rotation.y = -0.16; bridge.scale.setScalar(1.24); g.add(bridge);
      // red & gold lantern cluster over the yellow town street
      {
        const ds = [];
        for (let k = 0; k < 4; k++) {
          const ax = cx - 34 + k * 4, az = cz + 30 + (k % 2) * 12;
          const bx = cx + 34 - k * 3, bz = cz + 38 + ((k + 1) % 3) * 10;
          ds.push({ a: [ax, gh(ax, az) + 8.4 + (k % 2) * 0.6, az], b: [bx, gh(bx, bz) + 8.6 + (k % 2) * 0.5, bz], n: 9, sag: 1.8, size: 0.95, pole: true, baseA: gh(ax, az), baseB: gh(bx, bz), cols: ['#ff4a3a', '#ffb23a', '#ffe066', '#ff7a2e', '#ffd23e'] });
        }
        buildLanternStrings(g, ds, 21.4, null, 8.2);
      }
      // offshore sandy cay
      const isletA = makeLand(34, 4.5, '#fbf2da', '#93d196', 11.4); isletA.position.set(cx - 44, -1.4, cz + 170); g.add(isletA);
      // round basket boats (thung chai) by the beach
      shBasketBoat(g, cx + 84, 0.1, cz + 96, 1.2, 0.4);
      shBasketBoat(g, cx + 96, 0.1, cz + 90, 1.05, 1.3);

      // HOI AN (CHAM) — yellow old-town walls with terracotta tile roofs, lantern clusters, emerald lagoon & coral
      const P2 = SOUTHCHINA_PORTS[1]; const cx2 = P2.x, cz2 = P2.z, R2 = P2.R, H2 = P2.H;
      const g2 = new T.Group(); scsGroup.add(g2);
      const land2 = makeLand(R2, H2, '#5cab62', '#2e7e5a', 6.9); land2.position.set(cx2, -1.8, cz2); g2.add(land2);
      const beach2 = new T.Mesh(new T.CylinderGeometry(R2 * 1.09, R2 * 1.15, 1.8, 46, 1, true), new T.MeshStandardMaterial({ color: '#f6e7bf', roughness: 1, side: T.DoubleSide }));
      beach2.position.set(cx2, -0.8, cz2); g2.add(beach2);
      const gh2 = landHeightFn(cx2, cz2, R2, H2); islandH.push(gh2);
      const cape = makeLand(40, 20, '#5ea866', '#338060', 9.7); cape.position.set(cx2 - 58, -2.2, cz2 - 36); g2.add(cape);
      const isletB = makeLand(30, 6, '#f5ead0', '#8acb98', 12.1); isletB.position.set(cx2 + 118, -1.4, cz2 + 62); g2.add(isletB);
      buildRocks(g2, 23, [[cx2 + 36, cz2 + 52], [cx2 + 46, cz2 + 36], [cx2 + 42, cz2 + 18]], 46, 9, 2.6, 5.0, 0.3);
      const pier2 = new T.Mesh(new T.BoxGeometry(18, 1.6, 6), new T.MeshStandardMaterial({ color: 0xd9cfb6, roughness: 0.9 }));
      pier2.position.set(cx2 + 16, 0.8, cz2 + 42); pier2.rotation.y = 0.3; g2.add(pier2);
      makeLighthouse(cx2 + 32, cz2 + 40, 16, 0xf6f2e8, g2);
      // Hoi An old town: yellow-walled houses + terracotta tiled roofs
      buildVillage(g2, 93, cx2 + 6, cz2 + 48, 52, 52, 34, gh2, 'scs');
      buildTrees(g2, 103, cx2, cz2, 44, R2 * 0.8, R2 * 0.8, gh2, 10, true, false, true);
      // colourful Hoi An lantern clusters over the old town streets + floating lantern lights on the lagoon
      {
        const strings = [];
        const pal = ['#ff5a46', '#ffb23a', '#ffe066', '#ff8a3a', '#46d8c4', '#ff7aa8', '#ffd23e'];
        for (let k = 0; k < 9; k++) {
          const ax = cx2 - 50 + k * 3.2, az = cz2 + 18 + (k % 2) * 18;
          const bx = cx2 + 40 - k * 2.6, bz = cz2 + 28 + ((k + 1) % 3) * 14;
          strings.push({ a: [ax, gh2(ax, az) + 8.6 + (k % 3) * 0.5, az], b: [bx, gh2(bx, bz) + 8.8 + ((k + 1) % 3) * 0.5, bz], n: 10, sag: 1.9, size: 1.05, pole: true, baseA: gh2(ax, az), baseB: gh2(bx, bz), cols: pal });
        }
        for (let k = 0; k < 3; k++) {
          const ax = cx2 - 26 + k * 14, az = cz2 + 100 + k * 5;
          strings.push({ a: [ax, 1.1, az], b: [ax + 9, 1.1, az + 4], n: 5, sag: 0.0, size: 0.6, pole: false, cols: ['#ffb23a', '#ffe066', '#ff8a3a', '#ff7aa8'] });
        }
        buildLanternStrings(g2, strings, 17.3, null, 9.0);
      }
      // round basket boats (thung chai) in the emerald lagoon
      shBasketBoat(g2, cx2 + 62, 0.1, cz2 + 52, 1.25, 0.6);
      shBasketBoat(g2, cx2 + 74, 0.1, cz2 + 40, 1.05, 2.1);
      shBasketBoat(g2, cx2 - 30, 0.1, cz2 + 92, 1.1, 1.2);

      // LY SON — volcanic island: dark basalt cliffs, blue-green crater ridge with crater lake, lighthouse
      const P3 = SOUTHCHINA_PORTS[2]; const cx3 = P3.x, cz3 = P3.z, R3 = P3.R, H3 = P3.H;
      const g3 = new T.Group(); scsGroup.add(g3);
      const land3 = makeLand(R3, H3, '#567f50', '#375e4c', 8.8); land3.position.set(cx3, -1.8, cz3); g3.add(land3);
      const beach3 = new T.Mesh(new T.CylinderGeometry(R3 * 1.05, R3 * 1.10, 1.8, 46, 1, true), new T.MeshStandardMaterial({ color: '#efe0ba', roughness: 1, side: T.DoubleSide }));
      beach3.position.set(cx3, -0.8, cz3); g3.add(beach3);
      const gh3 = landHeightFn(cx3, cz3, R3, H3); islandH.push(gh3);
      // basalt sea cliffs behind the harbour (dark charcoal volcanic rock)
      const cliffA = makeLand(46, 38, '#22242a', '#3c4a46', 6.4, true); cliffA.position.set(cx3 - 80, -2.6, cz3 - 38); g3.add(cliffA);
      const cliffB = makeLand(42, 33, '#25272d', '#3f4c48', 9.2, true); cliffB.position.set(cx3 + 66, -2.4, cz3 - 50); g3.add(cliffB);
      const cliffC = makeLand(34, 40, '#282a30', '#434e4c', 11.7, true); cliffC.position.set(cx3 + 8, -2.2, cz3 - 112); g3.add(cliffC);
      const stackA = makeLand(16, 26, '#202227', '#364442', 13.1, true); stackA.position.set(cx3 - 40, -2.6, cz3 - 84); g3.add(stackA);
      // blue-green volcanic crater ridge with a small crater lake (Ly Son's Thoi Loi peak)
      const crater = makeVolcanoCrater(56, 58, 3.4); crater.position.set(cx3 - 8, -1.8, cz3 - 70); g3.add(crater);
      {
        const lake = new T.Mesh(new T.CircleGeometry(14.6, 28), new T.MeshStandardMaterial({ color: '#2fa8b8', roughness: 0.28, metalness: 0.05, emissive: new T.Color('#1d7f94'), emissiveIntensity: 0.5 }));
        lake.rotation.x = -Math.PI / 2; lake.position.set(cx3 - 8, -1.8 + 58 * 0.785, cz3 - 70); g3.add(lake);
      }
      buildRocks(g3, 31, [[cx3 + 30, cz3 + 66], [cx3 + 46, cz3 + 54], [cx3 + 52, cz3 + 34], [cx3 + 40, cz3 + 18]], 56, 10, 2.8, 5.6, 0.3, BASALT_COLS);
      const pier3 = new T.Mesh(new T.BoxGeometry(22, 1.8, 7), new T.MeshStandardMaterial({ color: 0xd2c8ae, roughness: 0.9 }));
      pier3.position.set(cx3 + 18, 0.9, cz3 + 46); pier3.rotation.y = 0.35; g3.add(pier3);
      makeLighthouse(cx3 + 40, cz3 + 44, 24, 0xf6f2e9, g3);
      makeLighthouse(cx3 - 58, cz3 + 68, 10, 0xe2503c, g3);
      buildVillage(g3, 95, cx3 + 8, cz3 + 52, 26, 34, 28, gh3, 'scs');
      buildTrees(g3, 105, cx3 - 4, cz3 + 2, 46, R3 * 0.78, R3 * 0.78, gh3, 11, true, false, true);
    }

    /* ---------- INDIAN OCEAN (5구간 · 인도양) — Port Louis (Mauritius) · Réunion · Nosy Be (Madagascar), in their own far sea ---------- */
    const indianGroup = new T.Group();
    indianGroup.visible = false;
    scene.add(indianGroup);
    {
      // ---- PORT LOUIS, MAURITIUS — white coral-sand beaches, turquoise lagoon, Le Morne monolith + the famous underwater-waterfall illusion ----
      const P = INDIAN_PORTS[0]; const cx = P.x, cz = P.z, R = P.R, H = P.H;
      const g = new T.Group(); indianGroup.add(g);
      const land = makeLand(R, H, '#5fb068', '#2f8560', 3.2); land.position.set(cx, -1.8, cz); g.add(land);
      const beach = new T.Mesh(new T.CylinderGeometry(R * 1.13, R * 1.18, 1.8, 48, 1, true), new T.MeshStandardMaterial({ color: '#fdf8ec', roughness: 1, side: T.DoubleSide }));
      beach.position.set(cx, -0.8, cz); g.add(beach);
      const gh = landHeightFn(cx, cz, R, H); islandH.push(gh);
      // Le Morne Brabant — flat-topped basalt monolith in the south-west of the island
      const morne = makeIndianPeak(58, 86, '#3f7a5c', '#6f7a68', 4.4, true); morne.position.set(cx - 52, -2.0, cz - 78); g.add(morne);
      const morne2 = makeIndianPeak(40, 44, '#3f7a5c', '#5e8068', 6.1, true); morne2.position.set(cx - 96, -2.0, cz - 62); g.add(morne2);
      const hillA = makeShield(64, 24, '#5aa467', '#3a8560', 6.3); hillA.position.set(cx + 24, -2.0, cz - 72); g.add(hillA);
      const hillB = makeLand(38, 15, '#5fa869', '#3b8562', 8.1); hillB.position.set(cx + 76, -2.0, cz - 48); g.add(hillB);
      buildRocks(g, 151, [[cx + 56, cz + 56], [cx + 70, cz + 40], [cx + 66, cz + 24], [cx + 50, cz + 12], [cx + 34, cz + 6]], 70, 12, 2.2, 4.6, 0.3, ['#f2ede0', '#e6dfd0', '#d8d2c2', '#c9c6ba']);
      const pier = new T.Mesh(new T.BoxGeometry(24, 1.8, 8), new T.MeshStandardMaterial({ color: 0xd9cfb6, roughness: 0.9 }));
      pier.position.set(cx + 30, 0.9, cz + 46); pier.rotation.y = -0.4; g.add(pier);
      makeLighthouse(cx + 46, cz + 26, 22, 0xf6f2e9, g);
      makeLighthouse(cx + 88, cz + 60, 11, 0xe2503c, g);
      buildVillage(g, 111, cx + 4, cz + 58, 46, 50, 38, gh, 'ind');
      buildTrees(g, 121, cx + 4, cz + 6, 54, R * 0.78, R * 0.78, gh, 12, true, false, false, true);
      // 저 먼 바다·모래톱 끝에서 짙은 인디고로 바뀌는 수심 대비(뎁스 페이드)가 모리셔스 특유의 라군 풍경을 만든다
      // offshore white-sand coral cay
      const cay = makeLand(30, 4.0, '#fdf8ec', '#8fd3a2', 11.4); cay.position.set(cx - 40, -1.4, cz + 176); g.add(cay);

      // ---- RÉUNION — dramatic blue volcanic peaks, waterfall cliffs, red-earth & green ridges, black volcanic sand ----
      const P2 = INDIAN_PORTS[1]; const cx2 = P2.x, cz2 = P2.z, R2 = P2.R, H2 = P2.H;
      const g2 = new T.Group(); indianGroup.add(g2);
      const land2 = makeLand(R2, H2, '#4f9f62', '#2c7a5c', 5.6); land2.position.set(cx2, -1.8, cz2); g2.add(land2);
      const beach2 = new T.Mesh(new T.CylinderGeometry(R2 * 1.07, R2 * 1.12, 1.8, 46, 1, true), new T.MeshStandardMaterial({ color: '#3c3c42', roughness: 1, side: T.DoubleSide }));
      beach2.position.set(cx2, -0.8, cz2); g2.add(beach2);
      const gh2 = landHeightFn(cx2, cz2, R2, H2); islandH.push(gh2);
      // Piton des Neiges & jagged blue volcanic summits
      const peakA = makeIndianPeak(66, 158, '#3f7a5a', '#7f93c2', 2.3, false); peakA.position.set(cx2 - 24, -2.0, cz2 - 86); g2.add(peakA);
      const peakB = makeIndianPeak(50, 118, '#3f7a5c', '#6c84b6', 4.8, false); peakB.position.set(cx2 + 36, -2.0, cz2 - 70); g2.add(peakB);
      const peakC = makeIndianPeak(44, 102, '#39725a', '#768ab8', 7.1, false); peakC.position.set(cx2 - 72, -2.0, cz2 - 58); g2.add(peakC);
      // red laterite + green slopes
      const ridgeA = makeShield(86, 34, '#96553e', '#3f7f5a', 8.4, 1.4); ridgeA.position.set(cx2 + 54, -2.0, cz2 - 30); g2.add(ridgeA);
      const ridgeB = makeShield(70, 28, '#8e503c', '#3c7e58', 3.3, 1.4); ridgeB.position.set(cx2 - 60, -2.0, cz2 - 20); g2.add(ridgeB);
      // waterfalls pouring down the green cliff face + mist sprites at the foot
      const fallA = makeFallsMesh(78, 9); fallA.position.set(cx2 - 28, 58, cz2 - 62); fallA.rotation.y = 0.16; g2.add(fallA);
      const fallB = makeFallsMesh(48, 5.5); fallB.position.set(cx2 + 34, 42, cz2 - 46); fallB.rotation.y = -0.2; g2.add(fallB);
      for (const [fx, fy, fz, fs] of [[cx2 - 28, 22, cz2 - 58, 26], [cx2 + 34, 22, cz2 - 42, 18]]) {
        const gm = new T.SpriteMaterial({ map: glowTex, color: 0xf2fbff, transparent: true, opacity: 0.34, depthWrite: false, blending: T.NormalBlending, fog: true });
        const sp = new T.Sprite(gm); sp.position.set(fx, fy, fz); sp.scale.set(fs, fs * 0.45, 1); g2.add(sp);
      }
      buildRocks(g2, 152, [[cx2 + 34, cz2 + 52], [cx2 + 46, cz2 + 34], [cx2 + 40, cz2 + 16]], 50, 9, 2.4, 4.6, 0.3, BASALT_COLS);
      const pier2 = new T.Mesh(new T.BoxGeometry(20, 1.6, 7), new T.MeshStandardMaterial({ color: 0xd6ccb4, roughness: 0.9 }));
      pier2.position.set(cx2 + 16, 0.8, cz2 + 42); pier2.rotation.y = 0.3; g2.add(pier2);
      makeLighthouse(cx2 + 34, cz2 + 38, 17, 0xf6f2e8, g2);
      buildVillage(g2, 113, cx2 + 4, cz2 + 46, 34, 44, 30, gh2, 'ind');
      buildTrees(g2, 123, cx2, cz2, 44, R2 * 0.8, R2 * 0.8, gh2, 13, true, false, false, true);

      // ---- NOSY BE, MADAGASCAR — baobab silhouettes (thick trunks + flat umbrella crowns), red laterite soil, palms ----
      const P3 = INDIAN_PORTS[2]; const cx3 = P3.x, cz3 = P3.z, R3 = P3.R, H3 = P3.H;
      const g3 = new T.Group(); indianGroup.add(g3);
      const land3 = makeLand(R3, H3, '#5aa55f', '#38815a', 9.3); land3.position.set(cx3, -1.8, cz3); g3.add(land3);
      const soil3 = new T.Mesh(new T.CylinderGeometry(R3 * 1.13, R3 * 1.18, 1.8, 48, 1, true), new T.MeshStandardMaterial({ color: '#c9764f', roughness: 1, side: T.DoubleSide }));
      soil3.position.set(cx3, -0.8, cz3); g3.add(soil3);
      const gh3 = landHeightFn(cx3, cz3, R3, H3); islandH.push(gh3);
      const hill3a = makeShield(64, 30, '#96553e', '#3f7a58', 3.7, 1.55); hill3a.position.set(cx3 - 40, -2.0, cz3 - 74); g3.add(hill3a);
      const hill3b = makeShield(52, 24, '#8e503c', '#3f7d5c', 6.4, 1.55); hill3b.position.set(cx3 + 54, -2.0, cz3 - 60); g3.add(hill3b);
      const peak3 = makeLand(54, 16, '#5a9f64', '#3c8560', 8.8); peak3.position.set(cx3 + 2, -2.0, cz3 - 92); g3.add(peak3);
      {
        const bs = [[-56, 46, 13.5], [-30, 74, 11.2], [62, 52, 12.5], [84, 92, 10.8], [22, 98, 11.2], [-78, 96, 9.6], [102, 32, 8.6], [-92, 22, 10.0]];
        bs.forEach(([dx, dz, bh], i) => { const bt = makeBaobab(bh, 1.7 + i * 1.3); const x = cx3 + dx, z = cz3 + dz; bt.position.set(x, Math.max(gh3(x, z), -0.4), z); bt.rotation.y = i * 1.1; g3.add(bt); });
      }
      buildRocks(g3, 153, [[cx3 + 30, cz3 + 66], [cx3 + 46, cz3 + 54], [cx3 + 52, cz3 + 34], [cx3 + 40, cz3 + 18]], 46, 10, 2.4, 5.0, 0.3, ['#b5654a', '#a4553c', '#8a4a38', '#c47a5a']);
      const pier3 = new T.Mesh(new T.BoxGeometry(22, 1.8, 7), new T.MeshStandardMaterial({ color: 0xd2c8ae, roughness: 0.9 }));
      pier3.position.set(cx3 + 18, 0.9, cz3 + 46); pier3.rotation.y = 0.35; g3.add(pier3);
      makeLighthouse(cx3 + 42, cz3 + 44, 20, 0xf6f2e9, g3);
      buildVillage(g3, 115, cx3 + 6, cz3 + 52, 28, 38, 26, gh3, 'ind');
      buildTrees(g3, 125, cx3 - 4, cz3 + 4, 40, R3 * 0.78, R3 * 0.78, gh3, 14, true, false, false, true);
    }

    /* ---------- SOUTH AFRICA (6구간 · 남아프리카) — Richards Bay (KwaZulu-Natal) · Durban (Golden Mile) · Cape Town (Table Mountain · Cape of Good Hope), in their own far sea ---------- */
    const saGroup = new T.Group();
    saGroup.visible = false;
    scene.add(saGroup);
    {
      // ---- RICHARDS BAY — emerald subtropical estuary, golden sand dunes, grassland coast ----
      const P = SA_PORTS[0]; const cx = P.x, cz = P.z, R = P.R, H = P.H;
      const g = new T.Group(); saGroup.add(g);
      const land = makeLand(R, H, '#5eb266', '#2f8256', 6.2); land.position.set(cx, -1.8, cz); g.add(land);
      // 황금 모래 언덕 어깨: 모래빛 굵은 대지 게
      const duneSand = new T.Mesh(new T.CylinderGeometry(R * 1.17, R * 1.23, 1.8, 48, 1, true), new T.MeshStandardMaterial({ color: '#f2d47e', roughness: 1, side: T.DoubleSide }));
      duneSand.position.set(cx, -0.8, cz); g.add(duneSand);
      const gh = landHeightFn(cx, cz, R, H); islandH.push(gh);
      // 에마랄드 아열대 하구(리차즈베이 만) — 모래링을 가로지르는 청록 빛기 칩은 호수
      const estuary = new T.Mesh(new T.CircleGeometry(1, 40), new T.MeshBasicMaterial({ color: 0x3fe0c8, transparent: true, opacity: 0.9 }));
      estuary.rotation.x = -Math.PI / 2; estuary.scale.set(58, 34, 1); estuary.position.set(cx - 68, 0.42, cz + 104); g.add(estuary);
      const sandbar = makeLand(18, 2.2, '#f8e6a8', '#ecd28e', 3.3); sandbar.position.set(cx - 46, -0.9, cz + 124); g.add(sandbar);
      // 황금 모래 언덕 + 초원 해안 구릉
      const duneA = makeShield(66, 15, '#f2d88e', '#d9bd72', 4.4, 1.35); duneA.position.set(cx - 112, -1.6, cz + 52); g.add(duneA);
      const duneB = makeShield(40, 10, '#f4dc96', '#dcc078', 7.7, 1.3); duneB.position.set(cx + 52, -1.6, cz + 52); g.add(duneB);
      const hillA = makeShield(86, 24, '#6fae68', '#3f8a5c', 6.3, 1.3); hillA.position.set(cx + 10, -2.0, cz - 78); g.add(hillA);
      const hillB = makeLand(46, 14, '#66a864', '#3b8560', 8.1); hillB.position.set(cx + 82, -2.0, cz - 40); g.add(hillB);
      buildRocks(g, 161, [[cx + 58, cz + 54], [cx + 72, cz + 38], [cx + 62, cz + 22], [cx + 44, cz + 14]], 40, 12, 2.2, 4.6, 0.3, ['#f2ead6', '#e6dcc4', '#d8ccae', '#c9c0a4']);
      const pier = new T.Mesh(new T.BoxGeometry(24, 1.8, 8), new T.MeshStandardMaterial({ color: 0xd9cfb6, roughness: 0.9 }));
      pier.position.set(cx + 26, 0.9, cz + 46); pier.rotation.y = -0.15; g.add(pier);
      makeLighthouse(cx + 44, cz + 34, 20, 0xf6f2e9, g);
      buildVillage(g, 131, cx + 4, cz + 54, 30, 44, 30, gh, 'za');
      buildTrees(g, 141, cx + 2, cz + 4, 52, R * 0.8, R * 0.8, gh, 15, true, false, false, false, true);

      // ---- DURBAN — the Golden Mile: wide golden beach, surfing waves, colourful beach houses, seafront promenade ----
      const P2 = SA_PORTS[1]; const cx2 = P2.x, cz2 = P2.z, R2 = P2.R, H2 = P2.H;
      const g2 = new T.Group(); saGroup.add(g2);
      const land2 = makeLand(R2, H2, '#63ad62', '#377f5c', 7.4); land2.position.set(cx2, -1.8, cz2); g2.add(land2);
      const beach2 = new T.Mesh(new T.CylinderGeometry(R2 * 1.20, R2 * 1.26, 1.8, 48, 1, true), new T.MeshStandardMaterial({ color: '#f7d67c', roughness: 1, side: T.DoubleSide }));
      beach2.position.set(cx2, -0.8, cz2); g2.add(beach2);
      const gh2 = landHeightFn(cx2, cz2, R2, H2); islandH.push(gh2);
      // 해안 산책로 — 해변 가장자리를 따라 흐르는 크리모색 산책로 띠 (북동 해변, θ 12°~76° → +x/−z)
      const prom = new T.Mesh(new T.RingGeometry(R2 * 1.105, R2 * 1.145, 36, 1, 12 * DEG, 64 * DEG), new T.MeshStandardMaterial({ color: '#efe4c8', roughness: 0.9, side: T.DoubleSide, transparent: true, opacity: 0.95 }));
      prom.rotation.x = -Math.PI / 2; prom.position.set(cx2, 0.32, cz2); g2.add(prom);
      // 서핑 파도 — 황금 해변 앞바다에 하야게 부서지는 3겹 파도 줄
      g2.add(makeSurfArc(cx2, cz2, R2 * 1.32, 8 * DEG, 70 * DEG, 3.2, 0.36, 0.62));
      g2.add(makeSurfArc(cx2, cz2, R2 * 1.43, 2 * DEG, 62 * DEG, 2.4, 0.34, 0.45));
      g2.add(makeSurfArc(cx2, cz2, R2 * 1.56, 14 * DEG, 50 * DEG, 2.0, 0.33, 0.32));
      // 알로록비치 하우스 — 해변 가장자리 호상 호박과 파스텔 색 색색 비치 하우스
      {
        const hutCols = ['#ffd9a8', '#f7b9c4', '#a9dcd4', '#fbe9a8', '#c9b6f0', '#a8d8f0'];
        const hutRoofs = ['#e2503c', '#3f8a9a', '#f2a23a', '#7a6ab0', '#c0553a', '#2f7a72'];
        for (let i = 0; i < 6; i++) {
          const th = (18 + i * 10.5) * DEG, rr = R2 * 1.065;
          const hx = cx2 + Math.cos(th) * rr, hz = cz2 - Math.sin(th) * rr;
          const hg = new T.Group();
          const body = new T.Mesh(new T.BoxGeometry(4.2, 3.1, 3.4), new T.MeshStandardMaterial({ color: hutCols[i % hutCols.length], roughness: 0.85 })); body.position.y = 1.55; hg.add(body);
          const roof = new T.Mesh(new T.ConeGeometry(3.1, 1.9, 4), new T.MeshStandardMaterial({ color: hutRoofs[i % hutRoofs.length], roughness: 0.7 })); roof.position.y = 4.0; roof.rotation.y = Math.PI / 4; hg.add(roof);
          hg.position.set(hx, Math.max(gh2(hx, hz) - 0.1, 0.1), hz); hg.rotation.y = -th + Math.PI / 2; g2.add(hg);
        }
      }
      const bluff = makeShield(56, 24, '#5aa062', '#3a8060', 2.9, 1.3); bluff.position.set(cx2 + 86, -2.0, cz2 + 56); g2.add(bluff);
      const hill2 = makeShield(72, 20, '#64aa64', '#3d8460', 5.8, 1.3); hill2.position.set(cx2 - 44, -2.0, cz2 + 68); g2.add(hill2);
      buildRocks(g2, 162, [[cx2 + 44, cz2 + 50], [cx2 + 56, cz2 + 34], [cx2 + 58, cz2 + 16]], 36, 10, 2.2, 4.4, 0.3, ['#e9dfc6', '#dcd0b4', '#cfc4a6']);
      const pier2 = new T.Mesh(new T.BoxGeometry(26, 1.8, 8), new T.MeshStandardMaterial({ color: 0xd6ccb4, roughness: 0.9 }));
      pier2.position.set(cx2 + 42, 0.9, cz2 - 30); pier2.rotation.y = 0.72; g2.add(pier2);
      makeLighthouse(cx2 + 52, cz2 - 14, 16, 0xf6f2e9, g2);
      buildVillage(g2, 133, cx2 + 34, cz2 - 40, 26, 32, 24, gh2, 'za');
      buildTrees(g2, 143, cx2, cz2 + 6, 46, R2 * 0.78, R2 * 0.78, gh2, 16, true, false, false, false, true);

      // ---- CAPE TOWN (Cape of Good Hope) — Table Mountain plateau silhouette, Cape Point lighthouse, Boulders granite boulders & colourful Bo-Kaap houses ----
      const P3 = SA_PORTS[2]; const cx3 = P3.x, cz3 = P3.z, R3 = P3.R, H3 = P3.H;
      const g3 = new T.Group(); saGroup.add(g3);
      const land3 = makeLand(R3, H3, '#74996a', '#5a6f5c', 8.8); land3.position.set(cx3, -1.8, cz3); g3.add(land3);
      const beach3 = new T.Mesh(new T.CylinderGeometry(R3 * 1.13, R3 * 1.18, 1.8, 48, 1, true), new T.MeshStandardMaterial({ color: '#ead9be', roughness: 1, side: T.DoubleSide }));
      beach3.position.set(cx3, -0.8, cz3); g3.add(beach3);
      const gh3 = landHeightFn(cx3, cz3, R3, H3); islandH.push(gh3);
      // 테이블 마운틴 — 넓고 평평한 탁자형 평정 + 가파른 사암 절벽 (케이프타운의 상징, 접근 방향 반대쪽에 우떴하게)
      const table = makeTableMountain(320, 98, 104, 2.4); table.position.set(cx3 + 26, -1.6, cz3 - 96); table.rotation.y = -0.10; g3.add(table);
      // 편 봉우리들 — 데별스피크(읜쪽 뾰족한 봉우리) · 라이온스헤드(오른쪽 둥근 봉우리)
      const devils = makeIndianPeak(52, 78, '#5f7d62', '#8d8a78', 3.3, false); devils.position.set(cx3 - 100, -1.8, cz3 - 150); g3.add(devils);
      const lions = makeIndianPeak(44, 76, '#5f7d62', '#968f7c', 5.1, false); lions.position.set(cx3 + 170, -1.8, cz3 + 10); g3.add(lions);
      // 보울더스 비치 — 분홍빛 도는 거대한 화강암 바위들
      buildRocks(g3, 163, [[cx3 + 34, cz3 + 86], [cx3 + 56, cz3 + 70], [cx3 + 70, cz3 + 50], [cx3 + 64, cz3 + 28]], 46, 11, 2.8, 6.2, 0.3, ['#e8cfc8', '#d9bdb4', '#cfc8c0', '#f0e0d8', '#c9b8b0']);
      // 케이프 포인트 등대 — 하이얀 석조 등대에 붉은 띠
      makeLighthouse(cx3 + 40, cz3 + 52, 26, 0xf6f2e9, g3);
      // 보캋프 — 색색의 파스텔 집들
      buildVillage(g3, 135, cx3 + 10, cz3 + 44, 28, 34, 24, gh3, 'za');
      // 희망봉 앞바다 서핑 파도
      g3.add(makeSurfArc(cx3, cz3, R3 * 1.34, 8 * DEG, 66 * DEG, 3.0, 0.36, 0.5));
      g3.add(makeSurfArc(cx3, cz3, R3 * 1.46, 16 * DEG, 54 * DEG, 2.2, 0.34, 0.34));
      buildTrees(g3, 145, cx3 + 4, cz3 + 8, 44, R3 * 0.74, R3 * 0.74, gh3, 17, true, false, false, false, true);
      // 7구간 예고용 포토 스폿 표지 — 케이프 포인트 바위 긑에 작은 깃발
      const flagPole = new T.Mesh(new T.CylinderGeometry(0.35, 0.45, 17, 8), new T.MeshStandardMaterial({ color: 0xd8d4cc, roughness: 0.7 })); flagPole.position.set(cx3 + 76, 8.4, cz3 + 66); g3.add(flagPole);
      const flag = new T.Mesh(new T.PlaneGeometry(9, 5.4), new T.MeshStandardMaterial({ color: '#2c8a56', roughness: 0.8, side: T.DoubleSide })); flag.position.set(cx3 + 80.5, 14.2, cz3 + 66); flag.rotation.y = 0.5; g3.add(flag);
    }

    /* ---------- 7구간 · 남대서양 현지 소품 helpers (v20270102-1) ---------- */
    // 여러 색으로 번갈아 칠한 우산·천막 캐노피 (원뿔을 부채꼴 조각마다 다른 색으로)
    function makeStripedCanopy(R, h, nSeg, cols, openEnded) {
      const geo = new T.ConeGeometry(R, h, nSeg, 1, !!openEnded).toNonIndexed();
      const pos = geo.attributes.position; const col = new Float32Array(pos.count * 3);
      const c = new T.Color();
      for (let i = 0; i < pos.count; i += 3) {
        const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3;
        const cz = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
        const a = Math.atan2(cz, cx);
        let k = Math.floor(((a + Math.PI) / (Math.PI * 2)) * nSeg + 0.5) % nSeg; if (k < 0) k += nSeg;
        c.set(cols[k % cols.length]);
        for (let j = 0; j < 3; j++) { col[(i + j) * 3] = c.r; col[(i + j) * 3 + 1] = c.g; col[(i + j) * 3 + 2] = c.b; }
      }
      geo.setAttribute('color', new T.BufferAttribute(col, 3));
      geo.computeVertexNormals();
      return geo;
    }
    const FREVO_COLS = ['#ffd23e', '#ff5a46', '#2fa84f', '#2f7ae0', '#ff8a2e', '#9a5be0', '#f7f3ff', '#f25a9a'];
    // 프레보 우산 — 브라질 축제의 상징, 알록달록한 우산 (꼭지 + 자루). 로컬 y≈+0.46 이 우산 꼭대기(줄 매는 곳), 자루 끝은 y≈−1.07
    function makeFrevoUmbrella(scale, cols, poleCol) {
      const g = new T.Group();
      // 캐노피는 조명에 덜 칠해지도록 기본 재질(정점 색) — 아래에서 올려다보아도 원색이 화사하게
      const canopy = new T.Mesh(makeStripedCanopy(1, 0.56, 8, cols || FREVO_COLS, true), new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }));
      canopy.position.y = 0.22; g.add(canopy);
      const tip = new T.Mesh(new T.ConeGeometry(0.075, 0.32, 6), new T.MeshStandardMaterial({ color: '#ffd23e', roughness: 0.45, metalness: 0.35 })); tip.position.y = 0.64; g.add(tip);
      const pole = new T.Mesh(new T.CylinderGeometry(0.045, 0.055, 1.55, 6), new T.MeshStandardMaterial({ color: poleCol || '#f6ecd4', roughness: 0.75 })); pole.position.y = -0.30; g.add(pole);
      g.scale.setScalar(scale || 1);
      return g;
    }
    // 모로 두 피쿠 — 페르난두 지 노로냐의 상징, 하늘로 솟은 화산 첨탑 바위 (좁고 우뚝한 모놀리스)
    function makeMorroDoPico(R, H, seed) {
      const prof = [[1.0, 0], [0.90, 0.06], [0.72, 0.16], [0.56, 0.30], [0.44, 0.46], [0.37, 0.62], [0.33, 0.76], [0.29, 0.88], [0.22, 0.955], [0.12, 0.99], [0.01, 0.995]];
      const geo = new T.LatheGeometry(prof.map(([r, t]) => new T.Vector2(Math.max(0.02, R * r), H * t)), 36);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); const rr = Math.hypot(x, z);
        if (rr > 0.5) {
          const ang = Math.atan2(z, x);
          const kk = 1 + Math.sin(ang * 3 + seed) * 0.09 + Math.sin(ang * 7.1 + seed * 2.3) * 0.05 + Math.sin(ang * 13 + y * 0.07) * 0.02;
          pos.setX(i, x * kk); pos.setZ(i, z * kk);
        }
      }
      const colors = new Float32Array(pos.count * 3);
      const cGrass = new T.Color('#4f8f5a'), cRock = new T.Color('#4a463f'), cRock2 = new T.Color('#7a7364'), cTop = new T.Color('#938b7a'), tmp = new T.Color();
      for (let i = 0; i < pos.count; i++) {
        const y = Math.max(0, pos.getY(i)); const ang = Math.atan2(pos.getZ(i), pos.getX(i));
        const t = clamp(y / H, 0, 1);
        const n = 0.5 + 0.5 * Math.sin(ang * 6 + y * 0.11 + seed) * Math.sin(ang * 3 + seed * 1.7);
        tmp.copy(cRock).lerp(cRock2, n * 0.7);
        tmp.lerp(cTop, smooth(0.78, 1.0, t) * 0.5);
        tmp.lerp(cGrass, (1 - smooth(0.02, 0.20, t)) * (0.86 - n * 0.3));
        colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
      }
      geo.setAttribute('color', new T.BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      return new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.97, metalness: 0 }));
    }
    // makeShield 라테 곡면의 높이 (밑 y=0 기준) — 야곱의 사다리를 산비탈 곡면에 딱 붙이기 위한 계산
    function shieldSurfY(hx, hz, R, H, x, z, seed) {
      const dx = x - hx, dz = z - hz; const rr = Math.hypot(dx, dz); const ang = Math.atan2(dz, dx);
      let kk = 1;
      if (seed != null) kk = 1 + Math.sin(ang * 3 + seed) * 0.06 + Math.sin(ang * 5.3 + seed * 2.1) * 0.035;
      const u = clamp(rr / (R * kk), 0, 1); const s = u * u * (3 - 2 * u);
      return H * (1 - s) - 0.35 * u;
    }
    let _clockFaceTex = null;
    function clockFaceTexture() {
      if (_clockFaceTex) return _clockFaceTex;
      const S = 128; const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
      g.clearRect(0, 0, S, S);
      g.fillStyle = '#fbf6e6'; g.beginPath(); g.arc(S / 2, S / 2, S * 0.46, 0, Math.PI * 2); g.fill();
      g.lineWidth = 7; g.strokeStyle = '#2a2e38'; g.stroke();
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6; const r0 = i % 3 === 0 ? S * 0.31 : S * 0.37;
        g.lineWidth = i % 3 === 0 ? 6 : 3; g.strokeStyle = '#2a2e38'; g.lineCap = 'round';
        g.beginPath(); g.moveTo(S / 2 + Math.sin(a) * r0, S / 2 - Math.cos(a) * r0); g.lineTo(S / 2 + Math.sin(a) * S * 0.43, S / 2 - Math.cos(a) * S * 0.43); g.stroke();
      }
      g.lineWidth = 8; g.beginPath(); g.moveTo(S / 2, S / 2); g.lineTo(S / 2 - S * 0.17, S / 2 - S * 0.15); g.stroke();
      g.lineWidth = 5; g.beginPath(); g.moveTo(S / 2, S / 2); g.lineTo(S / 2 + S * 0.30, S / 2 - S * 0.20); g.stroke();
      g.fillStyle = '#2a2e38'; g.beginPath(); g.arc(S / 2, S / 2, 6, 0, Math.PI * 2); g.fill();
      const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; t.needsUpdate = true;
      _clockFaceTex = t; return t;
    }
    // 석조 시계탑 (세인트헬레나 제임스타운) — 흰/크림 석조 몸체 + 4면 시계판 + 성곽 톱니(배틀먼트) + 작은 깃발. 기준점 y=0 은 탑 밑면
    function makeStoneClockTower(h, opts) {
      opts = opts || {};
      const g = new T.Group();
      const stone = new T.MeshStandardMaterial({ color: opts.wall || '#f3ecdc', roughness: 0.88, emissive: new T.Color('#6a6252'), emissiveIntensity: 0.12 });
      const trim = new T.MeshStandardMaterial({ color: '#d8ceb8', roughness: 0.85 });
      const dark = new T.MeshStandardMaterial({ color: '#2c313c', roughness: 0.78 });
      const w = h * 0.30;
      const plinth = new T.Mesh(new T.BoxGeometry(w * 1.26, h * 0.09, w * 1.26), trim); plinth.position.y = h * 0.045; g.add(plinth);
      const body = new T.Mesh(new T.BoxGeometry(w, h * 0.78, w), stone); body.position.y = h * 0.09 + h * 0.39; g.add(body);
      const belt = new T.Mesh(new T.BoxGeometry(w * 1.09, h * 0.035, w * 1.09), trim); belt.position.y = h * 0.56; g.add(belt);
      const cornice = new T.Mesh(new T.BoxGeometry(w * 1.16, h * 0.055, w * 1.16), trim); cornice.position.y = h * 0.875; g.add(cornice);
      const merlonN = 4, mw = (w * 1.16) / (merlonN * 2 - 1), mh = h * 0.075;
      for (let side = 0; side < 4; side++) {
        for (let i = 0; i < merlonN; i++) {
          const off = -w * 0.58 + (i * 2 + 0.5) * mw;
          const m = new T.Mesh(new T.BoxGeometry(mw * 0.92, mh, w * 0.15), trim);
          if (side === 0) m.position.set(off, h * 0.90 + mh / 2, w * 0.52);
          else if (side === 1) m.position.set(off, h * 0.90 + mh / 2, -w * 0.52);
          else { m.rotation.y = Math.PI / 2; m.position.set(side === 2 ? w * 0.52 : -w * 0.52, h * 0.90 + mh / 2, off); }
          g.add(m);
        }
      }
      const faceMat = new T.MeshBasicMaterial({ map: clockFaceTexture(), transparent: true });
      const fr = Math.min(w * 0.44, h * 0.15);
      for (let side = 0; side < 4; side++) {
        const face = new T.Mesh(new T.CircleGeometry(fr * 0.5, 24), faceMat);
        face.position.y = h * 0.70;
        if (side === 0) face.position.z = w * 0.5 + 0.03;
        else if (side === 1) { face.position.z = -w * 0.5 - 0.03; face.rotation.y = Math.PI; }
        else if (side === 2) { face.position.x = w * 0.5 + 0.03; face.rotation.y = Math.PI / 2; }
        else { face.position.x = -w * 0.5 - 0.03; face.rotation.y = -Math.PI / 2; }
        g.add(face);
      }
      // 정면(+z) 아치 문 + 문틀 + 계단
      const frame = new T.Mesh(new T.BoxGeometry(w * 0.46, h * 0.25, 0.08), trim); frame.position.set(0, h * 0.125, w * 0.5 + 0.03); g.add(frame);
      const door = new T.Mesh(new T.BoxGeometry(w * 0.32, h * 0.21, 0.12), dark); door.position.set(0, h * 0.105, w * 0.5 + 0.05); g.add(door);
      const topDoor = new T.Mesh(new T.CylinderGeometry(w * 0.16, w * 0.16, 0.12, 14, 1, false, 0, Math.PI), dark); topDoor.rotation.x = Math.PI / 2; topDoor.rotation.z = Math.PI / 2; topDoor.position.set(0, h * 0.21, w * 0.5 + 0.05); g.add(topDoor);
      const step1 = new T.Mesh(new T.BoxGeometry(w * 0.64, h * 0.03, 0.6), trim); step1.position.set(0, h * 0.015, w * 0.5 + 0.42); g.add(step1);
      // 작은 지붕 + 첨탑 + 깃대 + 깃발
      const roof = new T.Mesh(new T.ConeGeometry(w * 0.52, h * 0.14, 4), new T.MeshStandardMaterial({ color: '#5a6470', roughness: 0.8 })); roof.rotation.y = Math.PI / 4; roof.position.y = h * 0.98 + h * 0.07; g.add(roof);
      const pole = new T.Mesh(new T.CylinderGeometry(0.05, 0.07, h * 0.36, 6), trim); pole.position.y = h * 1.05 + h * 0.18; g.add(pole);
      const flag = new T.Mesh(new T.PlaneGeometry(h * 0.24, h * 0.145), new T.MeshStandardMaterial({ color: opts.flag || '#243a8c', roughness: 0.8, side: T.DoubleSide, emissive: new T.Color('#10204a'), emissiveIntensity: 0.22 })); flag.position.set(h * 0.13, h * 1.05 + h * 0.30, 0); g.add(flag);
      return { group: g, flag };
    }
    // 야곱의 사다리 — 산비탈을 일직선으로 오르는 하얀 계단 + 난간 + 등불 (원경·근경 공용)
    function makeJacobLadder(parent, ax, ay, az, bx, by, bz, steps, opts) {
      opts = opts || {}; const w = opts.w || 2.6;
      const dx = bx - ax, dz = bz - az; const Lh = Math.hypot(dx, dz) || 1; const dy = by - ay;
      const g = new T.Group(); g.position.set(ax, ay, az); g.rotation.y = Math.atan2(-dx, -dz); parent.add(g);
      const cols = opts.cols || ['#efe6cf', '#e4d8be'];
      const stepGeo = new T.BoxGeometry(w, 0.30, Math.max(0.5, Lh / steps * 1.15));
      const stepMat = new T.MeshStandardMaterial({ color: cols[0], roughness: 0.82, emissive: new T.Color('#8a8268'), emissiveIntensity: 0.34 });
      const im = new T.InstancedMesh(stepGeo, stepMat, steps); im.frustumCulled = false;
      const d = new T.Object3D();
      for (let i = 0; i < steps; i++) {
        const t = steps > 1 ? i / (steps - 1) : 0;
        d.position.set(0, dy * t + 0.12, -Lh * t); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1); d.updateMatrix(); im.setMatrixAt(i, d.matrix);
      }
      im.instanceMatrix.needsUpdate = true; g.add(im);
      // 난간 두 줄 — 경사진 흰 기둥+레일 (ladder 느낌을 또렷하게)
      const L = Math.hypot(Lh, dy); const phi = Math.atan2(dy, Lh);
      const railMat = new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.55, emissive: new T.Color('#8f8872'), emissiveIntensity: 0.36 });
      for (const sx of [-w * 0.5, w * 0.5]) {
        const rail = new T.Mesh(new T.BoxGeometry(0.30, 0.30, L + 0.4), railMat);
        rail.position.set(sx, dy / 2 + 1.10, -Lh / 2); rail.rotation.x = phi; g.add(rail);
        const rail2 = new T.Mesh(new T.BoxGeometry(0.20, 0.20, L + 0.4), railMat);
        rail2.position.set(sx, dy / 2 + 0.58, -Lh / 2); rail2.rotation.x = phi; g.add(rail2);
        const nPost = Math.max(4, Math.round(steps / 6));
        for (let k = 0; k <= nPost; k++) {
          const t = k / nPost;
          const post = new T.Mesh(new T.BoxGeometry(0.30, 1.25, 0.30), railMat); post.position.set(sx, dy * t + 0.6, -Lh * t); g.add(post);
        }
      }
      // 등불 기둥 — 계단을 따라 일정 간격으로 작은 등불
      if (opts.lamps !== false) {
        const nL = opts.lamps || 6; const lp = [];
        for (let k = 0; k < nL; k++) {
          const t = (k + 0.5) / nL; lp.push(0, dy * t + 1.9, -Lh * t);
        }
        const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lp, 3));
        const lm = new T.PointsMaterial({ map: glowTex, color: 0xffd27a, size: opts.lampSize || 6.0, sizeAttenuation: true, transparent: true, opacity: 0.55, depthWrite: false, blending: T.AdditiveBlending, fog: false });
        const pts = new T.Points(lg, lm); pts.frustumCulled = false; g.add(pts); lanternGlowMats.push(lm);
      }
      return g;
    }
    // 브라질 장대 돛배(장가다) — 원색 삼각 돛을 단 작은 어선
    function makeJangada(sailCol) {
      const g = new T.Group();
      const wood = new T.MeshStandardMaterial({ color: '#c99560', roughness: 0.86 });
      const hull = new T.Mesh(new T.BoxGeometry(2.2, 0.55, 5.4), wood); hull.position.y = 0.35; g.add(hull);
      const bow = new T.Mesh(new T.ConeGeometry(1.05, 1.8, 4), wood); bow.rotation.x = Math.PI / 2; bow.rotation.y = Math.PI / 4; bow.scale.set(1, 1, 0.42); bow.position.set(0, 0.35, -3.3); g.add(bow);
      const mast = new T.Mesh(new T.CylinderGeometry(0.07, 0.09, 6.4, 6), wood); mast.position.set(0, 3.4, -0.4); g.add(mast);
      const sg = new T.BufferGeometry();
      sg.setAttribute('position', new T.Float32BufferAttribute([0, 0.7, -0.2, 0, 6.3, -0.2, 0, 0.95, 3.1], 3));
      sg.computeVertexNormals();
      const sail = new T.Mesh(sg, new T.MeshStandardMaterial({ color: sailCol, roughness: 0.85, side: T.DoubleSide, emissive: new T.Color(sailCol), emissiveIntensity: 0.10 }));
      g.add(sail);
      return g;
    }
    // 프레보 우산 줄 (원경용 정적) — 두 기둥 사이 처지는 곡선에 우산을 달고 삼각 페넌트를 이어 단다
    function makeUmbrellaStringStatic(parent, a, b, sag, n, scale, cols) {
      const [ax, ay, az] = a, [bx, by, bz] = b;
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        const x = ax + (bx - ax) * t, z = az + (bz - az) * t, y = ay + (by - ay) * t - Math.sin(Math.PI * t) * sag;
        const um = makeFrevoUmbrella(scale, cols, '#f6ecd4'); um.position.set(x, y - 0.46 * scale, z); um.rotation.set(0.08 * Math.sin(i * 1.7), i * 1.3, 0.10 * Math.sin(i * 2.3)); parent.add(um);
      }
      // 줄(가는 기둥 사슬)
      const segN = 10;
      for (let i = 0; i < segN; i++) {
        const t0 = i / segN, t1 = (i + 1) / segN;
        const p0 = new T.Vector3(ax + (bx - ax) * t0, ay + (by - ay) * t0 - Math.sin(Math.PI * t0) * sag, az + (bz - az) * t0);
        const p1 = new T.Vector3(ax + (bx - ax) * t1, ay + (by - ay) * t1 - Math.sin(Math.PI * t1) * sag, az + (bz - az) * t1);
        const mid = p0.clone().add(p1).multiplyScalar(0.5); const len = p0.distanceTo(p1);
        const rope = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, len, 4), new T.MeshStandardMaterial({ color: '#f4ead2', roughness: 0.8 }));
        rope.position.copy(mid); rope.lookAt(p1); rope.rotateX(Math.PI / 2); parent.add(rope);
      }
    }

    /* ---------- SOUTH ATLANTIC (7구간 · 남대서양) — St Helena (basalt canyon · Georgian clock tower · Jacob's Ladder) · Fernando de Noronha (Morro do Pico · turquoise bay · beach umbrellas & flags) · Recife (Olinda colour houses · Frevo umbrella garlands · jangada boats · pastel lighthouse), in their own far sea ---------- */
    const satGroup = new T.Group();
    satGroup.visible = false;
    scene.add(satGroup);
    {
      // ---- ST HELENA — black basalt canyon cliffs around green James Town valley, stone clock tower & Georgian pastel town, Jacob's Ladder climbing the ridge ----
      const P = SAT_PORTS[0]; const cx = P.x, cz = P.z, R = P.R, H = P.H;
      const g = new T.Group(); satGroup.add(g);
      const land = makeLand(R, H, '#4b7057', '#32383c', 9.2); land.position.set(cx, -1.8, cz); g.add(land);
      const basaltRing = new T.Mesh(new T.CylinderGeometry(R * 1.08, R * 1.13, 1.8, 48, 1, true), new T.MeshStandardMaterial({ color: '#2a2c30', roughness: 1, side: T.DoubleSide })); basaltRing.position.set(cx, -0.8, cz); g.add(basaltRing);
      const gh = landHeightFn(cx, cz, R, H); islandH.push(gh);
      // 그린 제임스타운 밸리 + 검은 현무암 협곡 절벽들 (다가오는 쪽 = 북서: -x, -z)
      const vx0 = cx - 18, vz0 = cz - 76;
      const valley = makeShield(64, 46, '#4f8058', '#2f4a3e', 4.2, 1); valley.position.set(vx0, -1.8, vz0); g.add(valley);
      const cliffL = makeIndianPeak(40, 66, '#1c1f23', '#474a4e', 2.1, false); cliffL.position.set(cx - 78, -1.8, cz - 68); g.add(cliffL);
      const cliffR = makeIndianPeak(36, 72, '#1c1f23', '#4a4d52', 3.7, false); cliffR.position.set(cx + 30, -1.8, cz - 86); g.add(cliffR);
      const cliffBack = makeShield(54, 62, '#202428', '#3c4146', 5.3, 1); cliffBack.position.set(cx - 22, -1.8, cz - 112); g.add(cliffBack);
      // 야곱의 사다리 — 밸리 산비탈을 일직선으로 오르는 하얀 계단 + 등불 (표면 높이를 계산해 딱 붙인다)
      const lx0 = cx + 8, lz0 = cz - 46, lx1 = cx - 12, lz1 = cz - 78;
      const ly0 = shieldSurfY(vx0, vz0, 64, 46, lx0, lz0, 4.2) - 1.8 + 0.25, ly1 = shieldSurfY(vx0, vz0, 64, 46, lx1, lz1, 4.2) - 1.8 + 0.25;
      makeJacobLadder(g, lx0, ly0, lz0, lx1, ly1, lz1, 44, { w: 2.6, lampSize: 7.0 });
      // 제임스타운 — 조지안 화이트·파스텔 마을 + 석조 시계탑(캐슬) + 하얀 등대
      buildVillage(g, 171, cx - 10, cz - 32, 22, 30, 20, gh, 'za');
      const towerF = makeStoneClockTower(22, { wall: '#f3ecdc', flag: '#243a8c' });
      towerF.group.position.set(cx - 2, gh(cx - 2, cz - 22) - 1.2, cz - 22); towerF.group.rotation.y = 0.35; g.add(towerF.group);
      makeLighthouse(cx - 46, cz - 8, 13, 0xf6f2e9, g);
      buildRocks(g, 171, [[cx - 24, cz - 20], [cx + 10, cz - 12], [cx + 46, cz + 4], [cx - 50, cz + 12]], 44, 14, 2.6, 5.6, 0.3, ['#25272b', '#2c2e33', '#33353a', '#3a3a3e']);
      buildTrees(g, 181, cx - 4, cz + 2, 24, R * 0.72, R * 0.72, gh, 18, true, false, false, false, true, true);

      // ---- FERNANDO DE NORONHA — Morro do Pico volcanic spire towering over a turquoise bay, golden beach with colourful umbrellas, surfboards & Brazil-green pennants ----
      const P2 = SAT_PORTS[1]; const cx2 = P2.x, cz2 = P2.z, R2 = P2.R, H2 = P2.H;
      const g2 = new T.Group(); satGroup.add(g2);
      const land2 = makeLand(R2, H2, '#4fa760', '#2f7a54', 4.8); land2.position.set(cx2, -1.8, cz2); g2.add(land2);
      const beach2 = new T.Mesh(new T.CylinderGeometry(R2 * 1.2, R2 * 1.27, 1.8, 48, 1, true), new T.MeshStandardMaterial({ color: '#f8e3a2', roughness: 1, side: T.DoubleSide })); beach2.position.set(cx2, -0.8, cz2); g2.add(beach2);
      // 터콰이즈 만 — 섬을 감싸는 얕고 맑은 청록 라군 띠 (바이아 두 산슈)
      const lagoon2 = new T.Mesh(new T.RingGeometry(R2 * 1.32, R2 * 1.9, 64, 1), new T.MeshBasicMaterial({ color: 0x39e6dc, transparent: true, opacity: 0.34, depthWrite: false, side: T.DoubleSide })); lagoon2.rotation.x = -Math.PI / 2; lagoon2.position.set(cx2, 0.30, cz2); g2.add(lagoon2);
      const gh2 = landHeightFn(cx2, cz2, R2, H2); islandH.push(gh2);
      // 모로 두 피쿠 — 섬 뒤편에서 하늘로 우뚝 솟은 화산 첨탑 바위 (정면 반대쪽에 두어 다가올 때 섬 위로 솟아 보인다)
      const pico = makeMorroDoPico(26, 98, 1.7); pico.position.set(cx2 - 5, -1.8, cz2 - 24); g2.add(pico);
      const peakB = makeIndianPeak(30, 34, '#4f8f5c', '#7d7a6c', 4.1, false); peakB.position.set(cx2 - 72, -1.8, cz2 - 36); g2.add(peakB);
      const peakC = makeIndianPeak(24, 26, '#4f8f5c', '#7a776a', 6.3, false); peakC.position.set(cx2 + 58, -1.8, cz2 - 12); g2.add(peakC);
      // 해변가 — 골든 모래 언덕·원색 비치 파라솔·서핑보드·브라질 깃발
      const duneA = makeShield(34, 8, '#f6e0a0', '#dcc478', 5.5, 1.3); duneA.position.set(cx2 + 40, -1.6, cz2 + 44); g2.add(duneA);
      buildVillage(g2, 173, cx2 + 22, cz2 + 24, 14, 24, 18, gh2, 'sat');
      const bCols = [['#ffd23e', '#2fa84f'], ['#ff5a46', '#ffd23e'], ['#2f7ae0', '#ffffff'], ['#ff8a2e', '#9a5be0'], ['#2fa84f', '#ffd23e']];
      for (let i = 0; i < 7; i++) {
        const a = (20 + i * 13) * DEG, rr = R2 * 1.12;
        const ux = cx2 + Math.cos(a) * rr, uz = cz2 + Math.sin(a) * rr;
        const um = makeFrevoUmbrella(2.8 + (i % 2) * 0.4, bCols[i % bCols.length], '#f4ead2'); um.position.set(ux, 2.6 + (i % 2) * 0.3, uz); um.rotation.z = 0.12 * ((i % 3) - 1); g2.add(um);
      }
      for (let i = 0; i < 5; i++) {
        const a = (34 + i * 11) * DEG, rr = R2 * 1.08;
        const sx = cx2 + Math.cos(a) * rr, sz = cz2 + Math.sin(a) * rr;
        const board = new T.Mesh(new T.CapsuleGeometry(0.42, 2.4, 4, 8), new T.MeshStandardMaterial({ color: ['#ffd23e', '#ff5a46', '#2f7ae0', '#2fa84f', '#ff8a2e'][i], roughness: 0.55, emissive: new T.Color('#3a2a10'), emissiveIntensity: 0.18 }));
        board.position.set(sx, 2.3, sz); board.rotation.z = 0.35; board.rotation.y = i * 1.1; board.scale.z = 0.22; g2.add(board);
      }
      // 바다거북 보호 캠프 표지 깃발(초록·노랑·파랑)
      const fpole = new T.Mesh(new T.CylinderGeometry(0.22, 0.28, 16, 8), new T.MeshStandardMaterial({ color: '#f4ead2', roughness: 0.7 })); fpole.position.set(cx2 + 46, 7.5, cz2 + 16); g2.add(fpole);
      for (let i = 0; i < 3; i++) {
        const fl = new T.Mesh(new T.BoxGeometry(0.5, 2.6, 5.2), new T.MeshStandardMaterial({ color: i === 0 ? '#2fa84f' : (i === 1 ? '#ffd23e' : '#2f7ae0'), roughness: 0.8, side: T.DoubleSide })); fl.position.set(cx2 + 46.6, 13.4 - i * 2.75, cz2 + 18.8); g2.add(fl);
      }
      g2.add(makeSurfArc(cx2, cz2, R2 * 1.62, 18 * DEG, 60 * DEG, 3.0, 0.36, 0.6));
      g2.add(makeSurfArc(cx2, cz2, R2 * 1.78, 26 * DEG, 48 * DEG, 2.2, 0.34, 0.42));
      buildRocks(g2, 172, [[cx2 + 40, cz2 + 54], [cx2 + 56, cz2 + 38], [cx2 - 44, cz2 + 44]], 34, 12, 2.0, 4.0, 0.3, ['#e6dcc4', '#d8ccb0', '#cfc0a0']);
      buildTrees(g2, 183, cx2 + 4, cz2 + 2, 38, R2 * 0.76, R2 * 0.76, gh2, 19, true, false, false, false, true, true);

      // ---- RECIFE (Olinda) — vivid yellow/coral/cobalt/mint colonial tile-roof houses, Frevo umbrella garlands across the waterfront, colourful jangada boats, pastel lighthouse, golden Boa Viagem beach & reef ----
      const P3 = SAT_PORTS[2]; const cx3 = P3.x, cz3 = P3.z, R3 = P3.R, H3 = P3.H;
      const g3 = new T.Group(); satGroup.add(g3);
      const land3 = makeLand(R3, H3 + 2, '#5aa868', '#3f8a5c', 6.1); land3.position.set(cx3, -1.8, cz3); g3.add(land3);
      const beach3 = new T.Mesh(new T.CylinderGeometry(R3 * 1.24, R3 * 1.31, 1.8, 48, 1, true), new T.MeshStandardMaterial({ color: '#f9dc8e', roughness: 1, side: T.DoubleSide })); beach3.position.set(cx3, -0.8, cz3); g3.add(beach3);
      const gh3 = landHeightFn(cx3, cz3, R3, H3 + 2); islandH.push(gh3);
      // 올린다 원색 식민지풍 주택 거리 (다가오는 쪽 = 북/북동: +x, -z)
      buildVillage(g3, 175, cx3 + 12, cz3 - 38, 34, 40, 26, gh3, 'sat');
      buildVillage(g3, 176, cx3 - 28, cz3 - 32, 18, 30, 22, gh3, 'sat');
      // 프레보 우산 가랜드 — 해안 거리를 가로지르는 알록달록한 우산 줄 3겹 + 기둥
      const usCols = [['#ffd23e', '#ff5a46', '#2fa84f', '#2f7ae0'], ['#ff8a2e', '#9a5be0', '#f25a9a', '#ffd23e'], ['#2fa84f', '#ffd23e', '#2f7ae0', '#ff5a46']];
      const rows = [[cz3 - 52, 40], [cz3 - 40, 46], [cz3 - 28, 50]];
      for (let r = 0; r < rows.length; r++) {
        const rz = rows[r][0], half = rows[r][1] * 0.5;
        const ax = cx3 + 14 - half, bx = cx3 + 14 + half;
        const ay = 13.5 + r * 0.6;
        makeUmbrellaStringStatic(g3, [ax, ay, rz], [bx, ay, rz - 4], 2.6, 9, 2.9, usCols[r]);
        for (const px of [ax, bx]) {
          const pole = new T.Mesh(new T.CylinderGeometry(0.35, 0.45, 16, 6), new T.MeshStandardMaterial({ color: '#f4ead2', roughness: 0.7 })); pole.position.set(px, 7.6, px === ax ? rz : rz - 4); g3.add(pole);
        }
      }
      // 거대한 프레보 우산 토템 (해안 광장 상징) — 비스듬히 기울어 선 6m 우산
      const totem = makeFrevoUmbrella(6.0, FREVO_COLS, '#ffd23e'); const tgy = gh3(cx3 + 34, cz3 - 50) + 5.9; totem.position.set(cx3 + 34, tgy, cz3 - 50); totem.rotation.set(0.10, 0.4, 0.34); g3.add(totem);
      // 파스텔 등대 (노란 탑) + 보아 비아젬 황금 해변
      makeLighthouse(cx3 - 36, cz3 - 34, 18, 0xffd23e, g3);
      // 히우(헤시피)의 산호초 방파제 — 앞바다를 가로지르는 검은 암초 줄 + 서핑 파도
      buildRocks(g3, 177, [[cx3 + 26, cz3 - 74], [cx3 - 22, cz3 - 78], [cx3 + 66, cz3 - 46], [cx3 - 60, cz3 - 52], [cx3 + 12, cz3 - 86]], 60, 14, 2.8, 5.8, 0.3, ['#3a3a3c', '#4a4640', '#55504a', '#33363a']);
      g3.add(makeSurfArc(cx3, cz3, R3 * 1.48, 52 * DEG, 66 * DEG, 3.0, 0.36, 0.62));
      g3.add(makeSurfArc(cx3, cz3, R3 * 1.64, 58 * DEG, 52 * DEG, 2.2, 0.34, 0.42));
      // 장가다 — 원색 삼각 돛 어선들
      const jcols = ['#ff5a46', '#ffd23e', '#2f7ae0', '#2fa84f', '#ff8a2e', '#9a5be0'];
      for (let i = 0; i < 6; i++) {
        const a = (24 + i * 9) * DEG, rr = R3 * 1.30;
        const jx = cx3 + Math.cos(a) * rr, jz = cz3 + Math.sin(a) * rr;
        const jd = makeJangada(jcols[i]); jd.position.set(jx, 0.3, jz); jd.rotation.y = a + Math.PI / 2 + 0.15 * (i % 2); jd.scale.setScalar(1.15); g3.add(jd);
      }
      buildTrees(g3, 185, cx3 + 10, cz3 - 12, 36, R3 * 0.76, R3 * 0.76, gh3, 20, true, false, false, false, true, true);
    }

    const _satSignTex = {};   // 간판 캔버스 텍스처 캐시 (항구·해안 공용 — 항구 코드에서 먼저 쓸 수 있도록 상단 선언)
    /* ---------- CARIBBEAN (8구간 · 카리브해) helpers (v20270102-2) ---------- */
    // 쌍둥이 피통 산 — 세인트루시아의 상징, 열대 정글을 뒤집어쓴 가파른 화산 봉우리 (그로 피통 · 프티 피통)
    function makePiton(R, H, seed, lean) {
      const prof = [[1.0, 0], [0.93, 0.04], [0.82, 0.11], [0.70, 0.20], [0.58, 0.32], [0.48, 0.45], [0.39, 0.59], [0.30, 0.73], [0.22, 0.85], [0.14, 0.94], [0.06, 0.985], [0.01, 1.0]];
      const geo = new T.LatheGeometry(prof.map(([r, t]) => new T.Vector2(Math.max(0.02, R * r), H * t)), 36);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); const rr = Math.hypot(x, z);
        if (rr > 0.5) {
          const ang = Math.atan2(z, x), t = clamp(y / H, 0, 1);
          const kk = 1 + Math.sin(ang * 3 + seed) * 0.10 + Math.sin(ang * 7.3 + seed * 2.1) * 0.05 + Math.sin(ang * 13 + y * 0.09) * 0.02;
          pos.setX(i, x * kk + (lean || 0) * R * t * t); pos.setZ(i, z * kk);
        }
      }
      const colors = new Float32Array(pos.count * 3);
      const cJungle = new T.Color('#2c7342'), cJungle2 = new T.Color('#3f8a50'), cRock = new T.Color('#55504a'), cRock2 = new T.Color('#7b756b'), tmp = new T.Color();
      for (let i = 0; i < pos.count; i++) {
        const y = Math.max(0, pos.getY(i)); const ang = Math.atan2(pos.getZ(i), pos.getX(i)); const t = clamp(y / H, 0, 1);
        const n = 0.5 + 0.5 * Math.sin(ang * 5 + y * 0.10 + seed) * Math.sin(ang * 2.6 + seed * 1.9);
        tmp.copy(cJungle).lerp(cJungle2, n * 0.8);
        tmp.lerp(cRock, smooth(0.36, 0.76, t) * (0.58 + n * 0.34));
        tmp.lerp(cRock2, smooth(0.80, 1.0, t) * 0.55);
        colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
      }
      geo.setAttribute('color', new T.BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      return new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0 }));
    }
    // 두 점 사이 처지는 줄에 삼각 만국기 페넌트를 이어 단다 (항구 원경·근경용 정적)
    function makeHarborPennants(parent, a, b, sag, n, size, cols) {
      const ax = a[0], ay = a[1], az = a[2], bx = b[0], by = b[1], bz = b[2];
      const P = (t) => new T.Vector3(ax + (bx - ax) * t, ay + (by - ay) * t - Math.sin(Math.PI * t) * sag, az + (bz - az) * t);
      const pos = [], col = [], tc = new T.Color();
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n; const p = P(t), p0 = P(Math.max(0, t - 0.012)), p2 = P(Math.min(1, t + 0.012));
        const tx = p2.x - p0.x, tz = p2.z - p0.z; const tl = Math.hypot(tx, tz) || 1; const hw = size * 0.5;
        const ux = (tx / tl) * hw, uz = (tz / tl) * hw;
        pos.push(p.x - ux, p.y - 0.04, p.z - uz, p.x + ux, p.y - 0.04, p.z + uz, p.x, p.y - size, p.z);
        tc.set(cols[i % cols.length]); for (let k = 0; k < 3; k++) col.push(tc.r, tc.g, tc.b);
      }
      const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); pg.setAttribute('color', new T.Float32BufferAttribute(col, 3)); pg.computeVertexNormals();
      const pm = new T.Mesh(pg, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.72, emissive: new T.Color('#3a2c18'), emissiveIntensity: 0.30 }));
      parent.add(pm);
      const segN = 10;
      for (let i = 0; i < segN; i++) {
        const p0 = P(i / segN), p1 = P((i + 1) / segN); const mid = p0.clone().add(p1).multiplyScalar(0.5);
        const rope = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, p0.distanceTo(p1), 4), new T.MeshStandardMaterial({ color: '#f4ead2', roughness: 0.8 }));
        rope.position.copy(mid); rope.lookAt(p1); rope.rotateX(Math.PI / 2); parent.add(rope);
      }
      return pm;
    }
    // 항구 노점 — 스트라이프 천막 + 카운터 + 큰 간판 판
    function makeHarborStall(parent, x, y, z, rot, w, cols, signTex) {
      const g = new T.Group();
      const wood = new T.MeshStandardMaterial({ color: '#b98452', roughness: 0.85 });
      const woodD = new T.MeshStandardMaterial({ color: '#8a5f38', roughness: 0.88 });
      const d = w * 0.46, ch = w * 0.98;
      const top = new T.Mesh(new T.BoxGeometry(w, 0.12, d), wood); top.position.y = 1.02; g.add(top);
      const front = new T.Mesh(new T.BoxGeometry(w, 0.86, 0.08), new T.MeshStandardMaterial({ color: cols[0], roughness: 0.8 })); front.position.set(0, 0.55, d / 2 - 0.03); g.add(front);
      const stripe = new T.Mesh(new T.BoxGeometry(w, 0.16, 0.09), new T.MeshStandardMaterial({ color: cols[1], roughness: 0.8 })); stripe.position.set(0, 0.72, d / 2 - 0.02); g.add(stripe);
      for (const sx of [-w / 2 + 0.08, w / 2 - 0.08]) for (const sz of [-d / 2 + 0.08, d / 2 - 0.08]) { const leg = new T.Mesh(new T.BoxGeometry(0.1, 1.0, 0.1), woodD); leg.position.set(sx, 0.5, sz); g.add(leg); }
      for (const sx of [-w / 2 + 0.05, w / 2 - 0.05]) for (const sz of [-d / 2 + 0.05, d / 2 - 0.05]) { const post = new T.Mesh(new T.CylinderGeometry(0.045, 0.05, ch, 6), woodD); post.position.set(sx, ch / 2, sz); g.add(post); }
      const canopy = new T.Mesh(makeStripedCanopy(w * 0.86, ch * 0.26, 8, cols, true), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: T.DoubleSide, emissive: new T.Color('#4a3210'), emissiveIntensity: 0.22 }));
      canopy.rotation.x = -0.20; canopy.position.set(0, ch + 0.06, 0.10); canopy.scale.z = 0.72; g.add(canopy);
      const boardBack = new T.Mesh(new T.BoxGeometry(w * 1.0, w * 0.19, 0.06), woodD); boardBack.position.set(0, ch - 0.20, d / 2 - 0.12); g.add(boardBack);
      const board = new T.Mesh(new T.PlaneGeometry(w * 0.96, w * 0.96 * 0.18), new T.MeshBasicMaterial({ map: signTex, side: T.DoubleSide })); board.position.set(0, ch - 0.20, d / 2 - 0.08); g.add(board);
      g.position.set(x, y - 0.05, z); g.rotation.y = rot || 0; parent.add(g);
      return g;
    }
    // 스틸드럼(스틸팬) — 카리브 축제의 드럼통 타악기 (금속 사발 + 원색 울림통 + 옥자리 받침 + 채)
    function makeSteelDrum(scale, tint, bodyCol) {
      const g = new T.Group();
      const steel = new T.MeshStandardMaterial({ color: tint || '#d8dde4', roughness: 0.32, metalness: 0.75, emissive: new T.Color('#3a4a58'), emissiveIntensity: 0.22 });
      const bowl = new T.Mesh(new T.CylinderGeometry(0.46, 0.34, 0.20, 18), steel); bowl.position.y = 0.82; g.add(bowl);
      const dish = new T.Mesh(new T.SphereGeometry(0.40, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshStandardMaterial({ color: '#f2f5f8', roughness: 0.22, metalness: 0.85 })); dish.scale.y = -0.28; dish.position.y = 0.90; g.add(dish);
      const rim = new T.Mesh(new T.TorusGeometry(0.46, 0.045, 8, 20), steel); rim.rotation.x = Math.PI / 2; rim.position.y = 0.92; g.add(rim);
      const body = new T.Mesh(new T.CylinderGeometry(0.34, 0.30, 0.42, 14), new T.MeshStandardMaterial({ color: bodyCol || '#ff5a46', roughness: 0.6, emissive: new T.Color('#3a2a10'), emissiveIntensity: 0.14 })); body.position.y = 0.52; g.add(body);
      for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; const leg = new T.Mesh(new T.CylinderGeometry(0.035, 0.045, 0.62, 6), new T.MeshStandardMaterial({ color: '#3a3f46', roughness: 0.5, metalness: 0.5 })); leg.position.set(Math.cos(a) * 0.30, 0.31, Math.sin(a) * 0.30); leg.rotation.z = Math.cos(a) * 0.16; leg.rotation.x = -Math.sin(a) * 0.16; g.add(leg); }
      const stick = new T.Mesh(new T.CylinderGeometry(0.028, 0.028, 0.52, 5), new T.MeshStandardMaterial({ color: '#f4ead2', roughness: 0.7 })); stick.position.set(0.30, 1.02, 0.10); stick.rotation.z = -0.85; g.add(stick);
      g.scale.setScalar(scale || 1);
      return g;
    }
    // 쿠나족 몰라(Mola) 직물 패턴 텍스처 — 원색 띠 + 삼각형 + 겹사각형 (산블라스 전통 수공예)
    let _molaTexA = null, _molaTexB = null;
    function molaTexture(kind) {
      const cached = kind === 'B' ? _molaTexB : _molaTexA; if (cached) return cached;
      const S = 256; const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
      const palA = ['#ff7a2e', '#e23c3c', '#ffd23e', '#1fa8a0', '#ff4f9a', '#2f4fc0', '#ffffff', '#0e1a3c'];
      const palB = ['#1fa8a0', '#ffd23e', '#ff4f9a', '#ff7a2e', '#2f4fc0', '#e23c3c', '#ffffff', '#0e2a1a'];
      const pal = kind === 'B' ? palB : palA;
      g.fillStyle = pal[7]; g.fillRect(0, 0, S, S);
      const bands = 6, bh = S / bands;
      for (let b = 0; b < bands; b++) {
        const y0 = b * bh; const cA = pal[(b * 2) % 7], cB = pal[(b * 2 + 3) % 7], cC = pal[(b * 2 + 5) % 7];
        g.fillStyle = cA; g.fillRect(0, y0, S, bh);
        const n = 8, tw = S / n;
        if (b % 2 === 0) {
          g.fillStyle = cB; for (let i = 0; i < n; i++) { const x = i * tw; g.beginPath(); g.moveTo(x, y0 + bh - 4); g.lineTo(x + tw * 0.5, y0 + 5); g.lineTo(x + tw, y0 + bh - 4); g.closePath(); g.fill(); }
          g.strokeStyle = cC; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= n; i++) { const x = i * tw; const yy = i % 2 ? y0 + bh * 0.3 : y0 + bh * 0.7; if (i === 0) g.moveTo(x, yy); else g.lineTo(x, yy); } g.stroke();
        } else {
          g.fillStyle = cB; for (let i = 0; i < n / 2; i++) { const x = i * tw * 2 + tw * 0.5; g.save(); g.translate(x, y0 + bh / 2); g.rotate(Math.PI / 4); g.fillRect(-tw * 0.42, -bh * 0.28, tw * 0.84, bh * 0.56); g.restore(); }
          g.fillStyle = cC; for (let i = 0; i < n / 2; i++) { const x = i * tw * 2 + tw * 0.5; g.save(); g.translate(x, y0 + bh / 2); g.rotate(Math.PI / 4); g.fillRect(-tw * 0.20, -bh * 0.13, tw * 0.40, bh * 0.26); g.restore(); }
        }
      }
      const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true;
      if (kind === 'B') _molaTexB = t; else _molaTexA = t; return t;
    }
    // 산블라스 몰라 천막 — 원색 기둥 + 몰라 직물 차양 + 늘어뜨린 몰라 천 조각 + 공예품 테이블
    function makeMolaTent(parent, x, y, z, rot, w, cols, kind) {
      const g = new T.Group();
      const wood = new T.MeshStandardMaterial({ color: '#9a6b42', roughness: 0.9 });
      const d = w * 0.72, ch = w * 0.78;
      for (const sx of [-w / 2, w / 2]) for (const sz of [-d / 2, d / 2]) { const post = new T.Mesh(new T.CylinderGeometry(0.07, 0.09, ch, 6), wood); post.position.set(sx, ch / 2, sz); g.add(post); }
      const canopy = new T.Mesh(makeStripedCanopy(w * 0.66, ch * 0.34, 10, cols, true), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.68, side: T.DoubleSide, emissive: new T.Color('#4a3010'), emissiveIntensity: 0.24 }));
      canopy.position.y = ch + ch * 0.10; canopy.scale.z = d / (w * 0.9); g.add(canopy);
      const mtex = molaTexture(kind || 'A');
      // v20270102-3: 몰라 직물 판 — 기본재질에서 검게 나오는 환경이 있어, 같은 텍스처를 확산+자체발광으로 함께 쓰는 표준재질로 바꿔 어떤 조명에서도 원색이 살아나게 한다
      const molaMat = new T.MeshStandardMaterial({ map: mtex, emissiveMap: mtex, emissive: new T.Color(0xffffff), emissiveIntensity: 0.55, roughness: 0.92, metalness: 0, side: T.DoubleSide });
      const val = new T.Mesh(new T.BoxGeometry(w * 1.02, ch * 0.20, 0.08), molaMat); val.position.set(0, ch - ch * 0.07, d / 2 + 0.02); g.add(val);
      for (const sx of [-w / 2, w / 2]) { const side = new T.Mesh(new T.PlaneGeometry(d * 0.9, ch * 0.34), molaMat); side.rotation.y = Math.PI / 2; side.position.set(sx, ch - ch * 0.30, 0); g.add(side); }
      const table = new T.Mesh(new T.BoxGeometry(w * 0.62, 0.10, d * 0.46), new T.MeshStandardMaterial({ color: '#c99560', roughness: 0.85 })); table.position.y = 0.92; g.add(table);
      for (const sx of [-w * 0.26, w * 0.26]) { const leg = new T.Mesh(new T.BoxGeometry(0.10, 0.9, d * 0.36), wood); leg.position.set(sx, 0.45, 0); g.add(leg); }
      for (let i = 0; i < 4; i++) { const roll = new T.Mesh(new T.CylinderGeometry(0.13, 0.13, 0.62, 10), new T.MeshStandardMaterial({ color: ['#ff4f9a', '#ffd23e', '#1fa8a0', '#ff7a2e'][i], roughness: 0.6 })); roll.rotation.z = Math.PI / 2; roll.position.set(-w * 0.20 + i * w * 0.13, 1.05, 0.1); g.add(roll); }
      g.position.set(x, y - 0.04, z); g.rotation.y = rot || 0; parent.add(g);
      return g;
    }
    // 파나마 운하 관문 원경 — 갑문 두 줄 · 아치 대교 · 컨테이너 화물선 실루엣
    function makeCanalVista(parent, x, z, sc) {
      const g = new T.Group(); g.position.set(x, -0.5, z); g.scale.setScalar(sc || 1); parent.add(g);
      const conc = new T.MeshStandardMaterial({ color: '#9fb2be', roughness: 0.9, emissive: new T.Color('#3f5a6a'), emissiveIntensity: 0.22 });
      const concD = new T.MeshStandardMaterial({ color: '#7f939f', roughness: 0.9, emissive: new T.Color('#2f4a5a'), emissiveIntensity: 0.22 });
      const hull = new T.MeshStandardMaterial({ color: '#5f6b78', roughness: 0.8, emissive: new T.Color('#22303c'), emissiveIntensity: 0.25 });
      const mole = new T.Mesh(new T.BoxGeometry(150, 3.2, 10), conc); mole.position.set(-10, 1.6, 0); g.add(mole);
      for (const sx of [-48, -12, 24, 56]) {
        const gate = new T.Mesh(new T.BoxGeometry(12, 20, 9), concD); gate.position.set(sx, 10, 2); g.add(gate);
        const cap = new T.Mesh(new T.BoxGeometry(14, 1.8, 11), conc); cap.position.set(sx, 20.6, 2); g.add(cap);
      }
      for (const sx of [-30, 6, 40]) { const slot = new T.Mesh(new T.BoxGeometry(22, 0.6, 7), new T.MeshBasicMaterial({ color: '#1fc0d8' })); slot.position.set(sx, 3.0, 2); g.add(slot); }
      // (v20270102-3) 아치 대교 — 아치 끝은 교각 받침에 붙고, 세로 기둥(스팬드럴)이 아치 상면에서 상판 밑면까지 정확히 이어져 공중에 뜬 케이블이 없다
      const archBaseY = 3.4;
      const arch = new T.Mesh(new T.TorusGeometry(34, 2.0, 8, 28, Math.PI), conc); arch.scale.set(1, 0.42, 1); arch.position.set(4, archBaseY, -6); g.add(arch);
      const deckY = 18.2, deckH = 1.6;
      const deck = new T.Mesh(new T.BoxGeometry(76, deckH, 6), concD); deck.position.set(4, deckY, -6); g.add(deck);
      for (const ax of [4 - 34, 4 + 34]) { const ab = new T.Mesh(new T.BoxGeometry(5.4, 3.4, 8.4), concD); ab.position.set(ax, 2.3, -6); g.add(ab); }
      for (let i = 0; i < 7; i++) {
        const a = (i + 0.5) / 7 * Math.PI;
        const cxp = 4 + Math.cos(a) * 34;
        const archY = archBaseY + Math.sin(a) * 34 * 0.42;
        const topY = deckY - deckH / 2 + 0.05;
        const h = Math.max(0.45, topY - archY);
        const col = new T.Mesh(new T.CylinderGeometry(0.80, 0.95, h, 8), conc);
        col.position.set(cxp, archY + h / 2, -6); g.add(col);
      }
      const ship = new T.Group(); ship.position.set(-22, 3.2, 0); g.add(ship);
      const shull = new T.Mesh(new T.BoxGeometry(46, 4.4, 10), hull); shull.position.y = 2.2; ship.add(shull);
      const bow = new T.Mesh(new T.ConeGeometry(5.2, 9, 4), hull); bow.rotation.z = -Math.PI / 2; bow.rotation.x = Math.PI / 4; bow.scale.z = 0.76; bow.position.set(27, 2.2, 0); ship.add(bow);
      const cc = ['#ff7a2e', '#e23c3c', '#ffd23e', '#1fa8a0', '#2f4fc0', '#ff4f9a'];
      for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) { const box = new T.Mesh(new T.BoxGeometry(5.4, 2.6, 7.4), new T.MeshStandardMaterial({ color: cc[(i + r * 2) % cc.length], roughness: 0.8, emissive: new T.Color(cc[(i + r * 2) % cc.length]), emissiveIntensity: 0.16 })); box.position.set(-17 + i * 5.8, 5.6 + r * 2.7, 0); ship.add(box); }
      const bridge = new T.Mesh(new T.BoxGeometry(5, 9, 8), conc); bridge.position.set(-20, 8.6, 0); ship.add(bridge);
      return g;
    }
    // 세인트루시아 카니발 배너 텍스처 — 무지개 물결 + ST. LUCIA CARNIVAL
    let _luciaBackTex = null;
    function luciaBackdropTexture() {
      if (_luciaBackTex) return _luciaBackTex;
      const W = 1024, H = 400; const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
      const grd = x.createLinearGradient(0, 0, W, H); grd.addColorStop(0, '#0f3f9a'); grd.addColorStop(0.5, '#1fc0d8'); grd.addColorStop(1, '#ff6a4a'); x.fillStyle = grd; x.fillRect(0, 0, W, H);
      x.fillStyle = 'rgba(255,210,62,0.92)';
      for (let i = 0; i < 16; i++) { x.beginPath(); x.moveTo(W / 2, H * 0.50); x.lineTo(W / 2 + Math.cos(i * Math.PI / 8) * W * 0.6, H * 0.50 + Math.sin(i * Math.PI / 8) * W * 0.6); x.lineTo(W / 2 + Math.cos((i + 0.42) * Math.PI / 8) * W * 0.6, H * 0.50 + Math.sin((i + 0.42) * Math.PI / 8) * W * 0.6); x.closePath(); x.fill(); }
      x.fillStyle = '#0f2a7a'; x.beginPath(); x.arc(W / 2, H * 0.5, H * 0.25, 0, Math.PI * 2); x.fill();
      x.strokeStyle = '#ffd23e'; x.lineWidth = 12; x.stroke();
      x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = '900 ' + Math.round(H * 0.15) + 'px "Jua","Pretendard","Noto Sans KR",sans-serif';
      x.fillText('ST. LUCIA', W / 2, H * 0.40, H * 0.66);
      x.fillStyle = '#ffd23e';
      x.fillText('CARNIVAL', W / 2, H * 0.60, H * 0.72);
      x.fillStyle = 'rgba(15,42,122,0.92)'; x.fillRect(0, H * 0.78, W, H * 0.22);
      x.fillStyle = '#ffffff'; x.font = '800 ' + Math.round(H * 0.075) + 'px "Jua","Pretendard","Noto Sans KR",sans-serif';
      x.fillText('STEEL PAN · SOCA · KWEYOL FESTIVAL', W / 2, H * 0.895, W * 0.92);
      const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; t.needsUpdate = true; _luciaBackTex = t; return t;
    }

    /* ---------- CARIBBEAN (8구간 · 카리브해) — Grenada (pastel hillside town · spice market · marine pennants) · St Lucia (Gros & Petit Piton · ST. LUCIA CARNIVAL plaza & steel drums) · Panama (San Blas Kuna mola tents · Panama Canal locks & bridge silhouette), in their own far sea ---------- */
    const cbGroup = new T.Group();
    cbGroup.visible = false;
    scene.add(cbGroup);
    {
      // ---- GRENADA — pastel coral/mint/yellow/turquoise hillside houses, striped SPICE MARKET stalls with nutmeg/cinnamon/clove sacks, marine pennant garlands ----
      const P = CB_PORTS[0]; const cx = P.x, cz = P.z, R = P.R, H = P.H;
      const g = new T.Group(); cbGroup.add(g);
      const land = makeLand(R, H, '#4f9a5c', '#3f8a5a', 5.4); land.position.set(cx, -1.8, cz); g.add(land);
      const beach = new T.Mesh(new T.CylinderGeometry(R * 1.22, R * 1.29, 1.8, 48, 1, true), new T.MeshStandardMaterial({ color: '#fbe7ac', roughness: 1, side: T.DoubleSide })); beach.position.set(cx, -0.8, cz); g.add(beach);
      const gh = landHeightFn(cx, cz, R, H); islandH.push(gh);
      const hill1 = makeShield(58, 38, '#4f9a5c', '#2f6a44', 2.2, 1); hill1.position.set(cx - 14, -1.8, cz - 62); g.add(hill1);
      const hill2 = makeShield(40, 30, '#5aa866', '#35704a', 4.6, 1); hill2.position.set(cx + 42, -1.8, cz - 58); g.add(hill2);
      buildVillage(g, 191, cx - 10, cz - 34, 38, 46, 24, gh, 'cbpastel');
      buildVillage(g, 192, cx + 26, cz - 42, 16, 26, 16, gh, 'cbpastel');
      // 향신료 시장 — 스트라이프 천막 4동
      const spiceSigns = [
        ['SPICE MARKET', '세인트조지스 향신료 시장', ['#ff8a2e', '#ffd23e', '#c04a2a'], '#c04a2a'],
        ['NUTMEG', '육두구', ['#8a5a2a', '#ffd23e', '#6b4226'], '#6b4226'],
        ['CINNAMON', '시나몬', ['#c47a3a', '#fff0c4', '#8a4a20'], '#8a4a20'],
        ['CLOVES', '정향', ['#4a2a1a', '#ffd66a', '#2f1a10'], '#3a2214'],
      ];
      const stallXs = [-36, -14, 8, 30];
      for (let i = 0; i < 4; i++) {
        const sx = cx + stallXs[i], sz = cz - 34;
        makeHarborStall(g, sx, gh(sx, sz), sz, 0, 8.4, spiceSigns[i][2], makeSignTexture(spiceSigns[i][0], { bg: spiceSigns[i][3], fg: '#fff4cc', border: '#ffd23e', sub: spiceSigns[i][1], w: 1024, h: 192, size: 84, subSize: 40 }));
      }
      // 향신료 자루·바구니 디스플레이
      const spiceCols = ['#8a5a2a', '#c47a3a', '#3a2418', '#f2b21e', '#ff8a2e', '#b05a2a'];
      const spiceSacks = [[-28, -28, 0], [-25.6, -27.6, 1], [-23.2, -28.2, 2], [-6, -28.6, 3], [-3.4, -28.0, 4], [-0.8, -28.4, 5], [15, -28.4, 1], [17.6, -28.8, 0], [20.2, -28.2, 3], [37, -28.2, 4], [39.6, -28.6, 2]];
      for (const sm of spiceSacks) {
        const sx = cx + sm[0], sz = cz + sm[1], sy = gh(sx, sz), ci = sm[2];
        const sack = new T.Mesh(new T.CylinderGeometry(1.15, 0.9, 1.5, 12), new T.MeshStandardMaterial({ color: '#c9a36a', roughness: 0.95 })); sack.position.set(sx, sy + 0.75, sz); g.add(sack);
        const mound = new T.Mesh(new T.SphereGeometry(1.02, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshStandardMaterial({ color: spiceCols[ci], roughness: 0.8, emissive: new T.Color(spiceCols[ci]), emissiveIntensity: 0.14 })); mound.scale.y = 0.5; mound.position.set(sx, sy + 1.45, sz); g.add(mound);
        const basket = new T.Mesh(new T.TorusGeometry(1.05, 0.12, 6, 14), new T.MeshStandardMaterial({ color: '#a97d52', roughness: 0.9 })); basket.rotation.x = Math.PI / 2; basket.position.set(sx, sy + 1.5, sz); g.add(basket);
      }
      // 마린 페넌트 가랜드 두 줄
      const pcols = ['#ff7a5a', '#7fe0c4', '#ffd23e', '#5fd8e0', '#ffffff', '#ff9a3c'];
      for (const px of [cx - 42, cx + 42]) { const pole = new T.Mesh(new T.CylinderGeometry(0.35, 0.45, 16, 6), new T.MeshStandardMaterial({ color: '#f4ead2', roughness: 0.7 })); pole.position.set(px, gh(px, cz - 42) + 7.4, cz - 42); g.add(pole); }
      const py1 = gh(cx, cz - 42) + 14.2;
      makeHarborPennants(g, [cx - 42, py1, cz - 42], [cx + 42, py1, cz - 42], 2.4, 24, 2.0, pcols);
      makeHarborPennants(g, [cx - 42, py1 - 1.6, cz - 30], [cx + 42, py1 - 1.6, cz - 30], 2.2, 24, 1.8, ['#5fd8e0', '#ffd23e', '#ff7a5a', '#ffffff', '#7fe0c4']);
      g.add(makeSurfArc(cx, cz, R * 1.58, 24 * DEG, 62 * DEG, 2.8, 0.36, 0.58));
      g.add(makeSurfArc(cx, cz, R * 1.74, 30 * DEG, 50 * DEG, 2.1, 0.34, 0.40));
      buildRocks(g, 195, [[cx + 44, cz - 68], [cx - 46, cz - 58], [cx + 16, cz - 76]], 40, 14, 2.4, 5.2, 0.3, ['#5a5a52', '#6a665c', '#4f524a']);
      buildTrees(g, 195, cx + 2, cz + 2, 36, R * 0.76, R * 0.76, gh, 21, true, false, false, false, false, false, true);

      // ---- ST LUCIA — twin volcanic Pitons over a crystal-aqua cove, ST. LUCIA CARNIVAL plaza with arch/stage, steel-drum stand, teal/coral houses, pennant ribbons & floating confetti ----
      const P2 = CB_PORTS[1]; const cx2 = P2.x, cz2 = P2.z, R2 = P2.R, H2 = P2.H;
      const g2 = new T.Group(); cbGroup.add(g2);
      const land2 = makeLand(R2, H2, '#4fa05e', '#347a52', 4.1); land2.position.set(cx2, -1.8, cz2); g2.add(land2);
      const beach2 = new T.Mesh(new T.CylinderGeometry(R2 * 1.22, R2 * 1.29, 1.8, 48, 1, true), new T.MeshStandardMaterial({ color: '#f9e8b4', roughness: 1, side: T.DoubleSide })); beach2.position.set(cx2, -0.8, cz2); g2.add(beach2);
      const lagoon2 = new T.Mesh(new T.RingGeometry(R2 * 1.32, R2 * 1.92, 64, 1), new T.MeshBasicMaterial({ color: 0x2cf0e4, transparent: true, opacity: 0.32, depthWrite: false, side: T.DoubleSide })); lagoon2.rotation.x = -Math.PI / 2; lagoon2.position.set(cx2, 0.30, cz2); g2.add(lagoon2);
      const gh2 = landHeightFn(cx2, cz2, R2, H2); islandH.push(gh2);
      // 쌍둥이 피통 산 — 그로 피통(높고 넓다) & 프티 피통(가파르고 날렵하다)
      const pitonA = makePiton(36, 112, 1.3, 0.08); pitonA.position.set(cx2 - 38, -1.8, cz2 - 30); g2.add(pitonA);
      const pitonB = makePiton(27, 92, 3.4, -0.07); pitonB.position.set(cx2 + 22, -1.8, cz2 - 24); g2.add(pitonB);
      const ridge = makeShield(46, 30, '#4f9a5c', '#357048', 5.1, 1); ridge.position.set(cx2 - 10, -1.8, cz2 - 60); g2.add(ridge);
      buildVillage(g2, 193, cx2 - 16, cz2 - 36, 32, 42, 24, gh2, 'cb');
      buildVillage(g2, 194, cx2 + 26, cz2 - 38, 16, 24, 16, gh2, 'cb');
      // ST. LUCIA CARNIVAL 무대·아치 광장
      const pz2 = cz2 - 44;
      const sgy = gh2(cx2, pz2);
      const stage = new T.Group(); stage.position.set(cx2 + 2, sgy - 0.05, pz2); g2.add(stage);
      const teal = new T.MeshStandardMaterial({ color: '#1fa8a0', roughness: 0.6, emissive: new T.Color('#0e5a56'), emissiveIntensity: 0.22 });
      const coral = new T.MeshStandardMaterial({ color: '#ff6a4a', roughness: 0.6, emissive: new T.Color('#7a2a18'), emissiveIntensity: 0.22 });
      const gold = new T.MeshStandardMaterial({ color: '#ffd23e', roughness: 0.4, metalness: 0.35, emissive: new T.Color('#c98a10'), emissiveIntensity: 0.45 });
      const deck = new T.Mesh(new T.BoxGeometry(30, 2.2, 11), teal); deck.position.set(0, 1.1, -3); stage.add(deck);
      const trim = new T.Mesh(new T.BoxGeometry(30.4, 0.4, 0.4), gold); trim.position.set(0, 2.2, 2.6); stage.add(trim);
      const back = new T.Mesh(new T.PlaneGeometry(24, 9.4), new T.MeshBasicMaterial({ map: luciaBackdropTexture() })); back.position.set(0, 7.6, -8.4); stage.add(back);
      const bframe = new T.Mesh(new T.BoxGeometry(24.8, 10.0, 0.4), gold); bframe.position.set(0, 7.6, -8.65); stage.add(bframe);
      // 스트라이프 무대 천막
      const canCols = ['#ff6a4a', '#ffd23e', '#1fc0d8', '#2fa84f', '#ff8a2e', '#ff4f9a', '#2f7ae0', '#ffd23e'];
      const cw = 32 / canCols.length;
      canCols.forEach((c, i) => {
        const m = new T.MeshStandardMaterial({ color: c, roughness: 0.62, side: T.DoubleSide, emissive: new T.Color(c), emissiveIntensity: 0.16 });
        const st = new T.Mesh(new T.BoxGeometry(cw + 0.02, 0.34, 12.0), m); st.position.set(-16 + cw * (i + 0.5), 12.9, -2.2); stage.add(st);
        const sc = new T.Mesh(new T.ConeGeometry(cw * 0.5, 1.3, 4, 1), m); sc.rotation.y = Math.PI / 4; sc.position.set(-16 + cw * (i + 0.5), 12.1, 3.8); sc.scale.z = 0.25; stage.add(sc);
      });
      for (const sx of [-15.4, 15.4]) for (const sz of [3.0, -8.2]) { const post = new T.Mesh(new T.CylinderGeometry(0.42, 0.5, 11.2, 8), gold); post.position.set(sx, 5.6, sz); stage.add(post); }
      // 카니발 아치 — 틸·코랄 블록 기둥 + 무지개 반원 아치 + 배너
      for (const sx of [-17.4, 17.4]) {
        for (let k = 0; k < 5; k++) { const bm = k % 2 ? coral : teal; const blk = new T.Mesh(new T.BoxGeometry(2.4, 2.6, 2.4), bm); blk.position.set(sx, 1.3 + k * 2.56, 5.0); stage.add(blk); }
        const orb = new T.Mesh(new T.SphereGeometry(1.5, 14, 10), gold); orb.position.set(sx, 15.4, 5.0); stage.add(orb);
      }
      const arch = new T.Mesh(new T.TorusGeometry(17.4, 1.3, 12, 44, Math.PI), gold); arch.position.set(0, 12.6, 5.0); stage.add(arch);
      for (let i = 1; i < 14; i++) {
        const a = (i / 14) * Math.PI; const cc = ['#ff4f9a', '#ffd23e', '#1fc0d8', '#2fa84f', '#ff8a2e', '#2f7ae0'][i % 6];
        const gem = new T.Mesh(new T.OctahedronGeometry(1.0, 0), new T.MeshStandardMaterial({ color: cc, roughness: 0.3, metalness: 0.25, emissive: new T.Color(cc), emissiveIntensity: 0.55 }));
        gem.position.set(Math.cos(a) * 17.4, 12.6 + Math.sin(a) * 17.4 + 1.4, 5.0); gem.rotation.y = i; stage.add(gem);
      }
      const bnTex = makeSignTexture('ST. LUCIA CARNIVAL', { bg: '#0f2a7a', fg: '#ffd23e', border: '#1fc0d8', sub: 'STEEL PAN · SOCA · 2027', subFg: '#ffffff', w: 1024, h: 200, size: 86, subSize: 42 });
      const banner = new T.Mesh(new T.PlaneGeometry(21, 4.3), new T.MeshBasicMaterial({ map: bnTex, side: T.DoubleSide })); banner.position.set(0, 19.0, 6.5); stage.add(banner);
      // 스틸드럼 밴드 — 무대 앞 다섯 대 (원색 울림통) + 양옆 스피커
      const drumCols = ['#ff5a46', '#ffd23e', '#1fc0d8', '#2fa84f', '#ff4f9a', '#2f7ae0'];
      for (let i = 0; i < 6; i++) { const d = makeSteelDrum(1.9, i % 2 ? '#e2e6ec' : '#d6c27a', drumCols[i]); d.position.set(-9 + i * 3.6, 2.25, 1.6 + (i % 2) * 1.3); d.rotation.y = i * 0.4; stage.add(d); }
      const spk = new T.MeshStandardMaterial({ color: '#20242c', roughness: 0.8 });
      for (const sx of [-12.5, 12.5]) { for (let k = 0; k < 2; k++) { const box = new T.Mesh(new T.BoxGeometry(3.2, 2.9, 2.4), spk); box.position.set(sx, 3.8 + k * 3.0, 2.4); stage.add(box); } }
      // 축제 페넌트 리본 가랜드 + 떠다니는 색종이(콘페티) 구름
      for (const px of [cx2 - 46, cx2 + 48]) { const pole = new T.Mesh(new T.CylinderGeometry(0.35, 0.45, 20, 6), new T.MeshStandardMaterial({ color: '#f4ead2', roughness: 0.7 })); pole.position.set(px, gh2(px, pz2 + 4) + 9.4, pz2 + 4); g2.add(pole); }
      const lpy = gh2(cx2, pz2 + 4) + 18.4;
      makeHarborPennants(g2, [cx2 - 46, lpy, pz2 + 4], [cx2 + 48, lpy, pz2 + 4], 2.6, 30, 2.1, ['#ff4f9a', '#ffd23e', '#1fc0d8', '#2fa84f', '#ff8a2e', '#ffffff']);
      makeHarborPennants(g2, [cx2 - 46, lpy - 1.8, pz2 + 12], [cx2 + 48, lpy - 1.8, pz2 + 12], 2.4, 30, 1.9, ['#1fc0d8', '#ffd23e', '#ff5a46', '#ffffff', '#9a5be0']);
      const confLo = [], confHi = [];
      for (let i = 0; i < 220; i++) { const px = cx2 + (Math.random() * 2 - 1) * 46, pz = pz2 + (Math.random() * 2 - 1) * 30, py = gh2(cx2, pz2) + 4 + Math.random() * 22; confLo.push(px, py, pz); confHi.push(Math.random(), Math.random(), Math.random()); }
      const cGeo = new T.BufferGeometry(); cGeo.setAttribute('position', new T.Float32BufferAttribute(confLo, 3)); cGeo.setAttribute('color', new T.Float32BufferAttribute(confHi, 3));
      const cMat = new T.PointsMaterial({ size: 1.5, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, sizeAttenuation: true, fog: true });
      // 점 색을 원색으로 — color 속성에 실제 RGB를 넣는다
      const ccRGB = [[1, 0.34, 0.29], [1, 0.82, 0.24], [0.12, 0.75, 0.85], [0.18, 0.66, 0.31], [1, 0.54, 0.18], [1, 0.3, 0.6], [1, 1, 1], [0.18, 0.48, 0.88]];
      for (let i = 0; i < 220; i++) { const rc = ccRGB[i % ccRGB.length]; confHi[i * 3] = rc[0]; confHi[i * 3 + 1] = rc[1]; confHi[i * 3 + 2] = rc[2]; }
      cGeo.attributes.color.needsUpdate = true;
      const confetti = new T.Points(cGeo, cMat); confetti.frustumCulled = false; g2.add(confetti);
      // 비치 파라솔 — 틸·코랄·옐로 줄무늬
      const bCols = [['#1fc0d8', '#ff6a4a'], ['#ffd23e', '#1fa8a0'], ['#ff6a4a', '#ffffff'], ['#2fa84f', '#ffd23e'], ['#ff4f9a', '#ffd23e']];
      for (let i = 0; i < 6; i++) {
        const a = (24 + i * 10) * DEG, rr = R2 * 1.12;
        const ux = cx2 + Math.cos(a) * rr, uz = cz2 + Math.sin(a) * rr;
        const um = makeFrevoUmbrella(2.7 + (i % 2) * 0.35, bCols[i % bCols.length], '#f4ead2'); um.position.set(ux, gh2(cx2, cz2) - 0.2 + 3.4, uz); um.rotation.z = 0.11 * ((i % 3) - 1); g2.add(um);
      }
      g2.add(makeSurfArc(cx2, cz2, R2 * 1.56, 26 * DEG, 62 * DEG, 2.9, 0.36, 0.60));
      g2.add(makeSurfArc(cx2, cz2, R2 * 1.72, 32 * DEG, 50 * DEG, 2.2, 0.34, 0.42));
      buildRocks(g2, 194, [[cx2 + 52, cz2 - 62], [cx2 - 58, cz2 - 52], [cx2 + 6, cz2 + 70]], 40, 14, 2.2, 4.6, 0.3, ['#4a4a48', '#5a5852', '#3f423e']);
      buildTrees(g2, 197, cx2 + 2, cz2 + 2, 40, R2 * 0.76, R2 * 0.76, gh2, 22, true, false, false, false, false, false, true);

      // ---- PANAMA (COLÓN · SAN BLAS) — vivid Kuna mola-pattern tents & flags, white San Blas beach, Panama Canal lock-gate & arch-bridge silhouette with a container ship ----
      const P3 = CB_PORTS[2]; const cx3 = P3.x, cz3 = P3.z, R3 = P3.R, H3 = P3.H;
      const g3 = new T.Group(); cbGroup.add(g3);
      const land3 = makeLand(R3, H3, '#4fa05c', '#3a8a58', 6.2); land3.position.set(cx3, -1.8, cz3); g3.add(land3);
      const beach3 = new T.Mesh(new T.CylinderGeometry(R3 * 1.24, R3 * 1.31, 1.8, 48, 1, true), new T.MeshStandardMaterial({ color: '#fdf6e0', roughness: 1, side: T.DoubleSide })); beach3.position.set(cx3, -0.8, cz3); g3.add(beach3);
      const lagoon3 = new T.Mesh(new T.RingGeometry(R3 * 1.34, R3 * 1.94, 64, 1), new T.MeshBasicMaterial({ color: 0x24e8e0, transparent: true, opacity: 0.34, depthWrite: false, side: T.DoubleSide })); lagoon3.rotation.x = -Math.PI / 2; lagoon3.position.set(cx3, 0.30, cz3); g3.add(lagoon3);
      const gh3 = landHeightFn(cx3, cz3, R3, H3); islandH.push(gh3);
      buildVillage(g3, 197, cx3 - 8, cz3 - 38, 30, 42, 24, gh3, 'cbpanama');
      // 쿠나 몰라 천막 5동 (해안선을 따라)
      const tentX = [-40, -22, -4, 14, 32];
      const tCols = [['#ff7a2e', '#ffd23e', '#e23c3c'], ['#1fa8a0', '#ff4f9a', '#ffd23e'], ['#ff4f9a', '#2f4fc0', '#ffd23e'], ['#2f4fc0', '#ff7a2e', '#1fa8a0'], ['#e23c3c', '#1fa8a0', '#ffd23e']];
      for (let i = 0; i < 5; i++) { const tx = cx3 + tentX[i], tz = cz3 - 36; makeMolaTent(g3, tx, gh3(tx, tz), tz, 0, 8.0, tCols[i], i % 2 ? 'B' : 'A'); }
      // 몰라 현수막 깃발 — 높은 기둥에 몰라 직물 판
      for (const fx of [-46, 46]) {
        const px = cx3 + fx, pz = cz3 - 40; const pole = new T.Mesh(new T.CylinderGeometry(0.32, 0.42, 17, 6), new T.MeshStandardMaterial({ color: '#f4ead2', roughness: 0.7 })); pole.position.set(px, gh3(px, pz) + 8.0, pz); g3.add(pole);
        const flTex = molaTexture(fx < 0 ? 'A' : 'B');
        const fl = new T.Mesh(new T.PlaneGeometry(6.2, 8.4), new T.MeshStandardMaterial({ map: flTex, emissiveMap: flTex, emissive: new T.Color(0xffffff), emissiveIntensity: 0.55, roughness: 0.92, metalness: 0, side: T.DoubleSide })); fl.position.set(px + (fx < 0 ? 3.4 : -3.4), gh3(px, pz) + 12.4, pz); g3.add(fl);
      }
      const kY = gh3(cx3, cz3 - 40) + 15.2;
      makeHarborPennants(g3, [cx3 - 46, kY, cz3 - 40], [cx3 + 46, kY, cz3 - 40], 2.2, 30, 2.0, ['#ff7a2e', '#e23c3c', '#ffd23e', '#1fa8a0', '#ff4f9a', '#2f4fc0', '#ffffff']);
      // 파나마 운하 관문·대교 원경 + 운하 안내 표지판
      makeCanalVista(g3, cx3 - 26, cz3 - 84, 1.0);
      const canalBack = new T.Mesh(new T.BoxGeometry(24, 3.3, 0.5), new T.MeshStandardMaterial({ color: '#7d5a36', roughness: 0.9 })); canalBack.position.set(cx3 + 34, gh3(cx3 + 34, cz3 - 46) + 8.6, cz3 - 46); g3.add(canalBack);
      const canalSign = new T.Mesh(new T.PlaneGeometry(23.4, 3.0), new T.MeshBasicMaterial({ map: makeSignTexture('CANAL DE PANAMÁ', { bg: '#0f3f6a', fg: '#fff6d8', border: '#1fc0d8', sub: '파나마 운하 관문 · 태평양으로 가는 길', w: 1024, h: 192, size: 80, subSize: 38 }), side: T.DoubleSide })); canalSign.position.set(cx3 + 34, gh3(cx3 + 34, cz3 - 46) + 8.6, cz3 - 45.6); g3.add(canalSign);
      for (const sx of [-10, 10]) { const post = new T.Mesh(new T.BoxGeometry(0.6, 8.6, 0.6), new T.MeshStandardMaterial({ color: '#7d5a36', roughness: 0.9 })); post.position.set(cx3 + 34 + sx, gh3(cx3 + 34 + sx, cz3 - 46) + 4.3, cz3 - 46); g3.add(post); }
      g3.add(makeSurfArc(cx3, cz3, R3 * 1.56, 28 * DEG, 62 * DEG, 2.8, 0.36, 0.56));
      g3.add(makeSurfArc(cx3, cz3, R3 * 1.72, 34 * DEG, 50 * DEG, 2.1, 0.34, 0.40));
      buildRocks(g3, 196, [[cx3 + 48, cz3 - 66], [cx3 - 52, cz3 - 58], [cx3 - 4, cz3 + 68]], 40, 14, 2.2, 4.4, 0.3, ['#d8cdb4', '#cfc0a0', '#bcae8c']);
      buildTrees(g3, 199, cx3 + 4, cz3 + 2, 34, R3 * 0.76, R3 * 0.76, gh3, 23, true, false, false, false, false, false, true);
    }

    /* ---------- EAST PACIFIC (9구간 · 동태평양) helpers (v20270102-4) ---------- */
    // 마르키즈의 뾰족한 에메랄드 화산 봉우리 (우아포우 바위 첨탑 모티브) — 가파른 현무암 주름 + 정글 초록 능선
    function makeMarqSpire(R, H, seed, lean) {
      const prof = [[1.0, 0], [0.9, 0.03], [0.84, 0.10], [0.78, 0.20], [0.70, 0.32], [0.62, 0.44], [0.55, 0.56], [0.47, 0.68], [0.40, 0.78], [0.32, 0.87], [0.22, 0.94], [0.12, 0.98], [0.03, 1.0]];
      const geo = new T.LatheGeometry(prof.map(([r, t]) => new T.Vector2(Math.max(0.02, R * r), H * t)), 32);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); const rr = Math.hypot(x, z);
        if (rr > 0.5) {
          const ang = Math.atan2(z, x), t = clamp(y / H, 0, 1);
          // 바위 주름(세로 골) — 봉우리로 갈수록 더 날카롭게
          const kk = 1 + Math.sin(ang * 5 + seed) * (0.07 + 0.05 * t) + Math.sin(ang * 11.3 + seed * 2.3) * 0.045 + Math.sin(ang * 17 + y * 0.12) * 0.025;
          pos.setX(i, x * kk + (lean || 0) * R * t * t); pos.setZ(i, z * kk);
        }
      }
      const colors = new Float32Array(pos.count * 3);
      const cBase = new T.Color('#2f6a48'), cMid = new T.Color('#3f9a56'), cEm = new T.Color('#58b860'), cRock = new T.Color('#4a5a52'), cRockD = new T.Color('#34403c'), tmp = new T.Color();
      for (let i = 0; i < pos.count; i++) {
        const y = Math.max(0, pos.getY(i)); const ang = Math.atan2(pos.getZ(i), pos.getX(i)); const t = clamp(y / H, 0, 1);
        const flute = 0.5 + 0.5 * Math.sin(ang * 5 + seed) * Math.sin(y * 0.07 + seed);
        tmp.copy(cBase).lerp(cMid, smooth(0.05, 0.4, t));
        tmp.lerp(cEm, smooth(0.30, 0.72, t) * (0.55 + flute * 0.35));
        tmp.lerp(cRock, smooth(0.60, 0.9, t) * (0.30 + flute * 0.40));
        tmp.lerp(cRockD, smooth(0.86, 1.0, t) * 0.45);
        colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
      }
      geo.setAttribute('color', new T.BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      return new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }));
    }
    // 발보아 태평양 쪽 갑문 원경 — 미터 게이트(V자 갑문) 2줄 · 관제 타워 · 화물선 · 아메리카 대교 아치 실루엣
    function makeBalboaLockVista(parent, x, z, sc) {
      const g = new T.Group(); g.position.set(x, -0.5, z); g.scale.setScalar(sc || 1); parent.add(g);
      const conc = new T.MeshStandardMaterial({ color: '#b8c4cc', roughness: 0.88, emissive: new T.Color('#4a6274'), emissiveIntensity: 0.24 });
      const concD = new T.MeshStandardMaterial({ color: '#8f9ea8', roughness: 0.9, emissive: new T.Color('#3a5060'), emissiveIntensity: 0.22 });
      const steel = new T.MeshStandardMaterial({ color: '#6a7884', roughness: 0.6, metalness: 0.4, emissive: new T.Color('#263440'), emissiveIntensity: 0.25 });
      const seaMat = new T.MeshBasicMaterial({ color: '#1bb8c8' });
      // 운하 수로와 양쪽 갑벽 (태평양 쪽 — 물이 낮은 쪽으로 내려오는 두 단 갑문)
      const water = new T.Mesh(new T.BoxGeometry(150, 0.6, 26), seaMat); water.position.set(0, 1.0, 2); g.add(water);
      for (const sz of [-11, 15]) { const wall = new T.Mesh(new T.BoxGeometry(150, 3.6, 4.2), conc); wall.position.set(0, 2.4, sz); g.add(wall); }
      // V자 미터 게이트 세 쌍 (위쪽 수로 → 아래쪽 태평양 방향)
      for (const gx of [-46, -12, 22, 54]) {
        for (const sgn of [-1, 1]) {
          const leaf = new T.Mesh(new T.BoxGeometry(1.6, 8.0, 11.2), steel); leaf.position.set(gx + sgn * 4.2, 4.4, 4.0 + sgn * 4.6); leaf.rotation.y = sgn * 0.62; g.add(leaf);
          const arm = new T.Mesh(new T.BoxGeometry(0.9, 0.9, 9.0), concD); arm.position.set(gx + sgn * 6.4, 9.2, 2.0); arm.rotation.y = sgn * 0.3; g.add(arm);
        }
      }
      // 관제 타워 — 흰 콘크리트 기둥 + 유리 관제실 + 안테나
      const tower = new T.Group(); tower.position.set(-28, 3.6, 17.5); g.add(tower);
      const tshaft = new T.Mesh(new T.BoxGeometry(5.2, 22, 5.2), conc); tshaft.position.y = 11; tower.add(tshaft);
      const troom = new T.Mesh(new T.BoxGeometry(8.4, 5.4, 8.0), new T.MeshStandardMaterial({ color: '#2f6a94', roughness: 0.25, metalness: 0.3, emissive: new T.Color('#7fd8f0'), emissiveIntensity: 0.5 })); troom.position.y = 24.4; tower.add(troom);
      const troof = new T.Mesh(new T.BoxGeometry(9.6, 0.9, 9.2), concD); troof.position.y = 27.5; tower.add(troof);
      const tpole = new T.Mesh(new T.CylinderGeometry(0.25, 0.3, 7.5, 6), conc); tpole.position.y = 31.4; tower.add(tpole);
      // 화물선 — 갑문 사이에 들어와 있는 알록달록 컨테이너선
      const ship = new T.Group(); ship.position.set(-4, 1.4, 2); g.add(ship);
      const hull = new T.MeshStandardMaterial({ color: '#7a2a2a', roughness: 0.8, emissive: new T.Color('#2a0e0e'), emissiveIntensity: 0.25 });
      const shull = new T.Mesh(new T.BoxGeometry(50, 4.6, 11), hull); shull.position.y = 2.4; ship.add(shull);
      const bow = new T.Mesh(new T.ConeGeometry(5.6, 10, 4), hull); bow.rotation.z = -Math.PI / 2; bow.rotation.x = Math.PI / 4; bow.scale.z = 0.78; bow.position.set(29.5, 2.4, 0); ship.add(bow);
      const cc = ['#ff7a2e', '#e23c3c', '#ffd23e', '#1fa8a0', '#2f4fc0', '#ff4f9a', '#ffffff', '#3fd070'];
      for (let r = 0; r < 4; r++) for (let i = 0; i < 8; i++) {
        const c = cc[(i * 3 + r * 5) % cc.length];
        const box = new T.Mesh(new T.BoxGeometry(5.2, 2.5, 7.6), new T.MeshStandardMaterial({ color: c, roughness: 0.8, emissive: new T.Color(c), emissiveIntensity: 0.16 }));
        box.position.set(-20 + i * 5.6, 6.2 + r * 2.6, 0); ship.add(box);
      }
      const bridge = new T.Mesh(new T.BoxGeometry(5.4, 10, 8.4), conc); bridge.position.set(-23, 10.2, 0); ship.add(bridge);
      const funnel = new T.Mesh(new T.CylinderGeometry(1.5, 1.8, 4.4, 10), new T.MeshStandardMaterial({ color: '#ffd23e', roughness: 0.6, emissive: new T.Color('#8a6a10'), emissiveIntensity: 0.2 })); funnel.position.set(-24, 17.4, 0); ship.add(funnel);
      // 아메리카 대교(Puente de las Américas) — 먼 아치 다리 실루엣
      const far = new T.MeshStandardMaterial({ color: '#5f7a8a', roughness: 0.9, emissive: new T.Color('#3a5a6a'), emissiveIntensity: 0.3 });
      const bg = new T.Group(); bg.position.set(10, 2, -46); bg.scale.setScalar(1.05); g.add(bg);
      const arch = new T.Mesh(new T.TorusGeometry(36, 1.7, 8, 30, Math.PI), far); arch.scale.set(1, 0.62, 1); arch.position.y = 6; bg.add(arch);
      const deck = new T.Mesh(new T.BoxGeometry(112, 1.5, 5), far); deck.position.y = 28.8; bg.add(deck);
      for (let i = 0; i < 15; i++) { const a = (i + 0.5) / 15 * Math.PI; const hg = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 12.5, 5), far); hg.position.set(Math.cos(a) * 36, 6 + Math.sin(a) * 36 * 0.62 + 9.2, 0); bg.add(hg); }
      for (const px of [-36, 36]) { const pier = new T.Mesh(new T.BoxGeometry(4.4, 40, 5.4), far); pier.position.set(px, 20, 0); bg.add(pier); }
      return g;
    }
    // 파나마 전통 폴레라 자수 햇빛 가림막 — 두 기둥 + 물결 스캘럽 자수 차양 + 프린지(주름 장식)
    function makePolleraShade(parent, x, y, z, rot, w, cols) {
      const g = new T.Group(); const h = 3.5, d = w * 0.62;
      const wood = new T.MeshStandardMaterial({ color: '#f4ead2', roughness: 0.6 });
      for (const sx of [-w / 2, w / 2]) for (const sz of [-d / 2, d / 2]) { const post = new T.Mesh(new T.CylinderGeometry(0.07, 0.09, h, 6), wood); post.position.set(sx, h / 2, sz); g.add(post); }
      // 물결 스캘럽 차양 3겹 (폴레라 치마 주름처럼)
      for (let k = 0; k < 3; k++) {
        const col = cols[k % cols.length];
        const mat = new T.MeshStandardMaterial({ color: col, roughness: 0.7, side: T.DoubleSide, emissive: new T.Color(col), emissiveIntensity: 0.18 });
        const R = w * 0.5 - k * 0.12;
        const scallop = new T.Mesh(new T.CylinderGeometry(R, R * 0.86, 0.10, 18, 1, true, 0, Math.PI * 2), mat);
        scallop.scale.z = d / w; scallop.position.y = h + 0.4 - k * 0.34; g.add(scallop);
        // 아래로 늘어진 프린지 띠
        const fr = new T.Mesh(new T.CylinderGeometry(R * 0.88, R * 0.95, 0.30, 18, 1, true), new T.MeshStandardMaterial({ color: k % 2 ? '#ffffff' : '#ffd23e', roughness: 0.7, side: T.DoubleSide, emissive: new T.Color('#ffffff'), emissiveIntensity: 0.12 }));
        fr.scale.z = d / w; fr.position.y = h + 0.4 - k * 0.34 - 0.24; g.add(fr);
      }
      const topCap = new T.Mesh(new T.SphereGeometry(w * 0.16, 10, 6), new T.MeshStandardMaterial({ color: '#ffd23e', roughness: 0.5 })); topCap.position.y = h + 0.5; g.add(topCap);
      g.position.set(x, y - 0.04, z); g.rotation.y = rot || 0; parent.add(g);
      return g;
    }
    // 폴레라 축제 무용수 — 부풀린 흰 자수 블라우스 + 원색 주름치마(폴레라) + 머리 위 꽃
    function makePolleraDancer(scale, skirtCol, blouseCol) {
      const g = new T.Group();
      const skin = new T.MeshStandardMaterial({ color: '#d9a074', roughness: 0.75 });
      const skirt = new T.MeshStandardMaterial({ color: skirtCol, roughness: 0.7, emissive: new T.Color(skirtCol), emissiveIntensity: 0.16, side: T.DoubleSide });
      const white = new T.MeshStandardMaterial({ color: blouseCol || '#fbf6ea', roughness: 0.75, emissive: new T.Color('#8a8470'), emissiveIntensity: 0.14 });
      // 주름치마 — 두 겹 스캘럽 원뿔
      const s1 = new T.Mesh(new T.CylinderGeometry(0.34, 1.05, 1.10, 18, 1, true), skirt); s1.position.y = 0.62; g.add(s1);
      const s2 = new T.Mesh(new T.CylinderGeometry(0.42, 1.16, 0.42, 18, 1, true), new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7, emissive: new T.Color('#ffffff'), emissiveIntensity: 0.16, side: T.DoubleSide })); s2.position.y = 0.26; g.add(s2);
      const waist = new T.Mesh(new T.TorusGeometry(0.36, 0.07, 6, 16), new T.MeshStandardMaterial({ color: '#ffd23e', roughness: 0.5 })); waist.rotation.x = Math.PI / 2; waist.position.y = 1.16; g.add(waist);
      // 블라우스(부풀린 소매)
      const torso = new T.Mesh(new T.CylinderGeometry(0.24, 0.34, 0.62, 12), white); torso.position.y = 1.48; g.add(torso);
      for (const sx of [-0.42, 0.42]) { const puff = new T.Mesh(new T.SphereGeometry(0.20, 10, 8), white); puff.position.set(sx, 1.70, 0.05); g.add(puff); const arm = new T.Mesh(new T.CylinderGeometry(0.09, 0.08, 0.52, 8), skin); arm.position.set(sx * 1.32, 1.44, 0.12); arm.rotation.z = sx > 0 ? -0.9 : 0.9; g.add(arm); }
      const head = new T.Mesh(new T.SphereGeometry(0.22, 12, 10), skin); head.position.y = 1.98; g.add(head);
      const hair = new T.Mesh(new T.SphereGeometry(0.235, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), new T.MeshStandardMaterial({ color: '#2a1c16', roughness: 0.8 })); hair.position.y = 2.0; g.add(hair);
      // 머리 장식 — 템블라케(흰 구슬 줄) + 꽃
      for (let i = 0; i < 6; i++) { const bd = new T.Mesh(new T.SphereGeometry(0.05, 6, 5), new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 })); bd.position.set(Math.cos(i * 1.05) * 0.2, 2.14 + Math.sin(i * 1.05) * 0.05, 0.08); g.add(bd); }
      const fl = new T.Mesh(new T.SphereGeometry(0.10, 8, 6), new T.MeshStandardMaterial({ color: '#ff5a8a', roughness: 0.5, emissive: new T.Color('#7a1a3a'), emissiveIntensity: 0.3 })); fl.position.set(-0.16, 2.15, 0.06); g.add(fl);
      g.scale.setScalar(scale || 1.6);
      return g;
    }
    // 탬보리토 드럼 — 파나마 축제의 손북 (원통 + 흰 가죽 + 색띠)
    function makeTamboritoDrum(scale, bodyCol) {
      const g = new T.Group();
      const body = new T.Mesh(new T.CylinderGeometry(0.30, 0.36, 0.86, 14), new T.MeshStandardMaterial({ color: bodyCol || '#c0482a', roughness: 0.65, emissive: new T.Color('#3a1a10'), emissiveIntensity: 0.14 })); body.position.y = 0.43; g.add(body);
      const skin = new T.Mesh(new T.CylinderGeometry(0.32, 0.32, 0.08, 14), new T.MeshStandardMaterial({ color: '#f6eeda', roughness: 0.55 })); skin.position.y = 0.89; g.add(skin);
      const band = new T.Mesh(new T.TorusGeometry(0.34, 0.04, 6, 16), new T.MeshStandardMaterial({ color: '#ffd23e', roughness: 0.45, metalness: 0.3 })); band.rotation.x = Math.PI / 2; band.position.y = 0.66; g.add(band);
      g.scale.setScalar(scale || 1.5);
      return g;
    }
    // 갈라파고스 적도 기념비 — 하얀 오벨리스크 + 적도 지구의(0° 띠) + 황금 0° 선
    function makeEquatorMonument(parent, x, y, z, sc) {
      const g = new T.Group(); g.position.set(x, y, z); g.scale.setScalar(sc || 1); parent.add(g);
      const white = new T.MeshStandardMaterial({ color: '#f7f4ec', roughness: 0.8, emissive: new T.Color('#8a948c'), emissiveIntensity: 0.14 });
      const stone = new T.MeshStandardMaterial({ color: '#d8d2c2', roughness: 0.92 });
      const gold = new T.MeshStandardMaterial({ color: '#ffd23e', roughness: 0.32, metalness: 0.55, emissive: new T.Color('#c98a10'), emissiveIntensity: 0.5 });
      const blue = new T.MeshStandardMaterial({ color: '#1f5fc0', roughness: 0.5, emissive: new T.Color('#0f3a8a'), emissiveIntensity: 0.3 });
      const base = new T.Mesh(new T.CylinderGeometry(4.2, 4.8, 2.0, 8), stone); base.position.y = 1.0; g.add(base);
      const base2 = new T.Mesh(new T.CylinderGeometry(3.2, 3.6, 1.4, 8), white); base2.position.y = 2.6; g.add(base2);
      const shaft = new T.Mesh(new T.CylinderGeometry(1.05, 1.75, 16.5, 8), white); shaft.position.y = 11.4; g.add(shaft);
      // 적도 지구의 — 띠가 적도(0°)를 나타낸다
      const ring = new T.Mesh(new T.TorusGeometry(2.35, 0.22, 8, 28), gold); ring.position.y = 22.2; g.add(ring);
      const globe = new T.Mesh(new T.SphereGeometry(1.9, 18, 14), new T.MeshStandardMaterial({ color: '#6fc8e8', roughness: 0.4, metalness: 0.15, emissive: new T.Color('#2f7aa8'), emissiveIntensity: 0.3 })); globe.position.y = 22.2; g.add(globe);
      for (let i = 0; i < 3; i++) { const lon = new T.Mesh(new T.TorusGeometry(1.93, 0.05, 5, 22), blue); lon.position.y = 22.2; lon.rotation.y = i * Math.PI / 3; lon.rotation.x = Math.PI / 2; g.add(lon); }
      const cap = new T.Mesh(new T.ConeGeometry(0.8, 2.6, 8), white); cap.position.y = 26.0; g.add(cap);
      const star = new T.Mesh(new T.OctahedronGeometry(0.42, 0), gold); star.position.y = 27.6; g.add(star);
      // 0° 금색 띠 (탑 몸통 가로질러)
      const band = new T.Mesh(new T.CylinderGeometry(1.25, 1.38, 0.55, 8), gold); band.position.y = 15.2; g.add(band);
      // "0°" 안내 원판
      const discTex = makeSignTexture('0°  LATITUD CERO', { bg: '#0f3f7a', fg: '#ffd23e', border: '#ffd23e', sub: '🌍 적도 · ECUADOR · 0°00′00″', subFg: '#fff8e0', w: 1024, h: 256, size: 84, subSize: 40 });
      const disc = new T.Mesh(new T.CircleGeometry(1.55, 24), new T.MeshBasicMaterial({ map: discTex, side: T.DoubleSide })); disc.position.set(0, 20.4, 1.42); g.add(disc);
      return g;
    }
    // 갈라파고스 다윈 연구소 풍 목조 데크 — 판자 플랫폼 + 난간 + 망원경 + 생태 안내판 3개
    function makeDarwinDeck(parent, x, y, z, rot) {
      const g = new T.Group(); g.position.set(x, y - 0.05, z); g.rotation.y = rot || 0; parent.add(g);
      const wood = new T.MeshStandardMaterial({ color: '#a97d52', roughness: 0.88 });
      const woodD = new T.MeshStandardMaterial({ color: '#7d5a36', roughness: 0.9 });
      for (let i = 0; i < 8; i++) { const pl = new T.Mesh(new T.BoxGeometry(11.5, 0.16, 1.22), i % 2 ? wood : woodD); pl.position.set(0, 0.9, -4.2 + i * 1.2); g.add(pl); }
      for (const sx of [-5.4, 5.4]) for (const sz of [-4.0, -1.4, 1.2, 3.9]) { const post = new T.Mesh(new T.BoxGeometry(0.24, 1.9, 0.24), woodD); post.position.set(sx, 0.75, sz); g.add(post); }
      for (const sz of [-4.1, 4.0]) { const rail = new T.Mesh(new T.BoxGeometry(11.0, 0.12, 0.12), wood); rail.position.set(0, 1.72, sz); g.add(rail); const rl = new T.Mesh(new T.BoxGeometry(11.0, 0.10, 0.10), wood); rl.position.set(0, 1.30, sz); g.add(rl); }
      // 망원경 (다윈의 관찰) — 삼각대 + 청록 관
      const scope = new T.Group(); scope.position.set(3.9, 0.98, 2.4); g.add(scope);
      for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3; const leg = new T.Mesh(new T.CylinderGeometry(0.035, 0.045, 1.35, 6), woodD); leg.position.set(Math.cos(a) * 0.22, 0.62, Math.sin(a) * 0.22); leg.rotation.z = Math.cos(a) * 0.32; leg.rotation.x = -Math.sin(a) * 0.32; scope.add(leg); }
      const tube = new T.Mesh(new T.CylinderGeometry(0.10, 0.13, 1.5, 10), new T.MeshStandardMaterial({ color: '#1fa8a0', roughness: 0.4, metalness: 0.5, emissive: new T.Color('#0c5a56'), emissiveIntensity: 0.25 })); tube.rotation.z = Math.PI / 2 - 0.5; tube.position.set(0.3, 1.4, 0); scope.add(tube);
      // 생태 안내판 3개 — 갈라파고스 고유 생물
      const boards = [
        ['TORTUGA GIGANTE', '🐢 갈라파고스 땅거북 — 100년 넘게 사는 거인', '#3f6a3a', 0],
        ['IGUANA MARINA', '🦎 바다이구아나 — 바다를 헤엄치는 유일한 도마뱀', '#2f3f3a', 1],
        ['LEÓN MARINO', '🦭 갈라파고스 바다사자 — 해변의 느긋한 주인', '#1f4f6a', 2],
      ];
      for (const [en, ko, bg, i] of boards) {
        const bx = -3.9 + i * 2.2, bz = -3.6;
        const post = new T.Mesh(new T.BoxGeometry(0.10, 1.5, 0.10), woodD); post.position.set(bx, 1.6, bz); g.add(post);
        const tex = makeSignTexture(en, { bg, fg: '#fff6d8', border: '#ffd23e', sub: ko, w: 1024, h: 256, size: 76, subSize: 38 });
        const bk = new T.Mesh(new T.BoxGeometry(1.95, 0.62, 0.06), woodD); bk.position.set(bx, 2.5, bz); g.add(bk);
        const bd = new T.Mesh(new T.PlaneGeometry(1.9, 0.56), new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide })); bd.position.set(bx, 2.5, bz + 0.05); g.add(bd);
      }
      return g;
    }
    // 마르키즈 티키 조각상 — 돌 받침 위 큼직한 눈·눈썹·코·이빨 입을 새긴 목조/석조 티키
    function makeTiki(parent, x, y, z, rot, s, col) {
      const g = new T.Group(); const c = col || '#7a5a3a';
      const wood = new T.MeshStandardMaterial({ color: c, roughness: 0.86, emissive: new T.Color('#2a1c0e'), emissiveIntensity: 0.14 });
      const woodD = new T.MeshStandardMaterial({ color: '#4f3822', roughness: 0.88 });
      const stone = new T.MeshStandardMaterial({ color: '#7f7a70', roughness: 0.95 });
      const white = new T.MeshStandardMaterial({ color: '#f4ecd8', roughness: 0.6 });
      const base = new T.Mesh(new T.BoxGeometry(2.2, 0.5, 1.9), stone); base.position.y = 0.25; g.add(base);
      const body = new T.Mesh(new T.CylinderGeometry(0.78, 0.92, 1.5, 10), wood); body.position.y = 1.24; g.add(body);
      const head = new T.Mesh(new T.BoxGeometry(1.55, 1.9, 1.25), wood); head.position.y = 2.9; g.add(head);
      const brow = new T.Mesh(new T.BoxGeometry(1.72, 0.30, 0.34), woodD); brow.position.set(0, 3.48, 0.62); g.add(brow);
      for (const sx of [-0.42, 0.42]) { const eye = new T.Mesh(new T.SphereGeometry(0.24, 10, 8), white); eye.scale.z = 0.5; eye.position.set(sx, 3.14, 0.62); g.add(eye); const pup = new T.Mesh(new T.SphereGeometry(0.11, 8, 6), woodD); pup.scale.z = 0.5; pup.position.set(sx, 3.14, 0.72); g.add(pup); }
      const nose = new T.Mesh(new T.BoxGeometry(0.36, 0.86, 0.42), woodD); nose.position.set(0, 2.74, 0.72); g.add(nose);
      const mouth = new T.Mesh(new T.BoxGeometry(1.14, 0.44, 0.30), woodD); mouth.position.set(0, 2.16, 0.62); g.add(mouth);
      for (let i = 0; i < 5; i++) { const tooth = new T.Mesh(new T.BoxGeometry(0.16, 0.22, 0.10), white); tooth.position.set(-0.4 + i * 0.2, 2.16, 0.79); g.add(tooth); }
      const crest = new T.Mesh(new T.ConeGeometry(0.42, 0.66, 4), woodD); crest.rotation.y = Math.PI / 4; crest.position.y = 4.15; g.add(crest);
      for (const sx of [-1.05, 1.05]) { const ear = new T.Mesh(new T.BoxGeometry(0.34, 0.8, 0.26), wood); ear.position.set(sx, 3.0, 0); g.add(ear); }
      for (const sx of [-0.5, 0.5]) { const arm = new T.Mesh(new T.BoxGeometry(0.34, 1.1, 0.4), wood); arm.position.set(sx, 1.45, 0.62); arm.rotation.x = -0.35; g.add(arm); }
      g.position.set(x, y, z); g.rotation.y = rot || 0; g.scale.setScalar(s || 1); parent.add(g);
      return g;
    }
    // 마르키즈 불춤 횃불 — 기둥 + 불 사발 + 주황 불꽃(발광) + 글로우
    function makeFireTorch(parent, x, y, z, h, ph) {
      const g = new T.Group();
      const wood = new T.MeshStandardMaterial({ color: '#5a3f26', roughness: 0.9 });
      const pole = new T.Mesh(new T.CylinderGeometry(0.09, 0.13, h, 7), wood); pole.position.y = h / 2; g.add(pole);
      const bowl = new T.Mesh(new T.CylinderGeometry(0.42, 0.26, 0.34, 10), new T.MeshStandardMaterial({ color: '#3a2a1c', roughness: 0.8 })); bowl.position.y = h + 0.1; g.add(bowl);
      const fl1 = new T.Mesh(new T.ConeGeometry(0.26, 0.86, 8), new T.MeshBasicMaterial({ color: '#ff9a2e', transparent: true, opacity: 0.92 })); fl1.position.y = h + 0.68; g.add(fl1);
      const fl2 = new T.Mesh(new T.ConeGeometry(0.15, 0.56, 8), new T.MeshBasicMaterial({ color: '#ffe066', transparent: true, opacity: 0.95 })); fl2.position.y = h + 0.64; g.add(fl2);
      const gm = new T.SpriteMaterial({ map: glowTex, color: 0xff8a2e, transparent: true, opacity: 0.62, depthWrite: false, blending: T.AdditiveBlending, fog: false });
      const gl = new T.Sprite(gm); gl.position.y = h + 0.7; gl.scale.set(3.0, 3.0, 1); g.add(gl);
      (g.userData = { fl1, fl2, gm, ph: ph || 0 });
      (parent.userData.torches = parent.userData.torches || []).push(g);
      g.position.set(x, y - 0.04, z); parent.add(g);
      return g;
    }
    // 마르키즈 코코넛·빵나무 쉼터 — 네 기둥 + 얇은 초가 지붕 + 코코넛·빵나무 열매 더미 + 통나무 벤치
    function makeBreadfruitShelter(parent, x, y, z, rot, s) {
      const g = new T.Group(); const wood = new T.MeshStandardMaterial({ color: '#8a6238', roughness: 0.9 });
      for (const sx of [-2.3, 2.3]) for (const sz of [-1.7, 1.7]) { const post = new T.Mesh(new T.CylinderGeometry(0.13, 0.17, 3.2, 7), wood); post.position.set(sx, 1.6, sz); g.add(post); }
      const thatch = new T.MeshStandardMaterial({ color: '#c9a25a', roughness: 0.97 });
      const thatchD = new T.MeshStandardMaterial({ color: '#a07c3f', roughness: 0.97 });
      const roof = new T.Mesh(new T.ConeGeometry(4.2, 2.9, 8), thatch); roof.position.y = 4.55; g.add(roof);
      const roof2 = new T.Mesh(new T.ConeGeometry(2.4, 1.5, 8), thatchD); roof2.position.y = 6.2; g.add(roof2);
      const ridge = new T.Mesh(new T.ConeGeometry(0.5, 0.9, 6), wood); ridge.position.y = 7.1; g.add(ridge);
      // 빵나무·코코넛 더미 (초록 빵나무 열매 + 갈색 코코넛)
      const fruitG = new T.MeshStandardMaterial({ color: '#6aa84a', roughness: 0.7 });
      const fruitB = new T.MeshStandardMaterial({ color: '#7a5230', roughness: 0.85 });
      for (let i = 0; i < 6; i++) { const f = new T.Mesh(new T.SphereGeometry(0.26, 10, 8), i % 2 ? fruitG : fruitB); f.scale.y = 0.86; f.position.set(-1.6 + (i % 3) * 0.5, 0.36 + Math.floor(i / 3) * 0.34, 0.6 + (i % 2) * 0.4); g.add(f); }
      const tray = new T.Mesh(new T.BoxGeometry(2.2, 0.12, 1.3), wood); tray.position.set(-1.1, 0.28, 1.0); g.add(tray);
      const bench = new T.Mesh(new T.CylinderGeometry(0.24, 0.24, 3.6, 8), wood); bench.rotation.z = Math.PI / 2; bench.position.set(1.4, 0.42, 1.6); g.add(bench);
      g.position.set(x, y - 0.05, z); g.rotation.y = rot || 0; g.scale.setScalar(s || 1); parent.add(g);
      return g;
    }

    /* ---------- EAST PACIFIC (9구간 · 동태평양) — Balboa / Panama Canal Pacific locks (festival de polleras & diabladas, mercadillo, pollera sunshades) · Galápagos (equator 0° monument, Darwin research deck, basalt coast, volcanoes) · Marquesas / Nuku Hiva (emerald volcanic spires, tiki row, flower-lei & fire-dance festival, breadfruit shelter) ---------- */
    const epacGroup = new T.Group();
    epacGroup.visible = false;
    epacGroup.userData.torches = [];
    scene.add(epacGroup);
    {
      // ---- BALBOA (PANAMÁ · PACIFIC CANAL ENTRANCE) — Miraflores-style Pacific lock gates, canal control tower, container ship, Puente de las Américas silhouette, FESTIVAL DE POLLERAS plaza, tropical market & pollera sunshades ----
      const P = EPAC_PORTS[0]; const cx = P.x, cz = P.z, R = P.R, H = P.H;
      const g = new T.Group(); epacGroup.add(g);
      const land = makeLand(R, H, '#3f8f5a', '#2f7a54', 5.2); land.position.set(cx, -1.8, cz); g.add(land);
      const beach = new T.Mesh(new T.CylinderGeometry(R * 1.22, R * 1.29, 1.8, 48, 1, true), new T.MeshStandardMaterial({ color: '#f6dfa6', roughness: 1, side: T.DoubleSide })); beach.position.set(cx, -0.8, cz); g.add(beach);
      const lagoon = new T.Mesh(new T.RingGeometry(R * 1.32, R * 1.92, 64, 1), new T.MeshBasicMaterial({ color: 0x1ad8bc, transparent: true, opacity: 0.32, depthWrite: false, side: T.DoubleSide })); lagoon.rotation.x = -Math.PI / 2; lagoon.position.set(cx, 0.30, cz); g.add(lagoon);
      const gh = landHeightFn(cx, cz, R, H); islandH.push(gh);
      const hill1 = makeShield(58, 34, '#4f9a5c', '#35704a', 2.4, 1); hill1.position.set(cx - 30, -1.8, cz - 70); g.add(hill1);
      const hill2 = makeShield(44, 28, '#58a468', '#3a7650', 4.8, 1); hill2.position.set(cx + 44, -1.8, cz - 66); g.add(hill2);
      buildVillage(g, 201, cx - 12, cz - 38, 34, 44, 22, gh, 'epacbalboa');
      buildVillage(g, 202, cx + 30, cz - 44, 14, 24, 15, gh, 'epacbalboa');
      // 태평양 쪽 갑문 원경 (미터 게이트 · 관제 타워 · 화물선 · 아메리카 대교)
      makeBalboaLockVista(g, cx + 2, cz - 74, 0.92);
      // 열대 시장 — 노점 3동 + 과일 상자
      const mSigns = [
        ['MERCADO DEL PACÍFICO', '🍍 발보아 열대 시장', ['#ff7a2e', '#ffd23e', '#2f8a4a'], '#c04a2a'],
        ['PIÑA · MANGO · PAPAYA', '🥭 파인애플 · 망고 · 파파야', ['#ffd23e', '#2fa8a0', '#ff8a2e'], '#1f7a6a'],
        ['CEVICHE · EMPANADAS', '🐟 세비체 · 엠파나다', ['#e23c3c', '#fff0c4', '#2f4fc0'], '#8a2a2a'],
      ];
      const mXs = [-34, 0, 34];
      for (let i = 0; i < 3; i++) {
        const sx = cx + mXs[i], sz = cz - 34;
        makeHarborStall(g, sx, gh(sx, sz), sz, 0, 8.6, mSigns[i][2], makeSignTexture(mSigns[i][0], { bg: mSigns[i][3], fg: '#fff6d8', border: '#ffd23e', sub: mSigns[i][1], w: 1024, h: 192, size: 78, subSize: 40 }));
      }
      // 폴레라 자수 햇빛 가림막 4동 (시장 앞 광장)
      const shCols = [['#e23c3c', '#fff4e0', '#2f4fc0'], ['#ffd23e', '#e23c3c', '#ffffff'], ['#2fa8a0', '#ffd23e', '#e23c3c'], ['#ff9a3c', '#2f4fc0', '#ffffff']];
      const shadePts = [[-27, -24], [-9, -24], [9, -24], [27, -24]];
      for (let i = 0; i < 4; i++) { const sx = cx + shadePts[i][0], sz = cz + shadePts[i][1]; makePolleraShade(g, sx, gh(sx, sz), sz, 0, 7.4, shCols[i]); }
      // FESTIVAL DE POLLERAS Y DIABLADAS — 축제 무대·아치
      const fz = cz - 52; const fy = gh(cx, fz);
      const stage = new T.Group(); stage.position.set(cx - 2, fy - 0.05, fz); g.add(stage);
      const red = new T.MeshStandardMaterial({ color: '#e23c3c', roughness: 0.6, emissive: new T.Color('#6a1414'), emissiveIntensity: 0.22 });
      const blue = new T.MeshStandardMaterial({ color: '#2f4fc0', roughness: 0.6, emissive: new T.Color('#12246a'), emissiveIntensity: 0.22 });
      const gold = new T.MeshStandardMaterial({ color: '#ffd23e', roughness: 0.4, metalness: 0.35, emissive: new T.Color('#c98a10'), emissiveIntensity: 0.45 });
      const deck = new T.Mesh(new T.BoxGeometry(30, 2.0, 10), blue); deck.position.set(0, 1.0, -3); stage.add(deck);
      const trim = new T.Mesh(new T.BoxGeometry(30.4, 0.4, 0.4), gold); trim.position.set(0, 2.0, 2.1); stage.add(trim);
      // 무대 배경막 — 파나마 국기 색(빨강·파랑·흰색) 사선 폴레라 주름 + 태양
      {
        const W = 1024, H = 420; const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
        x.fillStyle = '#f7f2e6'; x.fillRect(0, 0, W, H);
        for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? '#e23c3c' : '#2f4fc0'; x.beginPath(); x.moveTo(i * W / 12, 0); x.lineTo(i * W / 12 + W / 24, 0); x.lineTo(i * W / 24 + W / 48 + i * W / 12 - 80, H); x.lineTo(i * W / 12 - 80, H); x.closePath(); x.fill(); }
        x.fillStyle = 'rgba(255,246,225,0.9)'; for (let i = 0; i < 12; i++) { x.beginPath(); x.arc(i * W / 12 + W / 24, H * 0.6, 46, 0, Math.PI * 2); x.fill(); }
        x.fillStyle = '#ffd23e'; x.beginPath(); x.arc(W / 2, H * 0.36, 104, 0, Math.PI * 2); x.fill();
        x.strokeStyle = '#e23c3c'; x.lineWidth = 14; x.stroke();
        x.fillStyle = '#12246a'; x.font = '900 ' + Math.round(H * 0.13) + 'px "Jua","Pretendard","Noto Sans KR",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillStyle = '#ffffff'; x.strokeStyle = '#0f2a6a'; x.lineWidth = 12; x.strokeText('POLLERAS · PANAMÁ', W / 2, H * 0.36, W * 0.8); x.fillText('POLLERAS · PANAMÁ', W / 2, H * 0.36, W * 0.8);
        x.fillStyle = '#0f2a6a'; x.fillRect(0, H * 0.80, W, H * 0.20);
        x.fillStyle = '#ffd23e'; x.font = '800 ' + Math.round(H * 0.07) + 'px "Jua","Pretendard","Noto Sans KR",sans-serif';
        x.fillText('FESTIVAL DE POLLERAS Y DIABLADAS · 2027', W / 2, H * 0.90, W * 0.92);
        const bt = new T.CanvasTexture(c); bt.encoding = T.sRGBEncoding; bt.anisotropy = 4; bt.needsUpdate = true;
        const back = new T.Mesh(new T.PlaneGeometry(24, 9.6), new T.MeshStandardMaterial({ map: bt, emissiveMap: bt, emissive: new T.Color(0xffffff), emissiveIntensity: 0.5, roughness: 0.9, side: T.DoubleSide })); back.position.set(0, 7.4, -8.2); stage.add(back);
        const bframe = new T.Mesh(new T.BoxGeometry(24.8, 10.2, 0.4), gold); bframe.position.set(0, 7.4, -8.45); stage.add(bframe);
      }
      // 무대 스트라이프 천막 (빨강·흰색·파랑)
      const canCols = ['#e23c3c', '#ffffff', '#2f4fc0', '#ffd23e', '#e23c3c', '#ffffff', '#2f4fc0', '#ff9a3c'];
      const cw = 32 / canCols.length;
      canCols.forEach((c, i) => {
        const m = new T.MeshStandardMaterial({ color: c, roughness: 0.62, side: T.DoubleSide, emissive: new T.Color(c), emissiveIntensity: 0.16 });
        const st = new T.Mesh(new T.BoxGeometry(cw + 0.02, 0.34, 12.0), m); st.position.set(-16 + cw * (i + 0.5), 12.7, -2.2); stage.add(st);
        const sc = new T.Mesh(new T.ConeGeometry(cw * 0.5, 1.3, 4, 1), m); sc.rotation.y = Math.PI / 4; sc.position.set(-16 + cw * (i + 0.5), 11.9, 3.8); sc.scale.z = 0.25; stage.add(sc);
      });
      for (const sx of [-15.4, 15.4]) for (const sz of [3.0, -8.2]) { const post = new T.Mesh(new T.CylinderGeometry(0.42, 0.5, 11.0, 8), gold); post.position.set(sx, 5.5, sz); stage.add(post); }
      // 축제 아치 — 빨강·파랑 블록 기둥 + 금빛 반원 아치 + 배너
      for (const sx of [-17.4, 17.4]) {
        for (let k = 0; k < 5; k++) { const bm = k % 2 ? red : blue; const blk = new T.Mesh(new T.BoxGeometry(2.4, 2.6, 2.4), bm); blk.position.set(sx, 1.3 + k * 2.56, 5.0); stage.add(blk); }
        const orb = new T.Mesh(new T.SphereGeometry(1.5, 14, 10), gold); orb.position.set(sx, 15.4, 5.0); stage.add(orb);
      }
      const arch = new T.Mesh(new T.TorusGeometry(17.4, 1.3, 12, 44, Math.PI), gold); arch.position.set(0, 12.4, 5.0); stage.add(arch);
      const bnTex = makeSignTexture('FESTIVAL DE POLLERAS', { bg: '#0f2a6a', fg: '#ffd23e', border: '#e23c3c', sub: 'POLLERAS · DIABLADAS · PANAMÁ 2027', subFg: '#ffffff', w: 1024, h: 200, size: 80, subSize: 40 });
      const banner = new T.Mesh(new T.PlaneGeometry(21, 4.3), new T.MeshBasicMaterial({ map: bnTex, side: T.DoubleSide })); banner.position.set(0, 18.8, 6.5); stage.add(banner);
      // 폴레라 무용수 6명 (무대 위에서 빙글빙글 — 정지 자세지만 치마가 펄럭이는 배치) + 탬보리토 드럼 4대
      const skirtCols = ['#e23c3c', '#2f4fc0', '#ffd23e', '#2fa8a0', '#ff5a8a', '#ff9a3c'];
      for (let i = 0; i < 6; i++) { const d = makePolleraDancer(1.5, skirtCols[i], '#fbf6ea'); d.position.set(-8.5 + i * 3.4, 2.0, 0.6 + (i % 2) * 1.4); d.rotation.y = 0.3 - i * 0.12; d.rotation.z = Math.sin(i * 1.7) * 0.10; stage.add(d); }
      for (let i = 0; i < 4; i++) { const dr = makeTamboritoDrum(1.5, ['#c0482a', '#8a4a20', '#2f4fc0', '#c0482a'][i]); dr.position.set(-11.5 + i * 2.2, 2.0, 3.0); dr.rotation.y = i * 0.5; stage.add(dr); }
      // 축제 페넌트 가랜드 (파나마 국기 색)
      for (const px of [cx - 46, cx + 44]) { const pole = new T.Mesh(new T.CylinderGeometry(0.35, 0.45, 20, 6), new T.MeshStandardMaterial({ color: '#f4ead2', roughness: 0.7 })); pole.position.set(px, gh(px, fz + 4) + 9.4, fz + 4); g.add(pole); }
      const lpy = gh(cx, fz + 4) + 18.4;
      makeHarborPennants(g, [cx - 46, lpy, fz + 4], [cx + 44, lpy, fz + 4], 2.6, 30, 2.1, ['#e23c3c', '#2f4fc0', '#ffffff', '#ffd23e', '#ff9a3c', '#2fa8a0']);
      makeHarborPennants(g, [cx - 46, lpy - 1.8, fz + 12], [cx + 44, lpy - 1.8, fz + 12], 2.4, 30, 1.9, ['#2f4fc0', '#ffffff', '#e23c3c', '#ffd23e', '#ffb0c8']);
      // 비치 파라솔 (열대 태평양)
      const bCols = [['#1ad8bc', '#ffd23e'], ['#ff9a3c', '#2f4fc0'], ['#e23c3c', '#ffffff'], ['#2fa84f', '#ffd23e']];
      for (let i = 0; i < 4; i++) { const a = (28 + i * 12) * DEG, rr = R * 1.12; const ux = cx + Math.cos(a) * rr, uz = cz + Math.sin(a) * rr; const um = makeFrevoUmbrella(2.6 + (i % 2) * 0.3, bCols[i], '#f4ead2'); um.position.set(ux, gh(cx, cz) - 0.2 + 3.3, uz); um.rotation.z = 0.1 * ((i % 3) - 1); g.add(um); }
      g.add(makeSurfArc(cx, cz, R * 1.56, 26 * DEG, 62 * DEG, 2.8, 0.36, 0.58));
      g.add(makeSurfArc(cx, cz, R * 1.72, 32 * DEG, 50 * DEG, 2.1, 0.34, 0.40));
      buildRocks(g, 205, [[cx + 50, cz - 64], [cx - 56, cz - 54], [cx + 6, cz + 70]], 40, 14, 2.3, 4.8, 0.3, ['#5a5a52', '#6a665c', '#4f524a']);
      buildTrees(g, 205, cx + 4, cz + 2, 34, R * 0.76, R * 0.76, gh, 24, true, false, false, false, false, false, false, true);

      // ---- GALÁPAGOS (PUERTO AYORA · SANTA CRUZ) — basalt lava coast, equator 0° monument & golden 0° line, Darwin research deck with ecology boards, sea-lion rocks, towering basalt volcanoes ----
      const P2 = EPAC_PORTS[1]; const cx2 = P2.x, cz2 = P2.z, R2 = P2.R, H2 = P2.H;
      const g2 = new T.Group(); epacGroup.add(g2);
      const land2 = makeLand(R2, H2, '#4a6e54', '#333c38', 4.6); land2.position.set(cx2, -1.8, cz2); g2.add(land2);
      const beach2 = new T.Mesh(new T.CylinderGeometry(R2 * 1.22, R2 * 1.29, 1.8, 48, 1, true), new T.MeshStandardMaterial({ color: '#4a4642', roughness: 1, side: T.DoubleSide })); beach2.position.set(cx2, -0.8, cz2); g2.add(beach2);
      const lagoon2 = new T.Mesh(new T.RingGeometry(R2 * 1.32, R2 * 1.94, 64, 1), new T.MeshBasicMaterial({ color: 0x14c8b4, transparent: true, opacity: 0.30, depthWrite: false, side: T.DoubleSide })); lagoon2.rotation.x = -Math.PI / 2; lagoon2.position.set(cx2, 0.30, cz2); g2.add(lagoon2);
      const gh2 = landHeightFn(cx2, cz2, R2, H2); islandH.push(gh2);
      // 화산 실루엣 (시에라 네그라 · 볼칸 울프) — 현무암 검은 능선 + 초록 운무림 정상
      const volcA = makeShield(64, 44, '#3f5a4c', '#2c3432', 2.2, 1); volcA.position.set(cx2 + 16, -1.8, cz2 - 72); g2.add(volcA);
      const volcB = makeShield(48, 34, '#456052', '#30393a', 4.6, 1); volcB.position.set(cx2 - 44, -1.8, cz2 - 58); g2.add(volcB);
      const crater = new T.Mesh(new T.CylinderGeometry(7, 9, 2.2, 14), new T.MeshStandardMaterial({ color: '#33393a', roughness: 0.95 })); crater.position.set(cx2 + 16, 39.0, cz2 - 72); g2.add(crater);
      // 다윈 연구소(푸에르토 아요라) 흰 벽 + 파란 지붕 마을
      buildVillage(g2, 203, cx2 - 12, cz2 - 38, 26, 40, 20, gh2, 'epacgal');
      buildVillage(g2, 204, cx2 + 30, cz2 - 44, 12, 22, 14, gh2, 'epacgal');
      // 적도 0° 기념비 + 0° 황금선 + 안내 표지
      const eqz = cz2 - 46; const eqy = gh2(cx2, eqz);
      makeEquatorMonument(g2, cx2, eqy - 0.1, eqz, 1.0);
      const line = new T.Mesh(new T.BoxGeometry(46, 0.10, 1.1), new T.MeshStandardMaterial({ color: '#ffd23e', roughness: 0.4, metalness: 0.3, emissive: new T.Color('#c98a10'), emissiveIntensity: 0.55 }));
      line.position.set(cx2, gh2(cx2, eqz + 6) + 0.12, eqz + 6); g2.add(line);
      const lineTex = makeSignTexture('LATITUD 0°00′00″', { bg: '#123c6a', fg: '#ffd23e', border: '#ffd23e', sub: '🌍 적도 위를 걷는 곳 — 갈라파고스', w: 1024, h: 192, size: 82, subSize: 38 });
      for (const sx of [-24, 24]) { const bd = new T.Mesh(new T.PlaneGeometry(9.0, 1.7), new T.MeshBasicMaterial({ map: lineTex, side: T.DoubleSide })); bd.position.set(cx2 + sx, gh2(cx2 + sx, eqz + 6) + 1.2, eqz + 6.2); g2.add(bd); }
      // 다윈 연구소 목조 데크 (망원경 + 생태 안내판 3개)
      makeDarwinDeck(g2, cx2 + 22, gh2(cx2 + 22, cz2 - 30), cz2 - 30, -0.35);
      // 현무암 해안 바위 (검은 용암) + 바다사자 쉼터 바위
      buildRocks(g2, 206, [[cx2 + 48, cz2 - 58], [cx2 - 52, cz2 - 44], [cx2 - 30, cz2 + 62], [cx2 + 30, cz2 + 66], [cx2 - 58, cz2 + 10]], 44, 15, 2.4, 5.4, 0.3, ['#2c2e30', '#3a3c3e', '#242628']);
      g2.add(makeSurfArc(cx2, cz2, R2 * 1.56, 26 * DEG, 62 * DEG, 2.8, 0.36, 0.58));
      g2.add(makeSurfArc(cx2, cz2, R2 * 1.72, 32 * DEG, 50 * DEG, 2.1, 0.34, 0.40));
      // 갈라파고스는 식생이 드문 화산섬 — 팜 위주로 성기게
      buildTrees(g2, 208, cx2 + 2, cz2 + 2, 20, R2 * 0.78, R2 * 0.78, gh2, 25, true, false, false, false, false, false, false, true);

      // ---- MARQUESAS (NUKU HIVA) — sharp emerald volcanic spires, tiki row, FESTIVAL DES MARQUISES with flower-lei garlands & fire dancers, breadfruit/coconut shelter ----
      const P3 = EPAC_PORTS[2]; const cx3 = P3.x, cz3 = P3.z, R3 = P3.R, H3 = P3.H;
      const g3 = new T.Group(); epacGroup.add(g3);
      const land3 = makeLand(R3, H3, '#4f9a5e', '#347a52', 6.0); land3.position.set(cx3, -1.8, cz3); g3.add(land3);
      const beach3 = new T.Mesh(new T.CylinderGeometry(R3 * 1.22, R3 * 1.29, 1.8, 48, 1, true), new T.MeshStandardMaterial({ color: '#f8e6b8', roughness: 1, side: T.DoubleSide })); beach3.position.set(cx3, -0.8, cz3); g3.add(beach3);
      const lagoon3 = new T.Mesh(new T.RingGeometry(R3 * 1.32, R3 * 1.94, 64, 1), new T.MeshBasicMaterial({ color: 0x1ad8c0, transparent: true, opacity: 0.32, depthWrite: false, side: T.DoubleSide })); lagoon3.rotation.x = -Math.PI / 2; lagoon3.position.set(cx3, 0.30, cz3); g3.add(lagoon3);
      const gh3 = landHeightFn(cx3, cz3, R3, H3); islandH.push(gh3);
      // 뾰족한 에메랄드 화산 봉우리 세 개 (우아포우 첨탑 실루엣)
      const spireA = makeMarqSpire(30, 108, 1.4, 0.05); spireA.position.set(cx3 - 30, -1.8, cz3 - 34); g3.add(spireA);
      const spireB = makeMarqSpire(22, 88, 3.1, -0.06); spireB.position.set(cx3 + 26, -1.8, cz3 - 28); g3.add(spireB);
      const spireC = makeMarqSpire(16, 68, 5.2, 0.04); spireC.position.set(cx3 + 2, -1.8, cz3 - 54); g3.add(spireC);
      const ridge = makeShield(46, 28, '#4f9a5c', '#357048', 5.3, 1); ridge.position.set(cx3 - 6, -1.8, cz3 - 68); g3.add(ridge);
      buildVillage(g3, 207, cx3 - 14, cz3 - 38, 22, 36, 20, gh3, 'epacmarq');
      buildVillage(g3, 208, cx3 + 28, cz3 - 42, 10, 20, 14, gh3, 'epacmarq');
      // 티키 조각상 4기 (누쿠히바 티키 거리)
      const tz = cz3 - 36;
      makeTiki(g3, cx3 - 30, gh3(cx3 - 30, tz), tz, 0.15, 1.55, '#7a5a3a');
      makeTiki(g3, cx3 - 16, gh3(cx3 - 16, tz), tz, -0.05, 1.15, '#8a5a34');
      makeTiki(g3, cx3 + 16, gh3(cx3 + 16, tz), tz, 0.05, 1.15, '#6a4a30');
      makeTiki(g3, cx3 + 30, gh3(cx3 + 30, tz), tz, -0.15, 1.55, '#7a5a3a');
      // FESTIVAL DES MARQUISES — 꽃 화환(레이) 아치 + 불춤 무대
      const fz3 = cz3 - 52; const fy3 = gh3(cx3, fz3);
      const fstage = new T.Group(); fstage.position.set(cx3, fy3 - 0.05, fz3); g3.add(fstage);
      const tikiWood = new T.MeshStandardMaterial({ color: '#8a6238', roughness: 0.85, emissive: new T.Color('#3a2810'), emissiveIntensity: 0.18 });
      const leaf = new T.MeshStandardMaterial({ color: '#2fa84f', roughness: 0.7, emissive: new T.Color('#124a22'), emissiveIntensity: 0.25, side: T.DoubleSide });
      const deck3 = new T.Mesh(new T.BoxGeometry(28, 2.0, 10), tikiWood); deck3.position.set(0, 1.0, -3); fstage.add(deck3);
      const straw = new T.MeshStandardMaterial({ color: '#d9b46a', roughness: 0.95 });
      for (const sx of [-14.2, 14.2]) for (const sz of [2.0, -8.0]) { const post = new T.Mesh(new T.CylinderGeometry(0.40, 0.50, 10.6, 8), tikiWood); post.position.set(sx, 5.3, sz); fstage.add(post); }
      const roofP = new T.Mesh(new T.ConeGeometry(19.5, 8.6, 8), straw); roofP.position.set(0, 14.4, -3); fstage.add(roofP);
      const roofP2 = new T.Mesh(new T.ConeGeometry(6.0, 3.4, 8), new T.MeshStandardMaterial({ color: '#c29a55', roughness: 0.95 })); roofP2.position.set(0, 19.6, -3); fstage.add(roofP2);
      // 무대 배경 — 남태평양 에메랄드 산과 바다, 불춤 태양
      {
        const W = 1024, H = 400; const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
        const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0f4f9a'); gr.addColorStop(0.5, '#2fb8c8'); gr.addColorStop(1, '#0f7a6a'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
        x.fillStyle = '#1f7a4a'; for (const [bx, bh] of [[150, 250], [330, 330], [520, 220], [700, 300], [880, 240]]) { x.beginPath(); x.moveTo(bx - 150, H); x.quadraticCurveTo(bx - 30, H - bh, bx, H - bh - 30); x.quadraticCurveTo(bx + 40, H - bh, bx + 170, H); x.closePath(); x.fill(); }
        x.fillStyle = '#ff9a2e'; x.beginPath(); x.arc(W / 2, H * 0.56, 92, 0, Math.PI * 2); x.fill();
        x.fillStyle = '#ffe066'; x.beginPath(); x.arc(W / 2, H * 0.56, 52, 0, Math.PI * 2); x.fill();
        x.fillStyle = '#0c2a4a'; x.fillRect(0, H * 0.80, W, H * 0.20);
        x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff6d8'; x.strokeStyle = '#0c2a4a'; x.lineWidth = 10;
        x.font = '900 ' + Math.round(H * 0.14) + 'px "Jua","Pretendard","Noto Sans KR",sans-serif';
        x.strokeText('FESTIVAL DES MARQUISES', W / 2, H * 0.30, W * 0.92); x.fillText('FESTIVAL DES MARQUISES', W / 2, H * 0.30, W * 0.92);
        x.fillStyle = '#ffd23e'; x.font = '800 ' + Math.round(H * 0.075) + 'px "Jua","Pretendard","Noto Sans KR",sans-serif';
        x.fillText('FIRE DANCE · FLOWER LEI · NUKU HIVA', W / 2, H * 0.90, W * 0.92);
        const bt = new T.CanvasTexture(c); bt.encoding = T.sRGBEncoding; bt.anisotropy = 4; bt.needsUpdate = true;
        const back = new T.Mesh(new T.PlaneGeometry(22, 8.6), new T.MeshStandardMaterial({ map: bt, emissiveMap: bt, emissive: new T.Color(0xffffff), emissiveIntensity: 0.5, roughness: 0.9, side: T.DoubleSide })); back.position.set(0, 6.8, -8.0); fstage.add(back);
        const bframe = new T.Mesh(new T.BoxGeometry(22.8, 9.2, 0.4), tikiWood); bframe.position.set(0, 6.8, -8.25); fstage.add(bframe);
      }
      // 꽃 화환(레이) 가랜드 — 꽃송이 구슬을 줄에 이어 아치·무대 앞을 장식
      const leiCols = ['#ff5a8a', '#ffd23e', '#ff8a2e', '#ffffff', '#ff4f9a', '#c46ae0', '#3fd0a0'];
      const makeLei = (ax, ay, az, bx, by, bz, sag, n) => {
        for (let i = 0; i <= n; i++) {
          const t = i / n; const px = ax + (bx - ax) * t, pz = az + (bz - az) * t, py = ay + (by - ay) * t - Math.sin(Math.PI * t) * sag;
          const fl = new T.Mesh(new T.SphereGeometry(0.42, 8, 6), new T.MeshStandardMaterial({ color: leiCols[i % leiCols.length], roughness: 0.6, emissive: new T.Color(leiCols[i % leiCols.length]), emissiveIntensity: 0.3 })); fl.position.set(px, py, pz); fstage.add(fl);
          if (i % 2 === 0) { const lf = new T.Mesh(new T.SphereGeometry(0.30, 6, 5), leaf); lf.scale.set(1.4, 0.5, 0.7); lf.position.set(px + 0.35, py - 0.1, pz); fstage.add(lf); }
        }
      };
      makeLei(-14.2, 10.4, 2.0, 0, 9.6, 2.6, 1.4, 22);
      makeLei(0, 9.6, 2.6, 14.2, 10.4, 2.0, 1.4, 22);
      makeLei(-14.2, 8.6, -8.0, 14.2, 8.6, -8.0, 1.8, 26);
      // 축제 아치 (꽃 화환 · 불춤)
      shFestArch({ root: fstage, heightAt: () => 0, extraCols: [] }, [-12.5, 5.4], [12.5, 5.4], { text: 'FESTIVAL DES MARQUISES', sub: '🌺 꽃 화환 · 불춤 축제 · 누쿠히바', bg: '#0f6a5a', fg: '#fff4cc', border: '#ffd23e', h: 9.2, n: 20, cols: ['#ff5a8a', '#ffd23e', '#ffffff', '#ff8a2e', '#3fd0a0'], sag: 0.9, size: 0.5 });
      // 불춤 횃불 6개 + 불춤사 2명 (무대 위 — 양옆 횃불을 든 자세)
      for (let i = 0; i < 6; i++) makeFireTorch(fstage, -12 + i * 4.8, 2.0, 2.4 + (i % 2) * 0.8, 2.5, i * 1.3);
      for (const [dx, dy] of [[-6.2, 0.2], [6.2, 0.1]]) {
        const dg = new T.Group(); dg.position.set(dx, 2.0 + dy, 0.8); fstage.add(dg);
        const skin = new T.MeshStandardMaterial({ color: '#a86a44', roughness: 0.7 });
        const skirt = new T.MeshStandardMaterial({ color: '#f2e2a8', roughness: 0.85, emissive: new T.Color('#5a4a20'), emissiveIntensity: 0.2 });
        const body = new T.Mesh(new T.CylinderGeometry(0.30, 0.36, 1.15, 10), skin); body.position.y = 1.95; dg.add(body);
        const sk = new T.Mesh(new T.CylinderGeometry(0.42, 0.72, 0.9, 12, 1, true), skirt); sk.position.y = 0.95; dg.add(sk);
        const hd = new T.Mesh(new T.SphereGeometry(0.24, 10, 8), skin); hd.position.y = 2.72; dg.add(hd);
        const cr = new T.Mesh(new T.ConeGeometry(0.24, 0.5, 8), new T.MeshStandardMaterial({ color: '#2a1c16', roughness: 0.8 })); cr.position.y = 3.02; dg.add(cr);
        for (const sx of [-0.55, 0.55]) { const arm = new T.Mesh(new T.CylinderGeometry(0.09, 0.08, 0.8, 7), skin); arm.position.set(sx, 2.3, 0.1); arm.rotation.z = sx > 0 ? -0.8 : 0.8; dg.add(arm); const tn = new T.Mesh(new T.ConeGeometry(0.2, 0.66, 6), new T.MeshBasicMaterial({ color: '#ff9a2e' })); tn.position.set(sx * 1.7, 2.86, 0.14); dg.add(tn); const gm = new T.SpriteMaterial({ map: glowTex, color: 0xff8a2e, transparent: true, opacity: 0.6, depthWrite: false, blending: T.AdditiveBlending, fog: false }); const gl = new T.Sprite(gm); gl.position.set(sx * 1.7, 2.9, 0.14); gl.scale.set(2.0, 2.0, 1); dg.add(gl); }
      }
      // 코코넛·빵나무 쉼터 2동
      makeBreadfruitShelter(g3, cx3 - 32, gh3(cx3 - 32, cz3 - 24), cz3 - 24, 0.35, 1.0);
      makeBreadfruitShelter(g3, cx3 + 34, gh3(cx3 + 34, cz3 - 22), cz3 - 22, -0.4, 0.92);
      // 가랜드 기둥 + 페넌트 (꽃 색)
      for (const px of [cx3 - 46, cx3 + 46]) { const pole = new T.Mesh(new T.CylinderGeometry(0.35, 0.45, 19, 6), new T.MeshStandardMaterial({ color: '#f4ead2', roughness: 0.7 })); pole.position.set(px, gh3(px, fz3 + 6) + 9.0, fz3 + 6); g3.add(pole); }
      const lpy3 = gh3(cx3, fz3 + 6) + 17.6;
      makeHarborPennants(g3, [cx3 - 46, lpy3, fz3 + 6], [cx3 + 46, lpy3, fz3 + 6], 2.4, 30, 2.0, ['#ff5a8a', '#ffd23e', '#3fd0a0', '#ff8a2e', '#ffffff', '#c46ae0']);
      makeHarborPennants(g3, [cx3 - 46, lpy3 - 1.7, fz3 + 14], [cx3 + 46, lpy3 - 1.7, fz3 + 14], 2.2, 30, 1.8, ['#3fd0a0', '#ffd23e', '#ff5a8a', '#ffffff', '#ff8a2e']);
      g3.add(makeSurfArc(cx3, cz3, R3 * 1.56, 26 * DEG, 62 * DEG, 2.8, 0.36, 0.58));
      g3.add(makeSurfArc(cx3, cz3, R3 * 1.72, 32 * DEG, 50 * DEG, 2.1, 0.34, 0.40));
      buildRocks(g3, 209, [[cx3 + 50, cz3 - 62], [cx3 - 54, cz3 - 50], [cx3 + 4, cz3 + 70]], 40, 14, 2.3, 4.8, 0.3, ['#3a3c3a', '#4a4c48', '#2f3230']);
      buildTrees(g3, 211, cx3 + 2, cz3 + 2, 38, R3 * 0.76, R3 * 0.76, gh3, 26, true, false, false, false, false, false, false, true);
    }

    /* ---------- SOUTH PACIFIC (10구간 · 남태평양) helpers (v20270102-5) ---------- */
    // 오테마누산 — 보라보라의 뾰족한 현무암 화산봉우리: 가파른 바위 능선·정글 초록 사면·검은 현무암 정상
    function makeOtemanuPeak(R, H, seed, lean) {
      const prof = [[1.0, 0], [0.95, 0.05], [0.91, 0.13], [0.88, 0.22], [0.82, 0.32], [0.75, 0.42], [0.67, 0.51], [0.60, 0.59], [0.53, 0.67], [0.46, 0.74], [0.38, 0.81], [0.30, 0.87], [0.22, 0.92], [0.13, 0.96], [0.05, 0.99], [0.02, 1.0]];
      const geo = new T.LatheGeometry(prof.map(([r, t]) => new T.Vector2(Math.max(0.02, R * r), H * t)), 48);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); const rr = Math.hypot(x, z);
        if (rr > 0.5) {
          const ang = Math.atan2(z, x), t = clamp(y / H, 0, 1);
          // 뾰족한 현무암 능선: 각도를 따라 날카로운 골과 마루(3·7·11·17각) + 높이에 따른 굴곡
          const ridge = Math.sin(ang * 3 + seed) * 0.19 + Math.sin(ang * 7 + seed * 2.1) * 0.12 + Math.sin(ang * 11 + seed * 0.6) * 0.07 + Math.sin(ang * 17 + y * 0.11 + seed) * 0.035;
          const kk = 1 + ridge * (0.42 + 0.78 * t) + Math.sin(ang * 23 + y * 0.18) * 0.022;
          pos.setX(i, x * kk + (lean || 0) * R * t * t + Math.sin(ang * 5 + seed) * R * 0.07 * t);
          pos.setZ(i, z * kk + Math.cos(ang * 4 + seed * 1.3) * R * 0.06 * t);
          pos.setY(i, y + Math.abs(Math.sin(ang * 3 + seed)) * H * 0.035 * t + Math.sin(ang * 9 + seed * 1.7) * H * 0.022 * t);
        }
      }
      const colors = new Float32Array(pos.count * 3);
      const cBase = new T.Color('#2f6b4a'), cMid = new T.Color('#3f8a54'), cRock = new T.Color('#6a6259'), cRockD = new T.Color('#3c3839'), cRockL = new T.Color('#8a8174'), cGreen = new T.Color('#3f7f4f'), tmp = new T.Color();
      for (let i = 0; i < pos.count; i++) {
        const y = Math.max(0, pos.getY(i)); const ang = Math.atan2(pos.getZ(i), pos.getX(i)); const t = clamp(y / H, 0, 1);
        const flute = 0.5 + 0.5 * Math.sin(ang * 3 + seed * 1.2) * Math.sin(y * 0.075 + seed);
        const ledge = smooth(0.36, 0.58, flute) * (1 - smooth(0.26, 0.52, t));   // 아래·중턱 초록 능선
        tmp.copy(cBase).lerp(cMid, smooth(0.01, 0.20, t));
        tmp.lerp(cRock, smooth(0.12, 0.34, t) * (0.72 + flute * 0.28));             // 아래쪽부터 드러나는 밝은 회갈색 현무암 절벽
        tmp.lerp(cRockD, smooth(0.36, 0.84, t) * (0.58 + flute * 0.34));            // 위쪽 어두운 현무암
        tmp.lerp(cRockL, smooth(0.48, 1.0, t) * Math.max(0, Math.sin(ang * 7 + seed * 2.2)) * 0.5);   // 햇빛 받은 밝은 바위 마루
        tmp.lerp(cGreen, ledge * 0.72);                                            // 중턱 초록 식생
        colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
      }
      geo.setAttribute('color', new T.BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      return new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }));
    }

    // 수상 방갈로(오버워터 빌라) — 물 위 목조 데크·기둥 + 초가 지붕 방갈로 + 라군으로 내려가는 사다리 + 작은 등불
    function makeOverwaterBungalow(parent, x, y, z, rot, s) {
      const g = new T.Group();
      const wood = new T.MeshStandardMaterial({ color: '#b98a5a', roughness: 0.85 });
      const woodD = new T.MeshStandardMaterial({ color: '#87613c', roughness: 0.9 });
      const thatch = new T.MeshStandardMaterial({ color: '#c9a25a', roughness: 0.96 });
      const thatchD = new T.MeshStandardMaterial({ color: '#a27c42', roughness: 0.96 });
      const wall = new T.MeshStandardMaterial({ color: '#f4e6cc', roughness: 0.85, emissive: new T.Color('#6a5e48'), emissiveIntensity: 0.12 });
      const glass = new T.MeshStandardMaterial({ color: '#2f5a6e', roughness: 0.3, emissive: new T.Color('#ffd98a'), emissiveIntensity: 0.4 });
      const deck = new T.Mesh(new T.BoxGeometry(5.4, 0.22, 4.6), wood); deck.position.y = 0.35; g.add(deck);
      for (const sx of [-2.3, 0, 2.3]) for (const sz of [-1.9, 1.9]) { const st = new T.Mesh(new T.CylinderGeometry(0.12, 0.14, 2.2, 6), woodD); st.position.set(sx, -0.6, sz); g.add(st); }
      const body = new T.Mesh(new T.BoxGeometry(3.7, 2.35, 3.3), wall); body.position.set(0, 1.64, -0.35); g.add(body);
      const roof = new T.Mesh(new T.ConeGeometry(3.55, 2.1, 4), thatch); roof.rotation.y = Math.PI / 4; roof.position.set(0, 3.72, -0.35); roof.scale.z = 0.92; g.add(roof);
      const roof2 = new T.Mesh(new T.ConeGeometry(1.25, 1.05, 4), thatchD); roof2.rotation.y = Math.PI / 4; roof2.position.set(0, 5.05, -0.35); g.add(roof2);
      const door = new T.Mesh(new T.BoxGeometry(0.95, 1.85, 0.08), woodD); door.position.set(0, 1.42, 1.31); g.add(door);
      const win = new T.Mesh(new T.BoxGeometry(0.9, 0.72, 0.07), glass); win.position.set(1.15, 1.95, 1.31); g.add(win);
      const win2 = new T.Mesh(new T.BoxGeometry(0.07, 0.72, 0.9), glass); win2.position.set(-1.86, 1.95, -0.35); g.add(win2);
      for (let i = 0; i < 6; i++) { const post = new T.Mesh(new T.BoxGeometry(0.08, 0.72, 0.08), woodD); post.position.set(-2.5 + i * 1.0, 0.80, -2.2); g.add(post); }
      const rail = new T.Mesh(new T.BoxGeometry(5.2, 0.08, 0.08), wood); rail.position.set(0, 1.16, -2.2); g.add(rail);
      for (const sx of [-2.55, 2.55]) { const rl = new T.Mesh(new T.BoxGeometry(0.08, 0.08, 4.2), wood); rl.position.set(sx, 1.16, 0); g.add(rl); }
      for (let i = 0; i < 4; i++) { const rung = new T.Mesh(new T.BoxGeometry(0.62, 0.06, 0.10), woodD); rung.position.set(2.0, 0.75 - i * 0.42, 2.42); g.add(rung); }
      for (const sx of [1.7, 2.3]) { const lad = new T.Mesh(new T.BoxGeometry(0.07, 1.9, 0.07), woodD); lad.position.set(sx, 0.15, 2.42); g.add(lad); }
      const lamp = new T.Mesh(new T.BoxGeometry(0.22, 0.3, 0.22), new T.MeshStandardMaterial({ color: '#ffe6a8', emissive: new T.Color('#ffcf7a'), emissiveIntensity: 1.0, roughness: 0.4 })); lamp.position.set(-2.2, 1.0, -0.4); g.add(lamp);
      g.position.set(x, y, z); g.rotation.y = rot || 0; g.scale.setScalar(s || 1); parent.add(g); return g;
    }
    // 통가 타파 천(응아투) 절차 문양 — 베이지 천에 짙은 갈색·적토·검정 기하 문양 띠
    let _tapaTex = null;
    function tapaTexture() {
      if (_tapaTex) return _tapaTex;
      const S = 256; const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
      g.fillStyle = '#e9d8b4'; g.fillRect(0, 0, S, S);
      g.fillStyle = '#5a3a24'; g.fillRect(0, 0, S, 20); g.fillRect(0, S - 24, S, 24);
      g.fillStyle = '#b1542e'; g.fillRect(0, 20, S, 8); g.fillRect(0, S - 32, S, 8);
      const cols = ['#5a3a24', '#8e4a2a', '#3c2a1c'];
      for (let ry = 0; ry < 4; ry++) for (let cx = 0; cx < 4; cx++) {
        const x = 14 + cx * 58, y = 42 + ry * 46;
        g.strokeStyle = cols[(ry + cx) % 3]; g.lineWidth = 4;
        g.beginPath(); g.moveTo(x + 20, y); g.lineTo(x + 40, y + 20); g.lineTo(x + 20, y + 40); g.lineTo(x, y + 20); g.closePath(); g.stroke();
        g.fillStyle = cols[(ry + cx + 1) % 3]; g.beginPath(); g.arc(x + 20, y + 20, 6, 0, Math.PI * 2); g.fill();
        for (const [dx, dy] of [[0, 0], [44, 0], [0, 44], [44, 44]]) { g.beginPath(); g.arc(x + dx, y + dy - 4, 4, 0, Math.PI * 2); g.fill(); }
      }
      g.fillStyle = '#3c2a1c';
      for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(i * 16 + 2, 38); g.lineTo(i * 16 + 8, 30); g.lineTo(i * 16 + 14, 38); g.closePath(); g.fill(); g.beginPath(); g.moveTo(i * 16 + 2, S - 36); g.lineTo(i * 16 + 8, S - 44); g.lineTo(i * 16 + 14, S - 36); g.closePath(); g.fill(); }
      const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true; _tapaTex = t; return t;
    }
    function tapaMaterial(rx, ry) {
      const tx = tapaTexture().clone(); tx.needsUpdate = true; tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.repeat.set(rx || 1, ry || 1); tx.encoding = T.sRGBEncoding;
      return new T.MeshStandardMaterial({ map: tx, roughness: 0.9, emissive: new T.Color('#8a7a5a'), emissiveIntensity: 0.14, side: T.DoubleSide });
    }
    // 통가 라칼라카 전통 북 — 길쭉한 나무 슬릿 드럼(랄리) + 받침 나무 + 양끝 조각 머리
    function makeLaliDrum(parent, x, y, z, rot, s, len) {
      const g = new T.Group(); const L = len || 2.6;
      const wood = new T.MeshStandardMaterial({ color: '#8a5a32', roughness: 0.8, emissive: new T.Color('#3a2210'), emissiveIntensity: 0.14 });
      const woodD = new T.MeshStandardMaterial({ color: '#5f3d20', roughness: 0.85 });
      const body = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, L, 14), wood); body.rotation.z = Math.PI / 2; body.position.y = 0.62; g.add(body);
      const slit = new T.Mesh(new T.BoxGeometry(L * 0.72, 0.10, 0.16), new T.MeshStandardMaterial({ color: '#1c140e', roughness: 0.7 })); slit.position.y = 1.03; g.add(slit);
      for (const sx of [-L * 0.32, L * 0.32]) { const st = new T.Mesh(new T.BoxGeometry(0.34, 0.34, 0.86), woodD); st.position.set(sx, 0.22, 0); g.add(st); }
      for (const sx of [-L / 2 - 0.12, L / 2 + 0.12]) { const cap = new T.Mesh(new T.SphereGeometry(0.3, 10, 8), woodD); cap.position.set(sx, 0.62, 0); g.add(cap); }
      g.position.set(x, y, z); g.rotation.y = rot || 0; g.scale.setScalar(s || 1); parent.add(g); return g;
    }
    // 폴리네시아 춤꾼 — 타파·판다누스 치마 + 화관 + 양팔을 든 라칼라카 자세
    function makePolynesianDancer(scale, skirtCol, topCol) {
      const g = new T.Group();
      const skin = new T.MeshStandardMaterial({ color: '#a86a44', roughness: 0.72 });
      const skirt = new T.MeshStandardMaterial({ color: skirtCol || '#f2e2a8', roughness: 0.88, emissive: new T.Color('#5a4a20'), emissiveIntensity: 0.18, side: T.DoubleSide });
      const top = new T.MeshStandardMaterial({ color: topCol || '#e9d8b4', roughness: 0.85 });
      const sk1 = new T.Mesh(new T.CylinderGeometry(0.36, 0.88, 1.05, 14, 1, true), skirt); sk1.position.y = 0.70; g.add(sk1);
      const sk2 = new T.Mesh(new T.CylinderGeometry(0.40, 0.98, 0.40, 14, 1, true), new T.MeshStandardMaterial({ color: '#8e4a2a', roughness: 0.85, side: T.DoubleSide })); sk2.position.y = 0.30; g.add(sk2);
      const waist = new T.Mesh(new T.TorusGeometry(0.37, 0.07, 6, 16), new T.MeshStandardMaterial({ color: '#c0553a', roughness: 0.6 })); waist.rotation.x = Math.PI / 2; waist.position.y = 1.24; g.add(waist);
      const torso = new T.Mesh(new T.CylinderGeometry(0.25, 0.34, 0.60, 12), top); torso.position.y = 1.54; g.add(torso);
      for (const sx of [-0.45, 0.45]) { const arm = new T.Mesh(new T.CylinderGeometry(0.085, 0.075, 0.78, 8), skin); arm.position.set(sx, 1.58, 0.06); arm.rotation.z = sx > 0 ? -1.0 : 1.0; g.add(arm); const hd = new T.Mesh(new T.SphereGeometry(0.085, 8, 6), skin); hd.position.set(sx * 1.72, 1.86, 0.1); g.add(hd); }
      const head = new T.Mesh(new T.SphereGeometry(0.22, 12, 10), skin); head.position.y = 2.04; g.add(head);
      const hair = new T.Mesh(new T.SphereGeometry(0.235, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), new T.MeshStandardMaterial({ color: '#2a1c16', roughness: 0.85 })); hair.position.y = 2.06; g.add(hair);
      const band = new T.Mesh(new T.TorusGeometry(0.225, 0.035, 6, 16), new T.MeshStandardMaterial({ color: '#e23c6a', roughness: 0.5, emissive: new T.Color('#7a1a3a'), emissiveIntensity: 0.25 })); band.rotation.x = Math.PI / 2; band.position.y = 2.12; g.add(band);
      for (let i = 0; i < 4; i++) { const fl = new T.Mesh(new T.SphereGeometry(0.07, 6, 5), new T.MeshStandardMaterial({ color: i % 2 ? '#ffd23e' : '#ff5a8a', roughness: 0.5 })); fl.position.set(Math.cos(i * 1.7) * 0.2, 2.24, 0.06); g.add(fl); }
      g.scale.setScalar(scale || 1.5); return g;
    }
    // 폴리네시아 목조 외지 카누 — 파도치는 뱃머리·외지 부력통(아마)·가로대(이아토)·노
    function makeTonganCanoe(parent, x, y, z, rot, s) {
      const g = new T.Group();
      const wood = new T.MeshStandardMaterial({ color: '#8a5a34', roughness: 0.82, emissive: new T.Color('#3a2410'), emissiveIntensity: 0.14 });
      const woodD = new T.MeshStandardMaterial({ color: '#5f3d20', roughness: 0.86 });
      const hull = new T.Mesh(new T.SphereGeometry(1, 18, 12), wood); hull.scale.set(3.1, 0.48, 0.62); hull.position.y = 0.42; g.add(hull);
      const top = new T.Mesh(new T.BoxGeometry(4.6, 0.10, 0.5), woodD); top.position.y = 0.78; g.add(top);
      for (const sgn of [-1, 1]) { const prow = new T.Mesh(new T.ConeGeometry(0.36, 1.3, 8), wood); prow.rotation.z = sgn * Math.PI / 2 * 0.82; prow.position.set(sgn * 3.15, 0.74, 0); g.add(prow); const curl = new T.Mesh(new T.TorusGeometry(0.26, 0.07, 6, 14, Math.PI * 1.3), woodD); curl.position.set(sgn * 3.7, 1.0, 0); g.add(curl); }
      for (const sx of [-1.1, 1.1]) { const boom = new T.Mesh(new T.BoxGeometry(0.14, 0.12, 2.4), woodD); boom.position.set(sx, 0.86, 0.95); g.add(boom); }
      const ama = new T.Mesh(new T.CylinderGeometry(0.18, 0.22, 3.4, 8), wood); ama.rotation.x = Math.PI / 2; ama.position.set(0, 0.38, 2.05); g.add(ama);
      for (const sx of [-1.1, 1.1]) { const strut = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.8, 6), woodD); strut.position.set(sx, 0.62, 1.95); g.add(strut); }
      const paddle = new T.Mesh(new T.BoxGeometry(0.09, 0.09, 1.7), woodD); paddle.position.set(0.5, 1.0, -0.1); paddle.rotation.y = 0.5; g.add(paddle);
      g.position.set(x, y, z); g.rotation.y = rot || 0; g.scale.setScalar(s || 1); parent.add(g); return g;
    }
    // 통가 석회암 해안 절벽 — 층층이 쌓인 흰 회백색 산호 석회암 테라스 + 세로 균열 + 위쪽 초록 식생
    function makeLimestoneCliff(parent, x, y, z, w, h, rot) {
      const g = new T.Group();
      const lime = new T.MeshStandardMaterial({ color: '#e8e2d0', roughness: 0.94, emissive: new T.Color('#5a5a50'), emissiveIntensity: 0.10 });
      const limeD = new T.MeshStandardMaterial({ color: '#cfc8b4', roughness: 0.95 });
      const green = new T.MeshStandardMaterial({ color: '#4f9a5c', roughness: 0.95 });
      const layers = 4;
      for (let i = 0; i < layers; i++) { const bw = w * (1 - 0.10 * i), bh = h / layers, bd = 4.2 - i * 0.35; const blk = new T.Mesh(new T.BoxGeometry(bw, bh + 0.02, bd), i % 2 ? limeD : lime); blk.position.set((i % 2 ? 0.3 : -0.2), bh * (i + 0.5), (i % 2 ? 0.25 : -0.15)); blk.rotation.y = (i % 2 ? 0.03 : -0.025); g.add(blk); }
      for (let i = 0; i < 5; i++) { const cr = new T.Mesh(new T.BoxGeometry(0.12, h * 0.75, 0.14), limeD); cr.position.set(-w * 0.4 + i * w * 0.2, h * 0.45, 2.15); g.add(cr); }
      for (let i = 0; i < 3; i++) { const gr = new T.Mesh(new T.BoxGeometry(w * 0.55, 0.24, 1.6), green); gr.position.set(-w * 0.15 + i * w * 0.16, h * (0.35 + i * 0.19), 1.9 - i * 0.5); g.add(gr); }
      const cap = new T.Mesh(new T.BoxGeometry(w * 0.72, 0.5, 3.0), green); cap.position.set(0, h + 0.15, 0); g.add(cap);
      g.position.set(x, y, z); g.rotation.y = rot || 0; parent.add(g); return g;
    }
    // 히비스커스(부용) 꽃 — 다섯 장의 붉은/분홍 꽃잎 + 노란 수술대 + 초록 잎
    function makeHibiscus(parent, x, y, z, s, col, rot) {
      const g = new T.Group();
      const pc = col || '#ff3f6a';
      const petalM = new T.MeshStandardMaterial({ color: pc, roughness: 0.55, emissive: new T.Color(pc), emissiveIntensity: 0.22, side: T.DoubleSide });
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; const p = new T.Mesh(new T.SphereGeometry(0.5, 10, 8), petalM); p.scale.set(0.78, 0.16, 0.46); p.position.set(Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0); p.rotation.z = a; g.add(p); }
      const core = new T.Mesh(new T.SphereGeometry(0.16, 10, 8), new T.MeshStandardMaterial({ color: '#8a1a2a', roughness: 0.6 })); core.position.z = 0.08; g.add(core);
      const st = new T.Mesh(new T.CylinderGeometry(0.045, 0.06, 0.42, 6), new T.MeshStandardMaterial({ color: '#ffd23e', roughness: 0.5 })); st.rotation.x = Math.PI / 2; st.position.z = 0.28; g.add(st);
      g.position.set(x, y, z); g.scale.setScalar(s || 0.5); g.rotation.set(rot ? rot[0] : 0, rot ? rot[1] : 0, rot ? rot[2] : 0); parent.add(g); return g;
    }
    // 피지 불라(BULA!) 환영 아치 간판 텍스처 — 터콰이즈·옐로·핑크 그라데이션 + 꽃 장식 테두리 + BULA!
    let _bulaTex = null;
    function bulaSignTexture() {
      if (_bulaTex) return _bulaTex;
      const W = 1024, H = 320; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
      const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, '#1fb8c8'); gr.addColorStop(0.5, '#ffd23e'); gr.addColorStop(1, '#ff5a8a');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.fillStyle = '#0f7a6a'; g.fillRect(0, 0, W, 16); g.fillRect(0, H - 16, W, 16);
      for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#ff3f6a' : '#ffffff'; g.beginPath(); g.arc(60 + i * (W - 120) / 11, 16, 16, 0, Math.PI * 2); g.fill(); }
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '900 190px "Jua","Pretendard","Noto Sans KR",sans-serif';
      g.lineWidth = 26; g.strokeStyle = '#0f5a6a'; g.strokeText('BULA!', W * 0.5, H * 0.46, W * 0.9);
      g.fillStyle = '#fff6d8'; g.fillText('BULA!', W * 0.5, H * 0.46, W * 0.9);
      g.font = '800 54px "Jua","Pretendard","Noto Sans KR",sans-serif';
      g.lineWidth = 10; g.strokeStyle = '#7a1a40'; g.strokeText('VINAKA · FIJI · NADI BEACH', W * 0.5, H * 0.84, W * 0.9);
      g.fillStyle = '#ffffff'; g.fillText('VINAKA · FIJI · NADI BEACH', W * 0.5, H * 0.84, W * 0.9);
      const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; t.needsUpdate = true; _bulaTex = t; return t;
    }
    // 피지 카바 세리머니 오두막(부레) — 흙바닥 위 초가 지붕 + 타노아(카바 대야) + 비로 컵 + 야꾸나 표지
    function makeKavaHut(parent, x, y, z, rot, s) {
      const g = new T.Group();
      const wood = new T.MeshStandardMaterial({ color: '#8a5a34', roughness: 0.88, emissive: new T.Color('#3a2410'), emissiveIntensity: 0.14 });
      const woodD = new T.MeshStandardMaterial({ color: '#5f3d20', roughness: 0.9 });
      const thatch = new T.MeshStandardMaterial({ color: '#c9a25a', roughness: 0.96 });
      const thatchD = new T.MeshStandardMaterial({ color: '#a27c42', roughness: 0.96 });
      const floor = new T.Mesh(new T.CylinderGeometry(3.6, 3.9, 0.34, 18), new T.MeshStandardMaterial({ color: '#b9a67e', roughness: 0.95 })); floor.position.y = 0.17; g.add(floor);
      const matM = new T.Mesh(new T.BoxGeometry(5.2, 0.06, 4.4), new T.MeshStandardMaterial({ color: '#d8c07a', roughness: 0.95 })); matM.position.y = 0.38; g.add(matM);
      for (const [px, pz] of [[-2.8, -2.4], [2.8, -2.4], [-2.8, 2.4], [2.8, 2.4], [0, -2.8], [0, 2.8]]) { const post = new T.Mesh(new T.CylinderGeometry(0.16, 0.20, 3.1, 8), wood); post.position.set(px, 1.9, pz); g.add(post); }
      const roof = new T.Mesh(new T.ConeGeometry(5.0, 3.0, 8), thatch); roof.position.y = 5.0; g.add(roof);
      const roof2 = new T.Mesh(new T.ConeGeometry(1.7, 1.4, 8), thatchD); roof2.position.y = 6.8; g.add(roof2);
      const bowl = new T.Mesh(new T.CylinderGeometry(1.05, 0.86, 0.42, 18), woodD); bowl.position.set(0, 0.72, 0); g.add(bowl);
      const bowlIn = new T.Mesh(new T.CylinderGeometry(0.92, 0.80, 0.1, 18), new T.MeshStandardMaterial({ color: '#6a8a6a', roughness: 0.5 })); bowlIn.position.set(0, 0.95, 0); g.add(bowlIn);
      for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + Math.PI / 4; const leg = new T.Mesh(new T.BoxGeometry(0.28, 0.4, 0.22), woodD); leg.position.set(Math.cos(a) * 0.78, 0.55, Math.sin(a) * 0.78); g.add(leg); }
      for (let i = 0; i < 4; i++) { const cup = new T.Mesh(new T.ConeGeometry(0.18, 0.24, 8), new T.MeshStandardMaterial({ color: '#c9a25a', roughness: 0.8 })); cup.position.set(-0.8 + i * 0.55, 1.1, 0.9 + (i % 2) * 0.24); g.add(cup); }
      const tex = makeSignTexture('YAQUNA · KAVA', { bg: '#0f6a5a', fg: '#fff4cc', border: '#ffd23e', sub: '🤝 피지 카바 세리머니 · BULA!', w: 1024, h: 192, size: 84, subSize: 40 });
      const board = new T.Mesh(new T.BoxGeometry(3.4, 0.72, 0.08), woodD); board.position.set(0, 2.86, 2.55); g.add(board);
      const bd = new T.Mesh(new T.PlaneGeometry(3.3, 0.66), new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide })); bd.position.set(0, 2.86, 2.60); g.add(bd);
      g.position.set(x, y, z); g.rotation.y = rot || 0; g.scale.setScalar(s || 1); parent.add(g); return g;
    }
    // 피지 BULA! 환영 아치 — 알록달록 기둥 2개 + 노란 상인방(들보) + 기둥 사이에 매단 큰 BULA! 배너 + 양 기둥 히비스커스
    function makeBulaArch(parent, x, y, z, span, h) {
      const g = new T.Group(); const sp = span || 13, H = h || 9.6;
      const cols = ['#ff5a8a', '#ffd23e', '#1fb8c8', '#ff8a3c'];
      const bw = Math.max(1.15, Math.min(1.8, sp * 0.125));
      const bh = H / 5;
      for (const sx of [-sp, sp]) {
        for (let k = 0; k < 5; k++) { const c = cols[k % cols.length]; const m = new T.MeshStandardMaterial({ color: c, roughness: 0.6, emissive: new T.Color(c), emissiveIntensity: 0.16 }); const blk = new T.Mesh(new T.BoxGeometry(bw, bh + 0.02, bw), m); blk.position.set(sx, bh * (k + 0.5), 0); g.add(blk); }
        const orb = new T.Mesh(new T.SphereGeometry(bw * 0.60, 12, 10), new T.MeshStandardMaterial({ color: '#ffd23e', roughness: 0.4, metalness: 0.3, emissive: new T.Color('#c98a10'), emissiveIntensity: 0.35 })); orb.position.set(sx, H + bw * 0.55, 0); g.add(orb);
        makeHibiscus(g, sx, H - bh * 1.15, bw * 0.62 + 0.12, Math.min(1.5, bw * 0.95), sx < 0 ? '#ff3f6a' : '#ff5a8a', [0, 0, sx < 0 ? -0.3 : 0.3]);
      }
      // 노란 가로들보 + 들보 위 색 블록 장식
      const beam = new T.Mesh(new T.BoxGeometry(sp * 2 + bw + 0.6, Math.max(0.5, bh * 0.52), bw * 0.8), new T.MeshStandardMaterial({ color: '#ffd23e', roughness: 0.45, metalness: 0.25, emissive: new T.Color('#c98a10'), emissiveIntensity: 0.3 })); beam.position.set(0, H - bh * 0.30, 0); g.add(beam);
      for (let i = 0; i < 9; i++) { const c2 = cols[i % cols.length]; const d = new T.Mesh(new T.BoxGeometry(bw * 0.5, Math.max(0.35, bh * 0.42), bw * 0.5), new T.MeshStandardMaterial({ color: c2, roughness: 0.55, emissive: new T.Color(c2), emissiveIntensity: 0.18 })); d.position.set(-sp + bw * 0.9 + i * ((sp * 2 - bw * 1.8) / 8), H + bh * 0.12, 0); g.add(d); }
      // 기둥 사이에 매단 큰 BULA! 배너 (VINAKA · FIJI · NADI BEACH)
      const sw = Math.min(sp * 1.48, 16.0), sh2 = sw * 0.3125;
      const sy = H - sh2 / 2 - Math.min(0.9, H * 0.06);
      const sign = new T.Mesh(new T.PlaneGeometry(sw, sh2), new T.MeshBasicMaterial({ map: bulaSignTexture(), side: T.DoubleSide })); sign.position.set(0, sy, 0.42); g.add(sign);
      const back = new T.Mesh(new T.BoxGeometry(sw + 0.28, sh2 + 0.26, 0.24), new T.MeshStandardMaterial({ color: '#0f7a6a', roughness: 0.7 })); back.position.set(0, sy, 0.22); g.add(back);
      for (const sx of [-sw * 0.40, sw * 0.40]) { const hh2 = Math.max(0.25, (H - bh * 0.30) - (sy + sh2 / 2) + 0.2); const st2 = new T.Mesh(new T.BoxGeometry(0.26, hh2, 0.26), new T.MeshStandardMaterial({ color: '#0f7a6a', roughness: 0.6 })); st2.position.set(sx, sy + sh2 / 2 + hh2 / 2 - 0.1, 0.24); g.add(st2); }
      g.position.set(x, y, z); parent.add(g); return g;
    }

    // 보라보라 우쿨렐레 소품 — 나무 몸통 + 목 + 줄 4개
    function makeUkulele(parent, x, y, z, rot, s) {
      const g = new T.Group();
      const wood = new T.MeshStandardMaterial({ color: '#b5763e', roughness: 0.6, emissive: new T.Color('#4a2c12'), emissiveIntensity: 0.15 });
      const woodD = new T.MeshStandardMaterial({ color: '#6a4424', roughness: 0.7 });
      const body1 = new T.Mesh(new T.SphereGeometry(0.42, 12, 10), wood); body1.scale.set(1, 1, 0.34); body1.position.y = 0; g.add(body1);
      const body2 = new T.Mesh(new T.SphereGeometry(0.30, 12, 10), wood); body2.scale.set(1, 1, 0.34); body2.position.y = 0.58; g.add(body2);
      const neck = new T.Mesh(new T.BoxGeometry(0.14, 0.95, 0.08), woodD); neck.position.y = 1.22; g.add(neck);
      const head = new T.Mesh(new T.BoxGeometry(0.20, 0.28, 0.09), woodD); head.position.y = 1.82; g.add(head);
      const hole = new T.Mesh(new T.CircleGeometry(0.13, 12), new T.MeshBasicMaterial({ color: '#2a1a10', side: T.DoubleSide })); hole.position.set(0, 0.32, 0.145); g.add(hole);
      for (let i = 0; i < 4; i++) { const str = new T.Mesh(new T.BoxGeometry(0.015, 1.85, 0.015), new T.MeshStandardMaterial({ color: '#fff6dc', roughness: 0.4 })); str.position.set(-0.045 + i * 0.03, 0.95, 0.15); g.add(str); }
      g.position.set(x, y, z); g.rotation.set(-0.5, rot || 0, 0); g.scale.setScalar(s || 1); parent.add(g); return g;
    }
    /* ---------- SOUTH PACIFIC (10구간 · 남태평양) — Borabora (Mt Otemanu, overwater bungalows, lagoon coconut shelter, flower-lei & ukulele market) · Tonga / Vava'u (limestone cliffs, Lakalaka drum festival stage, tapa-cloth arch, Polynesian outrigger canoes) · Fiji / Nandi (BULA! welcome arch, kava ceremony bure, hibiscus blossoms, colourful South Pacific beach market) ---------- */
    const spacGroup = new T.Group();
    spacGroup.visible = false;
    scene.add(spacGroup);
    {
      // ---- BORABORA (FRENCH POLYNESIA · Mt Otemanu & overwater villas) ----
      const P = SPAC_PORTS[0]; const cx = P.x, cz = P.z, R = P.R, H = P.H;
      const g = new T.Group(); spacGroup.add(g);
      const land = makeLand(R, H, '#3f9a68', '#2f7a56', 5.4); land.position.set(cx, -1.8, cz); g.add(land);
      const beach = new T.Mesh(new T.CylinderGeometry(R * 1.22, R * 1.29, 1.8, 48, 1, true), new T.MeshStandardMaterial({ color: '#fbf0d2', roughness: 1, side: T.DoubleSide })); beach.position.set(cx, -0.8, cz); g.add(beach);
      const lagoon = new T.Mesh(new T.RingGeometry(R * 1.32, R * 1.94, 64, 1), new T.MeshBasicMaterial({ color: 0x2ee8d6, transparent: true, opacity: 0.34, depthWrite: false, side: T.DoubleSide })); lagoon.rotation.x = -Math.PI / 2; lagoon.position.set(cx, 0.30, cz); g.add(lagoon);
      const gh = landHeightFn(cx, cz, R, H); islandH.push(gh);
      // 뾰족한 오테마누산 원경 + 에메랄드 능선
      const otem = makeOtemanuPeak(40, 138, 2.6, 0.05); otem.position.set(cx - 6, -1.8, cz - 90); g.add(otem);
      const otem2 = makeOtemanuPeak(22, 86, 4.4, -0.06); otem2.position.set(cx + 44, -1.8, cz - 68); g.add(otem2);
      const ridge = makeShield(52, 30, '#4f9a5c', '#357048', 5.1, 1); ridge.position.set(cx - 44, -1.8, cz - 64); g.add(ridge);
      buildVillage(g, 221, cx - 12, cz - 40, 26, 40, 20, gh, 'spacborabora');
      buildVillage(g, 222, cx + 30, cz - 44, 12, 22, 14, gh, 'spacborabora');
      // 수상 방갈로 5채 — 라군 위에 줄지어 + 연결 목조 보드워크(원호)
      const bAng = [-36, -10, 16, 42, 68];
      const bRr = R * 1.58;
      for (let i = 0; i < bAng.length; i++) {
        const a = bAng[i] * DEG; const bx = cx + Math.cos(a) * bRr, bz = cz + Math.sin(a) * bRr;
        makeOverwaterBungalow(g, bx, 0.55, bz, Math.PI / 2 - a, 1.25);
      }
      {
        const a0 = -42 * DEG, a1 = 76 * DEG, steps = 30, br = R * 1.50;
        for (let i = 0; i < steps; i++) {
          const a = a0 + (a1 - a0) * (i / (steps - 1));
          const wx = cx + Math.cos(a) * br, wz = cz + Math.sin(a) * br;
          const plank = new T.Mesh(new T.BoxGeometry(7.6, 0.16, 1.5), new T.MeshStandardMaterial({ color: '#b98a5a', roughness: 0.85 })); plank.position.set(wx, 0.80, wz); plank.rotation.y = Math.PI / 2 - a; g.add(plank);
          if (i % 3 === 0) for (const off of [-0.55, 0.55]) { const pile = new T.Mesh(new T.CylinderGeometry(0.11, 0.13, 2.0, 6), new T.MeshStandardMaterial({ color: '#87613c', roughness: 0.9 })); const pa = a + off / br; pile.position.set(cx + Math.cos(pa) * (br + 0.55), -0.3, cz + Math.sin(pa) * (br + 0.55)); g.add(pile); }
        }
      }
      // 라군 코코넛 쉼터 2동
      makeBreadfruitShelter(g, cx - 34, gh(cx - 34, cz - 27), cz - 27, 0.35, 1.0);
      makeBreadfruitShelter(g, cx + 34, gh(cx + 34, cz - 25), cz - 25, -0.4, 0.92);
      // 꽃 목걸이·우쿨렐레 시장 — 노점 3동
      const mSigns = [
        ['MARCHÉ DE BORA BORA', '🌺 꽃 목걸이 · 우쿨렐레 시장', ['#ff5a8a', '#ffd23e', '#1fb8c8'], '#0f6a7a'],
        ['LEI · FLEURS', '💐 보라보라 꽃 목걸이(레이)', ['#ff8a3c', '#ffd23e', '#ff5a8a'], '#b03a5a'],
        ['UKULÉLÉ · PERLES', '🎵 우쿨렐레 · 타히티 진주', ['#1fb8c8', '#fff0c4', '#2f8a6a'], '#1f6a8a'],
      ];
      const mXs = [-34, 0, 34];
      for (let i = 0; i < 3; i++) {
        const sx = cx + mXs[i], sz = cz - 38;
        makeHarborStall(g, sx, gh(sx, sz), sz, 0, 8.4, mSigns[i][2], makeSignTexture(mSigns[i][0], { bg: mSigns[i][3], fg: '#fff6d8', border: '#ffd23e', sub: mSigns[i][1], w: 1024, h: 192, size: 78, subSize: 40 }));
      }
      // 노점 위 우쿨렐레 소품 + 꽃 목걸이 가랜드
      for (let i = 0; i < 3; i++) { const sx = cx + mXs[i]; makeUkulele(g, sx + 0.9, gh(sx, cz - 38) + 1.55, cz - 37.2, 0.4 + i * 0.5, 0.9); }
      const leiCols = ['#ff5a8a', '#ffd23e', '#ff8a2e', '#ffffff', '#ff4f9a', '#3fd0a0'];
      const addLeiH = (a, b, sag, n) => {
        for (let i = 0; i <= n; i++) {
          const t = i / n; const px = a[0] + (b[0] - a[0]) * t, pz = a[2] + (b[2] - a[2]) * t, py = a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * sag;
          const fl = new T.Mesh(new T.SphereGeometry(0.46, 8, 6), new T.MeshStandardMaterial({ color: leiCols[i % leiCols.length], roughness: 0.6, emissive: new T.Color(leiCols[i % leiCols.length]), emissiveIntensity: 0.3 })); fl.position.set(px, py, pz); g.add(fl);
        }
      };
      for (const px of [cx - 46, cx + 46]) { const pole = new T.Mesh(new T.CylinderGeometry(0.35, 0.45, 20, 6), new T.MeshStandardMaterial({ color: '#f4ead2', roughness: 0.7 })); pole.position.set(px, gh(px, cz - 44) + 9.4, cz - 44); g.add(pole); }
      const lpy = gh(cx, cz - 44) + 18.4;
      addLeiH([cx - 46, lpy, cz - 44], [cx + 46, lpy, cz - 44], 2.4, 34);
      addLeiH([cx - 46, lpy - 1.8, cz - 36], [cx + 46, lpy - 1.8, cz - 36], 2.2, 34);
      makeHarborPennants(g, [cx - 46, lpy - 3.4, cz - 28], [cx + 46, lpy - 3.4, cz - 28], 2.2, 30, 1.9, ['#ff5a8a', '#ffd23e', '#3fd0a0', '#ff8a2e', '#ffffff']);
      // 비치 파라솔 · 파도 · 바위 · 야자수
      const bCols = [['#2ee8d6', '#ffd23e'], ['#ff5a8a', '#ffffff'], ['#ffd23e', '#1fb8c8'], ['#ff9a3c', '#2f8a6a']];
      for (let i = 0; i < 4; i++) { const a = (26 + i * 12) * DEG, rr = R * 1.12; const ux = cx + Math.cos(a) * rr, uz = cz + Math.sin(a) * rr; const um = makeFrevoUmbrella(2.6 + (i % 2) * 0.3, bCols[i], '#f4ead2'); um.position.set(ux, gh(cx, cz) - 0.2 + 3.3, uz); um.rotation.z = 0.1 * ((i % 3) - 1); g.add(um); }
      g.add(makeSurfArc(cx, cz, R * 1.56, 26 * DEG, 62 * DEG, 2.8, 0.36, 0.58));
      g.add(makeSurfArc(cx, cz, R * 1.72, 32 * DEG, 50 * DEG, 2.1, 0.34, 0.40));
      buildRocks(g, 231, [[cx + 52, cz - 68], [cx - 56, cz - 56], [cx + 6, cz + 72]], 40, 14, 2.3, 4.8, 0.3, ['#5a5a52', '#6a665c', '#4f524a']);
      buildTrees(g, 232, cx + 4, cz + 2, 34, R * 0.76, R * 0.76, gh, 27, true, false, false, false, false, false, false, false, true);

      // ---- TONGA (VAVA'U · limestone cliffs, Lakalaka drum festival, tapa arch, outrigger canoes) ----
      const P2 = SPAC_PORTS[1]; const cx2 = P2.x, cz2 = P2.z, R2 = P2.R, H2 = P2.H;
      const g2 = new T.Group(); spacGroup.add(g2);
      const land2 = makeLand(R2, H2, '#6ea87a', '#4a8468', 3.8); land2.position.set(cx2, -1.8, cz2); g2.add(land2);
      const beach2 = new T.Mesh(new T.CylinderGeometry(R2 * 1.22, R2 * 1.29, 1.8, 48, 1, true), new T.MeshStandardMaterial({ color: '#f7f2de', roughness: 1, side: T.DoubleSide })); beach2.position.set(cx2, -0.8, cz2); g2.add(beach2);
      const lagoon2 = new T.Mesh(new T.RingGeometry(R2 * 1.32, R2 * 1.94, 64, 1), new T.MeshBasicMaterial({ color: 0x28ead8, transparent: true, opacity: 0.32, depthWrite: false, side: T.DoubleSide })); lagoon2.rotation.x = -Math.PI / 2; lagoon2.position.set(cx2, 0.30, cz2); g2.add(lagoon2);
      const gh2 = landHeightFn(cx2, cz2, R2, H2); islandH.push(gh2);
      // 석회암 해안 절벽 — 높은 흰 산호 석회암 테라스가 섬 뒤·양옆을 병풍처럼 두른다
      makeLimestoneCliff(g2, cx2 - 26, -1.2, cz2 - 64, 42, 20, 0.14);
      makeLimestoneCliff(g2, cx2 + 26, -1.2, cz2 - 60, 36, 16, -0.16);
      makeLimestoneCliff(g2, cx2 - 64, -1.0, cz2 - 22, 26, 13, 1.22);
      makeLimestoneCliff(g2, cx2 + 66, -1.0, cz2 - 16, 28, 14, -1.24);
      const hillT = makeShield(54, 33, '#5f9a6c', '#3f7456', 3.9, 1); hillT.position.set(cx2 - 4, -1.8, cz2 - 86); g2.add(hillT);
      buildVillage(g2, 224, cx2 - 12, cz2 - 42, 22, 38, 20, gh2, 'spactonga');
      buildVillage(g2, 225, cx2 + 28, cz2 - 46, 10, 20, 14, gh2, 'spactonga');
      // 라칼라카 전통 춤·북 축제 무대
      const fz2 = cz2 - 56; const fy2 = gh2(cx2, fz2);
      const tstage = new T.Group(); tstage.position.set(cx2, fy2 - 0.05, fz2); g2.add(tstage);
      const twood = new T.MeshStandardMaterial({ color: '#8a5a34', roughness: 0.86, emissive: new T.Color('#3a2410'), emissiveIntensity: 0.16 });
      const twoodD = new T.MeshStandardMaterial({ color: '#5f3d20', roughness: 0.88 });
      const tThatch = new T.MeshStandardMaterial({ color: '#c9a25a', roughness: 0.96 });
      const tThatchD = new T.MeshStandardMaterial({ color: '#a27c42', roughness: 0.96 });
      const deckT = new T.Mesh(new T.BoxGeometry(30, 2.0, 10), twood); deckT.position.set(0, 1.0, -3); tstage.add(deckT);
      const trimT = new T.Mesh(new T.BoxGeometry(30.4, 0.36, 0.36), tThatchD); trimT.position.set(0, 2.0, 2.1); tstage.add(trimT);
      for (const sx of [-14.4, 14.4]) for (const sz of [2.0, -8.0]) { const post = new T.Mesh(new T.CylinderGeometry(0.42, 0.52, 10.2, 8), twood); post.position.set(sx, 5.1, sz); tstage.add(post); }
      const roofT = new T.Mesh(new T.ConeGeometry(20.0, 8.2, 8), tThatch); roofT.position.set(0, 14.2, -3); tstage.add(roofT);
      const roofT2 = new T.Mesh(new T.ConeGeometry(6.2, 3.2, 8), tThatchD); roofT2.position.set(0, 19.2, -3); tstage.add(roofT2);
      // 무대 배경막 — 통가 바다·초록 섬·붉은 통가 국기 십자 문양 + LAKALAKA · TONGA
      {
        const W = 1024, H = 400; const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
        const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0f4f9e'); gr.addColorStop(0.5, '#2fb8c8'); gr.addColorStop(1, '#0f8a7a'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
        x.fillStyle = '#1f8a52'; for (const [bx, bh] of [[140, 240], [340, 310], [560, 210], [760, 290], [920, 230]]) { x.beginPath(); x.moveTo(bx - 150, H); x.quadraticCurveTo(bx - 30, H - bh, bx, H - bh - 28); x.quadraticCurveTo(bx + 44, H - bh, bx + 170, H); x.closePath(); x.fill(); }
        // 통가 국기 — 붉은 바탕 왼쪽 위 흰 사각형 안의 붉은 십자
        x.fillStyle = '#c8102e'; x.fillRect(W * 0.40, H * 0.10, 200, 124);
        x.fillStyle = '#ffffff'; x.fillRect(W * 0.40, H * 0.10, 88, 66);
        x.fillStyle = '#c8102e'; x.fillRect(W * 0.40 + 34, H * 0.10 + 10, 20, 46); x.fillRect(W * 0.40 + 18, H * 0.10 + 22, 52, 20);
        x.fillStyle = '#0c2a4a'; x.fillRect(0, H * 0.82, W, H * 0.18);
        x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff6d8'; x.strokeStyle = '#0c2a4a'; x.lineWidth = 10;
        x.font = '900 ' + Math.round(H * 0.14) + 'px "Jua","Pretendard","Noto Sans KR",sans-serif';
        x.strokeText('LAKALAKA · TONGA', W / 2, H * 0.36, W * 0.92); x.fillText('LAKALAKA · TONGA', W / 2, H * 0.36, W * 0.92);
        x.fillStyle = '#ffd23e'; x.font = '800 ' + Math.round(H * 0.075) + 'px "Jua","Pretendard","Noto Sans KR",sans-serif';
        x.fillText('TAPA · LALI DRUMS · VAVAʻU 2027', W / 2, H * 0.91, W * 0.92);
        const bt = new T.CanvasTexture(c); bt.encoding = T.sRGBEncoding; bt.anisotropy = 4; bt.needsUpdate = true;
        const back = new T.Mesh(new T.PlaneGeometry(23, 8.6), new T.MeshStandardMaterial({ map: bt, emissiveMap: bt, emissive: new T.Color(0xffffff), emissiveIntensity: 0.5, roughness: 0.9, side: T.DoubleSide })); back.position.set(0, 6.9, -8.0); tstage.add(back);
        const bframe = new T.Mesh(new T.BoxGeometry(23.8, 9.2, 0.4), twoodD); bframe.position.set(0, 6.9, -8.25); tstage.add(bframe);
      }
      // 타파 천 차양 (적토·베이지·짙은 갈색 띠) + 기둥
      const canT = ['#8e4a2a', '#e9d8b4', '#c0553a', '#5a3a24', '#e9d8b4', '#8e4a2a', '#c0553a', '#e9d8b4'];
      const cwT = 32 / canT.length;
      canT.forEach((c, i) => { const m = new T.MeshStandardMaterial({ color: c, roughness: 0.7, side: T.DoubleSide, emissive: new T.Color(c), emissiveIntensity: 0.14 }); const st = new T.Mesh(new T.BoxGeometry(cwT + 0.02, 0.34, 12.0), m); st.position.set(-16 + cwT * (i + 0.5), 12.8, -2.2); tstage.add(st); const sc = new T.Mesh(new T.ConeGeometry(cwT * 0.5, 1.3, 4, 1), m); sc.rotation.y = Math.PI / 4; sc.position.set(-16 + cwT * (i + 0.5), 12.0, 3.8); sc.scale.z = 0.25; tstage.add(sc); });
      for (const sx of [-15.4, 15.4]) for (const sz of [3.0, -8.2]) { const post = new T.Mesh(new T.CylinderGeometry(0.42, 0.5, 11.0, 8), twood); post.position.set(sx, 5.5, sz); tstage.add(post); }
      // 타파 천 아치 — 두 기둥에 타파 천을 감고, 통가 전통 문양 천 아치 간판
      shFestArch({ root: tstage, heightAt: () => 0, extraCols: [] }, [-15.6, 5.6], [15.6, 5.6], { text: 'TAPA · NGATU', sub: '🧵 통가 전통 문양 천 · 라칼라카 축제', bg: '#7a4226', fg: '#fff4dc', border: '#c0553a', h: 9.6, n: 22, cols: ['#8e4a2a', '#e9d8b4', '#c0553a', '#5a3a24', '#ffd23e'], sag: 0.95, size: 0.5 });
      for (const sx of [-15.6, 15.6]) { const wrap = new T.Mesh(new T.BoxGeometry(1.3, 4.6, 1.3), tapaMaterial(0.8, 2.6)); wrap.position.set(sx, 2.6, 5.6); tstage.add(wrap); }
      { const tp = new T.Mesh(new T.PlaneGeometry(7.4, 2.2), tapaMaterial(3, 1)); tp.position.set(0, 10.1, 6.4); tstage.add(tp); }
      // 랄리 북 3대 + 라칼라카 무용수 6명
      for (let i = 0; i < 3; i++) makeLaliDrum(tstage, -9.5 + i * 3.4, 2.0, 2.2 + (i % 2) * 0.8, (i - 1) * 0.25, 1.15, 2.4);
      const dSk = ['#f2e2a8', '#e9d8b4', '#f6d8b0', '#f2e2a8', '#e9d8b4', '#f6d8b0'];
      for (let i = 0; i < 6; i++) { const d = makePolynesianDancer(1.45, dSk[i], '#e9d8b4'); d.position.set(-8.4 + i * 3.36, 2.0, 0.4 + (i % 2) * 1.3); d.rotation.y = 0.26 - i * 0.11; d.rotation.z = Math.sin(i * 1.8) * 0.11; tstage.add(d); }
      // 광장 타파 천 아치 + 폴리네시아 목조 카누 2척 (라군)
      makeTonganCanoe(g2, cx2 - 48, 0.45, cz2 - 18, 0.55, 1.45);
      makeTonganCanoe(g2, cx2 + 54, 0.45, cz2 - 26, -0.65, 1.35);
      makeTonganCanoe(g2, cx2 - 10, gh2(cx2 - 10, cz2 - 20) + 0.45, cz2 - 20, 1.2, 0.85);
      // 타파 천·오타 이카·카바·공예 노점
      const mSigns2 = [
        ['OTA IKA · TONGA', '🐟 통가 오타 이카 · 코코넛 라임', ['#c0553a', '#e9d8b4', '#5a3a24'], '#7a4226'],
        ['TAPA · NGATU', '🧵 통가 전통 문양 천 · 조각', ['#8e4a2a', '#e9d8b4', '#ffd23e'], '#3f2a1a'],
        ['FAIKAVA · TONGA', '🥥 통가 전통 카바 · 코코넛', ['#2f8a6a', '#e9d8b4', '#c0553a'], '#1f5a4a'],
      ];
      for (let i = 0; i < 3; i++) { const sx = cx2 + [-34, 0, 34][i], sz = cz2 - 40; makeHarborStall(g2, sx, gh2(sx, sz), sz, 0, 8.4, mSigns2[i][2], makeSignTexture(mSigns2[i][0], { bg: mSigns2[i][3], fg: '#fff4d8', border: '#e9d8b4', sub: mSigns2[i][1], w: 1024, h: 192, size: 78, subSize: 40 })); }
      // 한복판 가랜드(타파 사각 천 깃발) 2줄 + 꽃·판다누스 깃발
      const tapaPole1 = gh2(cx2 - 46, cz2 - 46) + 18.2, tapaPole2 = gh2(cx2 + 46, cz2 - 46) + 18.2;
      for (const px of [cx2 - 46, cx2 + 46]) { const pole = new T.Mesh(new T.CylinderGeometry(0.35, 0.45, 19, 6), new T.MeshStandardMaterial({ color: '#c0553a', roughness: 0.7 })); pole.position.set(px, gh2(px, cz2 - 46) + 9.4, cz2 - 46); g2.add(pole); }
      makeHarborPennants(g2, [cx2 - 46, tapaPole1, cz2 - 46], [cx2 + 46, tapaPole2, cz2 - 46], 2.4, 30, 2.0, ['#c0553a', '#e9d8b4', '#5a3a24', '#ffd23e', '#8e4a2a']);
      makeHarborPennants(g2, [cx2 - 46, tapaPole1 - 1.8, cz2 - 38], [cx2 + 46, tapaPole2 - 1.8, cz2 - 38], 2.2, 30, 1.8, ['#e9d8b4', '#c0553a', '#5a3a24', '#ffd23e']);
      g2.add(makeSurfArc(cx2, cz2, R2 * 1.56, 26 * DEG, 62 * DEG, 2.8, 0.36, 0.58));
      g2.add(makeSurfArc(cx2, cz2, R2 * 1.72, 32 * DEG, 50 * DEG, 2.1, 0.34, 0.40));
      buildRocks(g2, 233, [[cx2 + 52, cz2 - 64], [cx2 - 56, cz2 - 52], [cx2 + 4, cz2 + 70]], 40, 14, 2.3, 4.8, 0.3, ['#8a8478', '#9a9488', '#7a7468']);
      buildTrees(g2, 234, cx2 + 2, cz2 + 2, 34, R2 * 0.76, R2 * 0.76, gh2, 28, true, false, false, false, false, false, false, false, true);

      // ---- FIJI (NADI / MAMANUCA · BULA! welcome arch, kava ceremony bure, hibiscus, beach market) ----
      const P3 = SPAC_PORTS[2]; const cx3 = P3.x, cz3 = P3.z, R3 = P3.R, H3 = P3.H;
      const g3 = new T.Group(); spacGroup.add(g3);
      const land3 = makeLand(R3, H3, '#4fa45e', '#347a52', 6.2); land3.position.set(cx3, -1.8, cz3); g3.add(land3);
      const beach3 = new T.Mesh(new T.CylinderGeometry(R3 * 1.22, R3 * 1.29, 1.8, 48, 1, true), new T.MeshStandardMaterial({ color: '#fbeab6', roughness: 1, side: T.DoubleSide })); beach3.position.set(cx3, -0.8, cz3); g3.add(beach3);
      const lagoon3 = new T.Mesh(new T.RingGeometry(R3 * 1.32, R3 * 1.94, 64, 1), new T.MeshBasicMaterial({ color: 0x1fe6d8, transparent: true, opacity: 0.34, depthWrite: false, side: T.DoubleSide })); lagoon3.rotation.x = -Math.PI / 2; lagoon3.position.set(cx3, 0.30, cz3); g3.add(lagoon3);
      const gh3 = landHeightFn(cx3, cz3, R3, H3); islandH.push(gh3);
      const hillF1 = makeShield(52, 30, '#4f9a5c', '#357048', 2.8, 1); hillF1.position.set(cx3 - 30, -1.8, cz3 - 82); g3.add(hillF1);
      const hillF2 = makeIndianPeak(30, 40, '#4f9a5c', '#3f6f4c', 4.2, false); hillF2.position.set(cx3 + 40, -1.8, cz3 - 74); g3.add(hillF2);
      buildVillage(g3, 240, cx3 - 14, cz3 - 60, 22, 36, 20, gh3, 'spacfiji');
      buildVillage(g3, 241, cx3 + 30, cz3 - 62, 12, 22, 14, gh3, 'spacfiji');
      // BULA! 환영 아치 (광장 입구)
      const bz3 = cz3 - 38; const by3 = gh3(cx3, bz3);
      makeBulaArch(g3, cx3, by3 - 0.05, bz3, 13.5, 9.8);
      // 카바 세리머니 오두막 2동
      makeKavaHut(g3, cx3 + 32, gh3(cx3 + 32, cz3 - 44) - 0.02, cz3 - 44, -0.55, 1.0);
      makeKavaHut(g3, cx3 - 32, gh3(cx3 - 32, cz3 - 42) - 0.02, cz3 - 42, 0.55, 0.86);
      // 컬러풀 남태평양 비치 마켓 — 노점 3동
      const mSigns3 = [
        ['NADI BEACH MARKET', '🌺 피지 비치 마켓 · 코코넛 · 과일', ['#ffd23e', '#1fb8c8', '#ff5a8a'], '#0f7a6a'],
        ['KOKODA · FRESH FISH', '🐟 피지 코코다 · 생선 · 타로', ['#1fb8c8', '#fff0c4', '#ff8a3c'], '#0f5a7a'],
        ['HIBISCUS · CRAFT', '🌺 히비스커스 · 우쿨렐레 · 공예', ['#ff5a8a', '#ffd23e', '#2fa84f'], '#a03a5a'],
      ];
      for (let i = 0; i < 3; i++) { const sx = cx3 + [-34, 0, 34][i], sz = cz3 - 50; makeHarborStall(g3, sx, gh3(sx, sz), sz, 0, 8.4, mSigns3[i][2], makeSignTexture(mSigns3[i][0], { bg: mSigns3[i][3], fg: '#fff6d8', border: '#ffd23e', sub: mSigns3[i][1], w: 1024, h: 192, size: 78, subSize: 40 })); }
      // 히비스커스 꽃 장식 — 광장 가장자리·아치 옆·비치에 활짝
      const hibCols = ['#ff3f6a', '#ff5a8a', '#ff7a3c', '#e83a5a'];
      const addHibBush = (px, pz, sc, ci) => {
        const y0 = gh3(px, pz);
        const leafM = new T.MeshStandardMaterial({ color: '#2f8a4a', roughness: 0.85, emissive: new T.Color('#124a22'), emissiveIntensity: 0.2 });
        for (let k = 0; k < 4; k++) { const lf = new T.Mesh(new T.SphereGeometry(0.58, 8, 6), leafM); lf.scale.set(1.2, 0.6, 1.0); lf.position.set(px + Math.cos(k * 1.7) * 0.7, y0 + 0.45 + (k % 2) * 0.2, pz + Math.sin(k * 1.7) * 0.7); g3.add(lf); }
        for (let k = 0; k < 3; k++) makeHibiscus(g3, px + Math.cos(k * 2.1 + ci) * 0.9, y0 + 0.95 + (k % 2) * 0.35, pz + Math.sin(k * 2.1 + ci) * 0.9, 0.85, hibCols[(ci + k) % hibCols.length], [0.2, k * 1.3, 0.1]);
      };
      for (let i = 0; i < 8; i++) { const a = (18 + i * 16) * DEG, rr = R3 * 1.07; addHibBush(cx3 + Math.cos(a) * rr, cz3 + Math.sin(a) * rr, 1, i); }
      for (const [hx, hz] of [[-20, -32], [20, -32], [-25, -46], [25, -48], [-42, -36], [42, -36]]) addHibBush(cx3 + hx, cz3 + hz, 1, hx + hz);
      for (const [hx, hz] of [[-16, -44], [16, -44]]) makeHibiscus(g3, cx3 + hx, gh3(cx3 + hx, cz3 + hz) + 4.4, cz3 + hz, 1.25, '#ff3f6a', [0, hx * 0.05, 0]);
      // 깃발 가랜드 (핑크·터콰이즈·옐로·화이트)
      for (const px of [cx3 - 46, cx3 + 46]) { const pole = new T.Mesh(new T.CylinderGeometry(0.35, 0.45, 20, 6), new T.MeshStandardMaterial({ color: '#f4ead2', roughness: 0.7 })); pole.position.set(px, gh3(px, cz3 - 46) + 9.4, cz3 - 46); g3.add(pole); }
      const lpy3 = gh3(cx3, cz3 - 46) + 18.4;
      makeHarborPennants(g3, [cx3 - 46, lpy3, cz3 - 46], [cx3 + 46, lpy3, cz3 - 46], 2.4, 30, 2.0, ['#ff5a8a', '#ffd23e', '#1fb8c8', '#ffffff', '#ff8a3c', '#2fa84f']);
      makeHarborPennants(g3, [cx3 - 46, lpy3 - 1.8, cz3 - 38], [cx3 + 46, lpy3 - 1.8, cz3 - 38], 2.2, 30, 1.8, ['#1fb8c8', '#ffd23e', '#ff5a8a', '#ffffff', '#2fa84f']);
      // 비치 파라솔 · 파도 · 바위 · 야자수
      const bCols3 = [['#ff5a8a', '#ffd23e'], ['#1fb8c8', '#ffffff'], ['#ffd23e', '#2fa84f'], ['#ff8a3c', '#ff5a8a']];
      for (let i = 0; i < 4; i++) { const a = (28 + i * 12) * DEG, rr = R3 * 1.12; const ux = cx3 + Math.cos(a) * rr, uz = cz3 + Math.sin(a) * rr; const um = makeFrevoUmbrella(2.6 + (i % 2) * 0.3, bCols3[i], '#f4ead2'); um.position.set(ux, gh3(cx3, cz3) - 0.2 + 3.3, uz); um.rotation.z = 0.1 * ((i % 3) - 1); g3.add(um); }
      g3.add(makeSurfArc(cx3, cz3, R3 * 1.56, 26 * DEG, 62 * DEG, 2.8, 0.36, 0.58));
      g3.add(makeSurfArc(cx3, cz3, R3 * 1.72, 32 * DEG, 50 * DEG, 2.1, 0.34, 0.40));
      buildRocks(g3, 242, [[cx3 + 52, cz3 - 64], [cx3 - 56, cz3 - 52], [cx3 + 4, cz3 + 72]], 40, 14, 2.3, 4.8, 0.3, ['#4f5248', '#5f6258', '#444840']);
      buildTrees(g3, 243, cx3 + 2, cz3 + 2, 38, R3 * 0.76, R3 * 0.76, gh3, 29, true, false, false, false, false, false, false, false, true);
    }

    /* ---------- reef rocks (hazards, visible) ---------- */
    function buildReefRocks(list, parent) {
      const g = new T.Group(); parent.add(g);
      const geo = new T.DodecahedronGeometry(1, 0);
      const mat = new T.MeshStandardMaterial({ color: 0x4a4744, roughness: 0.95 });
      const mesh = new T.InstancedMesh(geo, mat, list.length * 3);
      const dummy = new T.Object3D();
      list.forEach((r, i) => {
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
    buildReefRocks(REEFS, islandGroup);
    buildReefRocks(OKINAWA_REEFS, okiGroup);
    buildReefRocks(TAIWAN_REEFS, twGroup);
    buildReefRocks(SOUTHCHINA_REEFS, scsGroup);
    buildReefRocks(INDIAN_REEFS, indianGroup);
    buildReefRocks(SA_REEFS, saGroup);
    buildReefRocks(SAT_REEFS, satGroup);
    buildReefRocks(CB_REEFS, cbGroup);
    buildReefRocks(EPAC_REEFS, epacGroup);
    buildReefRocks(SPAC_REEFS, spacGroup);

    /* ---------- buoys ---------- */
    const buoys = [];
    {
      const defs = [
        [70, 82, 0xd94a36], [38, -38, 0x3d9a6a], [668, 236, 0xd94a36], [660, 96, 0x3d9a6a],
        [452, -752, 0xd94a36], [320, -770, 0x3d9a6a],
        [20250, 660, 0xd94a36], [19940, 470, 0x3d9a6a], [19040, 860, 0xd94a36], [18780, 1090, 0x3d9a6a],
        [40324, 610, 0xd94a36], [39480, 282, 0x3d9a6a], [38504, 836, 0xd94a36], [40000, 520, 0x3d9a6a],
        [60332, 578, 0xd94a36], [59412, 306, 0x3d9a6a], [58352, 806, 0xd94a36], [59700, 520, 0x3d9a6a],
        [80538, 1716, 0xd94a36], [79870, 1854, 0x3d9a6a], [77968, 14, 0xd94a36], [78420, 220, 0x3d9a6a],
        [100388, 690, 0xd94a36], [100236, 1134, 0x3d9a6a], [98290, 2646, 0xd94a36], [98060, 2820, 0x3d9a6a],
        [120560, 2086, 0xd94a36], [120500, 1900, 0x3d9a6a], [118410, 176, 0xd94a36], [118200, 806, 0x3d9a6a],
        [140300, 872, 0xd94a36], [140296, 762, 0x3d9a6a], [140372, 472, 0xd94a36], [140344, 588, 0x3d9a6a], [137648, 1242, 0xd94a36], [137588, 1348, 0x3d9a6a],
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
      // v20261230-1: 역광(등대 쪽)을 향할 때도 따뜻한 크림/우드 갑판 색이 살아 보이도록 약한 웜 emissive + 살짝 높은 roughness
      const deckMat = new T.MeshStandardMaterial({ map: deckTex, roughness: 0.74, metalness: 0.02, emissive: new T.Color('#7a5632'), emissiveIntensity: 0.17 });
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
      const hatchFrame = new T.Mesh(new T.BoxGeometry(1.36, 0.05, 1.0), MAT.chrome);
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
        const proc = [];
        const body = new T.Mesh(new T.SphereGeometry(0.5, 12, 9), mat); body.scale.set(0.62, 0.6, 2.5); g.add(body); proc.push(body);
        const bel = new T.Mesh(new T.SphereGeometry(0.46, 10, 8), belly); bel.scale.set(0.56, 0.42, 2.2); bel.position.y = -0.16; g.add(bel); proc.push(bel);
        const fin = new T.Mesh(new T.ConeGeometry(0.24, 0.62, 4), mat); fin.position.set(0, 0.5, 0.1); fin.rotation.x = 0.3; fin.scale.set(0.35, 1, 1); g.add(fin); proc.push(fin);
        const snout = new T.Mesh(new T.CylinderGeometry(0.1, 0.17, 0.55, 6), mat); snout.rotation.x = Math.PI / 2; snout.position.z = -1.42; g.add(snout); proc.push(snout);
        const tail = new T.Mesh(new T.ConeGeometry(0.55, 0.5, 4), mat); tail.rotation.x = -Math.PI / 2; tail.position.z = 1.35; tail.scale.set(1.4, 1, 0.25); g.add(tail); proc.push(tail);
        const fl = new T.Mesh(new T.ConeGeometry(0.2, 0.6, 4), mat); fl.rotation.z = 1.2; fl.position.set(0.42, -0.15, -0.35); fl.scale.z = 0.3; g.add(fl); proc.push(fl);
        const fr = new T.Mesh(new T.ConeGeometry(0.2, 0.6, 4), mat); fr.rotation.z = -1.2; fr.position.set(-0.42, -0.15, -0.35); fr.scale.z = 0.3; g.add(fr); proc.push(fr);
        g.visible = false; dolphinGroup.add(g);
        dolphins.push({ g, proc, side: i % 2 ? 1 : -1, offset: 6.5 + i * 1.4, fwd: -4 + i * 2.4, phase: i * 1.15, speed: 1.0 + (i % 3) * 0.12 });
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
        const proc = [];
        const body = new T.Mesh(new T.SphereGeometry(0.42, 10, 8), mat); body.scale.set(0.9, 0.75, 1.35); g.add(body); proc.push(body);
        const head = new T.Mesh(new T.SphereGeometry(0.3, 10, 8), mat2); head.position.set(0, 0.3, -0.55); head.scale.set(1, 0.95, 1.1); g.add(head); proc.push(head);
        const snout = new T.Mesh(new T.SphereGeometry(0.13, 8, 6), mat2); snout.position.set(0, 0.22, -0.86); g.add(snout); proc.push(snout);
        [[-0.12, 0.42, -0.77], [0.12, 0.42, -0.77]].forEach(([x, y, z]) => {
          const eye = new T.Mesh(new T.SphereGeometry(0.045, 6, 5), new T.MeshBasicMaterial({ color: 0x0a0d10 })); eye.position.set(x, y, z); g.add(eye); proc.push(eye);
        });
        const fl = new T.Mesh(new T.ConeGeometry(0.16, 0.5, 4), mat); fl.rotation.z = 1.4; fl.position.set(0.4, -0.1, 0.2); fl.scale.z = 0.35; g.add(fl); proc.push(fl);
        const fr = new T.Mesh(new T.ConeGeometry(0.16, 0.5, 4), mat); fr.rotation.z = -1.4; fr.position.set(-0.4, -0.1, 0.2); fr.scale.z = 0.35; g.add(fr); proc.push(fr);
        g.visible = false; sealGroup.add(g);
        seals.push({ g, proc, a: i * 1.3, r: 6.5 + (i % 3) * 1.8, ph: i * 1.9 });
      }
    }

    // --- whale (sculpted CC0 humpback GLB + procedural lofted fallback, Ghibli pastel watercolor palette) ---
    const whaleGroup = new T.Group(); whaleGroup.visible = false; whaleGroup.rotation.order = 'YXZ'; scene.add(whaleGroup);
    let whaleBody, whaleTail, whaleShadow, whaleSpoutY = 1.75;
    let whaleMat, whaleFinMat, whaleRimMat, whaleRimBody = null, whaleGlowLight = null;
    const whaleBellySprites = [], whaleHaloSprites = [];
    const WHALE_BODY_EMIS = new T.Color('#557591'), WHALE_FIN_EMIS = new T.Color('#6f8ea4');
    // ---- sculpted humpback state (mint.gg CC0 1.0 Universal — humpback-whale.glb) ----
    const WHALE_LEN = 12.0;                              // heroic humpback length in metres
    const WHALE_GLB_EMIS = new T.Color('#233c52');
    const whaleProcParts = [];                           // procedural lofted parts -> hidden once the sculpt arrives
    const whaleGlbMats = [];
    let whaleGlbReady = false;
    const whaleGlbBio = {
      uBio: { value: 0 }, uBioCol: { value: new T.Color('#3ff6ff') }, uBioCol2: { value: new T.Color('#9a6bff') },
      uRimInt: { value: 0 }, uTailWave: { value: 0 }, uTailAmp: { value: 0.15 },
    };
    // razor-tight additive fresnel shell built from the exact sculpted geometry (never a mismatched ellipsoid)
    const whaleGlbRimMat = new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, side: T.BackSide,
      uniforms: {
        uColA: whaleGlbBio.uBioCol, uColB: whaleGlbBio.uBioCol2, uInt: whaleGlbBio.uRimInt,
        uTailWave: whaleGlbBio.uTailWave, uTailAmp: whaleGlbBio.uTailAmp,
      },
      vertexShader: `uniform float uTailWave; uniform float uTailAmp; varying vec3 vN; varying vec3 vV; varying vec3 vP;
        void main(){
          vec3 p = position;
          float tailW = smoothstep(-0.26, -0.90, position.z);
          p.y += sin(uTailWave - position.z * 5.2) * tailW * tailW * uTailAmp;
          p.x += sin(uTailWave * 0.5 - position.z * 2.4) * tailW * 0.022;
          p += normalize(normal) * 0.016;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vP = position;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `uniform vec3 uColA; uniform vec3 uColB; uniform float uInt; varying vec3 vN; varying vec3 vV; varying vec3 vP;
        void main(){
          float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2);
          float belly = smoothstep(0.28, -0.42, vP.y);
          vec3 c = mix(uColA, uColB, clamp(belly * 0.6 + 0.22 * sin(vP.z * 2.4 + vV.x * 3.0), 0.0, 1.0));
          float a = rim * uInt;
          gl_FragColor = vec4(c * a, 1.0);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }`,
    });
    function applyWhaleBio(material) {
      // inject localized bioluminescence into the standard PBR material: dark dorsal stays sculpted,
      // white throat grooves / scalloped flipper edges / fresnel silhouette ignite with the Life-of-Pi glow
      material.onBeforeCompile = (shader) => {
        shader.uniforms.uBio = whaleGlbBio.uBio;
        shader.uniforms.uBioCol = whaleGlbBio.uBioCol;
        shader.uniforms.uBioCol2 = whaleGlbBio.uBioCol2;
        shader.uniforms.uTailWave = whaleGlbBio.uTailWave;
        shader.uniforms.uTailAmp = whaleGlbBio.uTailAmp;
        shader.vertexShader = `uniform float uTailWave; uniform float uTailAmp;
          varying vec3 vBioPos; varying vec3 vBioN; varying vec3 vBioV;
          ` + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          {
            float tailW = smoothstep(-0.26, -0.90, position.z);
            transformed.y += sin(uTailWave - position.z * 5.2) * tailW * tailW * uTailAmp;
            transformed.x += sin(uTailWave * 0.5 - position.z * 2.4) * tailW * 0.022;
            vBioPos = position;
            vBioN = normalize(normalMatrix * normal);
            vBioV = normalize(-(modelViewMatrix * vec4(transformed, 1.0)).xyz);
          }`);
        shader.fragmentShader = `uniform float uBio; uniform vec3 uBioCol; uniform vec3 uBioCol2;
          varying vec3 vBioPos; varying vec3 vBioN; varying vec3 vBioV;
          ` + shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          {
            float bioLum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
            vec3 bn = normalize(vBioN);
            vec3 bv = normalize(vBioV);
            float rim = pow(1.0 - clamp(abs(dot(bn, bv)), 0.0, 1.0), 2.35);
            float dorsal = smoothstep(-0.05, 0.62, bn.y);
            float ventral = smoothstep(0.18, -0.42, vBioPos.y);
            float whiteMask = smoothstep(0.34, 0.86, bioLum);
            float throat = whiteMask * ventral * smoothstep(-0.15, 0.25, vBioPos.z) * (1.0 - smoothstep(0.78, 0.96, vBioPos.z));
            vec3 bioC = mix(uBioCol, uBioCol2, clamp(whiteMask * 0.5 + throat * 0.5 + 0.18 * sin(vBioPos.z * 7.0 + vBioV.x * 3.0), 0.0, 1.0));
            float amt = uBio * (rim * 1.45 + whiteMask * 0.46 + throat * 0.85 + ventral * 0.16 - dorsal * 0.22);
            totalEmissiveRadiance += bioC * max(amt, 0.0);
          }`);
      };
      material.customProgramCacheKey = () => 'yw-whale-bio-v1';
    }
    {
      const W_TOP = new T.Color('#42607f'), W_SIDE = new T.Color('#6f8ca4'), W_BELLY = new T.Color('#e6ecee'), W_CREAM = new T.Color('#f4ecd8');
      whaleMat = new T.MeshStandardMaterial({
        vertexColors: true, roughness: 0.78, metalness: 0.0,
        emissive: new T.Color('#557591'), emissiveIntensity: 0.30,
      });
      whaleFinMat = new T.MeshStandardMaterial({
        vertexColors: true, roughness: 0.8, metalness: 0.0, side: T.DoubleSide,
        emissive: new T.Color('#6f8ea4'), emissiveIntensity: 0.30,
      });
      // bioluminescent fresnel rim shell (Life-of-Pi breach aura) — invisible until the glow animates it
      whaleRimMat = new T.ShaderMaterial({
        transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false,
        uniforms: { uColA: { value: new T.Color('#3ff6ff') }, uColB: { value: new T.Color('#b07bff') }, uInt: { value: 0 } },
        vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vP;
          void main(){ vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `uniform vec3 uColA; uniform vec3 uColB; uniform float uInt; varying vec3 vN; varying vec3 vV; varying vec3 vP;
          void main(){
            float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.3);
            float belly = smoothstep(0.35, -0.85, vP.y);
            vec3 c = mix(uColA, uColB, clamp(belly * 0.8 + 0.35 * sin(vP.z * 1.3 + vV.x * 4.0), 0.0, 1.0));
            float a = (rim * 1.05 + belly * 0.40) * uInt;
            gl_FragColor = vec4(c * a, 1.0);
            #include <tonemapping_fragment>
            #include <encodings_fragment>
          }`,
      });

      // ---- lofted body: nose toward -Z, peduncle toward +Z ----
      const PROF = [
        // [z, rx, ry, yc]
        [-6.55, 0.03, 0.04, -0.30],
        [-6.35, 0.42, 0.34, -0.24],
        [-5.85, 0.78, 0.62, -0.16],
        [-5.15, 1.02, 0.88, -0.08],
        [-4.20, 1.20, 1.08, -0.02],
        [-3.00, 1.31, 1.24, 0.02],
        [-1.60, 1.32, 1.32, 0.03],
        [-0.20, 1.20, 1.30, 0.02],
        [1.00, 0.98, 1.14, 0.02],
        [1.90, 0.70, 0.88, 0.03],
        [2.70, 0.42, 0.58, 0.04],
        [3.30, 0.24, 0.36, 0.05],
        [3.80, 0.14, 0.22, 0.06],
      ];
      const crs = (p0, p1, p2, p3, t) => {
        const t2 = t * t, t3 = t2 * t;
        return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
      };
      {
        const RN = 46, RAD = 32;
        const pos = new Float32Array(RN * RAD * 3), col = new Float32Array(RN * RAD * 3);
        const idx = [];
        const cc = new T.Color();
        for (let j = 0; j < RN; j++) {
          const u = j / (RN - 1) * (PROF.length - 1);
          const i0 = Math.min(PROF.length - 2, Math.floor(u)), tt = u - i0;
          const P0 = PROF[Math.max(0, i0 - 1)], P1 = PROF[i0], P2 = PROF[i0 + 1], P3 = PROF[Math.min(PROF.length - 1, i0 + 2)];
          const z = crs(P0[0], P1[0], P2[0], P3[0], tt);
          const rx = Math.max(0.015, crs(P0[1], P1[1], P2[1], P3[1], tt));
          const ry = Math.max(0.015, crs(P0[2], P1[2], P2[2], P3[2], tt));
          const yc = crs(P0[3], P1[3], P2[3], P3[3], tt);
          // flatter rostrum toward the nose
          const headFlat = lerp(0.72, 1.0, smooth(-6.3, -4.1, z));
          const headWide = lerp(1.16, 1.0, smooth(-6.3, -4.3, z));
          for (let k = 0; k < RAD; k++) {
            const ph = (k / RAD) * Math.PI * 2;
            const sp = Math.sin(ph), cp = Math.cos(ph);
            const rx2 = rx * headWide;
            const ry2 = ry * (cp > 0 ? headFlat : 1.0);
            const x = rx2 * sp;
            const y = yc + ry2 * cp;
            const o = (j * RAD + k) * 3;
            pos[o] = x; pos[o + 1] = y; pos[o + 2] = z;
            // ---- watercolor vertex gradient: slate back -> misty side -> cream pleated belly ----
            const tY = cp;
            cc.copy(W_SIDE);
            if (tY > 0) cc.lerp(W_TOP, smooth(0.04, 0.72, tY));
            else cc.lerp(W_BELLY, smooth(0.06, 0.62, -tY));
            if (tY < -0.5) cc.lerp(W_CREAM, smooth(-0.5, -0.95, tY) * 0.55);
            // throat pleats: lengthwise grooves from chin to navel
            const pleatK = smooth(-0.22, -0.58, tY) * smooth(-5.95, -5.1, z) * (1 - smooth(-0.9, 0.4, z));
            if (pleatK > 0.001) {
              const pleat = 0.5 + 0.5 * Math.sin(ph * 27.0);
              cc.multiplyScalar(1 - 0.15 * pleat * pleatK);
              cc.lerp(W_CREAM, 0.10 * (1 - pleat) * pleatK);
            }
            if (tY > 0.25) { const mott = 0.94 + 0.06 * Math.sin(z * 1.6 + ph * 3.0); cc.multiplyScalar(mott); }
            col[o] = cc.r; col[o + 1] = cc.g; col[o + 2] = cc.b;
          }
        }
        for (let j = 0; j < RN - 1; j++) for (let k = 0; k < RAD; k++) {
          const k2 = (k + 1) % RAD;
          const a = j * RAD + k, b = j * RAD + k2, c = (j + 1) * RAD + k, d = (j + 1) * RAD + k2;
          idx.push(a, c, b, b, c, d);
        }
        const bg = new T.BufferGeometry();
        bg.setAttribute('position', new T.BufferAttribute(pos, 3));
        bg.setAttribute('color', new T.BufferAttribute(col, 3));
        bg.setIndex(idx); bg.computeVertexNormals();
        // weld-like smoothing across the closed seam: average the two seam normals
        {
          const nrm = bg.attributes.normal;
          for (let j = 0; j < RN; j++) {
            const a = j * RAD, b = j * RAD + RAD - 1;
            const nx = nrm.getX(a) + nrm.getX(b), ny = nrm.getY(a) + nrm.getY(b), nz = nrm.getZ(a) + nrm.getZ(b);
            const l = Math.hypot(nx, ny, nz) || 1;
            nrm.setXYZ(a, nx / l, ny / l, nz / l); nrm.setXYZ(b, nx / l, ny / l, nz / l);
          }
        }
        whaleBody = new T.Mesh(bg, whaleMat); whaleBody.frustumCulled = false; whaleGroup.add(whaleBody); whaleProcParts.push(whaleBody);
        whaleRimBody = new T.Mesh(bg, whaleRimMat); whaleRimBody.scale.setScalar(1.05); whaleRimBody.frustumCulled = false; whaleRimBody.renderOrder = 24; whaleGroup.add(whaleRimBody); whaleProcParts.push(whaleRimBody);
      }

      // ---- small hooked dorsal fin on a gentle ridge ----
      {
        const s = new T.Shape();
        s.moveTo(-0.52, 0.0);
        s.quadraticCurveTo(-0.18, 0.14, 0.18, 0.56);
        s.quadraticCurveTo(0.45, 0.40, 0.66, 0.0);
        s.closePath();
        const g = new T.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1, steps: 1, curveSegments: 8 });
        g.translate(0, 0, -0.07);
        g.rotateY(-Math.PI / 2);          // shape x -> world z, thickness -> world x
        g.computeVertexNormals();
        const p = g.attributes.position, n = p.count, ca = new Float32Array(n * 3), tc = new T.Color();
        for (let i = 0; i < n; i++) {
          tc.copy(W_SIDE).lerp(W_TOP, smooth(0.05, 0.50, p.getY(i)));
          ca[i * 3] = tc.r; ca[i * 3 + 1] = tc.g; ca[i * 3 + 2] = tc.b;
        }
        g.setAttribute('color', new T.BufferAttribute(ca, 3));
        const fin = new T.Mesh(g, whaleMat); fin.position.set(0, 1.02, 0.72); whaleGroup.add(fin); whaleProcParts.push(fin);
      }

      // ---- long sweeping pectoral fins (humpback flippers) ----
      function buildPectoral(side) {
        const NS = 16, NV = 6;
        const pos = [], col = [], idx = [];
        const cA = new T.Color('#a9c0d1'), cB = new T.Color('#e9eef0'), cc = new T.Color();
        const cdir = new T.Vector3(side * 0.20, -0.20, 1.0).normalize();
        for (let i = 0; i <= NS; i++) {
          const s = i / NS;
          const px = side * (1.05 + 2.75 * Math.sin(s * Math.PI * 0.62) / Math.sin(Math.PI * 0.62));
          const py = -0.50 - 1.05 * Math.sin(s * Math.PI * 0.78) + 0.55 * s * s + 0.10 * s;
          const pz = -3.60 + 3.30 * s - 1.40 * s * s;
          // knobby tubercles on the leading edge
          const halfW = (0.52 * Math.pow(Math.sin(Math.PI * (0.10 + 0.85 * s)), 0.65) + 0.03) * (1 + 0.07 * Math.sin(s * 36));
          for (let k = 0; k <= NV; k++) {
            const v = k / NV - 0.5;
            const x = px + cdir.x * halfW * 2 * v;
            const y = py + cdir.y * halfW * 2 * v + Math.sin(v * Math.PI) * 0.07;
            const z = pz + cdir.z * halfW * 2 * v;
            pos.push(x, y, z);
            cc.copy(cA).lerp(cB, clamp(smooth(0.12, 0.95, s) * 0.8 + Math.abs(v) * 0.25, 0, 1));
            col.push(cc.r, cc.g, cc.b);
          }
        }
        for (let i = 0; i < NS; i++) for (let k = 0; k < NV; k++) {
          const a = i * (NV + 1) + k, b = a + 1, c = a + (NV + 1), d = c + 1;
          idx.push(a, c, b, b, c, d);
        }
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
        g.setIndex(idx); g.computeVertexNormals();
        const m = new T.Mesh(g, whaleFinMat); m.frustumCulled = false; return m;
      }
      const pectR = buildPectoral(1), pectL = buildPectoral(-1);
      whaleGroup.add(pectR); whaleGroup.add(pectL); whaleProcParts.push(pectR, pectL);

      // ---- wide curved fluke on a pivoting peduncle ----
      whaleTail = new T.Group(); whaleTail.position.set(0, 0.06, 2.85);
      {
        const s = new T.Shape();
        s.moveTo(0, 0.42);
        s.bezierCurveTo(0.70, 0.48, 1.60, 0.86, 2.35, 1.58);
        s.bezierCurveTo(1.86, 1.98, 1.05, 1.96, 0.22, 1.55);
        s.quadraticCurveTo(0.05, 1.40, 0.0, 1.20);
        s.quadraticCurveTo(-0.05, 1.40, -0.22, 1.55);
        s.bezierCurveTo(-1.05, 1.96, -1.86, 1.98, -2.35, 1.58);
        s.bezierCurveTo(-1.60, 0.86, -0.70, 0.48, 0.0, 0.42);
        s.closePath();
        const g = new T.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.05, bevelSegments: 2, steps: 1, curveSegments: 10 });
        g.rotateX(Math.PI / 2);   // shape y -> world z, thickness -> y
        g.translate(0, 0.08, 0);
        g.computeVertexNormals();
        const p = g.attributes.position, nr = g.attributes.normal, n = p.count, ca = new Float32Array(n * 3);
        const upC = new T.Color('#6d8aa2'), dnC = new T.Color('#dbe6ea'), sdC = new T.Color('#9db6c8'), tc = new T.Color();
        for (let i = 0; i < n; i++) {
          const ny = nr.getY(i);
          tc.copy(sdC);
          if (ny > 0.2) tc.lerp(upC, smooth(0.2, 0.8, ny)); else if (ny < -0.2) tc.lerp(dnC, smooth(-0.2, -0.8, ny));
          ca[i * 3] = tc.r; ca[i * 3 + 1] = tc.g; ca[i * 3 + 2] = tc.b;
        }
        g.setAttribute('color', new T.BufferAttribute(ca, 3));
        const fl = new T.Mesh(g, whaleMat); fl.frustumCulled = false; whaleTail.add(fl);
        const rimTail = new T.Mesh(g, whaleRimMat); rimTail.scale.setScalar(1.06); rimTail.frustumCulled = false; rimTail.renderOrder = 24; whaleTail.add(rimTail);
      }
      whaleGroup.add(whaleTail); whaleProcParts.push(whaleTail);

      // ---- soft eyes ----
      const eyeMat = new T.MeshStandardMaterial({ color: 0x2f3f4c, roughness: 0.5, emissive: 0x22303c, emissiveIntensity: 0.3 });
      [-1, 1].forEach((sg) => { const e = new T.Mesh(new T.SphereGeometry(0.10, 10, 8), eyeMat); e.position.set(sg * 1.10, -0.02, -4.85); whaleGroup.add(e); whaleProcParts.push(e); });

      whaleShadow = new T.Mesh(new T.CircleGeometry(7, 24), new T.MeshBasicMaterial({ color: 0x061c26, transparent: true, opacity: 0.35, depthWrite: false }));
      whaleShadow.rotation.x = -Math.PI / 2; whaleShadow.position.y = 0.06; whaleShadow.scale.set(0.86, 1.55, 1); scene.add(whaleShadow); whaleShadow.visible = false;
      // ---- breach aura dressing: soft belly bioluminescence sprites + cyan point light (opacity 0 until the breach) ----
      {
        const mkGlow = (hex, sc) => {
          const m = new T.SpriteMaterial({ map: glowTex, color: new T.Color(hex), transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: false });
          const s = new T.Sprite(m); s.scale.set(sc, sc, 1); s.renderOrder = 23; whaleGroup.add(s); return s;
        };
        [[-4.2, 2.9, '#54f4ff'], [-2.6, 3.6, '#5df0ff'], [-1.0, 3.8, '#7fe6ff'], [0.5, 3.4, '#7d9bff'], [1.9, 2.6, '#a07dff']].forEach(([z, sc, col]) => {
          const s = mkGlow(col, sc); s.position.set(0, -1.05, z); whaleBellySprites.push(s);
        });
        const h1 = mkGlow('#3fe8ff', 15); h1.position.set(0, 0.2, -0.8); whaleHaloSprites.push(h1);
        const h2 = mkGlow('#b07bff', 11); h2.position.set(0, 0.6, -2.2); whaleHaloSprites.push(h2);
        whaleGlowLight = new T.PointLight(0x55f5ff, 0, 52, 1.6);
        whaleGlowLight.position.set(0, -0.4, -1.4); whaleGroup.add(whaleGlowLight);
      }
      whaleGroup.userData = { spoutT: 0 };
      scene.add(whaleGroup);
    }

    /* ---------- sculpted CC0 humpback whale (mint.gg · CC0 1.0 Universal — humpback-whale.glb) ---------- */
    function setupWhaleGlb(gltf) {
      if (whaleGlbReady || !gltf || !gltf.scene) return;
      gltf.scene.updateMatrixWorld(true);
      const srcMeshes = [];
      gltf.scene.traverse((o) => { if (o.isMesh && o.geometry) srcMeshes.push(o); });
      if (!srcMeshes.length) return;
      const box = new T.Box3().setFromObject(gltf.scene);
      const size = box.getSize(new T.Vector3());
      const ctr = box.getCenter(new T.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z, 0.0001);
      const sc = WHALE_LEN / maxDim;                       // nose-to-fluke length -> 12.8 m
      const model = new T.Group();
      model.name = 'humpback-sculpt';
      // the mint.gg sculpt has its head at +Z; flip the wrapper so the nose points -Z like our breach/swim convention
      model.rotation.y = Math.PI;
      model.scale.setScalar(sc);
      for (const o of srcMeshes) {
        const srcMat = o.material || {};
        const geo = o.geometry.clone();
        geo.applyMatrix4(o.matrixWorld);
        geo.translate(-ctr.x, -ctr.y, -ctr.z);             // body centre sits on the whaleGroup origin
        geo.computeBoundingSphere();
        const mat = new T.MeshStandardMaterial({
          map: srcMat.map || null,
          normalMap: srcMat.normalMap || null,
          color: new T.Color(0xffffff),
          roughness: 0.78, metalness: 0.0,
          emissive: WHALE_GLB_EMIS.clone(), emissiveIntensity: 0.24,
        });
        if (mat.map) { mat.map.encoding = T.sRGBEncoding; mat.map.anisotropy = 4; mat.map.needsUpdate = true; }
        if (mat.normalMap) { mat.normalMap.anisotropy = 4; }
        applyWhaleBio(mat);
        whaleGlbMats.push(mat);
        const mesh = new T.Mesh(geo, mat);
        mesh.frustumCulled = false;
        model.add(mesh);
        const rim = new T.Mesh(geo, whaleGlbRimMat);
        rim.frustumCulled = false; rim.renderOrder = 24;
        model.add(rim);
      }
      whaleGroup.add(model);
      // hide the old procedural lofted body, flippers, tail and eyes — only the sculpted humpback remains
      whaleProcParts.forEach((o) => { o.visible = false; });
      // tune the bioluminescent halo dressing to the sculpted proportions (12.8 m body, belly around y=-1.7)
      whaleBellySprites.forEach((s) => { s.position.y = -1.72; s.scale.multiplyScalar(1.28); });
      whaleHaloSprites.forEach((s) => { s.scale.multiplyScalar(1.2); });
      whaleGlowLight.position.set(0, -0.8, -1.6);
      whaleSpoutY = 2.55;
      whaleGlbReady = true;
      GLB.whaleReady = true;
      whaleGroup.userData.sculpt = true;
      whaleGroup.userData.whaleLength = +WHALE_LEN.toFixed(1);
    }
    glbPromises['humpback-whale'].then((g) => { if (g) setupWhaleGlb(g); });

    /* ---------- sculpted CC0 whale shark (mint.gg · CC0 1.0 Universal — whale-shark.glb, 19,622 tris) ----------
       오키나와(2구간) 전용. mint.gg 조각 모델의 내장 PBR 텍스처(diffuse / ORM / normal)를 그대로 살리고,
       정점 셰이더 S자 유영(꼬리로 갈수록 커지는 가로 파동 + 가슴지느러미 살랑임)만 입힌다.
       (절차적 흰 물방울·격자무늬 프래그먼트 오버레이는 2027-01-01 사용자 요청 "무늬가 부담스러워요"로 제거) */
    const whaleSharkGroup = new T.Group(); whaleSharkGroup.visible = false; whaleSharkGroup.rotation.order = 'YXZ'; scene.add(whaleSharkGroup);
    const WHALE_SHARK_LEN = 10.4;                       // metres nose-to-tail (real whale sharks: 5–12 m)
    const whaleSharkUni = {
      uSwimWave: { value: 0 }, uSwimAmp: { value: 0.10 },
    };
    const whaleSharkMats = [];
    let whaleSharkReady = false;
    function applyWhaleSharkSkin(material) {
      material.onBeforeCompile = (shader) => {
        shader.uniforms.uSwimWave = whaleSharkUni.uSwimWave;
        shader.uniforms.uSwimAmp = whaleSharkUni.uSwimAmp;
        shader.vertexShader = `uniform float uSwimWave; uniform float uSwimAmp;\n          ` + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          {
            float tw = smoothstep(0.34, -0.95, position.z);   // 0 at the broad head (+z) .. 1 at the crescent tail (−z)
            tw = tw * tw;
            transformed.x += sin(uSwimWave + position.z * 3.2) * tw * uSwimAmp;
            transformed.y += sin(uSwimWave * 0.5 + position.z * 2.1) * tw * uSwimAmp * 0.22;
            float fin = smoothstep(0.42, 0.72, abs(position.x));
            transformed.y += sin(uSwimWave * 0.85 + 0.6) * fin * 0.04;
          }`);
      };
      material.customProgramCacheKey = () => 'yw-whaleshark-swim-v2';
    }
    function setupWhaleSharkGlb(gltf) {
      if (whaleSharkReady || !gltf || !gltf.scene) return;
      gltf.scene.updateMatrixWorld(true);
      const srcMeshes = [];
      gltf.scene.traverse((o) => { if (o.isMesh && o.geometry) srcMeshes.push(o); });
      if (!srcMeshes.length) return;
      const box = new T.Box3().setFromObject(gltf.scene);
      const size = box.getSize(new T.Vector3());
      const ctr = box.getCenter(new T.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z, 0.0001);
      const sc = WHALE_SHARK_LEN / maxDim;
      const model = new T.Group();
      model.name = 'whale-shark-sculpt';
      model.rotation.y = Math.PI;                        // mint.gg 조각은 머리가 +Z → 이 게임의 머리 −Z 규칙으로 뒤집는다
      model.scale.setScalar(sc);
      for (const o of srcMeshes) {
        const srcMat = o.material || {};
        const geo = o.geometry.clone();
        geo.applyMatrix4(o.matrixWorld);
        geo.translate(-ctr.x, -ctr.y, -ctr.z);
        geo.computeBoundingSphere();
        const mat = new T.MeshStandardMaterial({
          map: srcMat.map || null,
          normalMap: srcMat.normalMap || null,
          roughnessMap: srcMat.roughnessMap || null,
          roughness: srcMat.roughnessMap ? 1.0 : 0.58,
          metalness: 0.0,
          color: new T.Color(0xffffff),
          emissive: new T.Color('#0c1f36'), emissiveIntensity: 0.20,
        });
        if (mat.map) { mat.map.encoding = T.sRGBEncoding; mat.map.anisotropy = 4; mat.map.needsUpdate = true; }
        if (mat.normalMap) mat.normalMap.anisotropy = 4;
        if (mat.roughnessMap) mat.roughnessMap.anisotropy = 4;
        applyWhaleSharkSkin(mat);
        whaleSharkMats.push(mat);
        const mesh = new T.Mesh(geo, mat);
        mesh.frustumCulled = false;
        model.add(mesh);
      }
      whaleSharkGroup.add(model);
      whaleSharkReady = true;
      GLB.whaleSharkReady = true;
    }
    glbPromises['whale-shark'].then((g) => { if (g) setupWhaleSharkGlb(g); });

    /* ---------- sculpted CC0 향유고래 (타이완 전용) · 듀공 (남중국해 전용) — v20270101-6 ----------
       · sperm-whale.glb = mint.gg Sperm Whale (CC0 1.0 Universal, 18,748 tris · 1.34 MB · 1.39 × 0.82 × 1.90 m as delivered)
         타이완 · 화롄 앞바다 고래투어의 대표종. 거대한 사각 머리 + 작은 등혹 + 가슴지느러미 + 초승달 꼬리.
       · dugong.glb = mint.gg Dugong (CC0 1.0 Universal, 19,796 tris · 1.36 MB · 1.21 × 0.87 × 1.90 m as delivered)
         남중국해 · 베트남 연안(꼰다오·푸꾸옥)의 희귀 바다소. 통통한 회색 몸 + 아래로 굽은 주둥이 + 노 같은 꼬리.
       두 모델 모두 원본 임베디드 PBR 텍스처(baseColor · ORM · normal) 무변형, 프래그먼트 무늬 오버레이 없음.
       정점 셰이더의 완만한 S자 유영 파동만 더한다. mint.gg 조각은 머리 +Z → 래퍼 rotation.y = π (머리 −Z 규칙). */
    const spermWhaleGroup = new T.Group(); spermWhaleGroup.visible = false; spermWhaleGroup.rotation.order = 'YXZ'; scene.add(spermWhaleGroup);
    const SPERM_WHALE_LEN = 14.5;                     // metres nose-to-tail (real bulls 14–16 m)
    const spermWhaleUni = { uSwimWave: { value: 0 }, uSwimAmp: { value: 0.06 } };
    let spermWhaleReady = false;
    function setupSpermWhaleGlb(gltf) {
      if (spermWhaleReady) return;
      const st = marineSculptParts(gltf);
      if (!st) return;
      const sc = SPERM_WHALE_LEN / st.maxDim;
      const model = new T.Group();
      model.name = 'sperm-whale-sculpt';
      model.rotation.y = Math.PI;                     // 머리 +Z → 머리 −Z
      model.scale.setScalar(sc);
      for (const p of st.parts) {
        const mat = marineSculptMaterial(p.srcMat, spermWhaleUni, 'yw-spermwhale-swim-v1', { headZ: 0.30, tailZ: -0.95, kZ: 2.6, ampY: 0.20, emissive: '#16222f', emissiveInt: 0.20 });
        const mesh = new T.Mesh(p.geo, mat); mesh.frustumCulled = false;
        model.add(mesh);
      }
      spermWhaleGroup.add(model);
      spermWhaleReady = true; GLB.spermWhaleReady = true;
    }
    glbPromises['sperm-whale'].then((g) => { if (g) setupSpermWhaleGlb(g); });

    const dugongGroup = new T.Group(); dugongGroup.visible = false; dugongGroup.rotation.order = 'YXZ'; scene.add(dugongGroup);
    const DUGONG_LEN = 2.8;                           // metres nose-to-tail (real dugongs 2.4–3.0 m)
    const dugongUni = { uSwimWave: { value: 0 }, uSwimAmp: { value: 0.04 } };
    let dugongReady = false;
    function setupDugongGlb(gltf) {
      if (dugongReady) return;
      const st = marineSculptParts(gltf);
      if (!st) return;
      const sc = DUGONG_LEN / st.maxDim;
      const model = new T.Group();
      model.name = 'dugong-sculpt';
      model.rotation.y = Math.PI;
      model.scale.setScalar(sc);
      for (const p of st.parts) {
        const mat = marineSculptMaterial(p.srcMat, dugongUni, 'yw-dugong-swim-v1', { headZ: 0.32, tailZ: -0.95, kZ: 2.4, ampY: 0.24, emissive: '#46525c', emissiveInt: 0.34 });
        const mesh = new T.Mesh(p.geo, mat); mesh.frustumCulled = false;
        model.add(mesh);
      }
      dugongGroup.add(model);
      dugongReady = true; GLB.dugongReady = true;
    }
    glbPromises['dugong'].then((g) => { if (g) setupDugongGlb(g); });

    /* ---------- sculpted CC0 만타레이(쥐가오리) — 5구간 인도양 전용 (v20270101-7) ----------
       manta-ray.glb = mint.gg Manta Ray (CC0 1.0 Universal, 19,924 tris · 1.24 MB · 1.91 × 0.44 × 1.57 m as delivered)
       넓은 삼각 날개 · 검은 등 · 흰 배 · 머리 앞 두 촉수(cephalic fins) · 가는 꼬리. 원본 임베디드 PBR 텍스처 무변형.
       정점 셰이더로 양 날개를 위아래로 우아하게 펄럭이게 한다 (x 거리에 비례하는 날갯짓 파동). mint.gg 조각은 머리 +Z → rotation.y = π. */
    const mantaGroup = new T.Group(); mantaGroup.visible = false; mantaGroup.rotation.order = 'YXZ'; scene.add(mantaGroup);
    const MANTA_SPAN = 4.6;                           // wingspan metres (giant manta 4–5.5 m)
    const mantaUni = { uFlap: { value: 0 }, uFlapAmp: { value: 0.30 } };
    let mantaReady = false;
    function mantaSculptMaterial(srcMat, uni, cacheKey) {
      const mat = new T.MeshStandardMaterial({
        map: srcMat.map || null, normalMap: srcMat.normalMap || null, roughnessMap: srcMat.roughnessMap || null,
        roughness: srcMat.roughnessMap ? 1.0 : 0.56, metalness: 0.0, color: new T.Color(0xffffff),
        emissive: new T.Color('#0f1c2a'), emissiveIntensity: 0.20,
      });
      if (mat.map) { mat.map.encoding = T.sRGBEncoding; mat.map.anisotropy = 4; mat.map.needsUpdate = true; }
      if (mat.normalMap) mat.normalMap.anisotropy = 4;
      if (mat.roughnessMap) mat.roughnessMap.anisotropy = 4;
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uFlap = uni.uFlap;
        shader.uniforms.uFlapAmp = uni.uFlapAmp;
        shader.vertexShader = `uniform float uFlap; uniform float uFlapAmp;\n          ` + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          {
            float ax = abs(position.x);
            float wing = smoothstep(0.04, 0.82, ax);
            float wave = sin(uFlap - ax * 2.5 - position.z * 1.1);
            transformed.y += wave * uFlapAmp * wing * ax;
            transformed.z += cos(uFlap - ax * 2.5) * uFlapAmp * 0.10 * wing * sign(position.x);
          }`);
      };
      mat.customProgramCacheKey = () => cacheKey;
      return mat;
    }
    function setupMantaGlb(gltf) {
      if (mantaReady) return;
      const st = marineSculptParts(gltf);
      if (!st) return;
      const sc = MANTA_SPAN / st.maxDim;               // maxDim = wingspan 1.914 m
      const model = new T.Group();
      model.name = 'manta-sculpt';
      model.rotation.y = Math.PI;                     // 머리 +Z → 머리 −Z
      model.scale.setScalar(sc);
      for (const p of st.parts) {
        const mat = mantaSculptMaterial(p.srcMat, mantaUni, 'yw-manta-flap-v1');
        const mesh = new T.Mesh(p.geo, mat); mesh.frustumCulled = false;
        model.add(mesh);
      }
      mantaGroup.add(model);
      mantaReady = true; GLB.mantaReady = true;
    }
    glbPromises['manta-ray'].then((g) => { if (g) setupMantaGlb(g); });

    /* ---------- sculpted CC0 범고래(오르카) — 6구간 남아프리카 전용 (v20270101-8) ----------
       orca.glb = mint.gg Orca (CC0 1.0 Universal, 19,732 tris · 1.33 MB · 1.05 × 1.25 × 1.89 m as delivered)
       glossy black body · white eye patches · white jaw/underbelly · grey saddle · tall dorsal fin · broad pectoral fins.
       원본 임베디드 PBR 텍스처(baseColor · ORM · normal) 무변형, 프래그먼트 무늬 오버레이 없음. 정점 셰이더의 완만한 S자 유영 파동만 더한다.
       mint.gg 조각은 머리 +Z → 래퍼 rotation.y = π (머리 −Z 규칙). */
    const orcaGroup = new T.Group(); orcaGroup.visible = false; orcaGroup.rotation.order = 'YXZ'; scene.add(orcaGroup);
    const ORCA_LEN = 7.0;                              // metres nose-to-fluke (real bull orcas 6–7.5 m)
    const orcaUni = { uSwimWave: { value: 0 }, uSwimAmp: { value: 0.05 } };
    let orcaReady = false;
    function setupOrcaGlb(gltf) {
      if (orcaReady) return;
      const st = marineSculptParts(gltf);
      if (!st) return;
      const sc = ORCA_LEN / st.maxDim;                 // maxDim = nose-to-tail 1.893 m
      const model = new T.Group();
      model.name = 'orca-sculpt';
      model.rotation.y = Math.PI;                      // 머리 +Z → 머리 −Z
      model.scale.setScalar(sc);
      for (const p of st.parts) {
        // 범고래는 향유고래와 같은 유영 정점 셰이더 프로그램을 공유한다(cacheKey 동일) — 범고래·향유고래는 해역이 달라 동시에 보이지 않으므로
        // 같은 GLSL 프로그램을 재사용하면 프로그램 수가 늘지 않는다(저사양·소프트웨어 렌더러의 프로그램 한도 안전).
        const mat = marineSculptMaterial(p.srcMat, orcaUni, 'yw-spermwhale-swim-v1', { headZ: 0.30, tailZ: -0.95, kZ: 2.6, ampY: 0.20, emissive: '#1c2a36', emissiveInt: 0.24 });
        const mesh = new T.Mesh(p.geo, mat); mesh.frustumCulled = false;
        model.add(mesh);
      }
      orcaGroup.add(model);
      orcaReady = true; GLB.orcaReady = true;
    }
    glbPromises['orca'].then((g) => { if (g) setupOrcaGlb(g); });

    /* ---------- sculpted CC0 푸른바다거북(Green Sea Turtle) — 7구간대서양 전용 (v20270102-1) ----------
       sea-turtle.glb = mint.gg Green Sea Turtle (CC0 1.0 Universal, 18,818 tris · 1.82 MB · 1.91 × 0.544 × 1.83 m as delivered)
       돔형 올리브-브라운 갑각(비늘 판) · 갈색 무늬 앞날개 · 노란빛 머리와 배. 원본 임베디드 PBR 텍스처(baseColor · ORM · normal) 무변형.
       앞지느러미 날갯짓은 만타레이와 같은 정점 셰이더 프로그램(customProgramCacheKey 'yw-manta-flap-v1')을 재사용해 WebGL 프로그램 수를 늘리지 않는다.
       mint.gg 조각은 머리 +Z → 래퍼 rotation.y = π (머리 −Z 규칙). */
    const seaTurtleGroup = new T.Group(); seaTurtleGroup.visible = false; seaTurtleGroup.rotation.order = 'YXZ'; scene.add(seaTurtleGroup);
    const SEA_TURTLE_LEN = 1.45;                       // metres carapace length (green sea turtles 1.0–1.5 m)
    const seaTurtleUni = { uFlap: { value: 0 }, uFlapAmp: { value: 0.26 } };
    let seaTurtleReady = false;
    function setupSeaTurtleGlb(gltf) {
      if (seaTurtleReady) return;
      const st = marineSculptParts(gltf);
      if (!st) return;
      const sc = SEA_TURTLE_LEN / st.maxDim;           // maxDim = 1.91 m (flipper span)
      const model = new T.Group();
      model.name = 'sea-turtle-sculpt';
      model.rotation.y = Math.PI;                      // 머리 +Z → 머리 −Z
      model.scale.setScalar(sc);
      for (const p of st.parts) {
        // 만타레이 날갯짓 셰이더 프로그램을 공유(cacheKey 동일) — 만타·거북은 해역이 달라 동시에 보이지 않으므로
        // 같은 GLSL 프로그램을 재사용하면 프로그램 수가 늘지 않는다(저사양·소프트웨어 렌더러의 프로그램 한도 안전).
        const mat = mantaSculptMaterial(p.srcMat, seaTurtleUni, 'yw-manta-flap-v1');
        const mesh = new T.Mesh(p.geo, mat); mesh.frustumCulled = false;
        model.add(mesh);
      }
      seaTurtleGroup.add(model);
      seaTurtleReady = true; GLB.seaTurtleReady = true;
    }
    glbPromises['sea-turtle'].then((g) => { if (g) setupSeaTurtleGlb(g); });

    /* ---------- sculpted CC0 귀상어(Hammerhead Shark) — 8구간 카리브해 전용 (v20270102-2) ----------
       hammerhead-shark.glb = mint.gg Hammerhead Shark (CC0 1.0 Universal, 19,456 tris · 1.56 MB · 0.99 × 0.82 × 1.91 m as delivered)
       망치 모양 머리 · 삼각형 등지느러미 · 날카로운 지느러미와 유선형 몸. 원본 임베디드 PBR 텍스처(baseColor · ORM · normal) 무변형.
       유영 정점 셰이더는 향유고래·범고래와 같은 프로그램('yw-spermwhale-swim-v1')을 재사용해 WebGL 프로그램 수를 늘리지 않는다.
       mint.gg 조각은 머리 +Z → 래퍼 rotation.y = π (머리 −Z 규칙). */
    const hammerheadGroup = new T.Group(); hammerheadGroup.visible = false; hammerheadGroup.rotation.order = 'YXZ'; scene.add(hammerheadGroup);
    const HAMMER_LEN = 3.9;                            // metres nose-to-tail (great hammerheads 3.0–4.0 m)
    const hammerheadUni = { uSwimWave: { value: 0 }, uSwimAmp: { value: 0.06 } };
    let hammerheadReady = false;
    function setupHammerheadGlb(gltf) {
      if (hammerheadReady) return;
      const st = marineSculptParts(gltf);
      if (!st) return;
      const sc = HAMMER_LEN / st.maxDim;               // maxDim = 1.91 m (nose-tail)
      const model = new T.Group();
      model.name = 'hammerhead-sculpt';
      model.rotation.y = Math.PI;                      // 머리 +Z → 머리 −Z
      model.scale.setScalar(sc);
      for (const p of st.parts) {
        // 향유고래·범고래와 같은 유영 정점 셰이더 프로그램을 공유(cacheKey 동일) — 해역이 달라 동시에 보이지 않는다
        const mat = marineSculptMaterial(p.srcMat, hammerheadUni, 'yw-spermwhale-swim-v1', { headZ: 0.30, tailZ: -0.95, kZ: 2.6, ampY: 0.20, emissive: '#1c2a36', emissiveInt: 0.24 });
        const mesh = new T.Mesh(p.geo, mat); mesh.frustumCulled = false;
        model.add(mesh);
      }
      hammerheadGroup.add(model);
      hammerheadReady = true; GLB.hammerheadReady = true;
    }
    glbPromises['hammerhead'].then((g) => { if (g) setupHammerheadGlb(g); });

    /* ---------- sculpted CC0 황새치(Swordfish) — 9구간 동태평양 전용 (v20270102-4) ----------
       swordfish.glb = mint.gg Swordfish (CC0 1.0 Universal, 19,272 tris · 1.62 MB · 0.35 × 0.97 × 1.89 m as delivered)
       길게 뻗은 창 주둥이 · 높은 등지느러미 · 유선형 은청색 몸. 원본 임베디드 PBR 텍스처 무변형.
       유영 정점 셰이더는 향유고래·범고래·귀상어와 같은 프로그램('yw-spermwhale-swim-v1')을 재사용해 WebGL 프로그램 수를 늘리지 않는다. */
    const swordfishGroup = new T.Group(); swordfishGroup.visible = false; swordfishGroup.rotation.order = 'YXZ'; scene.add(swordfishGroup);
    const SWORD_LEN = 3.2;                            // metres bill-tip to tail (swordfish 2.5–3.5 m)
    const swordfishUni = { uSwimWave: { value: 0 }, uSwimAmp: { value: 0.05 } };
    let swordfishReady = false;
    function setupSwordfishGlb(gltf) {
      if (swordfishReady) return;
      const st = marineSculptParts(gltf);
      if (!st) return;
      const sc = SWORD_LEN / st.maxDim;               // maxDim = 1.89 m
      const model = new T.Group();
      model.name = 'swordfish-sculpt';
      model.rotation.y = Math.PI;                      // 머리 +Z → 머리 −Z
      model.scale.setScalar(sc);
      for (const p of st.parts) {
        const mat = marineSculptMaterial(p.srcMat, swordfishUni, 'yw-spermwhale-swim-v1', { headZ: 0.22, tailZ: -0.95, kZ: 2.4, ampY: 0.15, emissive: '#1a2c40', emissiveInt: 0.24 });
        const mesh = new T.Mesh(p.geo, mat); mesh.frustumCulled = false;
        model.add(mesh);
      }
      swordfishGroup.add(model);
      swordfishReady = true; GLB.swordfishReady = true;
    }

    /* ---------- sculpted CC0 세일피시(Sailfish / 청새치) — 10구간 남태평양 전용 (v20270102-5) ----------
       sailfish.glb = mint.gg Sailfish (CC0 1.0 Universal, 18,752 tris · 1.38 MB · 0.35 × 1.02 × 1.90 m as delivered)
       길고 뾰족한 주둥이 · 돛처럼 높은 등지느러미 · 은청색 몸. 원본 임베디드 PBR 텍스처 무변형.
       유영 정점 셰이더는 향유고래·범고래·귀상어·황새치와 같은 프로그램('yw-spermwhale-swim-v1')을 재사용해 WebGL 프로그램 수를 늘리지 않는다. */
    const sailfishGroup = new T.Group(); sailfishGroup.visible = false; sailfishGroup.rotation.order = 'YXZ'; scene.add(sailfishGroup);
    const SAIL_LEN = 3.4;                            // metres bill-tip to tail (Indo-Pacific sailfish 2.4–3.4 m)
    const sailfishUni = { uSwimWave: { value: 0 }, uSwimAmp: { value: 0.05 } };
    let sailfishReady = false;
    function setupSailfishGlb(gltf) {
      if (sailfishReady) return;
      const st = marineSculptParts(gltf);
      if (!st) return;
      const sc = SAIL_LEN / st.maxDim;               // maxDim = 1.90 m
      const model = new T.Group();
      model.name = 'sailfish-sculpt';
      model.rotation.y = Math.PI;                      // 머리 +Z → 머리 −Z
      model.scale.setScalar(sc);
      for (const p of st.parts) {
        const mat = marineSculptMaterial(p.srcMat, sailfishUni, 'yw-spermwhale-swim-v1', { headZ: 0.22, tailZ: -0.95, kZ: 2.3, ampY: 0.15, emissive: '#1a3552', emissiveInt: 0.24 });
        const mesh = new T.Mesh(p.geo, mat); mesh.frustumCulled = false;
        model.add(mesh);
      }
      sailfishGroup.add(model);
      sailfishReady = true; GLB.sailfishReady = true;
    }

    /* ================================================================ LIFE-OF-PI HOMAGE — bioluminescent whale breach
       Original procedural cinematic (~7.5s): glowing sea halo → heroic leap wreathed in cyan/turquoise/violet light
       → starlight spray shower → splashdown with expanding glowing shockwave rings. Zero copyrighted assets. */
    const BREACH = {
      active: false, t: 0, dur: 7.5, gentle: false, state: 'idle',
      peak: 9.8, travel: 12.4, focusH: 5.2,
      localX: 0, localZ: 0, spotX: 0, spotZ: 0, dirX: 1, dirZ: 0,
      focus: new T.Vector3(),
      accSpray: 0, splashDone: false,
      buildRingT: [0.16, 0.58, 0.98], buildDone: [false, false, false],
      trailRings: [0.12, 0.26],
    };
    const BP_COLS = {
      white: new T.Color('#e4fdff').multiplyScalar(0.9),
      cyan: new T.Color('#3cecff').multiplyScalar(0.95),
      cyanPale: new T.Color('#52f2ff').multiplyScalar(0.9),
      aqua: new T.Color('#22f5c8').multiplyScalar(0.95),
      violet: new T.Color('#9b6bff').multiplyScalar(1.0),
      azure: new T.Color('#459fff').multiplyScalar(0.95),
    };
    const RING_COLS = {
      cyan: new T.Color('#62f2ff'), aqua: new T.Color('#28e0d0'), azure: new T.Color('#4ea8ff'),
      violet: new T.Color('#9a7bff'), white: new T.Color('#c6f8ff'), pale: new T.Color('#8ff4ff'),
    };
    const BP_STAR_COLS = [BP_COLS.white, BP_COLS.cyan, BP_COLS.white, BP_COLS.violet, BP_COLS.aqua];
    const BP_DROP_COLS = [BP_COLS.cyan, BP_COLS.aqua, BP_COLS.white, BP_COLS.azure, BP_COLS.cyan, BP_COLS.violet];
    const pickSprayColor = (star) => { const arr = star ? BP_STAR_COLS : BP_DROP_COLS; return arr[Math.floor(Math.random() * arr.length)]; };

    const breachGroup = new T.Group(); scene.add(breachGroup);

    // ---------- additive radial water-glow disc (buoyant halo beneath the surface / splash glow) ----------
    function makeHaloDisc(colHex, order) {
      const u = { uColor: { value: new T.Color(colHex) }, uInt: { value: 0 }, uTime: { value: 0 }, uRipple: { value: 1 } };
      const m = new T.ShaderMaterial({
        uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false,
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `uniform vec3 uColor; uniform float uInt; uniform float uTime; uniform float uRipple; varying vec2 vUv;
          void main(){
            vec2 p = vUv * 2.0 - 1.0; float d = length(p);
            float fall = smoothstep(1.0, 0.0, d);
            float rings = 0.58 + 0.42 * sin(d * 15.0 - uTime * 6.0);
            float a = pow(fall, 1.55) * mix(1.0, 0.42 + 0.58 * rings * smoothstep(0.08, 0.55, d), uRipple);
            gl_FragColor = vec4(uColor * a * uInt, 1.0);
            #include <tonemapping_fragment>
            #include <encodings_fragment>
          }`,
      });
      const mesh = new T.Mesh(new T.PlaneGeometry(1, 1), m);
      mesh.rotation.x = -Math.PI / 2; mesh.renderOrder = order || 21; mesh.frustumCulled = false; mesh.visible = false;
      breachGroup.add(mesh);
      return { mesh, u };
    }
    const exitHalo = makeHaloDisc('#46f3ff', 21);
    const splashHalo = makeHaloDisc('#5cf6ff', 21);

    // ---------- soft billboard glows ----------
    function mkFxSprite(colHex, order) {
      const m = new T.SpriteMaterial({ map: glowTex, color: new T.Color(colHex), transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: false });
      const s = new T.Sprite(m); s.renderOrder = order || 22; s.visible = false; breachGroup.add(s); return s;
    }
    const exitGlowSprite = mkFxSprite('#3fe4ff');
    const splashMistA = mkFxSprite('#bdf9ff');
    const splashMistB = mkFxSprite('#7ff2ff');
    const splashMistC = mkFxSprite('#c9b3ff');

    // ---------- expanding glowing torus shockwave rings ----------
    const RING_N = 10;
    const rings = [];
    {
      const ringGeo = new T.TorusGeometry(1, 0.04, 8, 84);
      for (let i = 0; i < RING_N; i++) {
        const mat = new T.ShaderMaterial({
          transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false,
          uniforms: { uColor: { value: new T.Color('#6ff8ff') }, uOpacity: { value: 1 } },
          vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
          fragmentShader: `uniform vec3 uColor; uniform float uOpacity; varying vec2 vUv;
            void main(){ float v = abs(vUv.y - 0.5) * 2.0; float a = pow(max(0.0, 1.0 - v), 1.7); gl_FragColor = vec4(uColor * (0.8 + 0.25 * a), a * uOpacity);
            #include <tonemapping_fragment>
            #include <encodings_fragment>
            }`,
        });
        const mesh = new T.Mesh(ringGeo, mat); mesh.rotation.x = -Math.PI / 2; mesh.visible = false; mesh.frustumCulled = false; mesh.renderOrder = 22;
        breachGroup.add(mesh);
        rings.push({ mesh, mat, active: false, age: 0, life: 2, r0: 1, r1: 16, a0: 0.8, ease: 2.2, x: 0, z: 0, yOff: 0.55, thickZ: 6, colA: new T.Color('#8fffff'), colB: new T.Color('#2fe7d0') });
      }
    }
    let ringCursor = 0;
    function spawnRing(x, z, r0, r1, life, a0, colA, colB, ease, thickZ, yOff) {
      const r = rings[ringCursor]; ringCursor = (ringCursor + 1) % RING_N;
      r.active = true; r.age = 0; r.life = life; r.r0 = r0; r.r1 = r1; r.a0 = a0; r.ease = ease || 2.2;
      r.x = x; r.z = z; r.thickZ = thickZ || 6; r.yOff = yOff == null ? 0.55 : yOff;
      r.colA.copy(colA || RING_COLS.pale); r.colB.copy(colB || RING_COLS.aqua);
      r.mesh.visible = true;
      return r;
    }
    function updateRings(dt, time) {
      for (let i = 0; i < RING_N; i++) {
        const r = rings[i]; if (!r.active) continue;
        r.age += dt;
        const u = r.age / r.life;
        if (u >= 1) { r.active = false; r.mesh.visible = false; continue; }
        const e = 1 - Math.pow(1 - u, r.ease);
        const rad = lerp(r.r0, r.r1, e);
        r.mesh.position.set(r.x, waveY(r.x, r.z, time) + r.yOff, r.z);
        r.mesh.scale.set(rad, rad, r.thickZ);
        r.mat.uniforms.uOpacity.value = r.a0 * smooth(0, 0.07, u) * Math.pow(1 - u, 1.35);
        r.mat.uniforms.uColor.value.copy(r.colA).lerp(r.colB, clamp(u * 1.25, 0, 1));
      }
    }

    // ---------- dedicated starlight spray particle pool (soft droplets + 4-point sparkles) ----------
    const BP_N = 560;
    const bp = [];
    for (let i = 0; i < BP_N; i++) bp.push({ alive: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: 0, max: 1, s0: 1, s1: 1, a0: 1, r: 1, g: 1, b: 1, kind: 0, ph: 0, grav: 0, drag: 0 });
    let bpCursor = 0, bpAlivePrev = 0;
    const bpGeo = new T.BufferGeometry();
    const bpPos = new Float32Array(BP_N * 3), bpSize = new Float32Array(BP_N), bpAlpha = new Float32Array(BP_N), bpCol = new Float32Array(BP_N * 3), bpKind = new Float32Array(BP_N), bpPh = new Float32Array(BP_N);
    bpGeo.setAttribute('position', new T.BufferAttribute(bpPos, 3));
    bpGeo.setAttribute('aSize', new T.BufferAttribute(bpSize, 1));
    bpGeo.setAttribute('aAlpha', new T.BufferAttribute(bpAlpha, 1));
    bpGeo.setAttribute('aCol', new T.BufferAttribute(bpCol, 3));
    bpGeo.setAttribute('aKind', new T.BufferAttribute(bpKind, 1));
    bpGeo.setAttribute('aPh', new T.BufferAttribute(bpPh, 1));
    const bpMat = new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false,
      uniforms: { uTime: { value: 0 } },
      vertexShader: `attribute float aSize; attribute float aAlpha; attribute float aKind; attribute float aPh; attribute vec3 aCol;
        varying float vA; varying float vK; varying float vPh; varying vec3 vC;
        void main(){
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = min(150.0, aSize * (430.0 / max(1.0, -mv.z)));
          gl_Position = projectionMatrix * mv;
          vA = aAlpha; vK = aKind; vPh = aPh; vC = aCol;
        }`,
      fragmentShader: `uniform float uTime; varying float vA; varying float vK; varying float vPh; varying vec3 vC;
        void main(){
          vec2 p = gl_PointCoord - 0.5;
          float r = length(p);
          if (r > 0.5) discard;
          float a;
          if (vK < 0.5) {
            a = smoothstep(0.5, 0.03, r);
          } else {
            float c1 = max(0.0, 1.0 - abs(p.x) * 13.0) * max(0.0, 1.0 - abs(p.y) * 2.4);
            float c2 = max(0.0, 1.0 - abs(p.y) * 13.0) * max(0.0, 1.0 - abs(p.x) * 2.4);
            float core = smoothstep(0.24, 0.0, r);
            a = clamp(c1 + c2 + core, 0.0, 1.0);
          }
          float tw = 0.62 + 0.38 * sin(uTime * 19.0 + vPh);
          gl_FragColor = vec4(vC * (0.85 + 0.35 * tw), a * vA * tw);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }`,
    });
    const bpPoints = new T.Points(bpGeo, bpMat); bpPoints.frustumCulled = false; bpPoints.renderOrder = 23; breachGroup.add(bpPoints);
    function spawnBP(x, y, z, vx, vy, vz, life, s0, s1, a0, col, kind, grav, drag) {
      const p = bp[bpCursor]; bpCursor = (bpCursor + 1) % BP_N;
      p.alive = true; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz;
      p.age = 0; p.max = life; p.s0 = s0; p.s1 = s1; p.a0 = a0;
      p.r = col.r; p.g = col.g; p.b = col.b; p.kind = kind; p.ph = Math.random() * 6.283;
      p.grav = grav || 0; p.drag = drag || 0;
    }
    function updateBP(dt, time) {
      let alive = 0;
      for (let i = 0; i < BP_N; i++) {
        const p = bp[i];
        if (!p.alive) { bpAlpha[i] = 0; continue; }
        p.age += dt;
        if (p.age >= p.max) { p.alive = false; bpAlpha[i] = 0; continue; }
        if (p.drag > 0) { const dk = Math.exp(-p.drag * dt); p.vx *= dk; p.vy *= dk; p.vz *= dk; }
        p.vy += p.grav * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.grav < 0 && p.y < 0.08) { p.alive = false; bpAlpha[i] = 0; continue; }
        alive++;
        const k = p.age / p.max;
        bpPos[i * 3] = p.x; bpPos[i * 3 + 1] = p.y; bpPos[i * 3 + 2] = p.z;
        bpSize[i] = lerp(p.s0, p.s1, k);
        bpAlpha[i] = p.a0 * smooth(0, 0.05, k) * Math.pow(1 - k, 1.2);
        bpCol[i * 3] = p.r; bpCol[i * 3 + 1] = p.g; bpCol[i * 3 + 2] = p.b;
        bpKind[i] = p.kind; bpPh[i] = p.ph;
      }
      if (alive > 0 || bpAlivePrev > 0) {
        bpMat.uniforms.uTime.value = time;
        bpGeo.attributes.position.needsUpdate = true;
        bpGeo.attributes.aSize.needsUpdate = true;
        bpGeo.attributes.aAlpha.needsUpdate = true;
        bpGeo.attributes.aCol.needsUpdate = true;
        bpGeo.attributes.aKind.needsUpdate = true;
        bpGeo.attributes.aPh.needsUpdate = true;
      }
      bpAlivePrev = alive;
    }

    // ---------- breach helpers & state machine ----------
    const _bF = new T.Vector3(), _bR = new T.Vector3(), _bEye = new T.Vector3();
    const _bV1 = new T.Vector3(), _bV2 = new T.Vector3();
    const _bioCol = new T.Color(), _bioCol2 = new T.Color(), _bioViolet = new T.Color('#9a6bff');
    const _aimD = new T.Vector3(), _aimE = new T.Vector3(), _aimQi = new T.Quaternion();
    let _bioWas = 0;

    function breachEnvelope(t) {
      let b = smooth(0.08, 1.30, t) * 0.5 + smooth(1.05, 2.30, t) * 0.5;
      b *= 1 - smooth(3.35, 4.5, t) * 0.42;
      b *= 1 - smooth(5.4, 6.9, t);
      return clamp(b, 0, 1);
    }

    // Bug A lane picker: the leap spot + both take-off / splash-down points must all lie in open water.
    // Anchor side is preferred (bearing 36°, 21–23.5 m), otherwise fan out around the yacht until a clear lane is found.
    function pickBreachLane(gentle) {
      const F = _bF.set(0, 0, -1).applyQuaternion(boatQuat); F.y = 0; if (F.lengthSq() < 1e-4) F.set(0, 0, -1); F.normalize();
      const R = _bR.set(1, 0, 0).applyQuaternion(boatQuat); R.y = 0; if (R.lengthSq() < 1e-4) R.set(1, 0, 0); R.normalize();
      const travel = gentle ? 10.6 : 12.4;
      _bEye.set(0.78, DECK_Y + 1.45, 3.35).applyQuaternion(boatQuat).add(boatPos);
      const baseBearing = 36 * DEG, baseDist = gentle ? 23.5 : 21.0, BRM = 34;
      const candB = [0]; for (let k = 1; k <= 11; k++) { candB.push(k * (Math.PI / 12) * -1); candB.push(k * (Math.PI / 12)); }
      const candD = [baseDist, baseDist + 6, baseDist + 14, baseDist + 26, baseDist + 42, baseDist + 64];
      let ox = F.x * Math.cos(baseBearing) * baseDist + R.x * Math.sin(baseBearing) * baseDist;
      let oz = F.z * Math.cos(baseBearing) * baseDist + R.z * Math.sin(baseBearing) * baseDist;
      let found = false;
      for (const dd of candD) {
        for (const db of candB) {
          const b = baseBearing + db;
          const cx0 = F.x * Math.cos(b) * dd + R.x * Math.sin(b) * dd;
          const cz0 = F.z * Math.cos(b) * dd + R.z * Math.sin(b) * dd;
          const sx0 = boatPos.x + cx0, sz0 = boatPos.z + cz0;
          const vx0 = sx0 - _bEye.x, vz0 = sz0 - _bEye.z, vl0 = Math.hypot(vx0, vz0) || 1;
          const dx0 = -vz0 / vl0, dz0 = vx0 / vl0;
          if (isOpenWater(sx0, sz0, BRM) && isOpenWater(sx0 - dx0 * travel * 0.5, sz0 - dz0 * travel * 0.5, BRM) && isOpenWater(sx0 + dx0 * travel * 0.5, sz0 + dz0 * travel * 0.5, BRM)) {
            ox = cx0; oz = cz0; found = true; break;
          }
        }
        if (found) break;
      }
      const vx = boatPos.x + ox - _bEye.x, vz = boatPos.z + oz - _bEye.z, vl = Math.hypot(vx, vz) || 1;
      return { ox, oz, dirX: -vz / vl, dirZ: vx / vl };
    }

    function startBreach(opts) {
      opts = opts || {};
      if (BREACH.active) return false;
      const gentle = !!opts.gentle;
      const peak = gentle ? 5.8 : 9.8, travel = gentle ? 10.6 : 12.4;
      const lane = pickBreachLane(gentle);
      BREACH.localX = lane.ox; BREACH.localZ = lane.oz;
      BREACH.spotX = boatPos.x + lane.ox; BREACH.spotZ = boatPos.z + lane.oz;
      BREACH.dirX = lane.dirX; BREACH.dirZ = lane.dirZ;
      BREACH.gentle = gentle;
      BREACH.peak = peak;
      BREACH.travel = travel;
      BREACH.focusH = gentle ? 3.1 : 5.2;
      BREACH.t = 0; BREACH.active = true; BREACH.state = 'buildup';
      BREACH.accSpray = 0; BREACH.splashDone = false;
      BREACH.buildDone[0] = BREACH.buildDone[1] = BREACH.buildDone[2] = false;
      BREACH.trailRings[0] = 0.12; BREACH.trailRings[1] = 0.26;
      exitHalo.mesh.visible = false; exitHalo.u.uInt.value = 0;
      splashHalo.mesh.visible = false; splashHalo.u.uInt.value = 0;
      exitGlowSprite.visible = false; splashMistA.visible = false; splashMistB.visible = false; splashMistC.visible = false;
      whaleGroup.visible = false; whaleShadow.visible = false;
      return true;
    }

    function endBreach() {
      BREACH.active = false; BREACH.t = BREACH.dur; BREACH.state = 'idle';
      whaleGroup.visible = false;
      exitHalo.mesh.visible = false; splashHalo.mesh.visible = false;
      exitGlowSprite.visible = false; splashMistA.visible = false; splashMistB.visible = false; splashMistC.visible = false;
      exitHalo.u.uInt.value = 0; splashHalo.u.uInt.value = 0;
    }

    function emitWhaleSpray(wvx, wvy, wvz) {
      const r = Math.random();
      const B = whaleGlbReady;                             // sculpted 12.8 m humpback proportions
      let lx, ly, lz;
      if (r < (B ? 0.64 : 0.68)) {
        const side = Math.random() < 0.5 ? -1 : 1;
        const span = B ? 9.2 : 8.4, front = B ? -6.1 : -5.4, halfL = B ? 6.3 : 5.4;
        lz = front + Math.random() * span;
        const bodyR = (B ? 1.62 : 1.22) * Math.max(0.18, 1 - Math.pow(Math.abs(lz + (B ? 1.2 : 1.4)) / halfL, 2));
        lx = side * bodyR * (0.85 + Math.random() * 0.25);
        ly = (B ? -0.7 : -0.45) + Math.random() * (B ? 1.7 : 1.0);
      } else if (r < (B ? 0.83 : 0.84)) {
        const side = Math.random() < 0.5 ? -1 : 1;
        lx = side * ((B ? 3.3 : 2.9) + Math.random() * (B ? 1.1 : 0.45)); ly = (B ? -1.9 : -1.15) + Math.random() * (B ? 0.7 : 0.3); lz = (B ? 0.2 : -2.45) + Math.random() * (B ? 1.9 : 0.9);
      } else {
        const side = Math.random() < 0.5 ? -1 : 1;
        lx = side * ((B ? 0.7 : 0.5) + Math.random() * (B ? 1.9 : 1.5)); ly = 0.05; lz = (B ? 5.2 : 4.4) + Math.random() * (B ? 1.1 : 0.9);
      }
      _bV1.set(lx, ly, lz); whaleGroup.localToWorld(_bV1);
      if (_bV1.y < 0.28) return;   // only spray the airborne parts
      const outward = lz > 3.5 ? 0.75 : (lz < -4.5 ? -0.55 : 0);
      _bV2.set(lx * (Math.abs(lx) > 0.05 ? 1 : 0.3), ly - 0.1, outward).normalize().applyQuaternion(whaleGroup.quaternion);
      const sp = 2.4 + Math.random() * 3.6;
      const vx = wvx * 0.55 + _bV2.x * sp + (Math.random() - 0.5) * 1.2;
      const vy = wvy * 0.5 + 1.6 + Math.random() * 3.8 + _bV2.y * 1.5;
      const vz = wvz * 0.55 + _bV2.z * sp + (Math.random() - 0.5) * 1.2;
      const star = Math.random() < 0.34;
      const col = pickSprayColor(star);
      if (star) spawnBP(_bV1.x, _bV1.y, _bV1.z, vx, vy, vz, 1.0 + Math.random() * 1.3, 0.55 + Math.random() * 0.6, 0.15, 0.95, col, 1, -3.4, 0.25);
      else spawnBP(_bV1.x, _bV1.y, _bV1.z, vx, vy, vz, 1.15 + Math.random() * 1.1, 0.26 + Math.random() * 0.34, 0.08, 0.85, col, 0, -7.2, 0.18);
    }

    function updateBreach(dt, time, st) {
      updateBP(dt, time);
      updateRings(dt, time);

      const bio = BREACH.active ? breachEnvelope(BREACH.t) * (BREACH.gentle ? 0.78 : 1) : 0;
      const nightK = 0.4 + 0.6 * clamp(cur.night, 0, 1);

      // ----- whale bioluminescence: emissive tint, fresnel rim shell, belly sprites, point light -----
      if (bio > 0.001 || _bioWas > 0.001) {
        const hue = (0.50 + 0.05 * Math.sin(time * 1.7) + 0.17 * Math.pow(0.5 + 0.5 * Math.sin(time * 0.8 + 0.5), 2)) % 1;
        _bioCol.setHSL(hue, 0.95, 0.46);
        _bioCol2.setHSL((hue + 0.10) % 1, 0.95, 0.52);
        whaleMat.emissive.copy(WHALE_BODY_EMIS).lerp(_bioCol, Math.min(1, bio * 1.35));
        whaleMat.emissiveIntensity = 0.30 + bio * 0.13;
        whaleFinMat.emissive.copy(WHALE_FIN_EMIS).lerp(_bioCol2, Math.min(1, bio * 1.35));
        whaleFinMat.emissiveIntensity = 0.30 + bio * 0.52;
        whaleRimMat.uniforms.uColA.value.copy(_bioCol);
        whaleRimMat.uniforms.uColB.value.copy(_bioViolet).lerp(_bioCol2, 0.35 + 0.35 * Math.sin(time * 1.1));
        whaleRimMat.uniforms.uInt.value = bio * 1.15;
        // sculpted GLB: localized bioluminescence (dark dorsal stays sculpted, white throat grooves / flipper edges / fresnel rim ignite)
        whaleGlbBio.uBio.value = bio;
        whaleGlbBio.uBioCol.value.copy(_bioCol);
        whaleGlbBio.uBioCol2.value.copy(_bioViolet).lerp(_bioCol2, 0.35 + 0.35 * Math.sin(time * 1.1));
        whaleGlbBio.uRimInt.value = bio * 0.85;
        for (let i = 0; i < whaleGlbMats.length; i++) {
          whaleGlbMats[i].emissive.copy(WHALE_GLB_EMIS).lerp(_bioCol, bio * 0.16);
          whaleGlbMats[i].emissiveIntensity = 0.24 + bio * 0.10;
        }
        for (let i = 0; i < whaleBellySprites.length; i++) {
          const s = whaleBellySprites[i];
          s.material.color.copy(i === whaleBellySprites.length - 1 ? _bioViolet : _bioCol).lerp(_bioCol2, 0.3 * Math.sin(time * 2.2 + i));
          s.material.opacity = bio * (0.14 + 0.06 * Math.sin(time * 4.4 + i * 1.3)) * nightK;
        }
        for (let i = 0; i < whaleHaloSprites.length; i++) {
          whaleHaloSprites[i].material.color.copy(i ? _bioViolet : _bioCol);
          whaleHaloSprites[i].material.opacity = bio * (i ? 0.05 : 0.075) * nightK;
        }
        whaleGlowLight.color.copy(_bioCol);
        whaleGlowLight.intensity = bio * 0.9 * nightK;
        _bioWas = bio;
      } else {
        whaleMat.emissive.copy(WHALE_BODY_EMIS); whaleMat.emissiveIntensity = 0.30;
        whaleFinMat.emissive.copy(WHALE_FIN_EMIS); whaleFinMat.emissiveIntensity = 0.30;
        whaleRimMat.uniforms.uInt.value = 0;
        whaleGlbBio.uBio.value = 0; whaleGlbBio.uRimInt.value = 0;
        for (let i = 0; i < whaleGlbMats.length; i++) { whaleGlbMats[i].emissive.copy(WHALE_GLB_EMIS); whaleGlbMats[i].emissiveIntensity = 0.24; }
        whaleBellySprites.forEach((s) => { s.material.opacity = 0; });
        whaleHaloSprites.forEach((s) => { s.material.opacity = 0; });
        whaleGlowLight.intensity = 0;
      }

      exitHalo.u.uTime.value = time; splashHalo.u.uTime.value = time;
      if (!BREACH.active) { _bioWas = 0; return; }

      BREACH.t += dt;
      const t = BREACH.t;
      if (t >= BREACH.dur) { endBreach(); return; }

      // the breach spot drifts with the yacht so the framing stays rock solid — and is re-validated every frame so
      // a drifting or turning yacht can never carry the leap onto an island (Bug A)
      {
        const lane = pickBreachLane(BREACH.gentle);
        if (Math.abs(lane.ox - BREACH.localX) > 0.01 || Math.abs(lane.oz - BREACH.localZ) > 0.01) { BREACH.localX = lane.ox; BREACH.localZ = lane.oz; BREACH.dirX = lane.dirX; BREACH.dirZ = lane.dirZ; }
      }
      BREACH.spotX = boatPos.x + BREACH.localX; BREACH.spotZ = boatPos.z + BREACH.localZ;
      const spotX = BREACH.spotX, spotZ = BREACH.spotZ, dx = BREACH.dirX, dz = BREACH.dirZ;
      const travel = BREACH.travel, peak = BREACH.peak;
      const exitX = spotX - dx * travel * 0.5, exitZ = spotZ - dz * travel * 0.5;
      const diveX = spotX + dx * travel * 0.5, diveZ = spotZ + dz * travel * 0.5;
      const tB = 1.4, tA = 2.65, tD = 3.9, half = 1.25;
      const u12 = (t - tA) / (tD - tB);
      const s = (t - tA) / half;
      const yExit = waveY(exitX, exitZ, time);

      // camera focus: follows the arc from the exit side to the splash so both ends stay in frame
      const fo = lerp(-travel * 0.06, travel * 0.20, smooth(2.9, 4.15, t));
      const fh = lerp(BREACH.focusH, BREACH.focusH * 0.42, smooth(2.9, 4.15, t));
      BREACH.focus.set(spotX + dx * fo, fh + yExit, spotZ + dz * fo);
      BREACH.state = t < 1.4 ? 'buildup' : (t < 3.9 ? 'leap' : (t < 6.8 ? 'splash' : 'settle'));

      // ---------- 0.0–1.4s build: bioluminescent halo + rising ripple rings at the exit point ----------
      const buildIn = smooth(0.04, 1.25, t);
      const exitInt = buildIn * (1 - smooth(1.55, 2.55, t)) * (BREACH.gentle ? 0.8 : 1) * nightK;
      exitHalo.mesh.visible = exitInt > 0.01;
      if (exitHalo.mesh.visible) {
        exitHalo.mesh.position.set(exitX, yExit + 0.32, exitZ);
        const sc = lerp(7, 24, smooth(0, 1.1, t)) * (BREACH.gentle ? 0.85 : 1);
        exitHalo.mesh.scale.set(sc, sc, 1);
        exitHalo.u.uInt.value = exitInt * 0.72;
        exitHalo.u.uColor.value.setHSL(0.49 + 0.025 * Math.sin(time * 2.0), 0.95, 0.40);
        exitHalo.u.uRipple.value = 1;
      }
      exitGlowSprite.visible = exitInt > 0.01;
      if (exitGlowSprite.visible) {
        exitGlowSprite.position.set(exitX, yExit + 1.1 + 1.3 * buildIn, exitZ);
        const gs = lerp(5, 17, buildIn);
        exitGlowSprite.scale.set(gs, gs * 0.72, 1);
        exitGlowSprite.material.color.setHSL(0.49 + 0.03 * Math.sin(time * 1.8), 0.95, 0.42);
        exitGlowSprite.material.opacity = exitInt * (0.22 + 0.06 * Math.sin(time * 5.5));
      }
      for (let i = 0; i < BREACH.buildRingT.length; i++) {
        if (!BREACH.buildDone[i] && t >= BREACH.buildRingT[i]) {
          BREACH.buildDone[i] = true;
          spawnRing(exitX, exitZ, 1.2, 7.5 + i * 1.6, 1.5 + i * 0.15, 0.78 * nightK, RING_COLS.pale, RING_COLS.aqua, 2.0, 6, 0.42);
        }
      }

      // ---------- whale trajectory (1.4s exit → 2.65s apex → 3.9s dive) ----------
      const tShow = tA - half * Math.sqrt(1 + 5.6 / peak);
      const tHide = tA + half * 1.26;
      const whaleOn = t >= tShow && t <= tHide;
      const vh = travel / (tD - tB);
      const vy = -peak * 2 * s / half;
      const pitch = Math.atan2(vy, vh);
      const wx = spotX + dx * travel * u12;
      const wz = spotZ + dz * travel * u12;
      const wy = yExit + peak * (1 - s * s);
      if (whaleOn) {
        const roll = (BREACH.gentle ? 0.24 : 0.46) * Math.sin(Math.PI * clamp((t - tB) / (tD - tB), 0, 1));
        const yaw = Math.atan2(-dx, -dz) + 0.06 * Math.sin((t - tB) * 2.4);
        whaleGroup.visible = true;
        whaleGroup.position.set(wx, wy, wz);
        whaleGroup.rotation.set(pitch, yaw, roll, 'YXZ');
        whaleTail.rotation.x = Math.sin(time * 4.4) * 0.30 - 0.12 + 0.35 * clamp(vy / 15, -0.6, 0.7);
        whaleTail.rotation.y = Math.sin(time * 3.1) * 0.06;
        // sculpted GLB tail-flex (vertex shader): vigorous stroke through the arc, stronger on the dive
        whaleGlbBio.uTailWave.value = time * 4.5;
        whaleGlbBio.uTailAmp.value = 0.15 + 0.06 * clamp(vy / 15, -0.6, 0.7);
        CRE.whalePos.set(wx, wy, wz);
        whaleShadow.visible = false;
      } else {
        whaleGroup.visible = false;
      }

      // ---------- 2.0–4.4s starlight spray shower off flanks / pectorals / fluke ----------
      if (t > 1.32 && t < 4.38 && whaleOn) {
        BREACH.accSpray += dt * (BREACH.gentle ? 48 : 86) * smooth(1.32, 2.0, t) * (1 - 0.55 * smooth(3.8, 4.38, t));
        if (BREACH.accSpray > 0.01) whaleGroup.updateMatrixWorld(true);
        while (BREACH.accSpray >= 1) {
          BREACH.accSpray -= 1;
          emitWhaleSpray(dx * vh, vy, dz * vh);
        }
      }

      // ---------- 3.9–6.8s splashdown: luminous mist burst + glowing shockwave rings ----------
      const splashT = t - 3.9;
      if (!BREACH.splashDone && t >= 3.88) {
        BREACH.splashDone = true;
        const sw = waveY(diveX, diveZ, time);
        for (let i = 0; i < 60; i++) {
          const a = Math.random() * 6.283, rr = Math.random();
          const sp = 2.2 + rr * 5.6;
          const up = 2.0 + Math.random() * 6.5;
          const col = pickSprayColor(Math.random() < 0.3);
          spawnBP(diveX + Math.cos(a) * rr * 2.2, sw + 0.35 + Math.random() * 0.8, diveZ + Math.sin(a) * rr * 2.2,
            Math.cos(a) * sp + dx * 1.8, up, Math.sin(a) * sp + dz * 1.8,
            1.0 + Math.random() * 1.5, 0.26 + Math.random() * 0.42, 0.08, 0.72, col, Math.random() < 0.38 ? 1 : 0, -6.4, 0.22);
        }
        for (let i = 0; i < 14; i++) {
          const a = Math.random() * 6.283, rr = Math.random();
          spawnBP(diveX + Math.cos(a) * rr * 3.2, sw + 0.9 + Math.random() * 1.6, diveZ + Math.sin(a) * rr * 3.2,
            Math.cos(a) * (0.8 + rr * 2.0), 1.4 + Math.random() * 2.6, Math.sin(a) * (0.8 + rr * 2.0),
            1.8 + Math.random() * 1.2, 2.0 + Math.random() * 2.2, 4.0 + Math.random() * 2.6, 0.2, pickSprayColor(false), 0, 0.35, 0.9);
        }
        spawnRing(diveX, diveZ, 1.2, 21 * (BREACH.gentle ? 0.72 : 1), 2.9, 0.95 * nightK, RING_COLS.pale, RING_COLS.aqua, 3.2, 9, 0.62);
      }
      if (BREACH.splashDone) {
        for (let i = 0; i < BREACH.trailRings.length; i++) {
          if (BREACH.trailRings[i] > 0 && t >= 3.88 + BREACH.trailRings[i]) {
            BREACH.trailRings[i] = 0;
            spawnRing(diveX, diveZ, 0.9, (15.5 - i * 4.2) * (BREACH.gentle ? 0.72 : 1), 2.7 - i * 0.25, (0.8 - i * 0.12) * nightK, RING_COLS.white, i ? RING_COLS.cyan : RING_COLS.azure, 3.0, 8, 0.56 - i * 0.05);
          }
        }
      }
      const splashInt = smooth(-0.04, 0.22, splashT) * (1 - smooth(0.5, 2.8, splashT));
      splashHalo.mesh.visible = splashInt > 0.01;
      if (splashHalo.mesh.visible) {
        splashHalo.mesh.position.set(diveX, waveY(diveX, diveZ, time) + 0.34, diveZ);
        const sc = lerp(5, 26, smooth(0, 1.6, splashT)) * (BREACH.gentle ? 0.75 : 1);
        splashHalo.mesh.scale.set(sc, sc, 1);
        splashHalo.u.uInt.value = splashInt * 0.5 * nightK;
        splashHalo.u.uColor.value.setHSL(0.49, 0.95, 0.40);
        splashHalo.u.uRipple.value = 0.6;
      }
      const mistA = smooth(-0.02, 0.3, splashT) * (1 - smooth(0.5, 2.6, splashT));
      const mistB = smooth(0.08, 0.55, splashT) * (1 - smooth(0.9, 3.2, splashT));
      const sw2 = waveY(diveX, diveZ, time);
      splashMistA.visible = mistA > 0.01; splashMistB.visible = mistB > 0.01; splashMistC.visible = mistB > 0.01;
      if (splashMistA.visible) {
        splashMistA.position.set(diveX, sw2 + 2.4 + 2.6 * smooth(0, 1.2, splashT), diveZ);
        const gs = lerp(7, 20, smooth(0, 1.5, splashT));
        splashMistA.scale.set(gs, gs * 0.72, 1);
        splashMistA.material.opacity = mistA * 0.16 * nightK;
        splashMistA.material.color.setHSL(0.49, 0.95, 0.5);
      }
      if (splashMistB.visible) {
        splashMistB.position.set(diveX - dx * 2.5, sw2 + 1.6 + 1.8 * smooth(0, 1.4, splashT), diveZ - dz * 2.5);
        const gs = lerp(5, 17, smooth(0, 1.8, splashT));
        splashMistB.scale.set(gs, gs * 0.66, 1);
        splashMistB.material.opacity = mistB * 0.12 * nightK;
        splashMistB.material.color.setHSL(0.48, 0.95, 0.5);
        splashMistC.position.set(diveX + dx * 2.8, sw2 + 2.0 + 2.2 * smooth(0, 1.4, splashT), diveZ + dz * 2.8);
        const gs2 = lerp(4, 14, smooth(0, 1.8, splashT));
        splashMistC.scale.set(gs2, gs2 * 0.7, 1);
        splashMistC.material.opacity = mistB * 0.1 * nightK;
        splashMistC.material.color.setHSL(0.73, 0.85, 0.56);
      }
    }

    // camera aim (boat-local yaw/pitch) that frames the whole leap cleanly
    function breachAim() {
      if (!BREACH.active) return null;
      _aimE.set(0.78, DECK_Y + 1.45, 3.35).applyQuaternion(boatQuat).add(boatPos);
      _aimD.copy(BREACH.focus).sub(_aimE).applyQuaternion(_aimQi.copy(boatQuat).invert());
      const len = _aimD.length() || 1;
      return { yaw: Math.atan2(-_aimD.x, -_aimD.z), pitch: Math.asin(clamp(_aimD.y / len, -1, 1)) };
    }
    function breachInfo() {
      return { active: BREACH.active, t: +BREACH.t.toFixed(2), state: BREACH.state, gentle: BREACH.gentle, peak: BREACH.peak };
    }

    // --- shark (fishing interference) ---
    const sharkGroup = new T.Group(); sharkGroup.visible = false; scene.add(sharkGroup);
    const sharkProc = [];
    {
      const mat = new T.MeshStandardMaterial({ color: 0x47525c, roughness: 0.5 });
      const body = new T.Mesh(new T.SphereGeometry(0.5, 10, 8), mat); body.scale.set(0.55, 0.55, 2.4); body.position.y = -0.35; sharkGroup.add(body); sharkProc.push(body);
      const fin = new T.Mesh(new T.ConeGeometry(0.36, 0.95, 4), mat); fin.position.set(0, 0.55, -0.1); fin.scale.set(0.28, 1, 1); fin.rotation.x = 0.25; sharkGroup.add(fin); sharkProc.push(fin);
      const tail = new T.Mesh(new T.ConeGeometry(0.4, 0.8, 4), mat); tail.rotation.x = -Math.PI / 2; tail.position.set(0, -0.1, 1.5); tail.scale.set(0.3, 1, 1.2); sharkGroup.add(tail); sharkProc.push(tail);
    }

    /* ---------- sculpted CC0 돌고래 · 물개 · 낚시 상어 (mint.gg · CC0 1.0 Universal) — v20270101-4 ----------
       "돌고래 입이 종이컵이야" 지적을 받은 원뿔 주둥이 절차적 파츠를 mint.gg PBR 조각 모델로 전면 교체.
       · dolphin.glb  = mint.gg Bottlenose Dolphin (남방큰돌고래) 19,230 tris · 1.12 MB · 0.638 × 1.070 × 1.899 m as delivered
       · seal.glb     = mint.gg Seal (잔점박이·점박이물개) 18,782 tris · 1.37 MB · 1.637 × 1.013 × 1.891 m as delivered
       · shark.glb    = mint.gg Great White Shark 19,236 tris · 1.43 MB · 0.971 × 0.894 × 1.905 m as delivered
       세 모델 모두 원본 임베디드 PBR 텍스처(diffuse = sRGB · ORM의 G = roughness · normal)를 그대로 살리고,
       금속도는 유기질 피부에 맞춰 0으로, 프래그먼트 무늬 오버레이는 얹지 않는다(고래상어 교훈).
       정점 셰이더는 꼬리로 갈수록 커지는 가벼운 S자 유영 파동만 더한다. mint.gg 조각은 머리가 +Z이므로
       래퍼를 rotation.y = π로 뒤집어 이 게임의 머리 = 로컬 −Z 규칙에 맞춘다. */
    function marineSculptParts(gltf) {
      if (!gltf || !gltf.scene) return null;
      gltf.scene.updateMatrixWorld(true);
      const src = [];
      gltf.scene.traverse((o) => { if (o.isMesh && o.geometry) src.push(o); });
      if (!src.length) return null;
      const box = new T.Box3().setFromObject(gltf.scene);
      const size = box.getSize(new T.Vector3());
      const ctr = box.getCenter(new T.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z, 0.0001);
      const parts = src.map((o) => {
        const geo = o.geometry.clone();
        geo.applyMatrix4(o.matrixWorld);
        geo.translate(-ctr.x, -ctr.y, -ctr.z);          // 조각 중심을 래퍼 원점에 (mint 단위, 최장변 ≈ 1.9)
        geo.computeBoundingSphere();
        return { geo, srcMat: o.material || {} };
      });
      return { parts, maxDim, size };
    }
    function marineSculptMaterial(srcMat, uni, cacheKey, skin) {
      const mat = new T.MeshStandardMaterial({
        map: srcMat.map || null,
        normalMap: srcMat.normalMap || null,
        roughnessMap: srcMat.roughnessMap || null,
        roughness: srcMat.roughnessMap ? 1.0 : 0.6,
        metalness: 0.0,
        color: new T.Color(0xffffff),
        emissive: new T.Color(skin.emissive), emissiveIntensity: skin.emissiveInt,
      });
      if (mat.map) { mat.map.encoding = T.sRGBEncoding; mat.map.anisotropy = 4; mat.map.needsUpdate = true; }
      if (mat.normalMap) mat.normalMap.anisotropy = 4;
      if (mat.roughnessMap) mat.roughnessMap.anisotropy = 4;
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uSwimWave = uni.uSwimWave;
        shader.uniforms.uSwimAmp = uni.uSwimAmp;
        shader.vertexShader = `uniform float uSwimWave; uniform float uSwimAmp;\n          ` + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          {
            float tw = 1.0 - smoothstep(${skin.tailZ.toFixed(2)}, ${skin.headZ.toFixed(2)}, position.z);   // 0 at the head (+z) .. 1 at the tail (−z)
            tw = tw * tw;
            transformed.x += sin(uSwimWave + position.z * ${skin.kZ.toFixed(2)}) * tw * uSwimAmp;
            transformed.y += sin(uSwimWave * 0.5 + position.z * ${(skin.kZ * 0.62).toFixed(2)}) * tw * uSwimAmp * ${skin.ampY.toFixed(2)};
          }`);
      };
      mat.customProgramCacheKey = () => cacheKey;
      return mat;
    }
    // --- 남방큰돌고래 떼 (2~4마리, 서로 다른 크기·위상) ---
    const DOLPHIN_LEN = 3.0;                             // nose-to-fluke metres (남방큰돌고래 2.3–3.0 m)
    const DOLPHIN_POD = 4;                               // 6개 슬롯 중 4마리만 보여 무리 밀도를 2~4마리로 맞춘다
    const DOLPHIN_SIZE = [1.0, 0.86, 1.05, 0.93];        // 개체별 크기 차이
    let dolphinGlbReady = false;
    function setupDolphinGlb(gltf) {
      if (dolphinGlbReady) return;
      const st = marineSculptParts(gltf);
      if (!st) return;
      const sc = DOLPHIN_LEN / st.maxDim;
      dolphins.forEach((d, i) => {
        if (i >= DOLPHIN_POD) return;
        const uni = { uSwimWave: { value: i * 1.7 }, uSwimAmp: { value: 0.105 } };
        const model = new T.Group();
        model.name = 'dolphin-sculpt';
        model.rotation.y = Math.PI;                      // 머리 +Z → 이 게임의 머리 −Z
        model.scale.setScalar(sc * DOLPHIN_SIZE[i]);
        for (const p of st.parts) {
          const mat = marineSculptMaterial(p.srcMat, uni, 'yw-dolphin-swim-v1', { headZ: 0.26, tailZ: -0.95, kZ: 3.4, ampY: 0.22, emissive: '#0f263c', emissiveInt: 0.16 });
          const mesh = new T.Mesh(p.geo, mat); mesh.frustumCulled = false;
          model.add(mesh);
        }
        d.model = model; d.uni = uni; d.glb = true;
        d.g.add(model);
        d.proc.forEach((o) => { o.visible = false; });   // 종이컵 주둥이 절차 파츠는 즉시 숨김
      });
      dolphinGlbReady = true; GLB.dolphinReady = true;
    }
    glbPromises['dolphin'].then((g) => { if (g) setupDolphinGlb(g); });
    // --- 점박이물개 떼 ---
    const SEAL_LEN = 1.8;                                // nose-to-tail metres (점박이·잔점박이물개 1.5–1.9 m)
    const SEAL_SIZE = [1.0, 0.9, 1.04, 0.94, 0.86];
    let sealGlbReady = false;
    function setupSealGlb(gltf) {
      if (sealGlbReady) return;
      const st = marineSculptParts(gltf);
      if (!st) return;
      const sc = SEAL_LEN / st.maxDim;
      seals.forEach((s, i) => {
        const uni = { uSwimWave: { value: i * 1.3 }, uSwimAmp: { value: 0.035 } };
        const model = new T.Group();
        model.name = 'seal-sculpt';
        model.rotation.y = Math.PI;
        model.scale.setScalar(sc * SEAL_SIZE[i]);
        for (const p of st.parts) {
          const mat = marineSculptMaterial(p.srcMat, uni, 'yw-seal-swim-v1', { headZ: 0.34, tailZ: -0.95, kZ: 3.0, ampY: 0.3, emissive: '#4a5a68', emissiveInt: 0.42 });
          const mesh = new T.Mesh(p.geo, mat); mesh.frustumCulled = false;
          model.add(mesh);
        }
        s.model = model; s.uni = uni; s.glb = true;
        s.g.add(model);
        s.proc.forEach((o) => { o.visible = false; });
      });
      sealGlbReady = true; GLB.sealReady = true;
    }
    glbPromises['seal'].then((g) => { if (g) setupSealGlb(g); });
    // --- 낚시 상어 (밥줄 주변 선회) ---
    const SHARK_LEN = 3.4;                               // nose-to-tail metres (백상아리 3–4.5 m)
    let sharkGlbReady = false;
    let sharkUni = null, sharkModel = null;
    function setupSharkGlb(gltf) {
      if (sharkGlbReady) return;
      const st = marineSculptParts(gltf);
      if (!st) return;
      const sc = SHARK_LEN / st.maxDim;
      const uni = { uSwimWave: { value: 0 }, uSwimAmp: { value: 0.075 } };
      const model = new T.Group();
      model.name = 'shark-sculpt';
      model.rotation.y = Math.PI;
      model.scale.setScalar(sc);
      for (const p of st.parts) {
        const mat = marineSculptMaterial(p.srcMat, uni, 'yw-shark-swim-v1', { headZ: 0.24, tailZ: -0.95, kZ: 3.1, ampY: 0.2, emissive: '#243642', emissiveInt: 0.3 });
        const mesh = new T.Mesh(p.geo, mat); mesh.frustumCulled = false;
        model.add(mesh);
      }
      sharkUni = uni; sharkModel = model; sharkGroup.add(model);
      sharkProc.forEach((o) => { o.visible = false; });   // 구체 몸통 + 원뿔 지느러미 숨김
      sharkGlbReady = true; GLB.sharkReady = true;
    }
    glbPromises['shark'].then((g) => { if (g) setupSharkGlb(g); });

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

    // --- Life of Pi bioluminescent night creatures (visible from deck AND underwater at night) ---
    const nightBioGroup = new T.Group(); nightBioGroup.visible = false; scene.add(nightBioGroup);
    const glowSquids = [];
    const combJellies = [];
    {
      const bioColor = new T.Color();
      // 8 sleek firefly squids with diamond fins, waving tentacles, twinkling photophore dots
      for (let i = 0; i < 8; i++) {
        const g = new T.Group();
        const bodyMat = new T.MeshBasicMaterial({
          color: 0x5ff0ff, transparent: true, opacity: 0.78,
          depthWrite: false, blending: T.AdditiveBlending, fog: false,
        });
        const finMat = new T.MeshBasicMaterial({
          color: 0xbe8aff, transparent: true, opacity: 0.62, side: T.DoubleSide,
          depthWrite: false, blending: T.AdditiveBlending, fog: false,
        });
        const tentMat = new T.MeshBasicMaterial({
          color: 0x62f2ff, transparent: true, opacity: 0.68,
          depthWrite: false, blending: T.AdditiveBlending, fog: false,
        });
        const haloMat = new T.SpriteMaterial({
          map: glowTex, color: 0x55e8ff, transparent: true, opacity: 0.55,
          depthWrite: false, blending: T.AdditiveBlending, fog: false,
        });
        const mantle = new T.Mesh(new T.ConeGeometry(0.24, 1.05, 10), bodyMat);
        mantle.rotation.x = -Math.PI / 2; mantle.position.z = -0.18; mantle.renderOrder = 25; g.add(mantle);
        const head = new T.Mesh(new T.SphereGeometry(0.21, 10, 8), bodyMat);
        head.scale.set(1.0, 0.78, 1.25); head.position.z = 0.28; head.renderOrder = 25; g.add(head);
        // twin diamond mantle fins
        const finGeo = new T.ConeGeometry(0.26, 0.48, 3);
        const fl = new T.Mesh(finGeo, finMat); fl.rotation.set(-Math.PI / 2, 0, Math.PI / 2); fl.scale.set(0.25, 1, 1); fl.position.set(0.22, 0, -0.45); fl.renderOrder = 25; g.add(fl);
        const fr = new T.Mesh(finGeo, finMat); fr.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); fr.scale.set(0.25, 1, 1); fr.position.set(-0.22, 0, -0.45); fr.renderOrder = 25; g.add(fr);
        // twinkling photophore dots along mantle
        const dots = [];
        for (let k = 0; k < 5; k++) {
          const dm = new T.SpriteMaterial({
            map: glowTex, color: 0xffffff, transparent: true, opacity: 0.9,
            depthWrite: false, blending: T.AdditiveBlending, fog: false,
          });
          const ds = new T.Sprite(dm);
          ds.position.set((k % 2 ? 0.14 : -0.14), 0.13, -0.42 + k * 0.16);
          ds.scale.set(0.28, 0.28, 1); ds.renderOrder = 26; g.add(ds);
          dots.push({ m: dm, ph: k * 1.15 + i });
        }
        // waving translucent tentacles
        const tents = [];
        for (let t = 0; t < 6; t++) {
          const a = (t / 6) * Math.PI * 2;
          const tm = new T.Mesh(new T.CylinderGeometry(0.028, 0.008, 0.95 + (t % 2) * 0.28, 5), tentMat);
          tm.rotation.x = Math.PI / 2;
          tm.position.set(Math.cos(a) * 0.11, Math.sin(a) * 0.08, 0.85);
          tm.renderOrder = 25; g.add(tm);
          tents.push({ m: tm, a, ph: t * 0.8 + i });
        }
        const halo = new T.Sprite(haloMat); halo.scale.set(2.8, 2.8, 1); halo.renderOrder = 24; g.add(halo);
        const sc = 0.92 + (i % 3) * 0.26;
        g.scale.setScalar(sc);
        nightBioGroup.add(g);
        glowSquids.push({
          g, bodyMat, finMat, tentMat, haloMat, dots, tents,
          ang: (i / 8) * Math.PI * 2,
          rad: 6.2 + (i % 3) * 2.9,
          spd: 0.24 + (i % 4) * 0.06,
          ph: i * 1.4,
          hueOff: i * 0.13,
          depthDeck: -0.25 - (i % 3) * 0.22,
          depthSwim: -1.4 - (i % 3) * 1.1,
          dir: i % 2 === 0 ? 1 : -1,
        });
      }
      // 5 iridescent rainbow comb jellies (pulsing neon-pastel comb rows)
      for (let i = 0; i < 5; i++) {
        const g = new T.Group();
        const bellMat = new T.MeshBasicMaterial({
          color: 0x8be9ff, transparent: true, opacity: 0.26,
          depthWrite: false, blending: T.AdditiveBlending, fog: false,
        });
        const bell = new T.Mesh(new T.SphereGeometry(0.46, 14, 10), bellMat);
        bell.scale.set(0.88, 1.25, 0.88); bell.renderOrder = 25; g.add(bell);
        const rows = [];
        for (let r = 0; r < 4; r++) {
          const rm = new T.MeshBasicMaterial({
            color: 0xff80ff, transparent: true, opacity: 0.82,
            depthWrite: false, blending: T.AdditiveBlending, fog: false,
          });
          const rib = new T.Mesh(new T.TorusGeometry(0.41, 0.032, 6, 18, Math.PI * 0.82), rm);
          rib.rotation.set(0, (r * Math.PI) / 4, Math.PI * 0.09);
          rib.scale.set(1, 1.2, 1); rib.renderOrder = 26; g.add(rib);
          rows.push({ m: rm, ph: r * 0.4 + i });
        }
        const haloMat = new T.SpriteMaterial({
          map: glowTex, color: 0xff8af0, transparent: true, opacity: 0.45,
          depthWrite: false, blending: T.AdditiveBlending, fog: false,
        });
        const halo = new T.Sprite(haloMat); halo.scale.set(2.4, 2.4, 1); halo.renderOrder = 24; g.add(halo);
        nightBioGroup.add(g);
        combJellies.push({
          g, bell, bellMat, rows, haloMat,
          ang: (i / 5) * Math.PI * 2 + 0.4,
          rad: 5.5 + (i % 3) * 3.1,
          ph: i * 1.9,
          hueOff: i * 0.21,
          depthDeck: -0.22 - (i % 2) * 0.28,
          depthSwim: -1.1 - (i % 3) * 1.25,
        });
      }
      function updateNightBioColors(t, alpha, bpos, isSwim) {
        glowSquids.forEach((sq) => {
          const a = sq.ang + t * sq.spd * sq.dir;
          const x = bpos.x + Math.cos(a) * sq.rad + Math.sin(t * 0.7 + sq.ph) * 0.8;
          const z = bpos.z + Math.sin(a) * sq.rad + Math.cos(t * 0.6 + sq.ph) * 0.8;
          const yBase = isSwim ? sq.depthSwim : waveY(x, z, t) + sq.depthDeck;
          sq.g.position.set(x, yBase + Math.sin(t * 1.4 + sq.ph) * 0.22, z);
          // face forward along circular swim tangent
          const dx = -Math.sin(a) * sq.dir, dz = Math.cos(a) * sq.dir;
          sq.g.rotation.order = 'YXZ';
          sq.g.rotation.y = Math.atan2(-dx, -dz);
          sq.g.rotation.x = Math.sin(t * 1.6 + sq.ph) * 0.14;
          // shimmering cyan -> orchid -> sapphire -> pearl-pink cycle
          const h1 = (0.50 + Math.sin(t * 0.55 + sq.hueOff * 6.28) * 0.18 + 1) % 1;
          const h2 = (h1 + 0.28) % 1;
          bioColor.setHSL(h1, 0.92, 0.68);
          sq.bodyMat.color.copy(bioColor); sq.bodyMat.opacity = 0.76 * alpha;
          sq.tentMat.color.copy(bioColor); sq.tentMat.opacity = 0.68 * alpha;
          bioColor.setHSL(h2, 0.95, 0.72);
          sq.finMat.color.copy(bioColor); sq.finMat.opacity = 0.66 * alpha;
          sq.haloMat.color.copy(bioColor); sq.haloMat.opacity = (0.38 + 0.22 * Math.sin(t * 3.1 + sq.ph)) * alpha;
          sq.dots.forEach((d) => {
            const tw = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * 5.2 + d.ph), 2);
            d.m.opacity = tw * alpha;
            bioColor.setHSL((h1 + 0.12 + d.ph * 0.05) % 1, 0.95, 0.80);
            d.m.color.copy(bioColor);
          });
          sq.tents.forEach((tn) => {
            tn.m.rotation.z = Math.sin(t * 3.6 + tn.ph) * 0.28;
            tn.m.rotation.x = Math.PI / 2 + Math.cos(t * 3.1 + tn.ph) * 0.22;
          });
        });
        combJellies.forEach((cj) => {
          const a = cj.ang + t * 0.14;
          const x = bpos.x + Math.cos(a) * cj.rad;
          const z = bpos.z + Math.sin(a) * cj.rad;
          const yBase = isSwim ? cj.depthSwim : waveY(x, z, t) + cj.depthDeck;
          cj.g.position.set(x, yBase + Math.sin(t * 0.9 + cj.ph) * 0.28, z);
          cj.g.rotation.y = t * 0.35 + cj.ph;
          cj.g.rotation.z = Math.sin(t * 0.7 + cj.ph) * 0.22;
          const pulse = 1 + Math.sin(t * 2.0 + cj.ph) * 0.09;
          cj.bell.scale.set(0.88 * pulse, 1.25 / pulse, 0.88 * pulse);
          cj.bellMat.opacity = 0.24 * alpha;
          cj.rows.forEach((r, idx) => {
            const rh = (t * 0.28 + cj.hueOff + idx * 0.19) % 1;
            bioColor.setHSL(rh, 0.95, 0.70);
            r.m.color.copy(bioColor);
            r.m.opacity = (0.58 + 0.36 * Math.sin(t * 4.2 + r.ph)) * alpha;
          });
          bioColor.setHSL((t * 0.22 + cj.hueOff) % 1, 0.92, 0.70);
          cj.haloMat.color.copy(bioColor);
          cj.haloMat.opacity = (0.34 + 0.18 * Math.sin(t * 2.4 + cj.ph)) * alpha;
        });
      }
      nightBioGroup.userData.update = updateNightBioColors;
    }

    // --- sea turtle + reef garden (underwater) ---
    const reefGroup = new T.Group(); reefGroup.visible = false; scene.add(reefGroup);
    let uwRegionTint = null;   // { sandMat, coralMat, sandUni } — re-tinted per region (Okinawa brighter coral sand)
    let turtle, turtleParts, jellyGroups = [], jellyMats = [], kelpTimeU = { value: 0 }, sandUni = null,
      bubblesPts, bubbleData, planktonPts, planktonMat, shafts = [], fishShapes = null, fishSchools = [],
      glbFishSets = [], glbBobberSets = [], glbBobberGroup = null, glbFishActive = false,
      updateFishSchools = function () {};
    {
      /* ================= procedural reef geometry toolkit ================= */
      const rng32 = (seed) => {
        let s = (seed >>> 0) || 1;
        return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      };
      const rnd = rng32(20261229);
      const hash2 = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
      const vnoise = (x, y) => {
        const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
        const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
        const a = hash2(ix, iy), b = hash2(ix + 1, iy), c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
        return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
      };
      const fbm2 = (x, y) => { let v = 0, a = 0.5; for (let i = 0; i < 4; i++) { v += a * vnoise(x, y); x = x * 2.03 + 17.3; y = y * 2.03 + 9.1; a *= 0.5; } return v; };

      // gentle rolling sandy dunes (reef-local coordinates)
      const FLOOR_Y = -7.6;
      const duneY = (x, z) => FLOOR_Y
        + Math.sin(x * 0.16 + 1.2) * 0.42 + Math.sin(z * 0.21 - 0.7) * 0.38
        + Math.sin((x + z) * 0.09 + 0.4) * 0.48 + Math.sin(x * 0.05 - z * 0.07 + 1.7) * 0.42
        + Math.sin(x * 0.31 - z * 0.27) * 0.10;

      const _hE = new T.Euler(), _hQ = new T.Quaternion(), _hP = new T.Vector3(), _hS = new T.Vector3(), _hM = new T.Matrix4();
      function placeGeo(g, x, y, z, rx, ry, rz, sx, sy, sz) {
        _hE.set(rx || 0, ry || 0, rz || 0, 'YXZ');
        _hQ.setFromEuler(_hE);
        _hP.set(x || 0, y || 0, z || 0);
        const sxx = sx == null ? 1 : sx;
        _hS.set(sxx, sy == null ? sxx : sy, sz == null ? sxx : sz);
        _hM.compose(_hP, _hQ, _hS);
        g.applyMatrix4(_hM);
        return g;
      }
      function paintGeo(g, colorFn) {
        const pos = g.attributes.position, n = pos.count;
        const arr = new Float32Array(n * 3); const c = new T.Color(); const v = new T.Vector3();
        for (let i = 0; i < n; i++) {
          v.fromBufferAttribute(pos, i);
          colorFn(v, c, i);
          arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b;
        }
        g.setAttribute('color', new T.BufferAttribute(arr, 3));
        return g;
      }
      const paintSolid = (g, color) => { const cc = (color && color.isColor) ? color : new T.Color(color); return paintGeo(g, (v, c) => c.copy(cc)); };
      const nonIdx = (g) => (g.index ? g.toNonIndexed() : g);
      function mergeGeos(geos) {
        const names = Object.keys(geos[0].attributes).filter(nm => geos.every(g => !!g.attributes[nm]));
        const out = new T.BufferGeometry();
        for (const nm of names) {
          const size = geos[0].attributes[nm].itemSize;
          let total = 0; for (const g of geos) total += g.attributes[nm].count;
          const arr = new Float32Array(total * size); let off = 0;
          for (const g of geos) { arr.set(g.attributes[nm].array, off); off += g.attributes[nm].array.length; }
          out.setAttribute(nm, new T.BufferAttribute(arr, size));
        }
        return out;
      }
      // tapered tube along a poly-line (for staghorn branches, sea fans, sponges, tentacles)
      function makeTubeGeo(pts, radii, radialSegs, colA, colB) {
        const N = pts.length, R = radialSegs;
        const pos = [], col = [], idx = [];
        const tang = new T.Vector3(), nrm = new T.Vector3(), bin = new T.Vector3(), prevN = new T.Vector3(), tmp = new T.Vector3();
        const c = new T.Color();
        for (let j = 0; j < N; j++) {
          tang.subVectors(pts[Math.min(N - 1, j + 1)], pts[Math.max(0, j - 1)]).normalize();
          if (j === 0) {
            tmp.set(1, 0, 0); if (Math.abs(tang.x) > 0.9) tmp.set(0, 0, 1);
            nrm.crossVectors(tang, tmp).normalize();
          } else {
            nrm.copy(prevN).addScaledVector(tang, -prevN.dot(tang));
            if (nrm.lengthSq() < 1e-6) nrm.set(1, 0, 0);
            nrm.normalize();
          }
          bin.crossVectors(tang, nrm).normalize();
          prevN.copy(nrm);
          const t = N > 1 ? j / (N - 1) : 0;
          c.copy(colA).lerp(colB, Math.pow(t, 1.35));
          for (let k = 0; k < R; k++) {
            const a = (k / R) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
            pos.push(pts[j].x + (nrm.x * ca + bin.x * sa) * radii[j], pts[j].y + (nrm.y * ca + bin.y * sa) * radii[j], pts[j].z + (nrm.z * ca + bin.z * sa) * radii[j]);
            col.push(c.r, c.g, c.b);
          }
        }
        for (let j = 0; j < N - 1; j++) for (let k = 0; k < R; k++) {
          const a = j * R + k, b = j * R + (k + 1) % R, c2 = a + R, d = b + R;
          idx.push(a, c2, b, b, c2, d);
        }
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
        g.setIndex(idx);
        g.computeVertexNormals();
        return g.toNonIndexed();
      }

      /* ================= sea floor: dunes, pebbles, rock ledges ================= */
      const SAND_DARK = new T.Color(0x7c9fa4), SAND_MID = new T.Color(0xa9c7bc), SAND_LIGHT = new T.Color(0xd5cbaf);
      const MOUND_DARK = new T.Color(0x5a7f88), MOUND_LIGHT = new T.Color(0x9cc4ad);
      const SAND = [];   // rock/mound parts merged into sandwear handle
      function addMound(x, z, rx, h, rz, rot) {
        const g = new T.SphereGeometry(1, 14, 9);
        const p = g.attributes.position;
        const ph = rnd() * 6.28;
        for (let i = 0; i < p.count; i++) {
          const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
          const a = Math.atan2(vz, vx);
          const k = 1 + 0.13 * Math.sin(a * 3 + ph) + 0.08 * Math.sin(a * 5.3 + ph * 2 + vy * 2.2) + 0.05 * Math.sin(vy * 4 + ph);
          p.setXYZ(i, vx * k * rx, vy * k * h, vz * k * rz);
        }
        g.computeVertexNormals();
        const g2 = g.toNonIndexed();
        paintGeo(g2, (v, c) => {
          const up = clamp(v.y / (h * 1.1) * 0.5 + 0.5, 0, 1);
          const n = 0.5 + 0.5 * Math.sin(v.x * 2.3 + ph) * Math.sin(v.z * 1.9 + ph * 1.3);
          c.copy(MOUND_DARK).lerp(MOUND_LIGHT, clamp(up * 0.85 + n * 0.22, 0, 1));
        });
        placeGeo(g2, x, duneY(x, z) + h * 0.05, z, 0, rot, 0);
        SAND.push(g2);
      }

      // reef mound height lookup (for seating corals on the mound crests)
      function seatY(mounds, px, pz) {
        let y = duneY(px, pz);
        for (const m of mounds) {
          const dx = (px - m.x) / m.rx, dz = (pz - m.z) / m.rz;
          const d = Math.hypot(dx, dz);
          if (d < 1) {
            const hh = m.base + (m.top - m.base) * Math.sqrt(Math.max(0, 1 - d * d));
            if (hh > y) y = hh;
          }
        }
        return y;
      }

      /* ================= corals ================= */
      // muted watercolor pastels: coral, peach, sage, periwinkle, warm gold, soft rose, mist aqua
      const CORAL_PAL = [
        [0xd07a6e, 0xf0a696], // coral → soft peach
        [0xd98f60, 0xf2bf98], // peach
        [0x6f9f86, 0xb6d6c0], // sage
        [0x7c7fc0, 0xb8bbe4], // periwinkle
        [0xd6b364, 0xf1dfaa], // warm gold
        [0xc97f94, 0xeab4bf], // soft rose
        [0x6497ab, 0xb7d6e0], // mist aqua
        [0xd08a7c, 0xf2bfa6], // terracotta coral
      ];
      const CORAL = [];
      const pickCoral = () => CORAL_PAL[Math.floor(rnd() * CORAL_PAL.length)];

      function addStaghorn(px, py, pz, sc, colA, colB) {
        const cA = new T.Color(colA), cB = new T.Color(colB);
        const grow = (p, dir, len, rad, depth) => {
          const steps = depth === 0 ? 6 : (depth === 1 ? 4 : 3);
          const pts = [], radii = [];
          const d = dir.clone(), pos = p.clone();
          for (let i = 0; i <= steps; i++) {
            pts.push(pos.clone()); radii.push(Math.max(0.016, rad * (1 - 0.6 * i / steps)));
            d.x += (rnd() - 0.5) * 0.34; d.z += (rnd() - 0.5) * 0.34; d.y += 0.1; d.normalize();
            pos.addScaledVector(d, len / steps);
          }
          CORAL.push(makeTubeGeo(pts, radii, 5, cA, cB));
          if (depth < 2) {
            const kids = depth === 0 ? 3 : 2;
            for (let k = 0; k < kids; k++) {
              const j = steps - (k === 0 ? 0 : 1);
              const ang = (k / kids) * Math.PI * 2 + rnd() * 1.3;
              const out = new T.Vector3(Math.cos(ang), 0.4 + rnd() * 0.5, Math.sin(ang)).normalize();
              const nd = d.clone().multiplyScalar(0.5).addScaledVector(out, 0.9).normalize();
              grow(pts[j], nd, len * (0.5 + rnd() * 0.14), radii[j] * 0.82, depth + 1);
            }
          }
        };
        grow(new T.Vector3(px, py, pz), new T.Vector3((rnd() - 0.5) * 0.65, 0.72, (rnd() - 0.5) * 0.65).normalize(), sc * 0.95, sc * 0.085, 0);
      }

      function makePlateGeo(radius, thick, colA, colB) {
        const rings = 6, segs = 28;
        const pos = [], col = [], idx = [];
        const c = new T.Color();
        const ph1 = rnd() * 6.28, ph2 = rnd() * 6.28, ph3 = rnd() * 6.28;
        const rimK = (a) => 1 + 0.15 * Math.sin(a * 3 + ph1) + 0.08 * Math.sin(a * 5 + ph2) + 0.05 * Math.sin(a * 8 + ph3);
        const topY = (rr, a) => 0.16 * radius * (1 - rr * rr) + 0.045 * radius * Math.sin(rr * 5 + ph1) * rr + 0.04 * radius * Math.sin(a * 4 + rr * 6 + ph2) * rr;
        // top surface
        for (let s = 0; s <= rings; s++) {
          const rr = s / rings;
          for (let k = 0; k < segs; k++) {
            const a = (k / segs) * Math.PI * 2, rad = rimK(a) * radius * rr;
            pos.push(Math.cos(a) * rad, topY(rr, a), Math.sin(a) * rad);
            c.copy(colA).lerp(colB, clamp(0.15 + rr * 0.9 + 0.12 * Math.sin(a * 6 + ph2), 0, 1));
            col.push(c.r, c.g, c.b);
          }
        }
        for (let s = 0; s < rings; s++) for (let k = 0; k < segs; k++) {
          const a = s * segs + k, b = s * segs + (k + 1) % segs, c2 = a + segs, d = b + segs;
          idx.push(a, b, c2, b, d, c2);
        }
        // underside
        const base = pos.length / 3;
        for (let s = 0; s <= rings; s++) {
          const rr = s / rings;
          for (let k = 0; k < segs; k++) {
            const a = (k / segs) * Math.PI * 2, rad = rimK(a) * radius * rr;
            pos.push(Math.cos(a) * rad, topY(rr, a) - thick * (1 - rr * 0.45), Math.sin(a) * rad);
            c.copy(colA).multiplyScalar(0.72).lerp(colB, clamp(rr - 0.3, 0, 1) * 0.4);
            col.push(c.r, c.g, c.b);
          }
        }
        for (let s = 0; s < rings; s++) for (let k = 0; k < segs; k++) {
          const a = base + s * segs + k, b = base + s * segs + (k + 1) % segs, c2 = a + segs, d = b + segs;
          idx.push(a, c2, b, b, c2, d);
        }
        // outer rim wall
        const rimStart = pos.length / 3;
        for (let k = 0; k < segs; k++) {
          const a = (k / segs) * Math.PI * 2, rad = rimK(a) * radius;
          const yT = topY(1, a), yB = topY(1, a) - thick * 0.55;
          pos.push(Math.cos(a) * rad, yT, Math.sin(a) * rad); col.push(colB.r, colB.g, colB.b);
          pos.push(Math.cos(a) * rad, yB, Math.sin(a) * rad); c.copy(colB).multiplyScalar(0.8); col.push(c.r, c.g, c.b);
        }
        for (let k = 0; k < segs; k++) {
          const a = rimStart + k * 2, b = rimStart + ((k + 1) % segs) * 2;
          idx.push(a, a + 1, b, b, a + 1, b + 1);
        }
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
        g.setIndex(idx); g.computeVertexNormals();
        return g.toNonIndexed();
      }

      function addTable(px, py, pz, sc, colA, colB) {
        const cA = new T.Color(colA), cB = new T.Color(colB);
        const hgt = sc * (0.42 + rnd() * 0.3);
        const pts = [new T.Vector3(px, py - 0.1, pz), new T.Vector3(px + (rnd() - 0.5) * 0.14 * sc, py + hgt * 0.55, pz + (rnd() - 0.5) * 0.14 * sc), new T.Vector3(px, py + hgt, pz)];
        CORAL.push(makeTubeGeo(pts, [sc * 0.11, sc * 0.075, sc * 0.085], 6, cA, cA.clone().multiplyScalar(0.8)));
        const nPl = 1 + (rnd() < 0.55 ? 1 : 0);
        for (let i = 0; i < nPl; i++) {
          const g = makePlateGeo(sc * (0.48 - i * 0.15) * (0.85 + rnd() * 0.3), sc * 0.075, cA, cB);
          placeGeo(g, px + (rnd() - 0.5) * sc * 0.22, py + hgt + i * sc * 0.17, pz + (rnd() - 0.5) * sc * 0.22, (rnd() - 0.5) * 0.36, rnd() * 6.28, (rnd() - 0.5) * 0.36);
          CORAL.push(g);
        }
      }

      function makeBrainGeo(radius, colA, colB) {
        const g = new T.SphereGeometry(radius, 26, 18);
        const p = g.attributes.position;
        const ph = rnd() * 6.28;
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
          const nx = x / radius, ny = y / radius, nz = z / radius;
          const w1 = Math.sin(nx * 6.5 + ph + Math.sin(nz * 5.2 + ny * 3.0) * 1.9);
          const w2 = Math.sin(nz * 6.5 + ph * 1.7 + Math.sin(nx * 5.2 - ny * 2.6) * 1.9);
          const w3 = Math.sin(ny * 6.0 + 1.2 * Math.sin(nx * 4.0 + nz * 4.0));
          const groove = (w1 * w2 + 0.5 * w3) * 0.5;
          const k = 1 + groove * 0.1;
          p.setXYZ(i, x * k, y * 0.72 * k, z * k);
        }
        g.computeVertexNormals();
        const g2 = g.toNonIndexed();
        paintGeo(g2, (v, c) => {
          const rr = Math.hypot(v.x, v.y / 0.72, v.z) / radius;
          const t = clamp((rr - 0.93) / 0.15, 0, 1);
          c.copy(colA).lerp(colB, t);
        });
        return g2;
      }
      function addBrain(px, py, pz, sc, colA, colB) {
        const g = makeBrainGeo(sc * (0.34 + rnd() * 0.1), new T.Color(colA), new T.Color(colB));
        placeGeo(g, px, py + sc * 0.14, pz, 0, rnd() * 6.28, 0);
        CORAL.push(g);
      }

      function makeFanGeo(height, colA, colB) {
        const parts = [];
        const twig = (p, ang, len, rad, depth) => {
          const steps = 3;
          const pts = [], radii = [];
          const curve = (rnd() - 0.5) * 0.55;
          for (let i = 0; i <= steps; i++) {
            const t = i / steps, aa = ang + curve * t;
            pts.push(new T.Vector3(p.x + Math.cos(aa) * len * t, p.y + Math.sin(aa) * len * t, p.z + Math.sin(t * 2.0 + ang) * len * 0.07));
            radii.push(Math.max(0.009, rad * (1 - 0.62 * t)));
          }
          parts.push(makeTubeGeo(pts, radii, depth > 1 ? 3 : 4, colA, colB));
          if (depth < 2) {
            const n = depth === 0 ? 3 : 2;
            for (let k = 0; k < n; k++) {
              const j = steps - (k === 0 ? 0 : 1);
              const spread = (k - (n - 1) / 2) * (0.48 + rnd() * 0.24) + (rnd() - 0.5) * 0.16;
              twig(pts[j], ang + spread, len * (0.62 + rnd() * 0.14), rad * 0.64, depth + 1);
            }
          }
        };
        twig(new T.Vector3(0, 0, 0), Math.PI / 2 + (rnd() - 0.5) * 0.25, height * 0.46, height * 0.036, 0);
        return mergeGeos(parts);
      }
      function addFan(px, py, pz, sc, colA, colB) {
        const n = 1 + (rnd() < 0.65 ? 1 : 0);
        const yaw = rnd() * 6.28;
        for (let i = 0; i < n; i++) {
          const g = makeFanGeo(sc * 1.6, new T.Color(colA), new T.Color(colB));
          placeGeo(g, px + (rnd() - 0.5) * 0.2 * sc, py - 0.05, pz + (rnd() - 0.5) * 0.2 * sc, 0, yaw + i * 1.15 + (rnd() - 0.5) * 0.3, (rnd() - 0.5) * 0.2);
          CORAL.push(g);
        }
      }

      function makeFingerGeo(len, rad, colA, colB) {
        const g = new T.SphereGeometry(1, 8, 7);
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
          const taper = 1 - 0.26 * Math.max(0, y);
          p.setXYZ(i, x * rad * taper, (y * 0.5 + 0.5) * len, z * rad * taper);
        }
        g.computeVertexNormals();
        const g2 = g.toNonIndexed();
        paintGeo(g2, (v, c) => { c.copy(colA).lerp(colB, clamp(v.y / len, 0, 1)); });
        return g2;
      }
      function addFingers(px, py, pz, sc, colA, colB) {
        const n = 4 + Math.floor(rnd() * 4);
        const cA = new T.Color(colA), cB = new T.Color(colB);
        for (let i = 0; i < n; i++) {
          const a = rnd() * 6.28, d = rnd() * sc * 0.26;
          const len = sc * (0.5 + rnd() * 0.7), rad = sc * (0.062 + rnd() * 0.038);
          const g = makeFingerGeo(len, rad, cA, cB);
          placeGeo(g, px + Math.cos(a) * d, py - 0.06, pz + Math.sin(a) * d, (rnd() - 0.5) * 0.36, rnd() * 6.28, (rnd() - 0.5) * 0.36);
          CORAL.push(g);
        }
      }

      function makeSpongeGeo(h, r, colA, colB) {
        const side = new T.CylinderGeometry(r * 1.22, r, h, 9, 2, true);
        side.translate(0, h / 2, 0);
        const g1 = side.toNonIndexed();
        paintGeo(g1, (v, c) => c.copy(colA).lerp(colB, clamp(v.y / h, 0, 1)));
        const hole = new T.CircleGeometry(r * 1.05, 9); hole.rotateX(-Math.PI / 2); hole.translate(0, h - 0.03, 0);
        const g2 = hole.toNonIndexed(); paintSolid(g2, 0x1b2c33);
        return mergeGeos([g1, g2]);
      }
      function addSponges(px, py, pz, sc, colA, colB) {
        const n = 3 + Math.floor(rnd() * 3);
        const cA = new T.Color(colA), cB = new T.Color(colB);
        for (let i = 0; i < n; i++) {
          const a = rnd() * 6.28, d = rnd() * sc * 0.28;
          const h = sc * (0.42 + rnd() * 0.52), r = sc * (0.075 + rnd() * 0.05);
          const g = makeSpongeGeo(h, r, cA, cB);
          placeGeo(g, px + Math.cos(a) * d, py - 0.05, pz + Math.sin(a) * d, (rnd() - 0.5) * 0.3, rnd() * 6.28, (rnd() - 0.5) * 0.3);
          CORAL.push(g);
        }
      }

      function makeCluster(cx, cz, rr, dens) {
        dens = dens || 1;
        const gy = duneY(cx, cz);
        const mounds = [];
        const nM = 2 + Math.floor(rnd() * 2);
        for (let i = 0; i < nM; i++) {
          const a = rnd() * Math.PI * 2, d = i === 0 ? 0 : rr * (0.42 + rnd() * 0.35);
          const mx = cx + Math.cos(a) * d, mz = cz + Math.sin(a) * d;
          const rx = rr * (i === 0 ? 0.95 : 0.55 + rnd() * 0.3), rz = rx * (0.75 + rnd() * 0.35), h = rr * (0.42 + rnd() * 0.22);
          const base = duneY(mx, mz) - 0.15;
          addMound(mx, mz, rx, h, rz, rnd() * 6.28);
          mounds.push({ x: mx, z: mz, rx, rz, base, top: base + h * 1.2 });
        }
        const gyAt = (px, pz) => seatY(mounds, px, pz);
        const ring = (rmin) => {
          const a = rnd() * 6.28, d = rr * (rmin + rnd() * (0.9 - rmin));
          return [cx + Math.cos(a) * d, cz + Math.sin(a) * d];
        };
        // hero staghorn
        {
          const p = ring(0.0); const c = pickCoral();
          const [px, pz] = p; const py = gyAt(px, pz);
          addStaghorn(px, py - 0.14, pz, rr * (0.62 + rnd() * 0.26), c[0], c[1]);
          if (rnd() < 0.75 * dens) {
            const p2 = ring(0.3); const c2 = pickCoral();
            addStaghorn(p2[0], gyAt(p2[0], p2[1]) - 0.14, p2[1], rr * (0.42 + rnd() * 0.22), c2[0], c2[1]);
          }
        }
        // tables
        const nTab = Math.round(1 + rnd() * 1.4 * dens);
        for (let i = 0; i < nTab; i++) { const [px, pz] = ring(0.25); const c = pickCoral(); addTable(px, gyAt(px, pz) - 0.08, pz, rr * (0.72 + rnd() * 0.3), c[0], c[1]); }
        // brain corals
        const nBr = Math.round(1 + rnd() * 1.1 * dens);
        for (let i = 0; i < nBr; i++) { const [px, pz] = ring(0.2); const c = pickCoral(); addBrain(px, gyAt(px, pz) - 0.1, pz, rr * (0.84 + rnd() * 0.3), c[0], c[1]); }
        // sea fans
        const nFan = Math.round(1 + rnd() * 1.4 * dens);
        for (let i = 0; i < nFan; i++) { const [px, pz] = ring(0.35); const c = pickCoral(); addFan(px, gyAt(px, pz) - 0.05, pz, rr * (0.82 + rnd() * 0.32), c[0], c[1]); }
        // soft finger corals
        const nFg = Math.round(1 + rnd() * 1.2 * dens);
        for (let i = 0; i < nFg; i++) { const [px, pz] = ring(0.15); const c = pickCoral(); addFingers(px, gyAt(px, pz) - 0.05, pz, rr * (0.85 + rnd() * 0.32), c[0], c[1]); }
        // tube sponges
        if (rnd() < 0.8) { const [px, pz] = ring(0.3); const c = pickCoral(); addSponges(px, gyAt(px, pz) - 0.05, pz, rr * (0.8 + rnd() * 0.25), c[0], c[1]); }
      }

      // cluster layout: a lush group right under the fishing rod / swimmer start (starboard side)
      makeCluster(5.3, -2.0, 1.95, 1.35);
      makeCluster(3.9, -4.7, 1.4, 1.05);
      makeCluster(6.7, 0.6, 1.2, 0.95);
      makeCluster(7.4, -3.9, 1.15, 0.9);
      // showcase clusters right ahead of the swimmer's forward path
      makeCluster(4.6, -8.8, 1.95, 1.4);
      makeCluster(6.4, -12.6, 1.6, 1.15);
      // ring of reef clusters across the sandy basin
      {
        const r2 = rng32(4117);
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2 + r2() * 0.45;
          const rad = 8.5 + r2() * 17.5;
          makeCluster(Math.cos(a) * rad, Math.sin(a) * rad, 1.15 + r2() * 1.1, 0.85 + r2() * 0.6);
        }
      }

      // ---- sea-floor mesh (dunes + mounds + pebbles + rock ledges)
      {
        const FR = 58, FS = 56;
        const fg = new T.PlaneGeometry(FR * 2, FR * 2, FS, FS);
        fg.rotateX(-Math.PI / 2);
        const p = fg.attributes.position;
        for (let i = 0; i < p.count; i++) p.setY(i, duneY(p.getX(i), p.getZ(i)));
        fg.computeVertexNormals();
        const f2 = fg.toNonIndexed();
        const SAND_LIGHT2 = SAND_LIGHT.clone(), SAND_MID2 = SAND_MID.clone(), SAND_DARK2 = SAND_DARK.clone();
        const SAND_CREAM = new T.Color(0xe6dcc2);
        paintGeo(f2, (v, c) => {
          const h = v.y;
          const n = fbm2(v.x * 0.10 + 3, v.z * 0.10 + 7);
          const n2 = fbm2(v.x * 0.32 + 13, v.z * 0.32 + 5);
          const t1 = clamp((h - (FLOOR_Y - 1.2)) / 2.4, 0, 1);
          c.copy(SAND_DARK2).lerp(SAND_MID2, clamp(0.3 + t1 * 0.75, 0, 1));
          c.lerp(SAND_LIGHT2, clamp((n - 0.36) * 1.3, 0, 1) * 0.9);
          c.lerp(SAND_CREAM, smooth(0.5, 0.78, n2) * 0.55);
          const rip = 0.5 + 0.5 * Math.sin(v.x * 1.35 + v.z * 0.85 + n * 4.2 + n2 * 2.0);
          c.multiplyScalar(0.94 + 0.09 * rip);
        });
        SAND.push(f2);

        // scattered pebbles
        const PEBBLE = [0x58717a, 0x6d8895, 0x829da4, 0x4f6871, 0x93a8a8, 0x6f8f92];
        for (let i = 0; i < 130; i++) {
          const a = rnd() * 6.28, d = 1.5 + Math.sqrt(rnd()) * 36;
          const px = Math.cos(a) * d, pz = Math.sin(a) * d;
          const s = 0.09 + rnd() * rnd() * 0.40;
          const g = new T.SphereGeometry(1, 9, 6);
          const gp = g.attributes.position;
          for (let k = 0; k < gp.count; k++) gp.setXYZ(k, gp.getX(k) * (0.82 + rnd() * 0.4), gp.getY(k), gp.getZ(k) * (0.82 + rnd() * 0.4));
          g.computeVertexNormals();
          const g2 = g.toNonIndexed();
          paintSolid(g2, PEBBLE[Math.floor(rnd() * PEBBLE.length)]);
          placeGeo(g2, px, duneY(px, pz) + s * 0.22, pz, (rnd() - 0.5) * 0.5, rnd() * 6.28, (rnd() - 0.5) * 0.5, s * (0.9 + rnd() * 0.7), s * (0.5 + rnd() * 0.35), s * (0.8 + rnd() * 0.6));
          SAND.push(g2);
        }
        // larger rock ledges
        const ROCK_A = new T.Color(0x58717a), ROCK_B = new T.Color(0x8ea9ad), ROCK_MOSS = new T.Color(0x89bfa4);
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * 6.28 + rnd() * 0.7, d = 12 + rnd() * 19;
          const px = Math.cos(a) * d, pz = Math.sin(a) * d;
          const rx = 1.7 + rnd() * 2.5, ry = 0.55 + rnd() * 0.85, rz = 1.2 + rnd() * 1.7;
          const g = new T.SphereGeometry(1, 13, 9);
          const gp = g.attributes.position; const ph = rnd() * 6.28;
          for (let k = 0; k < gp.count; k++) {
            const vx = gp.getX(k), vy = gp.getY(k), vz = gp.getZ(k);
            const w = 1 + 0.16 * Math.sin(vx * 3.1 + ph) + 0.12 * Math.sin(vz * 4.3 + ph * 2) + 0.08 * Math.sin(vy * 5 + ph);
            gp.setXYZ(k, vx * w * rx, vy * w * ry, vz * w * rz);
          }
          g.computeVertexNormals();
          const g2 = g.toNonIndexed();
          paintGeo(g2, (v, c) => {
            const up = clamp(v.y / ry * 0.5 + 0.5, 0, 1);
            c.copy(ROCK_A).lerp(ROCK_B, clamp(up * 0.85 + 0.1 * Math.sin(v.x * 3), 0, 1));
            if (up > 0.7) c.lerp(ROCK_MOSS, (up - 0.7) * 1.5);
          });
          placeGeo(g2, px, duneY(px, pz) + ry * 0.3, pz, (rnd() - 0.5) * 0.25, rnd() * 6.28, (rnd() - 0.5) * 0.25);
          SAND.push(g2);
        }
      }

      // sand / rock material with animated caustic light pattern
      sandUni = { uTime: { value: 0 }, uCaust: { value: 0.5 }, uCaustCol: { value: new T.Color(0xe9f7e8) } };
      const sandMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0 });
      sandMat.onBeforeCompile = (sh) => {
        sh.uniforms.uTime = sandUni.uTime; sh.uniforms.uCaust = sandUni.uCaust; sh.uniforms.uCaustCol = sandUni.uCaustCol;
        sh.vertexShader = 'varying vec3 vUwWPos;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vUwWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
        sh.fragmentShader = 'uniform float uTime; uniform float uCaust; uniform vec3 uCaustCol; varying vec3 vUwWPos;\n' + sh.fragmentShader.replace('#include <fog_fragment>', `
          {
            vec2 cp = vUwWPos.xz;
            float c1 = sin(cp.x * 0.85 + uTime * 0.6 + sin(cp.y * 0.75 + uTime * 0.42) * 1.7);
            float c2 = sin(cp.y * 1.05 - uTime * 0.5 + sin(cp.x * 0.65 - uTime * 0.31) * 1.9);
            float c3 = sin((cp.x + cp.y) * 0.55 + uTime * 0.33 + sin((cp.x - cp.y) * 0.6) * 1.4);
            float ca = pow(clamp(c1 * c2 * 0.5 + 0.5, 0.0, 1.0), 4.0);
            float cb = pow(clamp(c2 * c3 * 0.5 + 0.5, 0.0, 1.0), 5.0);
            gl_FragColor.rgb += uCaustCol * (ca * 0.55 + cb * 0.45) * uCaust;
          }
          #include <fog_fragment>`);
      };
      const seabed = new T.Mesh(mergeGeos(SAND), sandMat);
      seabed.frustumCulled = false;
      reefGroup.add(seabed);

      // coral mesh (all clusters merged into a single vertex-coloured draw)
      const coralMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0, side: T.DoubleSide, emissive: 0x3a2e28, emissiveIntensity: 0.2 });
      const coralMesh = new T.Mesh(mergeGeos(CORAL), coralMat);
      coralMesh.frustumCulled = false;
      reefGroup.add(coralMesh);
      uwRegionTint = { sandMat, coralMat, sandUni };

      /* ================= swaying kelp / seagrass ================= */
      const KELP = [];
      const addKelpClump = (cx, cz, sc, nBlades) => {
        const n = nBlades || (6 + Math.floor(rnd() * 4));
        for (let b = 0; b < n; b++) {
          const px = cx + (rnd() - 0.5) * sc * 1.25, pz = cz + (rnd() - 0.5) * sc * 1.25;
          const py = duneY(px, pz) - 0.18;
          const h = sc * (1.15 + rnd() * 1.55);
          const wMax = sc * (0.16 + rnd() * 0.10);
          const yaw = rnd() * 6.28, bend = (rnd() - 0.5) * 1.2, twist = (rnd() - 0.5) * 1.7;
          const phase = rnd() * 6.28;
          const segs = 10, cols = 3;
          const colA = new T.Color(0x5c8a63).lerp(new T.Color(0x6d9c6e), rnd());
          const colB = new T.Color(0x91b87d).lerp(new T.Color(0xb4cc8a), rnd());
          const pos = [], col = [], sway = [], idx = [];
          const cl = [];
          for (let j = 0; j <= segs; j++) {
            const t = j / segs;
            const dx = Math.sin(yaw) * bend * t * t * h * 0.5 + Math.sin(t * 2.4 + phase) * 0.10 * sc * t;
            const dz = Math.cos(yaw) * bend * t * t * h * 0.5 + Math.cos(t * 2.0 + phase) * 0.08 * sc * t;
            cl.push(new T.Vector3(px + dx, py + t * h, pz + dz));
          }
          const widthAt = (t) => wMax * (0.30 + 0.7 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.06)), 0.75)) * (1 - 0.85 * Math.pow(t, 3.0));
          const cc = new T.Color();
          for (let j = 0; j <= segs; j++) {
            const t = j / segs;
            const tang = new T.Vector3().subVectors(cl[Math.min(segs, j + 1)], cl[Math.max(0, j - 1)]).normalize();
            const side = new T.Vector3(Math.cos(yaw), 0, Math.sin(yaw));
            side.addScaledVector(tang, -side.dot(tang));
            if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
            side.normalize();
            const nrm0 = new T.Vector3().crossVectors(side, tang).normalize();
            const rot = twist * t;
            const s2 = side.clone().multiplyScalar(Math.cos(rot)).addScaledVector(nrm0, Math.sin(rot));
            const w = widthAt(t);
            cc.copy(colA).lerp(colB, Math.pow(t, 1.35));
            for (let k = 0; k < cols; k++) {
              const u = (k / (cols - 1)) * 2 - 1;
              const cup = (1 - u * u) * w * 0.28;
              pos.push(cl[j].x + s2.x * u * w * 0.5 + nrm0.x * cup, cl[j].y + s2.y * u * w * 0.5 + nrm0.y * cup, cl[j].z + s2.z * u * w * 0.5 + nrm0.z * cup);
              const edge = (k === 0 || k === cols - 1) ? 0.86 : 1.0;
              col.push(cc.r * edge, cc.g * edge, cc.b * edge);
              sway.push(phase);
            }
          }
          for (let j = 0; j < segs; j++) for (let k = 0; k < cols - 1; k++) {
            const a = j * cols + k, b2 = a + 1, c2 = a + cols, d = c2 + 1;
            idx.push(a, c2, b2, b2, c2, d);
          }
          const g = new T.BufferGeometry();
          g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
          g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
          g.setAttribute('aSway', new T.Float32BufferAttribute(sway, 1));
          g.setIndex(idx); g.computeVertexNormals();
          KELP.push(g.toNonIndexed());
        }
      };
      // kelp clumps framing the reef (kept a little to the sides so the view stays open)
      [[3.2, -6.3, 1.15], [8.1, -1.4, 1.05], [5.4, 2.4, 1.1], [9.4, -5.8, 1.2], [-5.5, -8.5, 1.25], [11.5, 6.5, 1.3],
        [8.4, -7.6, 1.2], [1.4, -8.2, 1.1],
        [-12.5, 2.5, 1.2], [2.5, 11.5, 1.25], [-9.0, -12.0, 1.35], [15.0, -13.5, 1.3], [-16.5, -6.5, 1.25], [7.0, -16.5, 1.3],
        [-3.0, 18.0, 1.2], [19.0, 2.0, 1.25], [-18.0, 12.0, 1.3]].forEach(([x, z, s]) => addKelpClump(x, z, s, 5 + Math.floor(rnd() * 4)));
      const kelpMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, side: T.DoubleSide, emissive: 0x24302a, emissiveIntensity: 0.22 });
      kelpMat.onBeforeCompile = (sh) => {
        sh.uniforms.uKelpTime = kelpTimeU;
        sh.vertexShader = 'uniform float uKelpTime;\nattribute float aSway;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          {
            float kh = clamp((position.y + 7.9) / 3.1, 0.0, 1.0);
            float kb = kh * kh;
            float kt = uKelpTime;
            transformed.x += (sin(kt * 1.15 + aSway + position.y * 0.72) * 0.44 + sin(kt * 2.35 + aSway * 1.7 + position.y * 1.5) * 0.13) * kb;
            transformed.z += (cos(kt * 0.85 + aSway * 1.3 + position.y * 0.64) * 0.34 + cos(kt * 1.95 + aSway + position.y * 1.25) * 0.10) * kb;
            transformed.y -= kb * 0.10 * (0.5 + 0.5 * sin(kt * 1.15 + aSway));
          }`);
      };
      const kelpMesh = new T.Mesh(mergeGeos(KELP), kelpMat);
      kelpMesh.frustumCulled = false;
      reefGroup.add(kelpMesh);

      /* ================= light shafts (soft gradient beams) ================= */
      const shaftTex = (() => {
        const c = document.createElement('canvas'); c.width = 32; c.height = 128;
        const g = c.getContext('2d');
        const lg = g.createLinearGradient(0, 0, 0, 128);
        lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.16, 'rgba(255,255,255,0.7)');
        lg.addColorStop(0.55, 'rgba(255,255,255,0.38)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = lg; g.fillRect(0, 0, 32, 128);
        g.globalCompositeOperation = 'destination-in';
        const hg = g.createLinearGradient(0, 0, 32, 0);
        hg.addColorStop(0, 'rgba(255,255,255,0)'); hg.addColorStop(0.5, 'rgba(255,255,255,1)'); hg.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = hg; g.fillRect(0, 0, 32, 128);
        const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
      })();
      for (let i = 0; i < 7; i++) {
        const m = new T.MeshBasicMaterial({ map: shaftTex, color: 0xe9fbf0, transparent: true, opacity: 0.22, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending, fog: false });
        const sg = new T.PlaneGeometry(2.6 + (i % 3) * 0.9, 10, 1, 1);
        const sm = new T.Mesh(sg, m);
        sm.position.set(-11 + i * 3.6, -2.6, -5 + (i % 4) * 2.8);
        sm.rotation.z = 0.24; sm.rotation.y = i * 0.62;
        sm.userData = { ph: i * 1.3 };
        reefGroup.add(sm); shafts.push(sm);
      }

      /* ================= bubbles & plankton ================= */
      const BN = 90; const bpos = new Float32Array(BN * 3); bubbleData = [];
      for (let i = 0; i < BN; i++) {
        bubbleData.push({ x: (rnd() - 0.5) * 26, z: (rnd() - 0.5) * 26, y: -7 + rnd() * 7, sp: 0.5 + rnd() * 0.9, ph: rnd() * 6 });
      }
      const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.BufferAttribute(bpos, 3));
      bubblesPts = new T.Points(bg, new T.PointsMaterial({ map: glowTex, color: 0xeafaf2, size: 7, sizeAttenuation: false, transparent: true, opacity: 0.6, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
      reefGroup.add(bubblesPts);
      // night plankton glow
      const PN = 430; const ppos = new Float32Array(PN * 3);
      for (let i = 0; i < PN; i++) {
        const a = rnd() * Math.PI * 2, rr = 1 + Math.sqrt(rnd()) * 30;
        ppos[i * 3] = Math.cos(a) * rr; ppos[i * 3 + 1] = -7 + rnd() * 6.6; ppos[i * 3 + 2] = Math.sin(a) * rr;
      }
      const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(ppos, 3));
      planktonMat = new T.PointsMaterial({ map: glowTex, color: 0xa4f2d8, size: 11, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: false });
      planktonPts = new T.Points(pg, planktonMat); reefGroup.add(planktonPts);

      /* ================= glowing jellyfish ================= */
      const jcols = [0xf2a8d6, 0x95d8e6, 0xb4a8e4];
      const jpos = [[1.4, -2.6, -10.0], [8.2, -3.1, -4.2], [-3.0, -3.2, -16.0], [-9.5, -2.9, 3.5], [13.0, -3.4, -17.5]];
      for (let i = 0; i < jpos.length; i++) {
        const jg = new T.Group();
        const col = new T.Color(jcols[i % 3]);
        const domeMat = new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.4, blending: T.AdditiveBlending, depthWrite: false, fog: false, side: T.DoubleSide });
        const dome = new T.Mesh(new T.SphereGeometry(0.72, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), domeMat); jg.add(dome);
        const innerMat = new T.MeshBasicMaterial({ color: col.clone().lerp(new T.Color(0xffffff), 0.55), transparent: true, opacity: 0.3, blending: T.AdditiveBlending, depthWrite: false, fog: false });
        const inner = new T.Mesh(new T.SphereGeometry(0.3, 10, 8), innerMat); inner.position.y = 0.16; jg.add(inner);
        const rimMat2 = new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.34, blending: T.AdditiveBlending, depthWrite: false, fog: false, side: T.DoubleSide });
        const rim = new T.Mesh(new T.TorusGeometry(0.64, 0.05, 6, 20), rimMat2); rim.rotation.x = Math.PI / 2; rim.position.y = 0.07; jg.add(rim);
        const glowMat = new T.SpriteMaterial({ map: glowTex, color: col, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: false });
        const gs = new T.Sprite(glowMat); gs.scale.set(3.8, 3.8, 1); gs.position.y = 0.15; jg.add(gs);
        const tMat = new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.34, blending: T.AdditiveBlending, depthWrite: false, fog: false, side: T.DoubleSide });
        const tentacles = [];
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2;
          const len = 1.25 + (k % 3) * 0.42;
          const pts = [], radii = [];
          for (let j = 0; j <= 5; j++) {
            const t = j / 5;
            pts.push(new T.Vector3(Math.cos(a) * 0.42 * (1 - t * 0.3), -t * len, Math.sin(a) * 0.42 * (1 - t * 0.3)));
            radii.push(0.036 * (1 - 0.82 * t) + 0.007);
          }
          const tm = new T.Mesh(makeTubeGeo(pts, radii, 4, col, col), tMat);
          jg.add(tm); tentacles.push({ m: tm, ph: k * 0.8 });
        }
        jg.position.set(jpos[i][0], jpos[i][1], jpos[i][2]); jg.scale.setScalar(0.85);
        jg.userData = { ph: i * 2.1, x: jg.position.x, y: jg.position.y, z: jg.position.z, tentacles: tentacles };
        reefGroup.add(jg); jellyGroups.push(jg);
        jellyMats.push({ domeMat, innerMat, rimMat2, glowMat, tMat });
      }

      /* ================= sea turtle ================= */
      {
        // hex-scute carapace texture
        const shellTex = (() => {
          const c = document.createElement('canvas'); c.width = 256; c.height = 256;
          const g = c.getContext('2d');
          g.fillStyle = '#d9caa0'; g.fillRect(0, 0, 256, 256);
          const R = 27, dx = R * Math.sqrt(3), dy = R * 1.5;
          for (let row = -1; row < 9; row++) for (let col = -1; col < 7; col++) {
            const cx = col * dx + (row % 2 ? dx / 2 : 0), cy = row * dy;
            g.beginPath();
            for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; const x = cx + Math.cos(a) * (R - 2.5), y = cy + Math.sin(a) * (R - 2.5); if (k) g.lineTo(x, y); else g.moveTo(x, y); }
            g.closePath();
            const gr = g.createRadialGradient(cx, cy, 2, cx, cy, R);
            gr.addColorStop(0, '#c9ae72'); gr.addColorStop(0.55, '#9c8a5a'); gr.addColorStop(1, '#747a52');
            g.fillStyle = gr; g.fill();
            g.strokeStyle = 'rgba(245,225,170,0.45)'; g.lineWidth = 1.5;
            for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + 0.3; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * (R - 5), cy + Math.sin(a) * (R - 5)); g.stroke(); }
          }
          const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(2, 1.3); t.anisotropy = 4;
          return t;
        })();
        // mottled scaly skin texture
        const skinTex = (() => {
          const c = document.createElement('canvas'); c.width = 256; c.height = 256;
          const g = c.getContext('2d');
          g.fillStyle = '#8a9c6e'; g.fillRect(0, 0, 256, 256);
          let s = 7; const rr = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
          for (let i = 0; i < 460; i++) {
            const x = rr() * 256, y = rr() * 256, r = 2 + rr() * 8;
            const dark = rr() < 0.56;
            g.fillStyle = dark ? 'rgba(84,98,70,' + (0.22 + rr() * 0.3).toFixed(2) + ')' : 'rgba(207,218,170,' + (0.2 + rr() * 0.3).toFixed(2) + ')';
            g.beginPath(); g.ellipse(x, y, r, r * (0.5 + rr() * 0.5), rr() * 3, 0, Math.PI * 2); g.fill();
          }
          const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(2, 2);
          return t;
        })();
        const shellMat = new T.MeshStandardMaterial({ map: shellTex, roughness: 0.8, metalness: 0 });
        const skinMat = new T.MeshStandardMaterial({ map: skinTex, roughness: 0.86, metalness: 0 });
        const rimMat2 = new T.MeshStandardMaterial({ color: 0xe6d6a8, roughness: 0.85 });
        const bellyMat = new T.MeshStandardMaterial({ color: 0xf0e6c2, roughness: 0.9 });
        const eyeWMat = new T.MeshStandardMaterial({ color: 0xf7efd8, roughness: 0.6 });
        const darkMat = new T.MeshStandardMaterial({ color: 0x2c3840, roughness: 0.55 });

        turtle = new T.Group();
        // carapace dome
        const tShell = new T.Mesh(new T.SphereGeometry(0.78, 30, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), shellMat);
        tShell.scale.set(0.98, 0.62, 1.24); tShell.position.y = -0.03; turtle.add(tShell);
        // flared shell rim
        const tRim = new T.Mesh(new T.SphereGeometry(0.805, 26, 8, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.12), rimMat2);
        tRim.scale.set(1.0, 0.42, 1.26); tRim.position.y = -0.05; turtle.add(tRim);
        // plastron
        const tBelly = new T.Mesh(new T.SphereGeometry(0.72, 18, 8), bellyMat); tBelly.scale.set(0.9, 0.22, 1.12); tBelly.position.y = -0.22; turtle.add(tBelly);
        // neck + head
        const neck = new T.Mesh(new T.CylinderGeometry(0.16, 0.21, 0.44, 10), skinMat);
        neck.rotation.x = Math.PI / 2 - 0.18; neck.position.set(0, -0.02, -1.0); turtle.add(neck);
        const headGrp = new T.Group(); headGrp.position.set(0, 0.05, -1.3); turtle.add(headGrp);
        const tHead = new T.Mesh(new T.SphereGeometry(0.27, 16, 12), skinMat); tHead.scale.set(0.9, 0.86, 1.16); headGrp.add(tHead);
        const tSnout = new T.Mesh(new T.SphereGeometry(0.15, 12, 9), skinMat); tSnout.scale.set(0.8, 0.66, 0.95); tSnout.position.set(0, -0.075, -0.265); headGrp.add(tSnout);
        [-1, 1].forEach(sg => {
          const eyeW = new T.Mesh(new T.SphereGeometry(0.07, 10, 8), eyeWMat); eyeW.position.set(sg * 0.165, 0.085, -0.17); eyeW.scale.set(0.72, 0.92, 0.95); headGrp.add(eyeW);
          const pup = new T.Mesh(new T.SphereGeometry(0.042, 8, 6), darkMat); pup.position.set(sg * 0.195, 0.085, -0.188); headGrp.add(pup);
          const nostril = new T.Mesh(new T.SphereGeometry(0.018, 6, 5), darkMat); nostril.position.set(sg * 0.045, -0.02, -0.395); headGrp.add(nostril);
        });
        // beak shade
        const beak = new T.Mesh(new T.SphereGeometry(0.09, 8, 6), new T.MeshStandardMaterial({ color: 0x6a6e4a, roughness: 0.7 }));
        beak.scale.set(0.85, 0.4, 0.8); beak.position.set(0, -0.135, -0.32); headGrp.add(beak);

        // paddle flipper geometry (shape extruded, lying in XZ, extending +x, swept slightly aft)
        const makePaddle = (len, wid, thick) => {
          const s = new T.Shape();
          s.moveTo(0, 0.02 * wid);
          s.bezierCurveTo(len * 0.22, wid * 0.52, len * 0.62, wid * 0.44, len * 0.98, wid * 0.04);
          s.bezierCurveTo(len * 0.9, -wid * 0.14, len * 0.55, -wid * 0.34, len * 0.2, -wid * 0.38);
          s.quadraticCurveTo(len * 0.06, -wid * 0.3, 0, -wid * 0.07);
          s.closePath();
          const geo = new T.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelThickness: thick * 0.5, bevelSize: thick * 0.6, bevelSegments: 2, curveSegments: 10, steps: 1 });
          geo.rotateX(-Math.PI / 2);
          geo.translate(0, thick * 0.22, 0);
          return geo;
        };
        turtleParts = [];
        // front flippers (long graceful paddles)
        [[1, 0.62, -0.34], [-1, 0.62, -0.34]].forEach(([sgn, x, z]) => {
          const piv = new T.Group(); piv.position.set(sgn * x, -0.02, z);
          const mesh = new T.Mesh(makePaddle(1.0, 0.44, 0.05), skinMat);
          if (sgn < 0) mesh.rotation.y = Math.PI;
          piv.add(mesh);
          piv.userData = { kind: 'front', sgn: sgn, ph: sgn > 0 ? 0 : 0.45 };
          turtle.add(piv); turtleParts.push(piv);
        });
        // rear flippers (short paddles pointing aft)
        [[1, 0.42, 0.78], [-1, 0.42, 0.78]].forEach(([sgn, x, z]) => {
          const piv = new T.Group(); piv.position.set(sgn * x, -0.05, z);
          const mesh = new T.Mesh(makePaddle(0.46, 0.3, 0.04), skinMat);
          mesh.rotation.y = -Math.PI / 2;
          piv.add(mesh);
          piv.userData = { kind: 'rear', sgn: sgn, ph: sgn > 0 ? 1.3 : 1.8 };
          turtle.add(piv); turtleParts.push(piv);
        });
        // tail
        const tTail = new T.Mesh(new T.ConeGeometry(0.075, 0.32, 8), skinMat); tTail.rotation.x = Math.PI / 2 + 0.45; tTail.position.set(0, -0.07, 1.06); turtle.add(tTail);

        turtle.visible = false; turtle.scale.setScalar(0.74); reefGroup.add(turtle);
        turtle.userData.headGrp = headGrp;
      }

      /* ================= tropical fish ================= */
      // pastel watercolor fish palettes (no neon primaries)
      const FISH_KIND = {
        tang: { body: 0xefd18d, back: 0xe0bb72, belly: 0xf9efd2, stripe: 0xfff8e6, fin: 0xf2dda4, tail: 0xefd18d, stripes: 0, eye: 1, band: 0 },
        clown: { body: 0xf0a07c, back: 0xe3875f, belly: 0xf9cfb4, stripe: 0xfff4e8, fin: 0xf4b294, tail: 0xf4b294, stripes: 3, eye: 1, band: 0 },
        butterfly: { body: 0xf0d089, back: 0xe2bb6a, belly: 0xf8efd0, stripe: 0x5f7380, fin: 0xf2d9a0, tail: 0xf2d9a0, stripes: 2, eye: 1, band: 1 },
        blue: { body: 0x8e9ed8, back: 0x7081c2, belly: 0xc6d1ee, stripe: 0x56648c, fin: 0x97a6dc, tail: 0xefd18d, stripes: 1, eye: 1, band: 2 },
        neon: { body: 0x8cd2d8, back: 0x66b0c2, belly: 0xdcf2f0, stripe: 0xef9b8e, fin: 0xa8dfe2, tail: 0xf0b6a8, stripes: 0, eye: 1, band: 3 },
        parrot: { body: 0x8ec6ac, back: 0x6dab93, belly: 0xd4ebdf, stripe: 0xefb4c0, fin: 0x9ccfb8, tail: 0xf0bcc4, stripes: 0, eye: 1, band: 4 },
      };
      const fishGeoCache = {};
      function buildFishGeo(kind) {
        if (fishGeoCache[kind]) return fishGeoCache[kind];
        const sp = FISH_KIND[kind];
        const cBody = new T.Color(sp.body), cBack = new T.Color(sp.back), cBelly = new T.Color(sp.belly), cStripe = new T.Color(sp.stripe), cFin = new T.Color(sp.fin), cTail = new T.Color(sp.tail);
        // ---- body: sphere shaped into a slender, tall tropical fish (nose -z, tail +z)
        const bg = new T.SphereGeometry(0.5, 16, 12);
        const bp = bg.attributes.position;
        for (let i = 0; i < bp.count; i++) {
          const vx = bp.getX(i), vy = bp.getY(i), vz = bp.getZ(i);
          const t = clamp(vz + 0.5, 0, 1);              // 0 nose .. 1 tail base
          const f = Math.pow(Math.sin(Math.PI * clamp(t * 0.9 + 0.045, 0, 1)), 0.62);
          bp.setXYZ(i, (vx * 2) * f * 0.17, (vy * 2) * f * 0.42 * (1 + 0.18 * Math.sin(t * 3.14)), (t - 0.5) * 0.98);
        }
        bg.computeVertexNormals();
        const bodyNI = bg.toNonIndexed();
        const tmpC = new T.Color();
        paintGeo(bodyNI, (v, c) => {
          const t = clamp(v.z / 0.98 + 0.5, 0, 1);
          const up = clamp(v.y / 0.22 * 0.5 + 0.5, 0, 1);
          c.copy(cBody);
          if (up > 0.55) c.lerp(cBack, (up - 0.55) / 0.45 * 0.9);
          if (up < 0.42) c.lerp(cBelly, (0.42 - up) / 0.42 * 0.85);
          if (sp.band === 1) { // butterflyfish: dark eye band + rear band
            const b1 = Math.exp(-Math.pow((t - 0.2) / 0.045, 2)), b2 = Math.exp(-Math.pow((t - 0.86) / 0.05, 2));
            c.lerp(cStripe, clamp(b1 + b2, 0, 1) * 0.9);
          } else if (sp.band === 2) { // blue tang: dark saddle pattern
            const k = smooth(0.35, 0.62, t) * smooth(0.42, 0.68, up);
            c.lerp(cStripe, clamp(k * 0.9, 0, 1));
          } else if (sp.band === 3) { // neon: bright lateral stripe
            const k = Math.exp(-Math.pow((up - 0.42) / 0.12, 2)) * smooth(0.15, 0.3, t) * (1 - smooth(0.8, 0.95, t));
            c.lerp(cStripe, k * 0.95);
          } else if (sp.band === 4) { // parrotfish: pink spots
            const s1 = Math.sin(t * 26 + Math.sin(up * 9 + t * 12) * 2.0);
            c.lerp(cStripe, smooth(0.72, 0.95, s1) * 0.85);
          }
          if (sp.stripes) {
            const ts = sp.stripes === 1 ? [0.5] : sp.stripes === 2 ? [0.34, 0.72] : [0.24, 0.52, 0.8];
            for (const tc of ts) c.lerp(cStripe, Math.exp(-Math.pow((t - tc) / (sp.stripes === 1 ? 0.09 : 0.045), 2)) * 0.95);
          }
          // soft scale shimmer
          c.multiplyScalar(0.9 + 0.12 * Math.sin(t * 40 + up * 14));
        });
        const parts = [bodyNI];
        // helper: add a flat quad/tri fan piece with its own colour
        const addFin = (tris, colFn) => {
          const pos = [];
          for (const p of tris) pos.push(p[0], p[1], p[2]);
          const g = new T.BufferGeometry();
          g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
          g.computeVertexNormals();
          paintGeo(g, colFn);
          parts.push(g);
        };
        // body top/bottom profile at z (unscaled z coordinate)
        const bTop = (z) => { const t = clamp(z / 0.98 + 0.5, 0, 1); const f = Math.pow(Math.sin(Math.PI * clamp(t * 0.9 + 0.045, 0, 1)), 0.62); return 0.42 * f * (1 + 0.18 * Math.sin(t * 3.14)); };
        // dorsal fin (swept sail)
        {
          const z0 = -0.08, z1 = 0.42, hgt = 0.30;
          const segs = 4; const tris = [];
          for (let k = 0; k < segs; k++) {
            const za = z0 + (z1 - z0) * k / segs, zb = z0 + (z1 - z0) * (k + 1) / segs;
            const ya = bTop(za) - 0.03, yb = bTop(zb) - 0.03;
            const ha = hgt * Math.sin(Math.PI * (0.18 + 0.78 * k / segs)), hb = hgt * Math.sin(Math.PI * (0.18 + 0.78 * (k + 1) / segs));
            const sa = za + 0.10 + ha * 0.55, sb = zb + 0.10 + hb * 0.55;   // swept back
            tris.push([0, ya, za], [0, ya + ha, sa], [0, yb, zb]);
            tris.push([0, yb, zb], [0, ya + ha, sa], [0, yb + hb, sb]);
          }
          addFin(tris, (v, c) => { c.copy(cFin).lerp(cTail, clamp((v.y - 0.3) / 0.35, 0, 1)); });
        }
        // anal fin (below, smaller)
        {
          const z0 = 0.06, z1 = 0.38, hgt = 0.18; const tris = [];
          for (let k = 0; k < 3; k++) {
            const za = z0 + (z1 - z0) * k / 3, zb = z0 + (z1 - z0) * (k + 1) / 3;
            const ya = -bTop(za) + 0.03, yb = -bTop(zb) + 0.03;
            const ha = hgt * Math.sin(Math.PI * (0.25 + 0.65 * k / 3)), hb = hgt * Math.sin(Math.PI * (0.25 + 0.65 * (k + 1) / 3));
            tris.push([0, ya, za], [0, yb, zb], [0, ya - ha, za + 0.12]);
            tris.push([0, yb, zb], [0, yb - hb, zb + 0.12], [0, ya - ha, za + 0.12]);
          }
          addFin(tris, (v, c) => { c.copy(cFin); });
        }
        // pectoral fins (small side paddles)
        [-1, 1].forEach(sg => {
          const x = sg * 0.105;
          const tris = [
            [x, 0.0, -0.12], [x + sg * 0.10, -0.06, 0.08], [x, 0.02, 0.14],
            [x, 0.0, -0.12], [x, 0.02, 0.14], [x + sg * 0.04, 0.06, 0.06],
          ];
          addFin(tris, (v, c) => { c.copy(cFin).lerp(cTail, 0.35); });
        });
        // eyes
        [-1, 1].forEach(sg => {
          const eg = new T.SphereGeometry(0.05, 8, 6);
          const ep = eg.attributes.position;
          for (let i = 0; i < ep.count; i++) ep.setXYZ(i, ep.getX(i) * 0.55 + sg * 0.105, ep.getY(i) + 0.06, ep.getZ(i) - 0.3);
          eg.computeVertexNormals();
          const en = eg.toNonIndexed(); paintSolid(en, 0x2c3a44); parts.push(en);
          const hg2 = new T.SphereGeometry(0.024, 6, 5);
          const hp = hg2.attributes.position;
          for (let i = 0; i < hp.count; i++) hp.setXYZ(i, hp.getX(i) * 0.5 + sg * 0.125, hp.getY(i) + 0.085, hp.getZ(i) - 0.31);
          hg2.computeVertexNormals();
          const hn = hg2.toNonIndexed(); paintSolid(hn, 0xfff8e8); parts.push(hn);
        });
        const body = mergeGeos(parts);

        // ---- tail fin (separate, pivots at tail base)
        const tailTris = [
          [0, 0.055, 0], [0, 0.36, 0.36], [0, 0, 0.18],
          [0, 0.055, 0], [0, 0, 0.18], [0, -0.055, 0],
          [0, -0.055, 0], [0, 0, 0.18], [0, -0.36, 0.36],
        ].flat();
        const tg = new T.BufferGeometry();
        tg.setAttribute('position', new T.Float32BufferAttribute(tailTris, 3));
        tg.computeVertexNormals();
        paintGeo(tg, (v, c) => { c.copy(cTail).lerp(cFin, clamp(0.5 - Math.abs(v.y) * 1.2, 0, 1)); });
        const tail = tg;

        const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, side: T.DoubleSide, emissive: 0x2e2a26, emissiveIntensity: 0.22 });
        fishGeoCache[kind] = { body, tail, mat };
        return fishGeoCache[kind];
      }
      function fishGroup(kind) {
        const p = buildFishGeo(kind);
        const g = new T.Group();
        const bm = new T.Mesh(p.body, p.mat); g.add(bm);
        const tp = new T.Group(); tp.position.set(0, 0, 0.40);
        const tm = new T.Mesh(p.tail, p.mat); tp.add(tm); g.add(tp);
        g.userData = { tail: tp };
        return g;
      }
      // fish silhouettes circling under the bobber (fishing view, just below the surface)
      fishShapes = new T.Group();
      {
        const kindsF = ['blue', 'neon', 'tang', 'clown', 'parrot', 'butterfly'];
        for (let i = 0; i < 6; i++) {
          const fg = fishGroup(kindsF[i % kindsF.length]);
          fg.scale.setScalar(0.7 + (i % 2) * 0.14);
          fg.userData.r = 1.3 + i * 0.4; fg.userData.sp = 0.5 + i * 0.08; fg.userData.ph = i * 1.3;
          fishShapes.add(fg);
        }
        fishShapes.position.set(4.4, -1.15, -1.4); fishShapes.visible = false; reefGroup.add(fishShapes);
      }
      // wild schools swimming graceful arcs around the reef
      {
        const defs = [
          ['tang', 7, 11.5, -3.2, 0.14, 0.4, 0.82],
          ['blue', 6, 16.0, -4.1, -0.11, 2.3, 0.98],
          ['clown', 5, 7.4, -2.6, 0.19, 4.1, 0.66],
          ['butterfly', 5, 20.5, -3.6, 0.10, 5.2, 0.92],
          ['neon', 6, 13.0, -2.4, 0.16, 1.2, 0.56],
        ];
        for (const [kind, n, R, y0, speed, phase, sc] of defs) {
          const grp = new T.Group(); reefGroup.add(grp);
          const fish = [];
          for (let i = 0; i < n; i++) {
            const fg = fishGroup(kind);
            fg.userData = { tail: fg.userData.tail, baseScale: sc * (0.82 + rnd() * 0.45), R: R + (rnd() - 0.5) * 2.8, angOff: (rnd() - 0.5) * 1.0, yOff: (rnd() - 0.5) * 1.1, spJ: 0.9 + rnd() * 0.22, wob: rnd() * 6.28, wobF: 0.7 + rnd() * 0.7 };
            grp.add(fg); fish.push(fg);
          }
          fishSchools.push({ grp, fish, R, y0, speed, phase, dir: (phase < 2 ? 1 : -1) });
        }
      }
      // per-frame fish school motion (with camera-proximity fade so no fish ever clips the lens)
      const _fsTmp = new T.Vector3();
      updateFishSchools = function (time) {
        const ry = reefGroup.rotation.y, rpx = reefGroup.position.x, rpz = reefGroup.position.z;
        const cr = Math.cos(ry), sr = Math.sin(ry);
        const camP = camera.position;
        for (const sc2 of fishSchools) {
          if (glbFishActive) break;
          const a0 = time * sc2.speed * sc2.dir + sc2.phase;
          const n = sc2.fish.length;
          for (let i = 0; i < n; i++) {
            const fg = sc2.fish[i], u = fg.userData;
            const a = a0 * u.spJ + u.angOff;
            let x = Math.cos(a) * u.R, z = Math.sin(a) * u.R * 0.84;
            { const sl = reefLocalSafe(x, z, CRE_MARGIN.fish); x = sl[0]; z = sl[1]; }
            const yy = sc2.y0 + u.yOff + Math.sin(time * u.wobF + u.wob) * 0.45;
            fg.position.set(x, yy, z);
            const vx = -Math.sin(a) * sc2.dir, vz = Math.cos(a) * 0.84 * sc2.dir;
            fg.rotation.y = Math.atan2(-vx, -vz) + Math.sin(time * 3.1 + u.wob) * 0.15;
            fg.rotation.z = Math.sin(time * 2.1 + u.wob) * 0.09;
            if (u.tail) u.tail.rotation.y = Math.sin(time * (7.5 + i * 0.5) + u.wob) * 0.55;
            const wx = rpx + x * cr + z * sr, wz = rpz - x * sr + z * cr;
            _fsTmp.set(wx - camP.x, yy - camP.y, wz - camP.z);
            const dist = _fsTmp.length();
            const kk = smooth(3.0, 6.0, dist);
            fg.scale.setScalar(u.baseScale * kk);
            fg.visible = kk > 0.02;
          }
        }
        // ---- CC0 GLB fish schools (instanced; fully replace the procedural fish) ----
        if (glbFishActive) {
          for (const gs of glbFishSets) {
            const mesh = gs.mesh;
            mesh.visible = true;
            const a0 = time * gs.speed * gs.dir + gs.phase;
            const inst = gs.inst;
            for (let i = 0; i < inst.length; i++) {
              const u = inst[i];
              const a = a0 * u.spJ + u.angOff;
              let x = Math.cos(a) * u.R, z = Math.sin(a) * u.R * 0.84;
              { const sl = reefLocalSafe(x, z, CRE_MARGIN.fish); x = sl[0]; z = sl[1]; }
              const yy = gs.y0 + u.yOff + Math.sin(time * u.wobF + u.wob) * 0.45;
              const vx = -Math.sin(a) * gs.dir, vz = Math.cos(a) * 0.84 * gs.dir;
              // head-first along the orbit tangent (local -Z is the nose), plus gentle side-to-side sway
              const ry2 = Math.atan2(-vx, -vz) + Math.sin(time * (gs.wig || 2.6) + u.wob) * (gs.wigAmt || 0.16);
              const pitch = Math.sin(time * 0.9 + u.wob) * 0.05;
              const baseRoll = gs.flatRoll || 0;
              const roll = baseRoll + Math.sin(time * (gs.wig || 2.6) * 0.8 + u.wob + 0.7) * (gs.rollAmt || 0.12);
              const wx = rpx + x * cr + z * sr, wz = rpz - x * sr + z * cr;
              _fsTmp.set(wx - camP.x, yy - camP.y, wz - camP.z);
              const dist = _fsTmp.length();
              const far = smooth(gs.near0 || 3.0, gs.near1 || 6.0, dist);
              _glbMat.compose(_glbPos.set(x, yy, z), _glbQuat.setFromEuler(_glbEuler.set(pitch, ry2, roll, 'YXZ')), _glbScale.setScalar(u.baseScale * far));
              mesh.setMatrixAt(i, _glbMat);
            }
            mesh.instanceMatrix.needsUpdate = true;
          }
          // fishing view: CC0 fish circling under the bobber (local coords of the scaled bobber group)
          if (glbBobberGroup && glbBobberGroup.visible) {
            for (const gs of glbBobberSets) {
              const inst = gs.inst;
              for (let i = 0; i < inst.length; i++) {
                const u = inst[i];
                const a = time * u.sp + u.ph;
                const px = Math.cos(a) * u.r, pz = Math.sin(a) * u.r;
                const py = Math.sin(time * 0.8 + i) * 0.15;
                const ry2 = Math.atan2(Math.sin(a), -Math.cos(a)) + Math.sin(time * 6 + i) * 0.12;
                const roll = Math.sin(time * 2.2 + u.ph) * 0.12;
                _glbMat.compose(_glbPos.set(px, py, pz), _glbQuat.setFromEuler(_glbEuler.set(0, ry2, roll, 'YXZ')), _glbScale.setScalar(u.baseScale));
                gs.mesh.setMatrixAt(i, _glbMat);
              }
              gs.mesh.instanceMatrix.needsUpdate = true;
            }
          }
        }
      };
    }

    /* ================================================================ CC0 GLB INTEGRATION (trees · fish · rowboats) */
    // Everything here is async and optional: until a model finishes loading (or if it fails) the procedural
    // versions stay visible. When the CC0 versions arrive they take over seamlessly in the same Ghibli pastel look.
    const glbRng = (() => { let s = 20261229; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
    const rnd2 = () => glbRng();

    /* ---------- moored rowboats near Jeju / Seongsanpo piers ---------- */
    function setupRowboats() {
      if (GLB.boatReady) return;
      const g = GLB.models['rowboat']; if (!g) return;
      let srcMat = null;
      g.scene.updateMatrixWorld(true);
      const parts = [];
      g.scene.traverse((o) => {
        if (!o.isMesh || !o.geometry) return;
        if (!srcMat && o.material) srcMat = o.material;
        const gg = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
        gg.applyMatrix4(o.matrixWorld);
        parts.push(gg);
      });
      if (!parts.length) return;
      let total = 0; parts.forEach((p) => { total += p.attributes.position.count; });
      const merged = new T.BufferGeometry();
      for (const nm of ['position', 'normal', 'uv']) {
        if (!parts[0].attributes[nm]) continue;
        const size = parts[0].attributes[nm].itemSize;
        const arr = new Float32Array(total * size); let off = 0;
        for (const p of parts) { arr.set(p.attributes[nm].array, off); off += p.attributes[nm].array.length; }
        merged.setAttribute(nm, new T.BufferAttribute(arr, size));
      }
      merged.computeBoundingBox();
      const bb = merged.boundingBox, sz = new T.Vector3(); bb.getSize(sz);
      const s = 1 / sz.z;                       // hull length along z -> 1
      const cxm = (bb.min.x + bb.max.x) / 2;
      merged.translate(-cxm, -bb.min.y, 0);
      merged.scale(s, s, s);
      const tex = srcMat && srcMat.map ? srcMat.map : null;
      if (tex) { tex.encoding = T.sRGBEncoding; tex.anisotropy = 4; }
      const boatMat = new T.MeshStandardMaterial({
        map: tex, color: new T.Color('#f4e7d2'), roughness: 0.88, metalness: 0,
        emissive: new T.Color('#5a4632'), emissiveIntensity: 0.16,
      });
      GLB.boatGeo = merged; GLB.boatMat = boatMat;
      rowboatSpots.forEach(([x, z, rot], i) => {
        const L = 4.2 + (i % 2) * 0.55;
        const m = new T.Mesh(merged, boatMat);
        m.rotation.order = 'YXZ';
        m.scale.setScalar(L);
        m.rotation.y = rot;
        m.position.set(x, 0, z);
        scene.add(m);
        GLB.boats.push({ mesh: m, x, z, rot, phase: i * 1.9 + 0.4, L });
      });
      GLB.boatReady = true; GLB.boatCount = GLB.boats.length;
    }
    glbPromises['rowboat'].then((g) => { if (g) setupRowboats(); });

    /* ---------- trees: replace the procedural blobs with pastel CC0 palms / oaks / pines ---------- */
    const TREE_KEYS = ['palm-curved', 'palm-tall', 'oak', 'pine', 'pine-round'];
    Promise.all(TREE_KEYS.map((k) => glbPromises[k])).then(() => {
      const leafPastel = new T.Color('#7cab74');
      const leafDark = new T.Color('#4c8068');
      const leafPalm = new T.Color('#7fb078');
      const barkWarm = new T.Color('#b98a5e');
      const barkDark = new T.Color('#8c6b4c');
      function prepareTree(key, gltf) {
        const colorFor = (mesh, mat) => {
          const nm = (mat && mat.name) || '';
          if (/wood/i.test(nm)) return /dark/i.test(nm) ? barkDark : barkWarm;
          if (/palm/i.test(key)) return leafPalm;
          return /dark/i.test(nm) ? leafDark : leafPastel;
        };
        const geo = glbMergeColored(gltf.scene, colorFor, null);
        if (!geo) return;
        GLB.treeGeos[key] = glbNormalize(geo).geometry;   // height (the largest side) -> 1, base on y=0
      }
      TREE_KEYS.forEach((k) => { const g = GLB.models[k]; if (g) prepareTree(k, g); });
      const avail = Object.keys(GLB.treeGeos);
      if (!avail.length) return;
      GLB.treeMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, emissive: new T.Color('#3f5c4c'), emissiveIntensity: 0.15 });
      const buckets = {};       // jeju tree slots (islandGroup)
      const okiBuckets = {};    // okinawa tree slots (okiGroup) — palms only, dense tropical groves
      const twBuckets = {};     // taiwan tree slots (twGroup) — palms only
      const scsBuckets = {};    // south china sea tree slots (scsGroup) — coconut palms only
      const indBuckets = {};    // indian ocean tree slots (indianGroup) — coconut palms only
      const zaBuckets = {};     // south africa tree slots (saGroup) — palms only
      const satBuckets = {};    // south atlantic tree slots (satGroup) — palms only
      const cbBuckets = {};     // caribbean tree slots (cbGroup) — palms only
      const epacBuckets = {};   // east pacific tree slots (epacGroup) — palms only
      const spacBuckets = {};   // south pacific tree slots (spacGroup) — palms only
      for (const s of treeSlots) {
        let key;
        if (s.oki || s.tw || s.scs || s.ind || s.za || s.sat || s.cb || s.epac || s.spac) {
          key = s.pick < 0.52 ? 'palm-curved' : 'palm-tall';
          if (!GLB.treeGeos[key]) key = 'palm-tall' in GLB.treeGeos ? 'palm-tall' : (GLB.treeGeos['palm-curved'] ? 'palm-curved' : avail[0]);
          const bk = s.spac ? spacBuckets : (s.epac ? epacBuckets : (s.cb ? cbBuckets : (s.sat ? satBuckets : (s.za ? zaBuckets : (s.ind ? indBuckets : (s.scs ? scsBuckets : (s.tw ? twBuckets : okiBuckets)))))));
          (bk[key] || (bk[key] = [])).push(s);
          continue;
        }
        // 제주(1구간): 야자수 대신 해안 소나무·소나무 숲
        key = s.pick < 0.20 ? 'oak' : (s.pick < 0.56 ? 'pine-round' : 'pine');
        if (!GLB.treeGeos[key]) key = avail[Math.floor(s.pick2 * avail.length) % avail.length];
        (buckets[key] || (buckets[key] = [])).push(s);
      }
      let totalTrees = 0;
      function placeTreeBuckets(bk, parent, oki) {
        for (const key in bk) {
          const arr = bk[key], geo = GLB.treeGeos[key]; if (!geo) continue;
          const im = new T.InstancedMesh(geo, GLB.treeMat, arr.length);
          im.frustumCulled = false;
          arr.forEach((s, i) => {
            let h = 7.0 + (s.sc - 2.2) * 2.1;                 // ~7.0 – 12.2 m
            if (key === 'palm-tall') h *= 1.10; else if (key === 'oak') h *= 0.92; else if (key === 'pine-round') h *= 0.95;
            if (oki) h *= 1.08;
            const w = h * (0.92 + s.pick2 * 0.22);
            im.setMatrixAt(i, glbComposeMatrix(s.x, s.y0 - 0.28, s.z, 0, s.rot, 0, w, h, w));
            totalTrees++;
          });
          im.instanceMatrix.needsUpdate = true;
          parent.add(im);
        }
      }
      placeTreeBuckets(buckets, islandGroup, false);
      placeTreeBuckets(okiBuckets, okiGroup, true);
      placeTreeBuckets(twBuckets, twGroup, true);
      if (typeof scsGroup !== 'undefined' && scsGroup) placeTreeBuckets(scsBuckets, scsGroup, true);
      if (typeof indianGroup !== 'undefined' && indianGroup) placeTreeBuckets(indBuckets, indianGroup, true);
      if (typeof saGroup !== 'undefined' && saGroup) placeTreeBuckets(zaBuckets, saGroup, true);
      if (typeof satGroup !== 'undefined' && satGroup) placeTreeBuckets(satBuckets, satGroup, true);
      if (typeof cbGroup !== 'undefined' && cbGroup) placeTreeBuckets(cbBuckets, cbGroup, true);
      if (typeof epacGroup !== 'undefined' && epacGroup) placeTreeBuckets(epacBuckets, epacGroup, true);
      if (typeof spacGroup !== 'undefined' && spacGroup) placeTreeBuckets(spacBuckets, spacGroup, true);
      treeProc.forEach((o) => { o.mesh.visible = false; if (o.oranges) o.oranges.visible = false; });
      GLB.treeReady = true; GLB.treeCount = totalTrees;
    });

    /* ---------- fish: region × season CC0 species (see REGION_SEASON_SPECIES above), pastel Ghibli watercolor ---------- */
    const FISH_KEYS = ['yellow-tang', 'royal-gramma', 'mandarinfish', 'cardinalfish', 'coral-grouper', 'humphead-wrasse', 'ocean-sunfish', 'turbot', 'cowfish'];
    let glbFishModelsLoaded = false;
    function prepareGlbFish(key, gltf) {
      if (GLB.kinds[key]) return;
      const rot = new T.Matrix4().makeRotationY(Math.PI);   // CC0 fish face +Z; rotate so nose is local -Z
      const reg = resolveRegion(), seas = resolveSeason();
      const coldSchool = reg === 'jeju' && (seas === 'autumn' || seas === 'winter');
      const colorFor = (mesh, mat) => {
        const nm = (mat && mat.name) || '';
        if (/eye/i.test(nm)) return glbPastel(mat.color, { desat: 0.0, lift: 0.0, mix: '#33444f', mixAmt: 0.60, minL: 0.15, maxL: 0.28 });
        if (reg === 'jeju' && key === 'cardinalfish') {
          if (coldSchool) {
            // 가을·겨울 제주 방어·고등어/전갱이 떼: 차분한 청회색 은빛
            const c = glbPastel(mat.color, { desat: 0.62, lift: 0.17, mix: '#b9cbd8', mixAmt: 0.62, minL: 0.34, maxL: 0.72 });
            return c.lerp(new T.Color('#8ea6b9'), 0.30);
          }
          // 봄·여름 제주 자리돔·참돔·돌돔 무리: 은청색 + 따뜻한 호박빛
          const c = glbPastel(mat.color, { desat: 0.55, lift: 0.22, mix: '#cddfe8', mixAmt: 0.58, minL: 0.42, maxL: 0.82 });
          return c.lerp(new T.Color('#f2cd96'), 0.22);
        }
        if (reg === 'jeju' && key === 'coral-grouper') {
          // 다금바리: 진한 주홍을 부드러운 수채화 산호빛으로 (물속 청록빛에서도 붉은기가 살도록 채도 유지)
          return glbPastel(mat.color, { desat: -0.04, lift: 0.14, mix: '#ffc7a4', mixAmt: 0.20, minL: 0.42 });
        }
        if (reg === 'jeju' && key === 'turbot') {
          // 광어: 모래 바닥에 녹아드는 부드러운 모래빛 갈색
          return glbPastel(mat.color, { desat: 0.22, lift: 0.20, mix: '#e8d3a8', mixAmt: 0.34, minL: 0.40 });
        }
        if (reg === 'taiwan' && key === 'cardinalfish') {
          // 황다랑어·부시리·은갈치 떼: 푸른 등에 금빛 옆줄기가 번뜩이는 은청색 (은빛 살결을 살짝 더 밝게)
          const c = glbPastel(mat.color, { desat: 0.58, lift: 0.24, mix: '#d3e4f0', mixAmt: 0.66, minL: 0.44, maxL: 0.86 });
          return c.lerp(new T.Color('#f2c65a'), 0.26);
        }
        if (reg === 'taiwan' && key === 'yellow-tang') {
          // 황금빛 지느러미: 짙은 금황색
          return glbPastel(mat.color, { desat: -0.04, lift: 0.14, mix: '#ffc94a', mixAmt: 0.34, minL: 0.46 });
        }
        if (reg === 'taiwan' && key === 'coral-grouper') {
          // 대만흰살농어(농어과): 붉은 산호초 색 대신 은회색 비늘 + 푸른빛 등
          const c = glbPastel(mat.color, { desat: 0.72, lift: 0.26, mix: '#cfdbe4', mixAmt: 0.74, minL: 0.48, maxL: 0.88 });
          return c.lerp(new T.Color('#6f93b0'), 0.22);
        }
        if (reg === 'taiwan' && key === 'cowfish') {
          // 자주복: 푸른 자줏빛 바탕에 밝은 점
          return glbPastel(mat.color, { desat: 0.06, lift: 0.16, mix: '#5a86b8', mixAmt: 0.34, minL: 0.38 });
        }
        if (reg === 'southchinasea' && key === 'cardinalfish') {
          // 노랑꼬리 스내퍼·줄무늬 열대어 떼: 은빛 몸에 금빛 꼬리·옆줄
          const c = glbPastel(mat.color, { desat: 0.52, lift: 0.24, mix: '#d6e8ee', mixAmt: 0.62, minL: 0.46, maxL: 0.88 });
          return c.lerp(new T.Color('#ffd257'), 0.30);
        }
        if (reg === 'southchinasea' && key === 'yellow-tang') {
          // 노랑양줨: 채도를 살려 또렷한 레몬 옐로
          return glbPastel(mat.color, { desat: -0.04, lift: 0.14, mix: '#ffe14a', mixAmt: 0.28, minL: 0.48 });
        }
        if (reg === 'southchinasea' && key === 'coral-grouper') {
          // 큰바리(자이언트 그루퍼): 짙은 암갈색 바탕 + 따뜻한 점무늬
          return glbPastel(mat.color, { desat: 0.46, lift: 0.08, mix: '#7a5a3e', mixAmt: 0.55, minL: 0.20, maxL: 0.56 });
        }
        if (reg === 'southchinasea' && key === 'cowfish') {
          return glbPastel(mat.color, { desat: 0.02, lift: 0.13, mix: '#ffd44a', mixAmt: 0.26, minL: 0.42 });
        }
        if (reg === 'southchinasea' && key === 'humphead-wrasse') {
          // 나폴레웅피시(혹돔): 청록 물결 무늬
          return glbPastel(mat.color, { desat: 0.0, lift: 0.10, mix: '#27b9a4', mixAmt: 0.46, minL: 0.30, maxL: 0.68 });
        }
        if (reg === 'southchinasea' && key === 'mandarinfish') {
          return glbPastel(mat.color, { desat: -0.04, lift: 0.14, mix: '#3fd6c8', mixAmt: 0.22, minL: 0.42 });
        }
        if (reg === 'indian' && key === 'cardinalfish') {
          // 자이언트 트레발리 떼: 은청색 등 + 금빛 꼬리·옆줄이 번뜩이는 인도양 회유어
          const c = glbPastel(mat.color, { desat: 0.44, lift: 0.22, mix: '#cfe4ec', mixAmt: 0.60, minL: 0.44, maxL: 0.86 });
          return c.lerp(new T.Color('#ffd868'), 0.34);
        }
        if (reg === 'indian' && key === 'yellow-tang') {
          // 노랑양쏨: 맑은 레몬·옐로
          return glbPastel(mat.color, { desat: -0.05, lift: 0.14, mix: '#ffe451', mixAmt: 0.28, minL: 0.50 });
        }
        if (reg === 'indian' && key === 'coral-grouper') {
          // 큰바리: 청록빛이 도는 깊은 산호초 갈색
          return glbPastel(mat.color, { desat: 0.36, lift: 0.10, mix: '#2f7a72', mixAmt: 0.42, minL: 0.24, maxL: 0.62 });
        }
        if (reg === 'indian' && key === 'cowfish') {
          return glbPastel(mat.color, { desat: -0.02, lift: 0.14, mix: '#ffd44a', mixAmt: 0.28, minL: 0.44 });
        }
        if (reg === 'indian' && key === 'humphead-wrasse') {
          // 나폴레옹피시: 짙은 청록 + 에메랄드 물결
          return glbPastel(mat.color, { desat: 0.0, lift: 0.10, mix: '#22c4b4', mixAmt: 0.48, minL: 0.30, maxL: 0.70 });
        }
        if (reg === 'indian' && key === 'mandarinfish') {
          return glbPastel(mat.color, { desat: -0.04, lift: 0.14, mix: '#46e0d4', mixAmt: 0.24, minL: 0.44 });
        }
        if (reg === 'southatlantic' && key === 'cardinalfish') {
          // 남대서양 카디널피시 떼: 화사한 은청·터콰이즈 반짝임
          const c = glbPastel(mat.color, { desat: 0.24, lift: 0.22, mix: '#bfeaf6', mixAmt: 0.52, minL: 0.46, maxL: 0.88 });
          return c.lerp(new T.Color('#2f9ad8'), 0.20);
        }
        if (reg === 'southatlantic' && key === 'yellow-tang') {
          // 레인보우러너·옐로핀 스내퍼 무리: 선명한 노랑·금빛
          return glbPastel(mat.color, { desat: 0.06, lift: 0.18, mix: '#ffd23e', mixAmt: 0.52, minL: 0.46, maxL: 0.82 });
        }
        if (reg === 'southatlantic' && key === 'mandarinfish') {
          return glbPastel(mat.color, { desat: -0.02, lift: 0.16, mix: '#ff7a5a', mixAmt: 0.30, minL: 0.44 });
        }
        if (reg === 'southatlantic' && key === 'coral-grouper') {
          // 킹피시·옐로핀 스내퍼·바라쿠다: 따뜻한 주황·금빛 도는 은회색
          return glbPastel(mat.color, { desat: 0.34, lift: 0.20, mix: '#f2b35a', mixAmt: 0.46, minL: 0.40, maxL: 0.82 });
        }
        if (reg === 'southatlantic' && key === 'humphead-wrasse') {
          // 블루마린·세일피시: 로열 블루·사파이어 몸빛
          const c = glbPastel(mat.color, { desat: 0.20, lift: 0.16, mix: '#3f8fe0', mixAmt: 0.52, minL: 0.36, maxL: 0.74 });
          return c.lerp(new T.Color('#2f5fd0'), 0.24);
        }
        if (reg === 'southatlantic' && key === 'cowfish') {
          return glbPastel(mat.color, { desat: 0.06, lift: 0.16, mix: '#ffcf3a', mixAmt: 0.30, minL: 0.44 });
        }
        if (reg === 'caribbean' && key === 'cardinalfish') {
          // 카리브 카디널피시 떼: 형광에 가까운 크리스탈 아쿠아 반짝임
          const c = glbPastel(mat.color, { desat: 0.18, lift: 0.22, mix: '#c8f6ff', mixAmt: 0.52, minL: 0.48, maxL: 0.90 });
          return c.lerp(new T.Color('#1fc8e0'), 0.24);
        }
        if (reg === 'caribbean' && key === 'yellow-tang') {
          // 블루탕·퀸트리거피시·큰바리 무리: 사파이어 블루
          const c = glbPastel(mat.color, { desat: 0.10, lift: 0.16, mix: '#2f7ae8', mixAmt: 0.52, minL: 0.36, maxL: 0.76 });
          return c.lerp(new T.Color('#1f5fd8'), 0.22);
        }
        if (reg === 'caribbean' && key === 'mandarinfish') {
          return glbPastel(mat.color, { desat: -0.02, lift: 0.16, mix: '#ffd23e', mixAmt: 0.34, minL: 0.46 });
        }
        if (reg === 'caribbean' && key === 'coral-grouper') {
          // 카리브 큰바리·호그피시: 따뜻한 코랄·주황빛
          return glbPastel(mat.color, { desat: 0.28, lift: 0.20, mix: '#ff8a5a', mixAmt: 0.44, minL: 0.42, maxL: 0.84 });
        }
        if (reg === 'caribbean' && key === 'humphead-wrasse') {
          // 타폰·본피시: 은빛 사파이어
          const c = glbPastel(mat.color, { desat: 0.20, lift: 0.20, mix: '#8fd8f0', mixAmt: 0.46, minL: 0.44, maxL: 0.88 });
          return c.lerp(new T.Color('#3f8fe0'), 0.18);
        }
        if (reg === 'caribbean' && key === 'cowfish') {
          return glbPastel(mat.color, { desat: 0.04, lift: 0.16, mix: '#ffd23e', mixAmt: 0.30, minL: 0.46 });
        }
        if (reg === 'southafrica' && key === 'cardinalfish') {
          // 사딘(정어리) 떼: 푸른 등 + 은빛 배의 반짝이는 정어리 떼
          const c = glbPastel(mat.color, { desat: 0.30, lift: 0.22, mix: '#cfe6f2', mixAmt: 0.58, minL: 0.46, maxL: 0.88 });
          return c.lerp(new T.Color('#3f86b8'), 0.22);
        }
        if (reg === 'southafrica' && key === 'yellow-tang') {
          // 옐로테일(방어): 은올리브 등 + 노란 꼬리·지느러미
          const c = glbPastel(mat.color, { desat: 0.34, lift: 0.16, mix: '#cfd89a', mixAmt: 0.42, minL: 0.40, maxL: 0.78 });
          return c.lerp(new T.Color('#ffd447'), 0.30);
        }
        if (reg === 'southafrica' && key === 'coral-grouper') {
          // 케이프브림·코볼트·레드스텀프노즈: 은회생 + 분홍빛 도는 도미
          return glbPastel(mat.color, { desat: 0.50, lift: 0.20, mix: '#d8dde2', mixAmt: 0.52, minL: 0.38, maxL: 0.82 });
        }
        if (reg === 'southafrica' && key === 'humphead-wrasse') {
          // 스누크: 은청색 몸 + 검은 옆줄
          return glbPastel(mat.color, { desat: 0.30, lift: 0.14, mix: '#6fa0a8', mixAmt: 0.42, minL: 0.34, maxL: 0.72 });
        }
        if (reg === 'southafrica' && key === 'cowfish') {
          return glbPastel(mat.color, { desat: 0.10, lift: 0.14, mix: '#e8d9a8', mixAmt: 0.30, minL: 0.42 });
        }
        if (reg === 'okinawa' && key === 'cardinalfish') {
          // 오키나와 노랑·주황 줄무늬 열대어 떼: 밝고 따뜻한 주황빛
          return glbPastel(mat.color, { desat: 0.10, lift: 0.22, mix: '#ff9a3c', mixAmt: 0.58, minL: 0.44, maxL: 0.84 });
        }
        if (reg === 'okinawa' && key === 'cowfish') {
          // 거북복: 선명한 노랑 바탕에 초록빛 점무늬
          return glbPastel(mat.color, { desat: 0.0, lift: 0.14, mix: '#ffd44a', mixAmt: 0.28, minL: 0.42 });
        }
        if (reg === 'okinawa' && key === 'yellow-tang') {
          // 노랑양쏨: 채도를 살려 또렷한 레몬 옐로
          return glbPastel(mat.color, { desat: -0.06, lift: 0.14, mix: '#ffe14a', mixAmt: 0.25, minL: 0.5 });
        }
        return glbPastel(mat.color, { desat: 0.17, lift: 0.19, mix: '#fff0d8', mixAmt: 0.15, minL: 0.36 });
      };
      let geo = glbMergeColored(gltf.scene, colorFor, rot);
      if (!geo) return;
      geo = glbNormalize(geo).geometry;                     // centred, body length -> 1
      const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.84, metalness: 0, emissive: new T.Color('#6d7b78'), emissiveIntensity: 0.22 });
      GLB.kinds[key] = { geometry: geo, material: mat };
    }
    function addGlbSchool(def) {
      const [kind, count, R, y0, speed, phase, dir, baseLen, ex] = def;
      const k = GLB.kinds[kind]; if (!k) return;
      const mesh = new T.InstancedMesh(k.geometry, k.material, count);
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.frustumCulled = false; mesh.visible = false;
      const inst = [];
      for (let i = 0; i < count; i++) {
        inst.push({
          R: R + (rnd2() - 0.5) * 2.8, angOff: (rnd2() - 0.5) * 1.0, yOff: (rnd2() - 0.5) * (ex.flatRoll ? 0.3 : 1.1),
          spJ: 0.9 + rnd2() * 0.22, wob: rnd2() * 6.28, wobF: 0.7 + rnd2() * 0.7,
          baseScale: baseLen * (0.82 + rnd2() * 0.45),
        });
      }
      reefGroup.add(mesh);
      glbFishSets.push({ kind, mesh, inst, R, y0, speed, phase, dir, near0: ex.near0, near1: ex.near1, wig: ex.wig, wigAmt: ex.wigAmt, rollAmt: ex.rollAmt, flatRoll: ex.flatRoll || 0 });
    }
    function addGlbBobber(kind, count, baseLen) {
      const k = GLB.kinds[kind]; if (!k) return;
      if (!glbBobberGroup) {
        glbBobberGroup = new T.Group();
        glbBobberGroup.position.set(4.4, -1.15, -1.4); glbBobberGroup.scale.setScalar(0.68); glbBobberGroup.visible = false;
        reefGroup.add(glbBobberGroup);
      }
      const mesh = new T.InstancedMesh(k.geometry, k.material, count);
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); mesh.frustumCulled = false;
      const baseI = glbBobberSets.reduce((a, s) => a + s.inst.length, 0);
      const inst = [];
      for (let i = 0; i < count; i++) {
        const idx = baseI + i;
        inst.push({ r: 1.3 + idx * 0.4, sp: 0.5 + idx * 0.08, ph: idx * 1.3, baseScale: baseLen });
      }
      glbBobberGroup.add(mesh);
      glbBobberSets.push({ kind, mesh, inst });
    }
    // (Re)build the swimming schools + bobber fish from REGION_SEASON_SPECIES[region].seasons[season].
    // Called once the models are ready and again whenever YW_SET_SEASON / YW_SET_REGION is used.
    function applySpecies() {
      const regionId = resolveRegion(), season = resolveSeason();
      const region = REGION_SEASON_SPECIES[regionId] || REGION_SEASON_SPECIES.jeju;
      const seas = region.seasons[season] || region.seasons.winter;
      GLB.region = regionId; GLB.season = season; GLB.seasonKo = SEASON_KO[season];
      GLB.regionLabel = region.label; GLB.climate = region.climate;
      GLB.seasonTitle = seas.title || ''; GLB.species = (seas.species || []).slice(); GLB.wildlife = (seas.wildlife || []).slice();
      // clear previously spawned instanced sets
      for (const gs of glbFishSets) reefGroup.remove(gs.mesh);
      glbFishSets.length = 0;
      if (glbBobberGroup) { while (glbBobberGroup.children.length) glbBobberGroup.remove(glbBobberGroup.children[0]); }
      glbBobberSets.length = 0;
      if (!glbFishModelsLoaded) return;
      // colours are season-tinted, so rebuild the merged geometries for the active season (free the old GPU buffers first)
      for (const k in GLB.kinds) { const kk = GLB.kinds[k]; if (kk.geometry) kk.geometry.dispose(); if (kk.material) kk.material.dispose(); }
      GLB.kinds = {};
      FISH_KEYS.forEach((k) => { const g = GLB.models[k]; if (g) prepareGlbFish(k, g); });
      seas.schools.forEach((d) => addGlbSchool(d));
      seas.bobber.forEach((d) => addGlbBobber(d[0], d[1], d[2]));
      // hide every procedural fish mesh (swimming schools + bobber silhouettes) so none of the old bodies remain
      fishSchools.forEach((sc2) => { sc2.grp.visible = false; });
      if (fishShapes) { fishShapes.visible = false; fishShapes.children.forEach((c) => { c.visible = false; }); }
      glbFishActive = true;
      GLB.fishReady = true;
      GLB.fishCount = glbFishSets.reduce((a, s) => a + s.inst.length, 0);
      GLB.bobberCount = glbBobberSets.reduce((a, s) => a + s.inst.length, 0);
      GLB.schoolKinds = Array.from(new Set(glbFishSets.map((s) => s.kind)));
    }
    applySpeciesHook = applySpecies;
    Promise.all(FISH_KEYS.map((k) => glbPromises[k])).then(() => {
      glbFishModelsLoaded = true;
      applySpecies();
    });

    /* ================================================================ CREATURE STATE */
    const CRE = {
      t: 0, enc: null,
      whalePos: new T.Vector3(), whaleSurf: 0, whaleSpoutAcc: 0,
      coastPhase: 'approach', coastT: 0, coastPos: new T.Vector3(),
      turtlePos: new T.Vector3(), jellyPos: new T.Vector3(),
      whaleSharkPos: new T.Vector3(), whaleSharkOn: false, whaleSharkMode: 'none', whaleSharkSwimT: 0,
      spermWhalePos: new T.Vector3(), spermWhaleOn: false, spermWhaleMode: 'none', spermSwimT: 0,
      dugongPos: new T.Vector3(), dugongOn: false, dugongMode: 'none', dugongSwimT: 0,
      mantarayPos: new T.Vector3(), mantarayOn: false, mantarayMode: 'none', mantaSwimT: 0,
      orcaPos: new T.Vector3(), orcaOn: false, orcaMode: 'none', orcaSwimT: 0,
      seaturtlePos: new T.Vector3(), seaturtleOn: false, seaturtleMode: 'none', seaturtleSwimT: 0,
      hammerheadPos: new T.Vector3(), hammerheadOn: false, hammerheadMode: 'none', hammerheadSwimT: 0,
      swordfishPos: new T.Vector3(), swordfishOn: false, swordfishMode: 'none', swordfishSwimT: 0,
      sailfishPos: new T.Vector3(), sailfishOn: false, sailfishMode: 'none', sailfishSwimT: 0,
    };
    let wsWasSwim = false;
    let mantaWasSwim = false;
    let orcaWasSwim = false;
    let seaTurtleWasSwim = false;
    let hammerheadWasSwim = false;
    let swordfishWasSwim = false;
    let sailfishWasSwim = false;
    let wsFoamAcc = 0;

    /* ================================================================ OPEN-WATER GUARD (v20270101-3 · Bug A)
       Every marine creature must stay in the sea — never on an island disc or reef. Island discs are the
       active region PORTS (x, z, R); margin = creature half-length + safety (whale 6.4 m + 30 m ≥ 36 m,
       small creatures ≥ 14 m). Boat-relative formations rotate around the yacht to the nearest open angle;
       reef-local swimmers (fish schools, turtle, jellies, diving whale shark) are projected out radially. */
    const CRE_MARGIN = { whale: 40, whaleShark: 16, spermwhale: 24, dugong: 12, mantaray: 16, orca: 20, seaturtle: 8, hammerhead: 12, swordfish: 10, sailfish: 10, dolphin: 14, seal: 14, shark: 10, coast: 12, turtle: 14, jelly: 12, fish: 8 };
    function regionIslands() { return REGION_PORTS[resolveRegion()] || PORTS; }
    function regionReefs() { return REGION_REEFS[resolveRegion()] || REEFS; }
    function waterBlockPen(x, z, margin) {
      let worst = -1e9;
      for (const p of regionIslands()) { const pen = (p.R + margin) - Math.hypot(x - p.x, z - p.z); if (pen > worst) worst = pen; }
      const rm = Math.min(margin, 9);
      for (const rf of regionReefs()) { const pen = (rf.r + rm) - Math.hypot(x - rf.x, z - rf.z); if (pen > worst) worst = pen; }
      return worst;
    }
    function isOpenWater(x, z, margin) { return waterBlockPen(x, z, margin) <= 0; }
    function safeOceanPoint(x, z, margin) {
      const EP = 0.03;
      for (let it = 0; it < 14; it++) {
        let moved = false;
        for (const p of regionIslands()) {
          const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), min = p.R + margin + EP;
          if (d < min) { const nx = d > 1e-4 ? dx / d : 1, nz = d > 1e-4 ? dz / d : 0; x = p.x + nx * min; z = p.z + nz * min; moved = true; }
        }
        const rm = Math.min(margin, 9);
        for (const rf of regionReefs()) {
          const dx = x - rf.x, dz = z - rf.z, d = Math.hypot(dx, dz), min = rf.r + rm + EP;
          if (d < min) { const nx = d > 1e-4 ? dx / d : 1, nz = d > 1e-4 ? dz / d : 0; x = rf.x + nx * min; z = rf.z + nz * min; moved = true; }
        }
        if (!moved) break;
      }
      return { x, z };
    }
    // Boat-relative offset (ox, oz): blocked → rotate around the boat at the same radius to the nearest open angle.
    function openWaterOffset(cx, cz, ox, oz, margin) {
      if (isOpenWater(cx + ox, cz + oz, margin)) return [ox, oz];
      const r = Math.hypot(ox, oz) || 1, a0 = Math.atan2(oz, ox);
      for (let step = 1; step <= 12; step++) {
        for (const s of [1, -1]) {
          const a = a0 + s * step * (Math.PI / 12);
          if (isOpenWater(cx + Math.cos(a) * r, cz + Math.sin(a) * r, margin)) return [Math.cos(a) * r, Math.sin(a) * r];
        }
      }
      for (let rr = r + 8; rr <= r + 160; rr += 8) {
        for (let k = 0; k < 24; k++) {
          const a = a0 + k * (Math.PI / 12);
          if (isOpenWater(cx + Math.cos(a) * rr, cz + Math.sin(a) * rr, margin)) return [Math.cos(a) * rr, Math.sin(a) * rr];
        }
      }
      const sp = safeOceanPoint(cx + ox, cz + oz, margin);
      return [sp.x - cx, sp.z - cz];
    }
    // Reef-local (reefGroup child) point kept in open water: world point is projected out of island discs, then mapped back.
    function reefLocalSafe(x, z, margin) {
      const rpx = reefGroup.position.x, rpz = reefGroup.position.z, ry = reefGroup.rotation.y;
      const cr = Math.cos(ry), sr = Math.sin(ry);
      const wx = rpx + x * cr + z * sr, wz = rpz - x * sr + z * cr;
      if (isOpenWater(wx, wz, margin)) return [x, z];
      const sp = safeOceanPoint(wx, wz, margin);
      const dx = sp.x - rpx, dz = sp.z - rpz;
      return [dx * cr - dz * sr, dx * sr + dz * cr];
    }
    function oceanMarginFor(name) { return CRE_MARGIN[name] || 14; }
    /* ---------- 오키나와 고래상어: 수영 해저 S자 유영 + 수면 조우 나란히 유영 ---------- */
    function updateWhaleShark(dt, time, st, bpos) {
      const oki = resolveRegion() === 'okinawa';
      const encWS = !!(st.enc && st.enc.type === 'whaleshark');
      const swimNow = st.phase === 'swim' && st.camMode === 'swim' && !!st.reefAt;
      if (swimNow && !wsWasSwim) CRE.whaleSharkSwimT = 0;      // 수영에 들어갈 때마다 첫 통과가 화면 정면에 오도록
      wsWasSwim = swimNow;
      let on = false;
      if (whaleSharkReady && oki && encWS && st.phase === 'sail') {
        /* 수면 활공: 뱃머리 앞을 천천히 S자로 가로지른다. 등·등지느러미·꼬리지느러미가 수면을 스친다. */
        const tau = st.enc.t;
        const hrad = st.boat.headingRad;
        const F = _f.set(Math.sin(hrad), 0, -Math.cos(hrad));
        const R = _r.set(Math.cos(hrad), 0, Math.sin(hrad));
        const lat = 6.6 * Math.sin(tau * 0.165 - 0.62);          // 왼쪽 뱃머리에서 출발 → 뱃머리 앞을 지나 오른쪽으로 천천히
        const dlat = 6.6 * 0.165 * Math.cos(tau * 0.165 - 0.62);
        const fwd = 13.2 + 1.0 * Math.sin(tau * 0.13 + 0.5);
        const dfwd = 1.0 * 0.13 * Math.cos(tau * 0.13 + 0.5);
        // Bug A: keep the whole glide path in open water — if the sea-side lane is blocked by an island, rotate the offset around the yacht
        let ox = R.x * lat + F.x * fwd, oz = R.z * lat + F.z * fwd;
        let vx = R.x * dlat + F.x * dfwd, vz = R.z * dlat + F.z * dfwd;
        if (!isOpenWater(bpos.x + ox, bpos.z + oz, CRE_MARGIN.whaleShark)) {
          const off = openWaterOffset(bpos.x, bpos.z, ox, oz, CRE_MARGIN.whaleShark);
          const da = Math.atan2(off[1], off[0]) - Math.atan2(oz, ox);
          ox = off[0]; oz = off[1];
          const ca = Math.cos(da), sa = Math.sin(da);
          const nvx = vx * ca - vz * sa; vz = vx * sa + vz * ca; vx = nvx;
        }
        const x = bpos.x + ox, z = bpos.z + oz;
        const yaw = Math.atan2(-vx, -vz) + 0.10 * Math.sin(tau * 0.42);
        // 등·등지느러미·꼬리지느러미가 수면 위로 드러나 갑판에서도 선명하게 보인다
        const y = waveY(x, z, time) + 0.72 + Math.sin(time * 0.9) * 0.07;
        whaleSharkGroup.position.set(x, y, z);
        whaleSharkGroup.rotation.set(0.03 * Math.sin(tau * 0.5 + 0.4), yaw, 0.07 * Math.sin(tau * 0.36) - 0.05);
        whaleSharkUni.uSwimWave.value = time * 2.0;
        whaleSharkUni.uSwimAmp.value = 0.105;
        on = true;
        CRE.whaleSharkPos.set(x, y, z);
        // 등이 수면을 가를 때 옅은 물보라
        wsFoamAcc += dt;
        if (wsFoamAcc > 0.16) {
          wsFoamAcc = 0;
          const hx = x - Math.sin(yaw) * 1.2, hz = z - Math.cos(yaw) * 1.2;
          spawnParticle(hx + (Math.random() - 0.5) * 1.8, waveY(hx, hz, time) + 0.08, hz + (Math.random() - 0.5) * 1.8,
            (Math.random() - 0.5) * 0.5, 0.25 + Math.random() * 0.35, (Math.random() - 0.5) * 0.5, 0.4 + Math.random() * 0.35, 0.8, 1.5, 1);
        }
      } else if (whaleSharkReady && oki && swimNow) {
        /* 수중 활공: 산호 정원 위 중층을 넓은 S 궤도로 돈다. 수영 시작 직후(τ≈2~6초) 뱃사람 정면을 가로지른다. */
        CRE.whaleSharkSwimT += dt;
        const tau = CRE.whaleSharkSwimT;
        const th = -0.16 + tau * 0.104;
        const rr = 17.4 + 1.5 * Math.sin(th * 2.4 + 0.7);
        const lx = rr * Math.sin(th);
        const lz = -3.4 - rr * Math.cos(th);
        const drdth = 1.5 * 2.4 * Math.cos(th * 2.4 + 0.7);
        const vlx = (drdth * Math.sin(th) + rr * Math.cos(th)) * 0.104;
        const vlz = (-drdth * Math.cos(th) + rr * Math.sin(th)) * 0.104;
        const ry = reefGroup.rotation.y;
        let wx = reefGroup.position.x + lx * Math.cos(ry) + lz * Math.sin(ry);
        let wz = reefGroup.position.z - lx * Math.sin(ry) + lz * Math.cos(ry);
        if (!isOpenWater(wx, wz, CRE_MARGIN.whaleShark)) { const spw = safeOceanPoint(wx, wz, CRE_MARGIN.whaleShark); wx = spw.x; wz = spw.z; }
        const wvx = vlx * Math.cos(ry) + vlz * Math.sin(ry);
        const wvz = -vlx * Math.sin(ry) + vlz * Math.cos(ry);
        const y = -2.35 + 0.30 * Math.sin(th * 2.2 + 0.9);
        const dy = 0.30 * 2.2 * Math.cos(th * 2.2 + 0.9) * 0.104;
        const sp = Math.hypot(wvx, wvz) || 1;
        whaleSharkGroup.position.set(wx, y, wz);
        whaleSharkGroup.rotation.set(Math.atan2(dy, sp) * 0.85, Math.atan2(-wvx, -wvz), 0.06 * Math.sin(th * 1.7 + 0.4));
        whaleSharkUni.uSwimWave.value = time * 2.15;
        whaleSharkUni.uSwimAmp.value = 0.12;
        on = true;
        CRE.whaleSharkPos.set(wx, y, wz);
      }
      if (whaleSharkGroup.visible !== on) whaleSharkGroup.visible = on;
      CRE.whaleSharkOn = on;
      CRE.whaleSharkMode = on ? (encWS ? 'sail' : 'swim') : 'none';
    }

    /* ---------- 3구간 타이완 전용 향유고래: 수면 조우(분수) + 수영 중 정면 유영 ---------- */
    let spWasSwim = false, dgWasSwim = false, spSpoutAcc = 0;
    function updateSpermWhale(dt, time, st, bpos) {
      const tw = resolveRegion() === 'taiwan';
      const encSP = !!(st.enc && st.enc.type === 'spermwhale');
      const swimNow = st.phase === 'swim' && st.camMode === 'swim' && !!st.reefAt;
      if (swimNow && !spWasSwim) CRE.spermSwimT = 0;
      spWasSwim = swimNow;
      let on = false, mode = 'none';
      if (spermWhaleReady && tw && encSP && st.phase === 'sail') {
        const tau = st.enc.t;
        const hrad = st.boat.headingRad;
        const F = _f.set(Math.sin(hrad), 0, -Math.cos(hrad));
        const R = _r.set(Math.cos(hrad), 0, Math.sin(hrad));
        const lat = -(10.5 + 1.2 * Math.sin(tau * 0.16));
        const fwd = 11.0 + 2.2 * Math.sin(tau * 0.11 + 0.5);
        const off = openWaterOffset(bpos.x, bpos.z, R.x * lat + F.x * fwd, R.z * lat + F.z * fwd, CRE_MARGIN.spermwhale);
        const x = bpos.x + off[0], z = bpos.z + off[1];
        const breathe = 0.28 * Math.sin(time * 0.55);
        const y = waveY(x, z, time) - 0.95 + breathe;
        spermWhaleGroup.position.set(x, y, z);
        spermWhaleGroup.rotation.set(Math.sin(time * 0.42) * 0.03, -hrad + Math.sin(tau * 0.22) * 0.10, Math.sin(time * 0.5 + 0.4) * 0.045);
        spermWhaleUni.uSwimWave.value = time * 0.8;
        spermWhaleUni.uSwimAmp.value = 0.055;
        on = true; mode = 'sail';
        CRE.spermWhalePos.set(x, y, z);
        // tall slanted blowhole spout on top of the boxy head
        const bh = _v3.set(0.7, 3.0, -5.4).applyQuaternion(spermWhaleGroup.quaternion).add(spermWhaleGroup.position);
        spSpoutAcc += dt;
        if (spSpoutAcc > 0.05) {
          spSpoutAcc = 0;
          const nP = cur.night > 0.35 ? 3 : 2;
          for (let k = 0; k < nP; k++) {
            spawnParticle(bh.x + (Math.random() - 0.5) * 0.6, bh.y, bh.z + (Math.random() - 0.5) * 0.6,
              (Math.random() - 0.5) * 2.2, 6.5 + Math.random() * 3.4, (Math.random() - 0.5) * 2.2,
              1.4 + Math.random() * 0.7, 1.25, 3.6, 2);
          }
        }
      } else if (spermWhaleReady && tw && swimNow) {
        CRE.spermSwimT += dt;
        const tau = CRE.spermSwimT;
        const th = -0.16 + tau * 0.082;
        const rr = 18.2 + 1.8 * Math.sin(th * 2.3 + 0.6);
        const lx = rr * Math.sin(th);
        const lz = -5.6 - rr * Math.cos(th);
        const drdth = 1.8 * 2.3 * Math.cos(th * 2.3 + 0.6);
        const vlx = (drdth * Math.sin(th) + rr * Math.cos(th)) * 0.082;
        const vlz = (-drdth * Math.cos(th) + rr * Math.sin(th)) * 0.082;
        const ry = reefGroup.rotation.y;
        let wx = reefGroup.position.x + lx * Math.cos(ry) + lz * Math.sin(ry);
        let wz = reefGroup.position.z - lx * Math.sin(ry) + lz * Math.cos(ry);
        if (!isOpenWater(wx, wz, CRE_MARGIN.spermwhale)) { const spw = safeOceanPoint(wx, wz, CRE_MARGIN.spermwhale); wx = spw.x; wz = spw.z; }
        const wvx = vlx * Math.cos(ry) + vlz * Math.sin(ry);
        const wvz = -vlx * Math.sin(ry) + vlz * Math.cos(ry);
        const y = -3.45 + 0.35 * Math.sin(th * 2.1 + 0.8);
        const dy = 0.35 * 2.1 * Math.cos(th * 2.1 + 0.8) * 0.082;
        const sp = Math.hypot(wvx, wvz) || 1;
        spermWhaleGroup.position.set(wx, y, wz);
        spermWhaleGroup.rotation.set(Math.atan2(dy, sp) * 0.7, Math.atan2(-wvx, -wvz), 0.05 * Math.sin(th * 1.6 + 0.3));
        spermWhaleUni.uSwimWave.value = time * 1.05;
        spermWhaleUni.uSwimAmp.value = 0.075;
        on = true; mode = 'swim';
        CRE.spermWhalePos.set(wx, y, wz);
      }
      if (spermWhaleGroup.visible !== on) spermWhaleGroup.visible = on;
      CRE.spermWhaleOn = on; CRE.spermWhaleMode = mode;
    }

    /* ---------- 4구간 남중국해 전용 듀공: 수면 유영 + 수영 중 근처 유영 ---------- */
    function updateDugong(dt, time, st, bpos) {
      const scs = resolveRegion() === 'southchinasea';
      const encDG = !!(st.enc && st.enc.type === 'dugong');
      const swimNow = st.phase === 'swim' && st.camMode === 'swim' && !!st.reefAt;
      if (swimNow && !dgWasSwim) CRE.dugongSwimT = 0;
      dgWasSwim = swimNow;
      let on = false, mode = 'none';
      if (dugongReady && scs && encDG && st.phase === 'sail') {
        const hrad = st.boat.headingRad;
        const F = _f.set(Math.sin(hrad), 0, -Math.cos(hrad));
        const R = _r.set(Math.cos(hrad), 0, Math.sin(hrad));
        const ang = time * 0.26 + (st.enc.t0 || 0) * 0.2;
        const lat = 8.4 + 2.4 * Math.sin(ang);
        const fwd = 8.6 + 3.4 * Math.cos(ang);
        const dlat = 2.4 * 0.26 * Math.cos(ang);
        const dfwd = -3.4 * 0.26 * Math.sin(ang);
        const off = openWaterOffset(bpos.x, bpos.z, R.x * lat + F.x * fwd, R.z * lat + F.z * fwd, CRE_MARGIN.dugong);
        const x = bpos.x + off[0], z = bpos.z + off[1];
        let vx = R.x * dlat + F.x * dfwd, vz = R.z * dlat + F.z * dfwd;
        if (Math.hypot(vx, vz) < 0.05) { vx = F.x; vz = F.z; }
        const yaw = Math.atan2(-vx, -vz);
        const y = waveY(x, z, time) - 0.40 + Math.sin(time * 0.9 + 0.4) * 0.06;
        dugongGroup.position.set(x, y, z);
        dugongGroup.rotation.set(Math.sin(time * 0.7) * 0.05, yaw, Math.sin(time * 0.8 + 1) * 0.05);
        dugongUni.uSwimWave.value = time * 1.7;
        dugongUni.uSwimAmp.value = 0.05;
        on = true; mode = 'sail';
        CRE.dugongPos.set(x, y, z);
        if (Math.random() < dt * 3.5) spawnParticle(x + (Math.random() - 0.5) * 1.2, waveY(x, z, time) + 0.08, z + (Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 0.4, 0.25 + Math.random() * 0.3, (Math.random() - 0.5) * 0.4, 0.5, 0.45, 1.2, 1);
      } else if (dugongReady && scs && swimNow) {
        CRE.dugongSwimT += dt;
        const tau = CRE.dugongSwimT;
        const th = -0.16 + tau * 0.19;
        const rr = 9.4 + 1.0 * Math.sin(th * 2.2 + 0.6);
        const lx = rr * Math.sin(th);
        const lz = -4.2 - rr * Math.cos(th);
        const drdth = 1.0 * 2.2 * Math.cos(th * 2.2 + 0.6);
        const vlx = (drdth * Math.sin(th) + rr * Math.cos(th)) * 0.19;
        const vlz = (-drdth * Math.cos(th) + rr * Math.sin(th)) * 0.19;
        const ry = reefGroup.rotation.y;
        let wx = reefGroup.position.x + lx * Math.cos(ry) + lz * Math.sin(ry);
        let wz = reefGroup.position.z - lx * Math.sin(ry) + lz * Math.cos(ry);
        if (!isOpenWater(wx, wz, CRE_MARGIN.dugong)) { const spw = safeOceanPoint(wx, wz, CRE_MARGIN.dugong); wx = spw.x; wz = spw.z; }
        const wvx = vlx * Math.cos(ry) + vlz * Math.sin(ry);
        const wvz = -vlx * Math.sin(ry) + vlz * Math.cos(ry);
        const y = -1.45 + 0.28 * Math.sin(th * 2.0 + 0.8);
        const dy = 0.28 * 2.0 * Math.cos(th * 2.0 + 0.8) * 0.19;
        const sp = Math.hypot(wvx, wvz) || 1;
        dugongGroup.position.set(wx, y, wz);
        dugongGroup.rotation.set(Math.atan2(dy, sp) * 0.6, Math.atan2(-wvx, -wvz), 0.05 * Math.sin(th * 1.5 + 0.3));
        dugongUni.uSwimWave.value = time * 2.0;
        dugongUni.uSwimAmp.value = 0.06;
        on = true; mode = 'swim';
        CRE.dugongPos.set(wx, y, wz);
      }
      if (dugongGroup.visible !== on) dugongGroup.visible = on;
      CRE.dugongOn = on; CRE.dugongMode = mode;
    }

    /* ---------- 5구간 인도양 전용 만타레이(쥐가오리): 수면 조우(우아한 날갯짓) + 수영 중 정면 유영 ---------- */
    function updateMantaRay(dt, time, st, bpos) {
      const ind = resolveRegion() === 'indian';
      const encM = !!(st.enc && st.enc.type === 'mantaray');
      const swimNow = st.phase === 'swim' && st.camMode === 'swim' && !!st.reefAt;
      if (swimNow && !mantaWasSwim) CRE.mantaSwimT = 0;
      mantaWasSwim = swimNow;
      let on = false, mode = 'none';
      if (mantaReady && ind && encM && st.phase === 'sail') {
        const t0 = st.enc.t0 || 0;
        const hrad = st.boat.headingRad;
        const F = _f.set(Math.sin(hrad), 0, -Math.cos(hrad));
        const R = _r.set(Math.cos(hrad), 0, Math.sin(hrad));
        const ang = time * 0.34 + t0 * 0.21;
        const lat = 9.8 + 3.4 * Math.sin(ang);
        const fwd = 11.6 + 4.6 * Math.cos(ang);
        const dlat = 3.4 * 0.34 * Math.cos(ang);
        const dfwd = -4.6 * 0.34 * Math.sin(ang);
        const off = openWaterOffset(bpos.x, bpos.z, R.x * lat + F.x * fwd, R.z * lat + F.z * fwd, CRE_MARGIN.mantaray);
        const x = bpos.x + off[0], z = bpos.z + off[1];
        let vx = R.x * dlat + F.x * dfwd, vz = R.z * dlat + F.z * dfwd;
        if (Math.hypot(vx, vz) < 0.05) { vx = F.x; vz = F.z; }
        const yaw = Math.atan2(-vx, -vz);
        // 만타레이는 수면 바로 위를 유영한다 — 검은 등과 흰 어깨, 펼친 날개가 물 위로 드러나고 날개 끝은 물결을 스치며 오르내린다
        // (v20270102-3) 실제로 그려지는 바다 격자면 높이를 기준으로 삼아 — 등·검은 날개 윗면은 물 위로 드러나고 날개 끝은 물결과 어우러지며 유영한다
        const y = oceanSurfaceY(x, z, time) + 0.30 + Math.sin(time * 0.7 + 0.5) * 0.06;
        mantaGroup.position.set(x, y, z);
        mantaGroup.rotation.set(Math.sin(time * 0.5) * 0.05, yaw, 0.16 * Math.sin(ang * 0.9));
        mantaUni.uFlap.value = time * 2.1;
        mantaUni.uFlapAmp.value = 0.34;
        on = true; mode = 'sail';
        CRE.mantarayPos.set(x, y, z);
        if (Math.random() < dt * 3.0) spawnParticle(x + (Math.random() - 0.5) * 2.6, oceanSurfaceY(x, z, time) + 0.05, z + (Math.random() - 0.5) * 2.6, (Math.random() - 0.5) * 0.4, 0.22 + Math.random() * 0.3, (Math.random() - 0.5) * 0.4, 0.5, 0.42, 1.2, 1);
      } else if (mantaReady && ind && swimNow) {
        CRE.mantaSwimT += dt;
        const tau = CRE.mantaSwimT;
        const th = -0.14 + tau * 0.15;
        const rr = 10.6 + 1.3 * Math.sin(th * 2.1 + 0.6);
        const lx = rr * Math.sin(th);
        const lz = -4.8 - rr * Math.cos(th);
        const drdth = 1.3 * 2.1 * Math.cos(th * 2.1 + 0.6);
        const vlx = (drdth * Math.sin(th) + rr * Math.cos(th)) * 0.15;
        const vlz = (-drdth * Math.cos(th) + rr * Math.sin(th)) * 0.15;
        const ry = reefGroup.rotation.y;
        let wx = reefGroup.position.x + lx * Math.cos(ry) + lz * Math.sin(ry);
        let wz = reefGroup.position.z - lx * Math.sin(ry) + lz * Math.cos(ry);
        if (!isOpenWater(wx, wz, CRE_MARGIN.mantaray)) { const spw = safeOceanPoint(wx, wz, CRE_MARGIN.mantaray); wx = spw.x; wz = spw.z; }
        const wvx = vlx * Math.cos(ry) + vlz * Math.sin(ry);
        const wvz = -vlx * Math.sin(ry) + vlz * Math.cos(ry);
        const y = -2.35 + 0.32 * Math.sin(th * 1.9 + 0.8);
        const dy = 0.32 * 1.9 * Math.cos(th * 1.9 + 0.8) * 0.15;
        const sp = Math.hypot(wvx, wvz) || 1;
        mantaGroup.position.set(wx, y, wz);
        mantaGroup.rotation.set(Math.atan2(dy, sp) * 0.6, Math.atan2(-wvx, -wvz), 0.14 * Math.sin(th * 1.4 + 0.3));
        mantaUni.uFlap.value = time * 1.7;
        mantaUni.uFlapAmp.value = 0.36;
        on = true; mode = 'swim';
        CRE.mantarayPos.set(wx, y, wz);
      }
      if (mantaGroup.visible !== on) mantaGroup.visible = on;
      CRE.mantarayOn = on; CRE.mantarayMode = mode;
    }

    /* ---------- 6구간 남아프리카 전용 범고래(오르카): 수면 조우(높은 등지느러미가 물결을 가르며 배 옆을 유영) + 수영 중 원형 유영 ---------- */
    function updateOrca(dt, time, st, bpos) {
      const za = resolveRegion() === 'southafrica';
      const encO = !!(st.enc && st.enc.type === 'orca');
      const swimNow = st.phase === 'swim' && st.camMode === 'swim' && !!st.reefAt;
      if (swimNow && !orcaWasSwim) CRE.orcaSwimT = 0;
      orcaWasSwim = swimNow;
      let on = false, mode = 'none';
      if (orcaReady && za && encO && st.phase === 'sail') {
        const t0 = st.enc.t0 || 0;
        const hrad = st.boat.headingRad;
        const F = _f.set(Math.sin(hrad), 0, -Math.cos(hrad));
        const R = _r.set(Math.cos(hrad), 0, Math.sin(hrad));
        const ang = time * 0.24 + t0 * 0.17;
        const lat = -(10.2 + 2.2 * Math.sin(ang));
        const fwd = 12.4 + 3.2 * Math.cos(ang);
        const dlat = -2.2 * 0.24 * Math.cos(ang);
        const dfwd = -3.2 * 0.24 * Math.sin(ang);
        const off = openWaterOffset(bpos.x, bpos.z, R.x * lat + F.x * fwd, R.z * lat + F.z * fwd, CRE_MARGIN.orca);
        const x = bpos.x + off[0], z = bpos.z + off[1];
        let vx = R.x * dlat + F.x * dfwd, vz = R.z * dlat + F.z * dfwd;
        if (Math.hypot(vx, vz) < 0.05) { vx = F.x; vz = F.z; }
        const yaw = Math.atan2(-vx, -vz);
        // 범고래는 검은 등·흰 눈 패치·높은 등지느러미를 수면 위로 크게 드러내고 배 옆을 유유히 지나간다
        const y = waveY(x, z, time) + 1.75 + Math.sin(time * 0.6 + 0.5) * 0.09;
        orcaGroup.position.set(x, y, z);
        orcaGroup.rotation.set(Math.sin(time * 0.42) * 0.04, yaw, 0.14 * Math.sin(ang * 1.2 + 0.4));
        orcaUni.uSwimWave.value = time * 1.25;
        orcaUni.uSwimAmp.value = 0.05;
        on = true; mode = 'sail';
        CRE.orcaPos.set(x, y, z);
        if (Math.random() < dt * 3.2) spawnParticle(x + (Math.random() - 0.5) * 3.0, waveY(x, z, time) + 0.08, z + (Math.random() - 0.5) * 3.0, (Math.random() - 0.5) * 0.5, 0.3 + Math.random() * 0.35, (Math.random() - 0.5) * 0.5, 0.6, 0.5, 1.4, 1);
      } else if (orcaReady && za && swimNow) {
        CRE.orcaSwimT += dt;
        const tau = CRE.orcaSwimT;
        const th = -0.16 + tau * 0.16;
        const rr = 11.8 + 1.4 * Math.sin(th * 2.1 + 0.6);
        const lx = rr * Math.sin(th);
        const lz = -4.8 - rr * Math.cos(th);
        const drdth = 1.4 * 2.1 * Math.cos(th * 2.1 + 0.6);
        const vlx = (drdth * Math.sin(th) + rr * Math.cos(th)) * 0.16;
        const vlz = (-drdth * Math.cos(th) + rr * Math.sin(th)) * 0.16;
        const ry = reefGroup.rotation.y;
        let wx = reefGroup.position.x + lx * Math.cos(ry) + lz * Math.sin(ry);
        let wz = reefGroup.position.z - lx * Math.sin(ry) + lz * Math.cos(ry);
        if (!isOpenWater(wx, wz, CRE_MARGIN.orca)) { const spw = safeOceanPoint(wx, wz, CRE_MARGIN.orca); wx = spw.x; wz = spw.z; }
        const wvx = vlx * Math.cos(ry) + vlz * Math.sin(ry);
        const wvz = -vlx * Math.sin(ry) + vlz * Math.cos(ry);
        const y = -2.95 + 0.42 * Math.sin(th * 1.9 + 0.8);
        const dy = 0.42 * 1.9 * Math.cos(th * 1.9 + 0.8) * 0.16;
        const sp = Math.hypot(wvx, wvz) || 1;
        orcaGroup.position.set(wx, y, wz);
        orcaGroup.rotation.set(Math.atan2(dy, sp) * 0.6, Math.atan2(-wvx, -wvz), 0.10 * Math.sin(th * 1.4 + 0.3));
        orcaUni.uSwimWave.value = time * 1.5;
        orcaUni.uSwimAmp.value = 0.055;
        on = true; mode = 'swim';
        CRE.orcaPos.set(wx, y, wz);
      }
      if (orcaGroup.visible !== on) orcaGroup.visible = on;
      CRE.orcaOn = on; CRE.orcaMode = mode;
    }

    /* ---------- 7구간 남대서양 전용 푸른바다거북: 수면 조우(갑각·머리·앞지느러미가 물결 위로 드러났다 잠김) + 수영 중 수중 원형 유영 ---------- */
    function updateSeaTurtle(dt, time, st, bpos) {
      const sat = resolveRegion() === 'southatlantic';
      const encT = !!(st.enc && st.enc.type === 'seaturtle');
      const swimNow = st.phase === 'swim' && st.camMode === 'swim' && !!st.reefAt;
      if (swimNow && !seaTurtleWasSwim) CRE.seaturtleSwimT = 0;
      seaTurtleWasSwim = swimNow;
      let on = false, mode = 'none';
      if (seaTurtleReady && sat && encT && st.phase === 'sail') {
        const t0 = st.enc.t0 || 0;
        const hrad = st.boat.headingRad;
        const F = _f.set(Math.sin(hrad), 0, -Math.cos(hrad));
        const R = _r.set(Math.cos(hrad), 0, Math.sin(hrad));
        const ang = time * 0.20 + t0 * 0.13;
        const lat = -(4.2 + 1.1 * Math.sin(ang));
        const fwd = 3.6 + 1.3 * Math.cos(ang);
        const dlat = -1.1 * 0.20 * Math.cos(ang);
        const dfwd = -1.3 * 0.20 * Math.sin(ang);
        const off = openWaterOffset(bpos.x, bpos.z, R.x * lat + F.x * fwd, R.z * lat + F.z * fwd, CRE_MARGIN.seaturtle);
        const x = bpos.x + off[0], z = bpos.z + off[1];
        let vx = R.x * dlat + F.x * dfwd, vz = R.z * dlat + F.z * dfwd;
        if (Math.hypot(vx, vz) < 0.05) { vx = F.x; vz = F.z; }
        const yaw = Math.atan2(-vx, -vz);
        // 수면을 천천히 가로지르는 푸른바다거북 — 둥근 갑각과 머리, 앞지느러미가 물결 위로 드러난다
        const y = waveY(x, z, time) + 0.30 + Math.sin(time * 0.8 + 0.5) * 0.05;
        seaTurtleGroup.position.set(x, y, z);
        seaTurtleGroup.rotation.set(Math.sin(time * 0.5) * 0.05, yaw, 0.10 * Math.sin(ang * 1.2 + 0.4));
        seaTurtleUni.uFlap.value = time * 2.0;
        seaTurtleUni.uFlapAmp.value = 0.24;
        on = true; mode = 'sail';
        CRE.seaturtlePos.set(x, y, z);
        if (Math.random() < dt * 3.0) spawnParticle(x + (Math.random() - 0.5) * 1.8, waveY(x, z, time) + 0.06, z + (Math.random() - 0.5) * 1.8, (Math.random() - 0.5) * 0.3, 0.2 + Math.random() * 0.25, (Math.random() - 0.5) * 0.3, 0.55, 0.4, 1.2, 1);
      } else if (seaTurtleReady && sat && swimNow) {
        CRE.seaturtleSwimT += dt;
        const tau = CRE.seaturtleSwimT;
        const th = -0.16 + tau * 0.20;
        const rr = 7.6 + 1.1 * Math.sin(th * 2.1 + 0.6);
        const lx = rr * Math.sin(th);
        const lz = -3.6 - rr * Math.cos(th);
        const drdth = 1.1 * 2.1 * Math.cos(th * 2.1 + 0.6);
        const vlx = (drdth * Math.sin(th) + rr * Math.cos(th)) * 0.20;
        const vlz = (-drdth * Math.cos(th) + rr * Math.sin(th)) * 0.20;
        const ry = reefGroup.rotation.y;
        let wx = reefGroup.position.x + lx * Math.cos(ry) + lz * Math.sin(ry);
        let wz = reefGroup.position.z - lx * Math.sin(ry) + lz * Math.cos(ry);
        if (!isOpenWater(wx, wz, CRE_MARGIN.seaturtle)) { const spw = safeOceanPoint(wx, wz, CRE_MARGIN.seaturtle); wx = spw.x; wz = spw.z; }
        const wvx = vlx * Math.cos(ry) + vlz * Math.sin(ry);
        const wvz = -vlx * Math.sin(ry) + vlz * Math.cos(ry);
        const y = -2.15 + 0.26 * Math.sin(th * 1.9 + 0.8);
        const dy = 0.26 * 1.9 * Math.cos(th * 1.9 + 0.8) * 0.20;
        const sp = Math.hypot(wvx, wvz) || 1;
        seaTurtleGroup.position.set(wx, y, wz);
        seaTurtleGroup.rotation.set(Math.atan2(dy, sp) * 0.6, Math.atan2(-wvx, -wvz), 0.10 * Math.sin(th * 1.4 + 0.3));
        seaTurtleUni.uFlap.value = time * 2.2;
        seaTurtleUni.uFlapAmp.value = 0.30;
        on = true; mode = 'swim';
        CRE.seaturtlePos.set(wx, y, wz);
      }
      if (seaTurtleGroup.visible !== on) seaTurtleGroup.visible = on;
      CRE.seaturtleOn = on; CRE.seaturtleMode = mode;
    }

    /* ---------- 8구간 카리브해 전용 귀상어(해머헤드): 수면 조우(망치 머리와 높은 등지느러미가 물결을 가름) + 수영 중 수중 원형 유영 ---------- */
    function updateHammerhead(dt, time, st, bpos) {
      const cb = resolveRegion() === 'caribbean';
      const encH = !!(st.enc && st.enc.type === 'hammerhead');
      const swimNow = st.phase === 'swim' && st.camMode === 'swim' && !!st.reefAt;
      if (swimNow && !hammerheadWasSwim) CRE.hammerheadSwimT = 0;
      hammerheadWasSwim = swimNow;
      let on = false, mode = 'none';
      if (hammerheadReady && cb && encH && st.phase === 'sail') {
        const t0 = st.enc.t0 || 0;
        const hrad = st.boat.headingRad;
        const F = _f.set(Math.sin(hrad), 0, -Math.cos(hrad));
        const R = _r.set(Math.cos(hrad), 0, Math.sin(hrad));
        const ang = time * 0.26 + t0 * 0.17;
        const lat = -(6.2 + 1.6 * Math.sin(ang));
        const fwd = 6.4 + 2.2 * Math.cos(ang);
        const dlat = -1.6 * 0.26 * Math.cos(ang);
        const dfwd = -2.2 * 0.26 * Math.sin(ang);
        const off = openWaterOffset(bpos.x, bpos.z, R.x * lat + F.x * fwd, R.z * lat + F.z * fwd, CRE_MARGIN.hammerhead);
        const x = bpos.x + off[0], z = bpos.z + off[1];
        let vx = R.x * dlat + F.x * dfwd, vz = R.z * dlat + F.z * dfwd;
        if (Math.hypot(vx, vz) < 0.05) { vx = F.x; vz = F.z; }
        const yaw = Math.atan2(-vx, -vz);
        // 수면을 가로지르는 귀상어 — 망치 모양 머리와 높은 등지느러미·검은 등을 물결 위로 드러내고 배 옆을 유영한다
        const y = waveY(x, z, time) + 0.20 + Math.sin(time * 0.7 + 0.5) * 0.06;
        hammerheadGroup.position.set(x, y, z);
        hammerheadGroup.rotation.set(Math.sin(time * 0.5) * 0.05, yaw, 0.14 * Math.sin(ang * 1.2 + 0.4));
        hammerheadUni.uSwimWave.value = time * 1.7;
        hammerheadUni.uSwimAmp.value = 0.065;
        on = true; mode = 'sail';
        CRE.hammerheadPos.set(x, y, z);
        if (Math.random() < dt * 3.0) spawnParticle(x + (Math.random() - 0.5) * 2.2, waveY(x, z, time) + 0.06, z + (Math.random() - 0.5) * 2.2, (Math.random() - 0.5) * 0.35, 0.22 + Math.random() * 0.28, (Math.random() - 0.5) * 0.35, 0.55, 0.42, 1.3, 1);
      } else if (hammerheadReady && cb && swimNow) {
        CRE.hammerheadSwimT += dt;
        const tau = CRE.hammerheadSwimT;
        const th = -0.15 + tau * 0.17;
        const rr = 9.4 + 1.2 * Math.sin(th * 2.1 + 0.6);
        const lx = rr * Math.sin(th);
        const lz = -4.2 - rr * Math.cos(th);
        const drdth = 1.2 * 2.1 * Math.cos(th * 2.1 + 0.6);
        const vlx = (drdth * Math.sin(th) + rr * Math.cos(th)) * 0.17;
        const vlz = (-drdth * Math.cos(th) + rr * Math.sin(th)) * 0.17;
        const ry = reefGroup.rotation.y;
        let wx = reefGroup.position.x + lx * Math.cos(ry) + lz * Math.sin(ry);
        let wz = reefGroup.position.z - lx * Math.sin(ry) + lz * Math.cos(ry);
        if (!isOpenWater(wx, wz, CRE_MARGIN.hammerhead)) { const spw = safeOceanPoint(wx, wz, CRE_MARGIN.hammerhead); wx = spw.x; wz = spw.z; }
        const wvx = vlx * Math.cos(ry) + vlz * Math.sin(ry);
        const wvz = -vlx * Math.sin(ry) + vlz * Math.cos(ry);
        const y = -2.45 + 0.30 * Math.sin(th * 1.9 + 0.8);
        const dy = 0.30 * 1.9 * Math.cos(th * 1.9 + 0.8) * 0.17;
        const sp = Math.hypot(wvx, wvz) || 1;
        hammerheadGroup.position.set(wx, y, wz);
        hammerheadGroup.rotation.set(Math.atan2(dy, sp) * 0.6, Math.atan2(-wvx, -wvz), 0.10 * Math.sin(th * 1.4 + 0.3));
        hammerheadUni.uSwimWave.value = time * 1.9;
        hammerheadUni.uSwimAmp.value = 0.07;
        on = true; mode = 'swim';
        CRE.hammerheadPos.set(wx, y, wz);
      }
      if (hammerheadGroup.visible !== on) hammerheadGroup.visible = on;
      CRE.hammerheadOn = on; CRE.hammerheadMode = mode;
    }


    /* ---------- 9구간 동태평양 전용 황새치(소드피시): 수면 조우(긴 창 주둥이·높은 등지느러미가 물결을 가름) + 수영 중 수중 원형 유영 ---------- */
    function updateSwordfish(dt, time, st, bpos) {
      const ep = resolveRegion() === 'eastpacific';
      const encS = !!(st.enc && st.enc.type === 'swordfish');
      const swimNow = st.phase === 'swim' && st.camMode === 'swim' && !!st.reefAt;
      if (swimNow && !swordfishWasSwim) CRE.swordfishSwimT = 0;
      swordfishWasSwim = swimNow;
      let on = false, mode = 'none';
      if (swordfishReady && ep && encS && st.phase === 'sail') {
        const t0 = st.enc.t0 || 0;
        const hrad = st.boat.headingRad;
        const F = _f.set(Math.sin(hrad), 0, -Math.cos(hrad));
        const R = _r.set(Math.cos(hrad), 0, Math.sin(hrad));
        const ang = time * 0.24 + t0 * 0.19;
        const lat = -(6.4 + 1.5 * Math.sin(ang));
        const fwd = 6.8 + 2.4 * Math.cos(ang);
        const dlat = -1.5 * 0.24 * Math.cos(ang);
        const dfwd = -2.4 * 0.24 * Math.sin(ang);
        const off = openWaterOffset(bpos.x, bpos.z, R.x * lat + F.x * fwd, R.z * lat + F.z * fwd, CRE_MARGIN.swordfish);
        const x = bpos.x + off[0], z = bpos.z + off[1];
        let vx = R.x * dlat + F.x * dfwd, vz = R.z * dlat + F.z * dfwd;
        if (Math.hypot(vx, vz) < 0.05) { vx = F.x; vz = F.z; }
        const yaw = Math.atan2(-vx, -vz);
        // 수면을 가로지르는 황새치 — 긴 창 주둥이와 높은 등지느러미·은청색 등을 물결 위로 드러내고 배 옆을 유영한다
        const y = waveY(x, z, time) + 0.14 + Math.sin(time * 0.8 + 0.4) * 0.05;
        swordfishGroup.position.set(x, y, z);
        swordfishGroup.rotation.set(Math.sin(time * 0.55) * 0.04, yaw, 0.12 * Math.sin(ang * 1.15 + 0.3));
        swordfishUni.uSwimWave.value = time * 1.9;
        swordfishUni.uSwimAmp.value = 0.06;
        on = true; mode = 'sail';
        CRE.swordfishPos.set(x, y, z);
        if (Math.random() < dt * 3.2) spawnParticle(x + (Math.random() - 0.5) * 2.2, waveY(x, z, time) + 0.06, z + (Math.random() - 0.5) * 2.2, (Math.random() - 0.5) * 0.35, 0.22 + Math.random() * 0.28, (Math.random() - 0.5) * 0.35, 0.55, 0.42, 1.3, 1);
      } else if (swordfishReady && ep && swimNow) {
        CRE.swordfishSwimT += dt;
        const tau = CRE.swordfishSwimT;
        const th = -0.15 + tau * 0.19;
        const rr = 9.0 + 1.2 * Math.sin(th * 2.1 + 0.6);
        const lx = rr * Math.sin(th);
        const lz = -4.2 - rr * Math.cos(th);
        const drdth = 1.2 * 2.1 * Math.cos(th * 2.1 + 0.6);
        const vlx = (drdth * Math.sin(th) + rr * Math.cos(th)) * 0.19;
        const vlz = (-drdth * Math.cos(th) + rr * Math.sin(th)) * 0.19;
        const ry = reefGroup.rotation.y;
        let wx = reefGroup.position.x + lx * Math.cos(ry) + lz * Math.sin(ry);
        let wz = reefGroup.position.z - lx * Math.sin(ry) + lz * Math.cos(ry);
        if (!isOpenWater(wx, wz, CRE_MARGIN.swordfish)) { const spw = safeOceanPoint(wx, wz, CRE_MARGIN.swordfish); wx = spw.x; wz = spw.z; }
        const wvx = vlx * Math.cos(ry) + vlz * Math.sin(ry);
        const wvz = -vlx * Math.sin(ry) + vlz * Math.cos(ry);
        const y = -2.35 + 0.28 * Math.sin(th * 1.9 + 0.8);
        const dy = 0.28 * 1.9 * Math.cos(th * 1.9 + 0.8) * 0.19;
        const sp = Math.hypot(wvx, wvz) || 1;
        swordfishGroup.position.set(wx, y, wz);
        swordfishGroup.rotation.set(Math.atan2(dy, sp) * 0.6, Math.atan2(-wvx, -wvz), 0.10 * Math.sin(th * 1.4 + 0.3));
        swordfishUni.uSwimWave.value = time * 2.0;
        swordfishUni.uSwimAmp.value = 0.065;
        on = true; mode = 'swim';
        CRE.swordfishPos.set(wx, y, wz);
      }
      if (swordfishGroup.visible !== on) swordfishGroup.visible = on;
      CRE.swordfishOn = on; CRE.swordfishMode = mode;
    }

    /* ---------- 10구간 남태평양 전용 세일피시(청새치): 수면 조우(돛처럼 높은 등지느러미·긴 주둥이가 물결을 가름) + 수영 중 수중 원형 유영 ---------- */
    function updateSailfish(dt, time, st, bpos) {
      const sp = resolveRegion() === 'southpacific';
      const encS = !!(st.enc && st.enc.type === 'sailfish');
      const swimNow = st.phase === 'swim' && st.camMode === 'swim' && !!st.reefAt;
      if (swimNow && !sailfishWasSwim) CRE.sailfishSwimT = 0;
      sailfishWasSwim = swimNow;
      let on = false, mode = 'none';
      if (sailfishReady && sp && encS && st.phase === 'sail') {
        const t0 = st.enc.t0 || 0;
        const hrad = st.boat.headingRad;
        const F = _f.set(Math.sin(hrad), 0, -Math.cos(hrad));
        const R = _r.set(Math.cos(hrad), 0, Math.sin(hrad));
        const ang = time * 0.22 + t0 * 0.19;
        const lat = -(4.9 + 1.25 * Math.sin(ang));
        const fwd = 5.9 + 1.9 * Math.cos(ang);
        const dlat = -1.25 * 0.22 * Math.cos(ang);
        const dfwd = -1.9 * 0.22 * Math.sin(ang);
        const off = openWaterOffset(bpos.x, bpos.z, R.x * lat + F.x * fwd, R.z * lat + F.z * fwd, CRE_MARGIN.sailfish);
        const x = bpos.x + off[0], z = bpos.z + off[1];
        let vx = R.x * dlat + F.x * dfwd, vz = R.z * dlat + F.z * dfwd;
        if (Math.hypot(vx, vz) < 0.05) { vx = F.x; vz = F.z; }
        const yaw = Math.atan2(-vx, -vz);
        // 수면을 가로지르는 세일피시 — 높은 돛 모양 등지느러미와 긴 주둥이·은청색 등을 물결 위로 드러내고 배 옆을 유영한다
        const y = waveY(x, z, time) + 0.52 + Math.sin(time * 0.8 + 0.4) * 0.05;
        sailfishGroup.position.set(x, y, z);
        sailfishGroup.rotation.set(Math.sin(time * 0.55) * 0.04, yaw, 0.13 * Math.sin(ang * 1.15 + 0.3));
        sailfishUni.uSwimWave.value = time * 1.9;
        sailfishUni.uSwimAmp.value = 0.06;
        on = true; mode = 'sail';
        CRE.sailfishPos.set(x, y, z);
        if (Math.random() < dt * 3.2) spawnParticle(x + (Math.random() - 0.5) * 2.2, waveY(x, z, time) + 0.06, z + (Math.random() - 0.5) * 2.2, (Math.random() - 0.5) * 0.35, 0.22 + Math.random() * 0.28, (Math.random() - 0.5) * 0.35, 0.55, 0.42, 1.3, 1);
      } else if (sailfishReady && sp && swimNow) {
        CRE.sailfishSwimT += dt;
        const tau = CRE.sailfishSwimT;
        const th = -0.15 + tau * 0.19;
        const rr = 9.2 + 1.2 * Math.sin(th * 2.1 + 0.6);
        const lx = rr * Math.sin(th);
        const lz = -4.2 - rr * Math.cos(th);
        const drdth = 1.2 * 2.1 * Math.cos(th * 2.1 + 0.6);
        const vlx = (drdth * Math.sin(th) + rr * Math.cos(th)) * 0.19;
        const vlz = (-drdth * Math.cos(th) + rr * Math.sin(th)) * 0.19;
        const ry = reefGroup.rotation.y;
        let wx = reefGroup.position.x + lx * Math.cos(ry) + lz * Math.sin(ry);
        let wz = reefGroup.position.z - lx * Math.sin(ry) + lz * Math.cos(ry);
        if (!isOpenWater(wx, wz, CRE_MARGIN.sailfish)) { const spw = safeOceanPoint(wx, wz, CRE_MARGIN.sailfish); wx = spw.x; wz = spw.z; }
        const wvx = vlx * Math.cos(ry) + vlz * Math.sin(ry);
        const wvz = -vlx * Math.sin(ry) + vlz * Math.cos(ry);
        const y = -2.35 + 0.28 * Math.sin(th * 1.9 + 0.8);
        const dy = 0.28 * 1.9 * Math.cos(th * 1.9 + 0.8) * 0.19;
        const spd = Math.hypot(wvx, wvz) || 1;
        sailfishGroup.position.set(wx, y, wz);
        sailfishGroup.rotation.set(Math.atan2(dy, spd) * 0.6, Math.atan2(-wvx, -wvz), 0.10 * Math.sin(th * 1.4 + 0.3));
        sailfishUni.uSwimWave.value = time * 2.0;
        sailfishUni.uSwimAmp.value = 0.065;
        on = true; mode = 'swim';
        CRE.sailfishPos.set(wx, y, wz);
      }
      if (sailfishGroup.visible !== on) sailfishGroup.visible = on;
      CRE.sailfishOn = on; CRE.sailfishMode = mode;
    }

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
          if (i >= DOLPHIN_POD) { if (d.g.visible) d.g.visible = false; return; }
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
          if (jumpP >= 0) {
            // Forward parabolic leap: surge ahead through the arc, nose-up on exit, level at peak, nose-down on entry
            const surge = (jumpP - 0.5) * 9.5;
            const fwdJ = fwdOff + surge;
            const dj = openWaterOffset(bpos.x, bpos.z, R.x * lat + F.x * fwdJ, R.z * lat + F.z * fwdJ, CRE_MARGIN.dolphin);
            const x = bpos.x + dj[0];
            const z = bpos.z + dj[1];
            const y0 = waveY(x, z, time);
            const arc = Math.sin(jumpP * Math.PI);
            // sculpted GLB: the body centre sits on the waterline so the leap starts/ends at the surface
            const y = y0 + (d.glb ? 0.02 : -0.75) + arc * (d.glb ? 3.15 : 3.1);
            d.g.visible = true;
            d.g.position.set(x, y, z);
            d.g.rotation.order = 'YXZ';
            // Nose is local -Z: +rotation.x lifts nose up (cos > 0 during ascent), -rotation.x dives nose down (cos < 0 on descent)
            const pitch = Math.cos(jumpP * Math.PI) * (d.glb ? 0.78 : 0.92);
            const yaw = -hrad + (accompany ? -d.side * 0.08 : -d.side * 0.22);
            const bank = -d.side * 0.18 * arc;
            d.g.rotation.set(pitch, yaw, bank);
            if (d.uni) d.uni.uSwimWave.value = time * 8.4 + i * 1.9;      // fast tail beats through the leap
            // Burst splash droplets on exit and dive-in
            if ((jumpP > 0.05 && jumpP < 0.16) || (jumpP > 0.85 && jumpP < 0.96)) {
              if (Math.random() < dt * 26) {
                spawnParticle(x + (Math.random() - 0.5) * 0.7, y0 + 0.15, z + (Math.random() - 0.5) * 0.7,
                  (Math.random() - 0.5) * 2.2, 2.2 + Math.random() * 2.4, (Math.random() - 0.5) * 2.2,
                  0.65 + Math.random() * 0.35, 0.45, 1.35, 1);
              }
            }
          } else {
            const dj = openWaterOffset(bpos.x, bpos.z, R.x * lat + F.x * fwdOff, R.z * lat + F.z * fwdOff, CRE_MARGIN.dolphin);
            const x = bpos.x + dj[0];
            const z = bpos.z + dj[1];
            d.g.visible = true;
            // sculpted GLB rides the swell with its back, dorsal fin and beak breaking the surface; old block-out stays submerged
            const y = d.glb ? (waveY(x, z, time) + 0.075 + Math.sin(time * 1.7 + d.phase) * 0.07) : -1.4;
            d.g.position.set(x, y, z);
            d.g.rotation.order = 'YXZ';
            d.g.rotation.set(Math.sin(time * 1.1 + d.phase) * 0.035, -hrad, Math.sin(time * 0.9 + i) * 0.04);
            if (d.uni) d.uni.uSwimWave.value = time * 5.2 + i * 1.9;      // relaxed cruise undulation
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
          const sj = openWaterOffset(bpos.x, bpos.z, R.x * lat + F.x * fwdOff, R.z * lat + F.z * fwdOff, CRE_MARGIN.seal);
          const x = bpos.x + sj[0];
          const z = bpos.z + sj[1];
          const y = waveY(x, z, time);
          s.g.visible = true;
          // sculpted seal pup floats chest-deep: back, head and whiskers break the surface (old block-out bobbed at +0.05)
          s.g.position.set(x, y + (s.glb ? -0.04 : 0.05) + Math.sin(time * 1.6 + s.ph) * 0.14, z);
          s.g.rotation.y = Math.atan2(-(bpos.x - x), -(bpos.z - z)) + Math.sin(time * 0.8 + s.ph) * 0.4;
          s.g.rotation.z = Math.sin(time * 1.25 + s.ph) * 0.05;
          if (s.uni) s.uni.uSwimWave.value = time * 3.4 + i * 1.3;
        });
      }
      // whale
      const breachOn = BREACH.active;
      const showW = enc && enc.type === 'whale';
      if (!breachOn) { whaleGroup.visible = !!showW; whaleShadow.visible = !!showW; }
      if (showW && !breachOn) {
        const hrad = st.boat.headingRad;
        const F = _f.set(Math.sin(hrad), 0, -Math.cos(hrad));
        const R = _r.set(Math.cos(hrad), 0, Math.sin(hrad));
        const lat = 26 + Math.sin(time * 0.12) * 3;
        const fwdOff = 34;
        const wox = R.x * lat + F.x * fwdOff, woz = R.z * lat + F.z * fwdOff;
        let wja = 0;
        let wof = [wox, woz];
        if (!isOpenWater(bpos.x + wox, bpos.z + woz, CRE_MARGIN.whale)) {
          wof = openWaterOffset(bpos.x, bpos.z, wox, woz, CRE_MARGIN.whale);
          wja = Math.atan2(wof[1], wof[0]) - Math.atan2(woz, wox);
        }
        const x = bpos.x + wof[0];
        const z = bpos.z + wof[1];
        const surfT = (time - (enc.t0 || time)) % 26;
        let surf = 0;
        if (surfT < 9) surf = Math.sin(Math.min(1, surfT / 3.5) * Math.PI / 2) * Math.sin(Math.min(1, (9 - surfT) / 2.5) * Math.PI / 2);
        else surf = 0;
        CRE.whaleSurf = surf;
        const y = (whaleGlbReady ? -3.25 + surf * 2.85 : -3.55 + surf * 5.4) + Math.sin(time * 0.5) * 0.16;
        whaleGroup.position.set(x, y, z);
        whaleGroup.rotation.y = -hrad + Math.PI * 0.5 + 0.35 + wja + Math.sin(time * 0.1) * 0.1;
        whaleGroup.rotation.x = Math.sin(time * 0.62) * 0.055;
        whaleGroup.rotation.z = Math.sin(time * 0.48 + 0.6) * 0.06;
        whaleTail.rotation.x = Math.sin(time * 0.85) * 0.32 + 0.05;
        whaleTail.rotation.y = Math.sin(time * 0.85 + 1.2) * 0.07;
        // sculpted GLB gentle tail-flex while surfacing / cruising
        whaleGlbBio.uTailWave.value = time * 0.95 + 0.6;
        whaleGlbBio.uTailAmp.value = 0.085 + 0.028 * Math.sin(time * 0.42);
        whaleShadow.position.set(x, 0.06, z);
        whaleShadow.material.opacity = 0.30 * (1 - surf * 0.4) * (1 - cur.night * 0.75);
        CRE.whalePos.set(x, y, z);
        // spout when surfacing — extra tall & luminous misty plume at night
        const isNightW = cur.night > 0.35;
        const spoutThresh = isNightW ? 0.38 : 0.62;
        if (surf > spoutThresh) {
          CRE.whaleSpoutAcc += dt;
          if (CRE.whaleSpoutAcc > (isNightW ? 0.04 : 0.05)) {
            CRE.whaleSpoutAcc = 0;
            const nP = isNightW ? 5 : 3;
            const bhY = y + (whaleSpoutY || 1.75);
            for (let k = 0; k < nP; k++) {
              spawnParticle(
                x + (Math.random() - 0.5) * 0.55,
                bhY,
                z + (Math.random() - 0.5) * 0.55,
                (Math.random() - 0.5) * (isNightW ? 2.1 : 1.6),
                (isNightW ? 7.2 : 5.8) + Math.random() * 3.0,
                (Math.random() - 0.5) * (isNightW ? 2.1 : 1.6),
                (isNightW ? 1.9 : 1.5) + Math.random() * 0.7,
                isNightW ? 1.5 : 1.2,
                isNightW ? 4.5 : 3.4,
                2
              );
            }
          }
        }
      }
      // whale shark (Okinawa only — surface encounter / underwater swim glide)
      updateWhaleShark(dt, time, st, bpos);
      // sperm whale (Taiwan only) & dugong (South China Sea only)
      updateSpermWhale(dt, time, st, bpos);
      updateDugong(dt, time, st, bpos);
      updateMantaRay(dt, time, st, bpos);
      updateOrca(dt, time, st, bpos);
      updateSeaTurtle(dt, time, st, bpos);
      updateHammerhead(dt, time, st, bpos);
      updateSwordfish(dt, time, st, bpos);
      updateSailfish(dt, time, st, bpos);
      // shark
      const showSh = st.fish && st.fish.shark;
      sharkGroup.visible = !!showSh;
      if (showSh) {
        const target = st.fish.sharkPos || _v3.set(bpos.x + 4.5, 0, bpos.z);
        const a = time * 0.55 + (st.fish.sharkT || 0);
        const rad = 4.2 + (st.fish.sharkLeave || 0) * 9;
        const shx = target.x + Math.cos(a) * rad;
        const shz = target.z + Math.sin(a) * rad;
        const shs = isOpenWater(shx, shz, CRE_MARGIN.shark) ? { x: shx, z: shz } : safeOceanPoint(shx, shz, CRE_MARGIN.shark);
        // sculpted great white: dorsal fin + upper back break the surface, body runs just under it
        const shy = waveY(shs.x, shs.z, time) + (sharkGlbReady ? -0.54 : 0.18);
        sharkGroup.position.set(shs.x, shy, shs.z);
        sharkGroup.rotation.y = -a + Math.PI; // tangent
        sharkGroup.rotation.z = (sharkGlbReady ? 0.02 : 0.05) + Math.sin(time * 1.3) * 0.04;
        if (sharkUni) sharkUni.uSwimWave.value = time * 4.4;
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
        const cj = openWaterOffset(bpos.x, bpos.z, F.x * dist + R.x * lat, F.z * dist + R.z * lat, CRE_MARGIN.coast);
        const x = bpos.x + cj[0];
        const z = bpos.z + cj[1];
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
        const tl = reefLocalSafe(Math.cos(a) * 9.5, Math.sin(a) * 7.5, CRE_MARGIN.turtle);
        const tx = tl[0], tz = tl[1];
        turtle.visible = true;
        turtle.position.set(tx, -2.1 + Math.sin(time * 0.7) * 0.25, tz);
        turtle.rotation.y = Math.atan2(Math.sin(a) * 9.5, -Math.cos(a) * 7.5);
        turtle.rotation.z = Math.sin(time * 0.8) * 0.06;
        turtle.rotation.x = Math.sin(time * 0.55 + 0.7) * 0.05;
        if (turtle.userData.headGrp) turtle.userData.headGrp.rotation.y = Math.sin(time * 0.45) * 0.14;
        turtleParts.forEach((p) => {
          const u = p.userData;
          if (u.kind === 'front') {
            const f = Math.sin(time * 1.55 + u.ph);
            p.rotation.z = (0.1 + f * 0.5) * u.sgn;
            p.rotation.y = u.sgn * (Math.sin(time * 1.55 + u.ph + 1.1) * 0.34 - 0.06);
            p.rotation.x = Math.sin(time * 1.55 + u.ph - 0.6) * 0.2;
          } else {
            p.rotation.x = u.sgn * Math.sin(time * 1.25 + u.ph) * 0.26;
            p.rotation.y = Math.cos(time * 1.25 + u.ph) * 0.2;
          }
        });
        CRE.turtlePos.set(reefGroup.position.x + tx * Math.cos(reefGroup.rotation.y) + tz * Math.sin(reefGroup.rotation.y), -2.0, reefGroup.position.z - tx * Math.sin(reefGroup.rotation.y) + tz * Math.cos(reefGroup.rotation.y));
      } else turtle.visible = false;
      const nightGlow = st.night > 0.5;
      const nf = st.night;
      planktonMat.opacity = 0.10 + 0.85 * smooth(0.3, 0.9, nf);
      jellyMats.forEach((jm) => {
        jm.domeMat.opacity = 0.13 + 0.34 * nf;
        jm.innerMat.opacity = 0.09 + 0.28 * nf;
        jm.rimMat2.opacity = 0.1 + 0.26 * nf;
        jm.glowMat.opacity = 0.04 + 0.6 * nf;
        jm.tMat.opacity = 0.1 + 0.28 * nf;
      });
      jellyGroups.forEach((jg) => {
        jg.visible = true;
        const u = jg.userData;
        const jl = reefLocalSafe(u.x + Math.sin(time * 0.22 + u.ph) * 1.6, u.z + Math.cos(time * 0.18 + u.ph) * 1.2, CRE_MARGIN.jelly);
        jg.position.set(jl[0], u.y + Math.sin(time * 0.6 + u.ph) * 0.5, jl[1]);
        jg.rotation.z = Math.sin(time * 0.5 + u.ph) * 0.15;
        if (jg.children[0]) jg.children[0].scale.y = 1 + Math.sin(time * 1.4 + u.ph) * 0.08;
        if (u.tentacles) u.tentacles.forEach((t) => { t.m.rotation.x = Math.sin(time * 0.9 + u.ph + t.ph) * 0.16; t.m.rotation.z = Math.cos(time * 0.75 + u.ph + t.ph) * 0.14; });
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

    /* ================================================================ 1ST-PERSON ISLAND SHORE SETS (phase 'island')
       Dedicated walkable 3D island dioramas (제주항 · 성산포 · 추자도) placed far outside the sailing world.
       Each set has ~25 m walkable radius, 4 interactive glowing spots (water / food / heal / photo), a moored
       yacht silhouette, and Ghibli-pastel CC0 props loaded on top of procedural terrain. */
    const shoreRoot = new T.Group();
    shoreRoot.visible = false;
    scene.add(shoreRoot);
    const shoreDefs = {};
    let shoreActiveId = null;

    /* ---------- island walk colliders (v20270101-3) — solid props block the 1st-person walker ---------- */
    const SHORE_PLAYER_R = 0.72;
    function shColliderRadius(p) {
      switch (p.t) {
        case 'well': return 1.25; case 'cottage': return 2.45; case 'lighthouse': return 2.75;
        case 'campfire': return 1.15; case 'bench': return 0.95; case 'palm': return 0.5;
        case 'pine': return 0.75; case 'redtower': return 4.0; case 'hoianhouse': return 2.45;
        case 'tortoise': return 0.85; case 'turtle': return 0.28;
        case 'iguana': return 0.55; case 'flamingo': return 0.38; case 'pelican': return 0.42; case 'sloth': return 0.55; case 'crab': return 0.26; case 'lemur': return 0.42; case 'sealion': return 0.72; case 'marineiguana': return 0.62; case 'seagull': return 0.26; case 'anole': return 0.24; default: return 0;
      }
    }
    function buildShoreColliders(def) {
      const cols = [];
      for (const p of def.props) {
        if (p.t === 'pier' || p.t === 'shiba') continue;   // walkable pier deck / tiny dog: no wall
        if (p.t === 'wall') {
          for (let i = 0; i < p.pts.length - 1; i++) cols.push({ type: 'seg', ax: p.pts[i][0], az: p.pts[i][1], bx: p.pts[i + 1][0], bz: p.pts[i + 1][1], r: 0.42, kind: 'wall' });
          continue;
        }
        const r = shColliderRadius(p);
        if (r > 0 && p.x != null) cols.push({ type: 'circle', x: p.x, z: p.z, r, kind: p.t });
      }
      for (const rc of (def.rockCols || [])) cols.push({ type: 'circle', x: rc.x, z: rc.z, r: rc.r, kind: 'rock' });
      for (const rc of (def.extraCols || [])) cols.push({ type: 'circle', x: rc.x, z: rc.z, r: rc.r, kind: rc.kind || 'prop' });
      def.colliders = cols;
    }
    function resolveShoreMove(def, x0, z0, x1, z1, pr) {
      pr = pr == null ? SHORE_PLAYER_R : pr;
      const cols = def.colliders || [];
      let x = x1, z = z1;
      for (let iter = 0; iter < 4; iter++) {
        let hit = false;
        for (const c of cols) {
          if (c.type === 'circle') {
            const dx = x - c.x, dz = z - c.z, min = c.r + pr, d2 = dx * dx + dz * dz;
            if (d2 < min * min) {
              let nx, nz; const d = Math.sqrt(d2);
              if (d > 1e-4) { nx = dx / d; nz = dz / d; }
              else { const px = x0 - c.x, pz = z0 - c.z, pl = Math.hypot(px, pz) || 1; nx = px / pl; nz = pz / pl; }
              x = c.x + nx * min; z = c.z + nz * min; hit = true;
            }
          } else {
            const ex = c.bx - c.ax, ez = c.bz - c.az, l2 = ex * ex + ez * ez || 1;
            const t = clamp(((x - c.ax) * ex + (z - c.az) * ez) / l2, 0, 1);
            const qx = c.ax + ex * t, qz = c.az + ez * t;
            const dx = x - qx, dz = z - qz, min = c.r + pr, d2 = dx * dx + dz * dz;
            if (d2 < min * min) {
              let nx, nz; const d = Math.sqrt(d2);
              if (d > 1e-4) { nx = dx / d; nz = dz / d; }
              else {
                const l = Math.sqrt(l2), nx0 = -ez / l, nz0 = ex / l;
                const s = ((x0 - qx) * nx0 + (z0 - qz) * nz0) >= 0 ? 1 : -1;
                nx = nx0 * s; nz = nz0 * s;
              }
              x = qx + nx * min; z = qz + nz * min; hit = true;
            }
          }
        }
        if (!hit) break;
      }
      const maxR = def.radius;
      let rr = Math.hypot(x, z);
      if (rr > maxR) { x = x / rr * maxR; z = z / rr * maxR; }
      for (const c of cols) {
        if (c.type !== 'circle') continue;
        const dx = x - c.x, dz = z - c.z, min = c.r + pr, d = Math.hypot(dx, dz);
        if (d < min && d > 1e-4) { x = c.x + dx / d * min; z = c.z + dz / d * min; }
      }
      rr = Math.hypot(x, z); if (rr > maxR) { x = x / rr * maxR; z = z / rr * maxR; }
      return { x, z };
    }


    function shDistSeg(px, pz, ax, az, bx, bz) {
      const dx = bx - ax, dz = bz - az;
      const l2 = dx * dx + dz * dz || 1;
      const t = clamp(((px - ax) * dx + (pz - az) * dz) / l2, 0, 1);
      return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
    }

    function makeShoreHeight(seed, bumps) {
      return (x, z) => {
        const r = Math.hypot(x, z);
        const t = clamp((32 - r) / 30, 0, 1);
        const s = t * t * (3 - 2 * t);
        let h = 2.4 * Math.pow(s, 0.55) - 0.10;
        const ang = Math.atan2(z, x);
        h += Math.sin(ang * 3 + seed) * 0.16 * smooth(5, 26, r);
        h += Math.sin(x * 0.19 + seed) * Math.cos(z * 0.16 + seed * 1.7) * 0.12 * smooth(4, 22, r);
        for (const b of (bumps || [])) {
          const dx = x - b[0], dz = z - b[1];
          h += b[2] * Math.exp(-(dx * dx + dz * dz) / (b[3] * b[3]));
        }
        const pierK = (1 - smooth(1.8, 5.5, Math.abs(x))) * smooth(16, 22, z);
        h = h * (1 - pierK) + 0.78 * pierK;
        if (r > 30.5) h = -0.10 - (r - 30.5) * 0.22;
        return h;
      };
    }

    function shBadgeTexture(icon, text, done) {
      const c = document.createElement('canvas'); c.width = 384; c.height = 120;
      const g = c.getContext('2d');
      g.clearRect(0, 0, 384, 120);
      roundRect(g, 10, 10, 364, 100, 50);
      g.fillStyle = done ? 'rgba(226,255,240,0.95)' : 'rgba(255,248,231,0.95)';
      g.fill();
      g.lineWidth = 6; g.strokeStyle = done ? '#2c9d76' : '#a86b34'; g.stroke();
      g.font = '800 42px "Noto Sans CJK KR", "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
      g.fillStyle = done ? '#125e46' : '#4b3018';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText((done ? '✓ ' : '') + icon + ' ' + text, 192, 62, 348);
      const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; t.needsUpdate = true;
      return t;
    }

    /* ---------- terrain + foam ---------- */
    /* ---------- terrain watercolor canvas textures (grass · sand path · pebbles · beach) ---------- */
    function shPathDist(paths, x, z) {
      let pd = 99;
      for (const p of (paths || [])) pd = Math.min(pd, shDistSeg(x, z, p[0], p[1], p[2], p[3]));
      return pd;
    }
    function makeShoreTextureSet(def, seed, paths, spots) {
      const N = 1024, SPAN = 76, MPX = N / SPAN;
      const px = (v) => (v + SPAN / 2) * MPX;
      let _s = Math.floor(seed * 7919) + 17;
      const rnd = () => { _s = (_s * 16807) % 2147483647; return _s / 2147483647; };
      const mk = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c; };
      const cMap = mk(), cBump = mk(), cRough = mk();
      const g = cMap.getContext('2d'), gb = cBump.getContext('2d'), gr = cRough.getContext('2d');
      const cx = N / 2, cy = N / 2;
      const blob = (ctx, x, z, r, col, a) => {
        const X = px(x), Y = px(z), R = Math.max(0.5, r * MPX);
        const rg = ctx.createRadialGradient(X, Y, 0, X, Y, R);
        rg.addColorStop(0, col); rg.addColorStop(0.55, col); rg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = a; ctx.fillStyle = rg;
        ctx.beginPath(); ctx.arc(X, Y, R, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      };
      const ringFill = (ctx, rIn, rOut, col) => {
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx, cy, rOut * MPX, 0, Math.PI * 2); ctx.arc(cx, cy, rIn * MPX, 0, Math.PI * 2, true); ctx.fill();
      };

      // base washes
      const OKI = !!def.oki;   // subtropical coral-sand / emerald theme for Okinawa shore islands
      const TW = !!def.tw;     // Taiwan shore: golden-sand / deep-teal strait theme
      const SCS = !!def.scs;   // South China Sea shore: warm cream sand / turquoise lagoon theme
      const IND = !!def.ind;   // Indian Ocean shore: white coral sand / aqua lagoon theme
      const ZA = !!def.za;     // South Africa shore: golden sand / cool slate-teal surf theme
      const SAT = !!def.sat;   // South Atlantic shore (stage 7): per-island tone — sthelena volcanic / fernando coral-turquoise / recife golden
      const SAT_ST = def.satTone === 'sthelena', SAT_FN = def.satTone === 'fernando', SAT_RC = def.satTone === 'recife';
      const CB = !!def.cb;     // Caribbean shore (stage 8): per-island tone — grenada lush green / stlucia emerald / panama white-sand coral
      const EP = !!def.epac;     // East Pacific shore (stage 9): per-island tone — balboa lush canal hills / galapagos dark basalt lava / marquesas emerald volcanic
      const EP_GAL = def.epacTone === 'galapagos', EP_BAL = def.epacTone === 'balboa', EP_MAR = def.epacTone === 'marquesas';
      const SP = !!def.spac;     // South Pacific shore (stage 10): per-island tone — borabora turquoise lagoon / tonga pale coral limestone / fiji lush hibiscus
      const SP_TG = def.spacTone === 'tonga', SP_FJ = def.spacTone === 'fiji';
      const CB_GR = def.cbTone === 'grenada', CB_SL = def.cbTone === 'stlucia', CB_PN = def.cbTone === 'panama';
      const RED = !!def.redsoil; // Nosy Be (Madagascar): red laterite soil patches
      g.fillStyle = SP ? (SP_TG ? '#6f9f78' : '#65b86a') : EP ? (EP_GAL ? '#566a58' : '#69b468') : CB ? (CB_PN ?'#72c070' : '#6ab86a') : (SAT ? (SAT_ST ? '#587a62' : '#6ab267') : (OKI ? (TW ? '#75b166' : '#7fbf66') : '#84b36c')); g.fillRect(0, 0, N, N);
      gb.fillStyle = '#808080'; gb.fillRect(0, 0, N, N);
      gr.fillStyle = '#f4f4f4'; gr.fillRect(0, 0, N, N);

      // watercolor grass washes (lighter on the hilltops, deeper in the hollows)
      const greens = SP ? (SP_TG ? ['#8fbf84', '#79aa74', '#a6d094', '#6a9c68', '#9ac68a', '#b9d8a4', '#86b47e', '#74a06c'] : (SP_FJ ? ['#8fd67c', '#70be68', '#a8e08e', '#5fb05e', '#9ad684', '#bfe69c', '#84c874', '#6ab662'] : ['#98d880', '#79c068', '#b2e294', '#68b062', '#a2da88', '#c6eaa2', '#8cca78', '#70b868']))
        : EP ? (EP_GAL ? ['#7a9a72', '#6a8a68', '#8aa87e', '#566f5e', '#86a47a', '#9ab88a', '#74946e', '#627e62'] : (EP_MAR ? ['#86d27a', '#6cc06a', '#a0de8c', '#5cb05e', '#93d480', '#b4e298', '#7cc872', '#66b466'] : ['#96d87e', '#7cc068', '#abde92', '#6cae60', '#9ed884', '#c2e89e', '#8ac876', '#72b866']))
        : CB ? ['#96d87e', '#7cc068', '#abde92', '#6cae60', '#9ed884', '#c2e89e', '#8ac876', '#72b866']
        : SAT ? (SAT_ST ? ['#6e9774', '#5c8468', '#7fa982', '#4f765e', '#78a27a', '#8eb38a', '#658e6c', '#547a62'] : ['#8fd27a', '#73ba66', '#a6dc8c', '#64aa5c', '#9ad480', '#bde498', '#84c672', '#6cb462'])
        : (OKI && ZA) ? ['#8fbf7a', '#79ab6c', '#a6cf8c', '#6a9e66', '#9cc682', '#b7d69a', '#86b676', '#73a566']
        : (OKI ? ['#98d27a', '#76b766', '#b4de8e', '#69aa60', '#a6d884', '#c8e69c', '#8fc476', '#6eac64']
        : ['#9cc67a', '#7cab65', '#b6d38c', '#6e9f61', '#a8cc80', '#c7dc98', '#8fbd72', '#74a566']);
      const reds = ['#c97854', '#b96a4a', '#d48e68', '#c47450', '#d9946c', '#b86344'];
      for (let i = 0; i < 300; i++) {
        const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 27.5;
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        if (r > 24.3) continue;
        const y = def.heightAt(x, z);
        const col = (IND && RED && rnd() < 0.5) ? reds[Math.floor(rnd() * reds.length)] : greens[Math.floor(rnd() * greens.length)];
        blob(g, x, z, 2.5 + rnd() * 5.5, col, 0.10 + rnd() * 0.13 + clamp(y, 0, 2.2) * 0.035);
        if (rnd() < 0.45) blob(gb, x, z, 2 + rnd() * 4, rnd() < 0.5 ? '#929292' : '#707070', 0.10);
      }
      // soft darker patches under the tree clusters (gives the meadow depth)
      for (const e of (def.excl || [])) {
        if (e[2] > 1.2 && e[2] < 3.2) blob(g, e[0], e[1], e[2] * 1.2, '#5f955c', 0.16);
      }
      // watercolor grass blade strokes
      g.lineCap = 'round';
      for (let i = 0; i < 5600; i++) {
        const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 24.2;
        const x = Math.cos(a) * r, z = Math.sin(a) * r, X = px(x), Y = px(z);
        const len = (0.14 + rnd() * 0.2) * MPX, lean = (rnd() - 0.5) * len * 0.9;
        g.strokeStyle = OKI ? (rnd() < 0.45 ? '#5f9e58' : (rnd() < 0.7 ? '#aade86' : '#cce69e'))
          : (rnd() < 0.45 ? '#5c9154' : (rnd() < 0.7 ? '#a6cc80' : '#c4dc96'));
        g.globalAlpha = 0.14 + rnd() * 0.20; g.lineWidth = 0.9 + rnd() * 1.3;
        g.beginPath(); g.moveTo(X - lean * 0.3, Y); g.quadraticCurveTo(X, Y - len * 0.6, X + lean, Y - len); g.stroke();
      }
      g.globalAlpha = 1;
      for (let i = 0; i < 2600; i++) {
        const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 24;
        const X = px(Math.cos(a) * r), Y = px(Math.sin(a) * r), R = 1 + rnd() * 2.4;
        gb.fillStyle = rnd() < 0.5 ? '#a2a2a2' : '#646464'; gb.globalAlpha = 0.10 + rnd() * 0.14;
        gb.beginPath(); gb.ellipse(X, Y, R * 1.4, R * 0.7, rnd() * 3, 0, Math.PI * 2); gb.fill();
      }
      gb.globalAlpha = 1;

      // beach ring: dry sand → wet sand → shallow underwater
      ringFill(g, 24.0, 31.3, SP ? (SP_TG ? '#f7f2de' : '#fbf0d2') : EP ? (EP_GAL ? '#4a4642' : (EP_BAL ? '#f6dfa6' : '#f8e6b8')) : CB ? (CB_PN ? '#fdf6e0' : (CB_GR ? '#fbe7ac' : '#f9e8b4')) : (SAT ? (SAT_ST ? '#bfb6a2' : (SAT_FN ? '#fbf1cf' : '#fae3a2')) : (IND ? (RED ? '#da916c' : (ZA ? '#f8e3a4' : '#fdf8ec')) : (SCS ? '#f9ecc4' : (TW ? '#f7e6ba' : (OKI ? '#faf3de' : '#eedcb7'))))));
      ringFill(g, 29.0, 31.7, SP ? (SP_TG ? '#e4dec8' : '#ecd8a0') : EP ? (EP_GAL ? '#3a3835' : (EP_BAL ? '#ead08c' : '#ecd090')) : CB ? (CB_PN ? '#eee0b8' : (CB_GR ? '#ead08c' : '#e9d698')) : (SAT ? (SAT_ST ? '#9c9484' : (SAT_FN ? '#ecdaa6' : '#ead08a')) : (IND ? (RED ? '#b96c4e' : (ZA ? '#ead08c' : '#ece0c4')) : (SCS ? '#ead8a2' : (TW ? '#e7d3a0' : (OKI ? '#e8dcb8' : '#d3ba90'))))));
      ringFill(g, 31.0, 38.4, SP ? (SP_TG ? '#2ae0d0' : '#30f0dc') : EP ? (EP_GAL ? '#14c8b4' : '#1ad8bc') : CB ? '#1fe5d8' : (SAT ? (SAT_ST ? '#2496b6' : '#2cdcd6') : (IND ? (ZA ? '#2faab6' : '#34e2d0') : (SCS ? '#2ec8bc' : (TW ? '#2f9aa8' : (OKI ? '#3fdcc6' : '#9c8e74'))))));
      ringFill(gb, 24.0, 31.3, '#8c8c8c');
      ringFill(gb, 29.0, 31.7, '#6a6a6a');
      ringFill(gb, 31.0, 38.4, '#555555');
      ringFill(gr, 24.0, 31.3, '#e2e2e2');
      ringFill(gr, 29.0, 31.7, '#787878');
      ringFill(gr, 31.0, 38.4, '#585858');
      // organic shoreline edge
      for (let i = 0; i < 190; i++) {
        const a = rnd() * Math.PI * 2;
        const r1 = 24.5 + (rnd() - 0.5) * 2.0;
        blob(g, Math.cos(a) * r1, Math.sin(a) * r1, 0.8 + rnd() * 1.5, rnd() < 0.5 ? (OKI ? '#faf3de' : '#eedcb7') : (OKI ? '#efe4c2' : '#e2cca1'), 0.5);
        const r2 = 31.1 + (rnd() - 0.5) * 1.4;
        blob(g, Math.cos(a) * r2, Math.sin(a) * r2, 0.6 + rnd() * 1.1, rnd() < 0.5 ? (OKI ? '#e8dcb8' : '#d3ba90') : (OKI ? '#d4e6d0' : '#bda57b'), 0.45);
      }
      // sand washes & ripples
      for (let i = 0; i < 300; i++) {
        const a = rnd() * Math.PI * 2, r = 24.6 + rnd() * 6.2;
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        blob(g, x, z, 1 + rnd() * 2.4, rnd() < 0.5 ? (OKI ? '#fffaf0' : '#f6e8c8') : (OKI ? '#e6dab8' : '#d9c294'), 0.16 + rnd() * 0.14);
        if (rnd() < 0.5) blob(gb, x, z, 0.8 + rnd() * 1.4, rnd() < 0.5 ? '#9a9a9a' : '#696969', 0.16);
      }
      for (let i = 0; i < 90; i++) {
        const a0 = rnd() * Math.PI * 2, r = 30.0 + rnd() * 5.2, len = 0.10 + rnd() * 0.20;
        g.strokeStyle = 'rgba(255,250,240,' + (0.22 + rnd() * 0.3).toFixed(2) + ')'; g.lineWidth = 1 + rnd();
        g.beginPath(); g.arc(cx, cy, r * MPX, a0, a0 + len); g.stroke();
      }

      // sand paths (stamped organic edges)
      const pathCols = TW ? ['#f5e3b2', '#ead49c', '#fbf0cc'] : (OKI ? ['#f6ebc8', '#eedfb4', '#fbf2d4'] : ['#ead6a8', '#e2cb9a', '#f0deb4']);
      const stampPath = (ax, az, bx, bz) => {
        const L = Math.hypot(bx - ax, bz - az), steps = Math.max(2, Math.ceil(L / 0.20));
        for (let k = 0; k <= steps; k++) {
          const t = k / steps;
          const x = ax + (bx - ax) * t + (rnd() - 0.5) * 0.4, z = az + (bz - az) * t + (rnd() - 0.5) * 0.4;
          const r = 0.95 + (rnd() - 0.5) * 0.34;
          blob(g, x, z, r * 1.6, '#d8c08f', 0.10);
          blob(g, x, z, r, pathCols[Math.floor(rnd() * 3)], 0.30);
          blob(gb, x, z, r * 0.9, '#787878', 0.16);
          blob(gr, x, z, r * 1.1, '#dadada', 0.20);
        }
      };
      for (const p of (paths || [])) stampPath(p[0], p[1], p[2], p[3]);
      // sandy apron along the pier tongue
      for (let k = 0; k < 150; k++) {
        const z = 16.5 + rnd() * 14.5, x = (rnd() - 0.5) * 4.0;
        blob(g, x, z, 0.9 + rnd() * 0.9, rnd() < 0.5 ? (OKI ? '#fbf4e2' : '#e7d4a8') : (OKI ? '#f0e4c2' : '#dcc79a'), 0.22);
      }
      // pebbles along paths and shore
      for (let i = 0; i < 560; i++) {
        let x, z;
        if (rnd() < 0.55 && paths && paths.length) {
          const p = paths[Math.floor(rnd() * paths.length)]; const t = rnd();
          x = p[0] + (p[2] - p[0]) * t + (rnd() - 0.5) * 2.4; z = p[1] + (p[3] - p[1]) * t + (rnd() - 0.5) * 2.4;
        } else { const a = rnd() * Math.PI * 2, r = 23.6 + rnd() * 7.2; x = Math.cos(a) * r; z = Math.sin(a) * r; }
        const R = (0.035 + rnd() * 0.075) * MPX, X = px(x), Y = px(z);
        g.globalAlpha = 0.5 + rnd() * 0.3; g.fillStyle = rnd() < 0.4 ? '#b7a98c' : (rnd() < 0.6 ? '#cfc2a4' : '#9c9482');
        g.beginPath(); g.ellipse(X, Y, R * 1.3, R, rnd() * 3, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
        gb.fillStyle = '#d4d4d4'; gb.globalAlpha = 0.5; gb.beginPath(); gb.arc(X, Y, R, 0, Math.PI * 2); gb.fill();
        gb.fillStyle = '#565656'; gb.globalAlpha = 0.35; gb.beginPath(); gb.arc(X + R * 0.5, Y + R * 0.6, R * 0.8, 0, Math.PI * 2); gb.fill(); gb.globalAlpha = 1;
      }
      // tiny wildflower speckles in the grass
      for (let i = 0; i < 460; i++) {
        const a = rnd() * Math.PI * 2, r = 4 + Math.sqrt(rnd()) * 19.5;
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        if (shPathDist(paths, x, z) < 1.7) continue;
        g.fillStyle = (OKI ? ['#fffbe8', '#ff9fc0', '#fffdf6', '#ffd24a', '#ffb066'] : ['#fff7d6', '#ffe3ea', '#fffdf4', '#ffe9a8', '#eadcff'])[Math.floor(rnd() * 5)];
        g.globalAlpha = 0.72; g.beginPath(); g.arc(px(x), px(z), 1 + rnd() * 1.4, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
      }
      // worn earth under the 4 activity spots
      for (const sp of (spots || [])) {
        blob(g, sp.x, sp.z, 2.4, SP ? (SP_TG ? '#efe6cc' : '#f7e4b8') : EP ? (EP_GAL ? '#59564e' : (EP_BAL ? '#f4e2b4' : '#f7e4b6')) : CB ? (CB_PN ? '#fbf2dc' : (CB_GR ? '#f9e9bc' : '#f8e6ba')) : (SAT ? (SAT_ST ? '#e6dcc4' : (SAT_FN ? '#fbf0cf' : '#f8e2ac')) : (IND ? (RED ? '#e0a780' : (ZA ? '#f6e8c2' : '#f7f0dc')) : (OKI ? '#f6ebc8' : '#e6d2a4'))), 0.30);
        blob(g, sp.x, sp.z, 1.35, SP ? (SP_TG ? '#d8ceb0' : '#ead49e') : EP ? (EP_GAL ? '#4a4742' : (EP_BAL ? '#e8d296' : '#ead49a')) : CB ? (CB_PN ? '#f2e6c4' : (CB_GR ? '#eedca6' : '#eed9a4')) : (SAT ? (SAT_ST ? '#d8ccb2' : (SAT_FN ? '#f2e0b4' : '#edd08e')) : (IND ? (RED ? '#cf8f68' : (ZA ? '#eedcae' : '#efe5cc')) : (OKI ? '#ecdcb2' : '#d8c191'))), 0.26);
      }

      const tMap = new T.CanvasTexture(cMap), tBump = new T.CanvasTexture(cBump), tRough = new T.CanvasTexture(cRough);
      tMap.encoding = T.sRGBEncoding; tMap.anisotropy = 4; tMap.flipY = false;
      tBump.anisotropy = 2; tBump.flipY = false;
      tRough.anisotropy = 2; tRough.flipY = false;
      for (const t of [tMap, tBump, tRough]) { t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.needsUpdate = true; }
      return { map: tMap, bumpMap: tBump, roughnessMap: tRough };
    }

    /* ---------- terrain + foam ---------- */
    function buildShoreTerrain(def, seed, paths, spots) {
      const SEG = 84, RINGS = 30, RMAX = 38;
      const pos = [], uvs = [], idx = [];
      for (let rg = 0; rg <= RINGS; rg++) {
        const rad = RMAX * (rg / RINGS);
        for (let sg = 0; sg <= SEG; sg++) {
          const a = (sg / SEG) * Math.PI * 2;
          const x = Math.cos(a) * rad, z = Math.sin(a) * rad;
          const y = rad > 30.5 ? -0.10 - (rad - 30.5) * 0.22 : def.heightAt(x, z);
          pos.push(x, y, z); uvs.push((x + 38) / 76, (z + 38) / 76);
        }
      }
      const row = SEG + 1;
      for (let rg = 0; rg < RINGS; rg++) for (let sg = 0; sg < SEG; sg++) {
        const a = rg * row + sg, b = a + row;
        idx.push(a, a + 1, b, a + 1, b + 1, b);
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
      geo.setIndex(idx); geo.computeVertexNormals();
      const tex = makeShoreTextureSet(def, seed, paths, spots);
      const mat = new T.MeshStandardMaterial({ map: tex.map, bumpMap: tex.bumpMap, bumpScale: 0.06, roughnessMap: tex.roughnessMap, roughness: 1.0, metalness: 0 });
      const mesh = new T.Mesh(geo, mat);
      def.root.add(mesh); def.terrainMat = mat; def.terrainTex = tex;
      const foamMatA = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.36, depthWrite: false, fog: true });
      const foamA = new T.Mesh(new T.TorusGeometry(30.8, 0.45, 8, 128), foamMatA);
      foamA.rotation.x = Math.PI / 2; foamA.position.y = 0.06; def.root.add(foamA);
      const foamMatB = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.20, depthWrite: false, fog: true });
      const foamB = new T.Mesh(new T.TorusGeometry(33.4, 0.78, 8, 128), foamMatB);
      foamB.rotation.x = Math.PI / 2; foamB.position.y = 0.02; def.root.add(foamB);
      def.foam = [foamA, foamB];
    }

    /* ---------- spot ring + glow + badge ---------- */
    function addShoreSpot(def, sp) {
      const y = def.heightAt(sp.x, sp.z);
      const ringMat = new T.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false, fog: false });
      const ring = new T.Mesh(new T.TorusGeometry(1.55, 0.09, 8, 56), ringMat);
      ring.rotation.x = Math.PI / 2; ring.position.set(sp.x, y + 0.14, sp.z);
      def.root.add(ring);
      const glowMat = new T.MeshBasicMaterial({ map: glowTex, color: 0xffc66a, transparent: true, opacity: 0.5, blending: T.AdditiveBlending, depthWrite: false, fog: false });
      const glow = new T.Mesh(new T.CircleGeometry(2.5, 28), glowMat);
      glow.rotation.x = -Math.PI / 2; glow.position.set(sp.x, y + 0.10, sp.z);
      def.root.add(glow);
      const texA = shBadgeTexture(sp.icon, sp.short, false);
      const texD = shBadgeTexture(sp.icon, sp.short, true);
      const sprMat = new T.SpriteMaterial({ map: texA, transparent: true, depthWrite: false, fog: false });
      const spr = new T.Sprite(sprMat); spr.position.set(sp.x, y + 2.85, sp.z); spr.scale.set(1.42, 0.444, 1);
      def.root.add(spr);
      sp.y = y; sp.ring = ring; sp.ringMat = ringMat; sp.glowMat = glowMat; sp.spr = spr; sp.texA = texA; sp.texD = texD;
      def.spotMap[sp.id] = sp;
    }

    /* ---------- small procedural props ---------- */
    /* ---------- rounded textured boulders (replaces the angular dodecahedron rocks) ---------- */
    let _shRockGeo = null, _shRockTex = null;
    function shRockGeo() {
      if (_shRockGeo) return _shRockGeo;
      const geo = new T.SphereGeometry(1, 16, 12);
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const l = Math.hypot(x, y, z) || 1; const nx = x / l, ny = y / l, nz = z / l;
        const n = 1 + 0.13 * Math.sin(nx * 3.1 + 0.7) * Math.sin(ny * 2.7 + 1.3) + 0.09 * Math.sin(nz * 4.3 + ny * 2.1) + 0.05 * Math.sin(nx * 7.1 + nz * 6.3);
        let yy = ny * n;
        if (yy < -0.35) yy = -0.35 - (yy + 0.35) * 0.25;          // flatten the buried underside
        p.setXYZ(i, nx * n, yy * 0.8, nz * n);
      }
      geo.computeVertexNormals();
      _shRockGeo = geo; return geo;
    }
    function shRockTexture() {
      if (_shRockTex) return _shRockTex;
      const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
      x.fillStyle = '#89867f'; x.fillRect(0, 0, 256, 256);
      let s = 991; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      for (let i = 0; i < 90; i++) {
        const qx = rnd() * 256, qy = rnd() * 256, r = 10 + rnd() * 34;
        const gr = x.createRadialGradient(qx, qy, 0, qx, qy, r);
        const col = ['#77746d', '#9c988f', '#6a6761', '#b0aca2', '#84817a'][Math.floor(rnd() * 5)];
        gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
        x.globalAlpha = 0.35; x.fillStyle = gr; x.beginPath(); x.arc(qx, qy, r, 0, Math.PI * 2); x.fill();
      }
      for (let i = 0; i < 520; i++) {
        x.globalAlpha = 0.22 + rnd() * 0.3; x.fillStyle = rnd() < 0.5 ? '#5f5c56' : '#c4c0b6';
        x.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 2.5, 1 + rnd() * 2.5);
      }
      for (let i = 0; i < 28; i++) {
        const qx = rnd() * 256, qy = rnd() * 256, r = 8 + rnd() * 20;
        const gr = x.createRadialGradient(qx, qy, 0, qx, qy, r);
        gr.addColorStop(0, '#7e9068'); gr.addColorStop(1, 'rgba(0,0,0,0)');
        x.globalAlpha = 0.28; x.fillStyle = gr; x.beginPath(); x.arc(qx, qy, r, 0, Math.PI * 2); x.fill();
      }
      x.globalAlpha = 1;
      const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true;
      _shRockTex = t; return t;
    }
    const SHORE_ROCK_MAT = new T.MeshStandardMaterial({ map: null, roughness: 0.95, metalness: 0 });
    function shRocks(def, list) {
      if (!SHORE_ROCK_MAT.map) { SHORE_ROCK_MAT.map = shRockTexture(); SHORE_ROCK_MAT.needsUpdate = true; }
      const im = new T.InstancedMesh(shRockGeo(), SHORE_ROCK_MAT, list.length);
      const d = new T.Object3D();
      const cols = ['#ffffff', '#e6e1d7', '#d2ccc0', '#f0ebe1', '#dfe6d2', '#cfd3c8'];
      list.forEach((r, i) => {
        const sy = r.s * (0.6 + ((i * 13) % 10) / 34);
        if (r.s >= 0.85 && Math.hypot(r.x, r.z) < 24.5) (def.rockCols || (def.rockCols = [])).push({ x: r.x, z: r.z, r: r.s * 0.72 });
        const y = r.y != null ? r.y : def.heightAt(r.x, r.z) + sy * 0.34;
        d.position.set(r.x, y, r.z);
        d.rotation.set((i * 0.37) % 0.9 - 0.3, i * 2.3 % 6.28, (i * 0.53) % 0.6 - 0.3);
        d.scale.set(r.s * (0.85 + ((i * 37) % 10) / 32), sy, r.s * (0.85 + ((i * 53) % 10) / 32));
        d.updateMatrix(); im.setMatrixAt(i, d.matrix);
        im.setColorAt(i, new T.Color(cols[i % cols.length]));
      });
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
      def.root.add(im);
      return im;
    }
    function shRingRocks(def, seed, count, skipAngles) {
      const list = [];
      let s = seed;
      const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + rnd() * 0.16;
        const da = Math.abs(Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2)));
        if (da < 0.24) continue;                         // keep the dock opening clear
        let skip = false;
        for (const sa of (skipAngles || [])) { if (Math.abs(Math.atan2(Math.sin(a - sa), Math.cos(a - sa))) < 0.16) skip = true; }
        if (skip) continue;
        const rad = 26.6 + rnd() * 4.4;
        list.push({ x: Math.cos(a) * rad, z: Math.sin(a) * rad, s: 0.55 + rnd() * 1.15 });
      }
      return list;
    }
    function makeShoreYacht(x, z, rot) {
      const g = new T.Group();
      const white = new T.MeshStandardMaterial({ color: 0xf8f2e5, roughness: 0.62 });
      const teak = new T.MeshStandardMaterial({ color: 0xc08a55, roughness: 0.82 });
      const dark = new T.MeshStandardMaterial({ color: 0x2b4650, roughness: 0.35 });
      const hull = new T.Mesh(new T.BoxGeometry(2.0, 1.15, 5.4), white); hull.position.y = 0.55; g.add(hull);
      const bow = new T.Mesh(new T.BoxGeometry(1.5, 1.05, 1.5), white); bow.position.set(0, 0.55, -3.0); bow.rotation.y = Math.PI / 4; g.add(bow);
      const deck = new T.Mesh(new T.BoxGeometry(1.85, 0.12, 5.2), teak); deck.position.y = 1.15; g.add(deck);
      const cabin = new T.Mesh(new T.BoxGeometry(1.45, 0.8, 2.3), white); cabin.position.set(0, 1.55, 0.2); g.add(cabin);
      const win = new T.Mesh(new T.BoxGeometry(1.5, 0.28, 1.7), dark); win.position.set(0, 1.66, 0.1); g.add(win);
      const mast = new T.Mesh(new T.CylinderGeometry(0.075, 0.09, 8.6, 7), white); mast.position.set(0, 5.4, -0.5); g.add(mast);
      const boom = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 3.0, 6), white); boom.rotation.x = Math.PI / 2; boom.position.set(0, 2.05, 1.0); g.add(boom);
      const sail = new T.Mesh(new T.CylinderGeometry(0.23, 0.23, 2.7, 8), new T.MeshStandardMaterial({ color: 0xfbf6ea, roughness: 0.9 })); sail.rotation.x = Math.PI / 2; sail.position.set(0, 2.34, 1.0); g.add(sail);
      const glowMat = new T.SpriteMaterial({ map: glowTex, color: 0xffcf8a, transparent: true, opacity: 0.55, depthWrite: false, blending: T.AdditiveBlending, fog: false });
      const sp = new T.Sprite(glowMat); sp.position.set(0, 1.6, 1.2); sp.scale.set(3.2, 2.2, 1); g.add(sp);
      g.position.set(x, 0, z); g.rotation.y = rot || 0; g.scale.setScalar(1.35);
      return { g, glowMat };
    }
    function shTuffCone(R, H) {
      const prof = [
        new T.Vector2(R, 0), new T.Vector2(R * 0.90, H * 0.20), new T.Vector2(R * 0.74, H * 0.50),
        new T.Vector2(R * 0.58, H * 0.80), new T.Vector2(R * 0.46, H * 0.96), new T.Vector2(R * 0.38, H),
        new T.Vector2(R * 0.33, H * 0.93), new T.Vector2(R * 0.27, H * 0.78), new T.Vector2(0.01, H * 0.74),
      ];
      const geo = new T.LatheGeometry(prof, 44);
      const pos = geo.attributes.position; const colors = new Float32Array(pos.count * 3);
      const rock = new T.Color('#cdbda6'), rock2 = new T.Color('#eadfcb'), green = new T.Color('#b3d0ab'), tmp = new T.Color();
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i); let px = pos.getX(i), pz = pos.getZ(i);
        let rr = Math.hypot(px, pz);
        const ang = Math.atan2(pz, px);
        if (rr > 0.5) {
          const wob = 1 + Math.sin(ang * 4 + 1.3) * 0.07 + Math.sin(ang * 7.3 + 2.6) * 0.045 + Math.sin(ang * 11 + y * 0.06) * 0.02;
          px *= wob; pz *= wob; pos.setX(i, px); pos.setZ(i, pz);
        }
        const n = Math.sin(ang * 9 + y * 0.11) * 0.5 + 0.5;
        const t = clamp((y - H * 0.72) / (H * 0.28) + n * 0.2, 0, 1);
        tmp.copy(rock).lerp(rock2, n * 0.55).lerp(green, t * (rr > R * 0.34 ? 0.8 : 0.45));
        colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
      }
      geo.setAttribute('color', new T.BufferAttribute(colors, 3));
      return new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, color: new T.Color('#ffffff'), emissive: new T.Color('#b8ab97'), emissiveIntensity: 0.28 }));
    }
    function shAddGulls(def, count, cx, cz, baseR) {
      const bodyMat = new T.MeshStandardMaterial({ color: 0xf6f3ec, roughness: 0.8 });
      const wingMat = new T.MeshStandardMaterial({ color: 0xe9e6de, roughness: 0.85, side: T.DoubleSide });
      const wingGeo = new T.BufferGeometry();
      wingGeo.setAttribute('position', new T.Float32BufferAttribute([0, 0, -0.2, 0, 0, 0.24, -1.1, 0.05, 0.3, 0, 0, 0.24, -1.1, 0.05, 0.3, -0.64, 0, -0.02], 3));
      wingGeo.computeVertexNormals();
      def.birds = def.birds || [];
      for (let i = 0; i < count; i++) {
        const g = new T.Group();
        const body = new T.Mesh(new T.SphereGeometry(0.18, 7, 5), bodyMat); body.scale.set(0.6, 0.55, 2.3); g.add(body);
        const wl = new T.Mesh(wingGeo, wingMat); g.add(wl);
        const wr = new T.Mesh(wingGeo, wingMat); wr.scale.x = -1; g.add(wr);
        g.userData = { wl, wr, r: baseR + i * 4.5, h: 10 + (i % 3) * 3.4, sp: 0.22 + (i % 3) * 0.06, ph: i * 1.9, flap: 5.4 + (i % 2), cx, cz };
        def.root.add(g); def.birds.push(g);
      }
    }
    function shWoodTexture() {
      if (shWoodTexture._t) return shWoodTexture._t;
      const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
      x.fillStyle = '#c2935f'; x.fillRect(0, 0, 128, 128);
      let s = 733; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#b98954' : '#cca06c'; x.globalAlpha = 0.5; x.fillRect(0, i * 17 + 1, 128, 14); }
      x.globalAlpha = 1; x.strokeStyle = 'rgba(90,58,28,.32)'; x.lineWidth = 1;
      for (let i = 0; i < 26; i++) { const y = rnd() * 128; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(40, y + rnd() * 4 - 2, 90, y + rnd() * 4 - 2, 128, y); x.stroke(); }
      const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 2; t.needsUpdate = true;
      shWoodTexture._t = t; return t;
    }
    function shMarketMats() {
      if (shMarketMats._m) return shMarketMats._m;
      const wood = new T.MeshStandardMaterial({ map: shWoodTexture(), roughness: 0.86 });
      const woodDark = new T.MeshStandardMaterial({ map: shWoodTexture(), color: 0xbb9066, roughness: 0.9 });
      const orange = [0xffa73c, 0xff8a2a, 0xffb952].map((c) => new T.MeshStandardMaterial({ color: c, roughness: 0.55, emissive: 0x7a3600, emissiveIntensity: 0.16 }));
      const leaf = new T.MeshStandardMaterial({ color: 0x4e8a48, roughness: 0.8 });
      const ice = new T.MeshStandardMaterial({ color: 0xeaf5fb, roughness: 0.32, metalness: 0.05 });
      const fishA = new T.MeshStandardMaterial({ color: 0xb9d3e2, roughness: 0.3, metalness: 0.35 });
      const fishB = new T.MeshStandardMaterial({ color: 0x8fb0c9, roughness: 0.38, metalness: 0.2 });
      const fishW = new T.MeshStandardMaterial({ color: 0xf2f8fb, roughness: 0.45 });
      shMarketMats._m = { wood, woodDark, orange, leaf, ice, fishA, fishB, fishW };
      return shMarketMats._m;
    }
    function shOrangeCrate(parent, x, y, z, rot) {
      const M = shMarketMats();
      const g = new T.Group();
      const floor = new T.Mesh(new T.BoxGeometry(1.08, 0.07, 0.74), M.woodDark); floor.position.y = 0.14; g.add(floor);
      for (const sz of [-0.34, 0.34]) for (const yy of [0.24, 0.4]) { const s = new T.Mesh(new T.BoxGeometry(1.1, 0.13, 0.05), M.wood); s.position.set(0, yy, sz); g.add(s); }
      for (const sx of [-0.53, 0.53]) for (const yy of [0.24, 0.4]) { const s = new T.Mesh(new T.BoxGeometry(0.05, 0.13, 0.72), M.wood); s.position.set(sx, yy, 0); g.add(s); }
      for (const sx of [-0.52, 0.52]) for (const sz of [-0.33, 0.33]) { const p = new T.Mesh(new T.BoxGeometry(0.07, 0.44, 0.07), M.woodDark); p.position.set(sx, 0.22, sz); g.add(p); }
      for (let i = 0; i < 12; i++) {
        const s = new T.Mesh(new T.SphereGeometry(0.115 + (i % 3) * 0.008, 12, 9), M.orange[i % 3]);
        const col = i % 4, row = Math.floor(i / 4);
        s.position.set(-0.36 + col * 0.24 + (row % 2) * 0.05, 0.47 + row * 0.12, -0.16 + (row % 2) * 0.2 + ((i * 7) % 3) * 0.045);
        g.add(s);
        if (i % 3 === 0) { const lf = new T.Mesh(new T.SphereGeometry(0.05, 6, 4), M.leaf); lf.scale.set(1.6, 0.4, 0.8); lf.position.set(s.position.x + 0.05, s.position.y + 0.11, s.position.z); lf.rotation.z = 0.4; g.add(lf); }
      }
      g.position.set(x, y, z); g.rotation.y = rot || 0; parent.add(g); return g;
    }
    function shFishTray(parent, x, y, z, rot) {
      const M = shMarketMats();
      const g = new T.Group();
      const tray = new T.Mesh(new T.BoxGeometry(1.3, 0.085, 0.76), M.wood); tray.position.y = 0.62; g.add(tray);
      for (const sx of [-0.5, 0.5]) { const l = new T.Mesh(new T.BoxGeometry(0.09, 0.62, 0.58), M.woodDark); l.position.set(sx, 0.31, 0); g.add(l); }
      const ice = new T.Mesh(new T.SphereGeometry(0.56, 16, 10), M.ice); ice.scale.set(1.08, 0.15, 0.6); ice.position.y = 0.69; g.add(ice);
      for (let i = 0; i < 5; i++) {
        const f = new T.Group();
        const body = new T.Mesh(new T.SphereGeometry(0.11, 12, 9), i % 2 ? M.fishB : M.fishA); body.scale.set(2.6, 0.62, 1.05); f.add(body);
        const belly = new T.Mesh(new T.SphereGeometry(0.1, 10, 8), M.fishW); belly.scale.set(2.2, 0.45, 0.9); belly.position.y = -0.035; f.add(belly);
        const tail = new T.Mesh(new T.ConeGeometry(0.085, 0.18, 6), i % 2 ? M.fishB : M.fishA); tail.rotation.z = Math.PI / 2; tail.position.x = -0.31; tail.scale.set(1, 0.25, 1); f.add(tail);
        f.position.set(-0.42 + (i % 3) * 0.42, 0.78 + Math.floor(i / 3) * 0.06, (i % 2) * 0.17 - 0.08);
        f.rotation.y = 0.18 * (i - 2) + (i % 2 ? 0.1 : -0.06); g.add(f);
      }
      g.position.set(x, y, z); g.rotation.y = rot || 0; parent.add(g); return g;
    }

    /* ---------- textured mint.gg PBR props (lazy-loaded CC0 GLBs · heights in metres) ---------- */
    const shoreTpl = {};
    function shoreTemplate(key) {
      if (shoreTpl[key]) return shoreTpl[key];
      let gltf = GLB.models[key];
      if (!gltf && key === 'shore-turtle') gltf = GLB.models['sea-turtle'];   // 이미 로드한 바다거북 GLB 재사용
      if (!gltf) return null;
      const src = gltf.scene; src.updateMatrixWorld(true);
      const bb = new T.Box3().setFromObject(src); const sz = new T.Vector3(); bb.getSize(sz);
      const tpl = { src, bb, h: Math.max(0.0001, sz.y), cx: (bb.min.x + bb.max.x) / 2, cz: (bb.min.z + bb.max.z) / 2 };
      shoreTpl[key] = tpl; return tpl;
    }
    function shMakeProp(def, key, x, z, heightM, rotY, opts) {
      opts = opts || {};
      const c = shoreTemplate(key); if (!c) return null;
      const g = c.src.clone(true);
      g.traverse((o) => {
        if (o.isMesh && o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach((mm) => {
            if (mm.userData && mm.userData.__shoreTuned) return;
            if (mm.map) { mm.map.encoding = T.sRGBEncoding; mm.map.anisotropy = 4; }
            if (mm.normalMap) mm.normalMap.anisotropy = 2;
            mm.roughness = mm.roughnessMap ? 1.0 : Math.min(1, (mm.roughness == null ? 1 : mm.roughness) * 0.95);
            mm.metalness = mm.metalnessMap ? (mm.metalness == null ? 1.0 : mm.metalness) : 0.0;
            mm.userData = mm.userData || {}; mm.userData.__shoreTuned = true; mm.needsUpdate = true;
          });
        }
      });
      const holder = new T.Group();
      g.position.set(-c.cx, -c.bb.min.y, -c.cz);
      holder.add(g);
      holder.scale.setScalar(heightM / c.h);
      const y = opts.absY != null ? opts.absY : def.heightAt(x, z) + (opts.yOff || 0);
      holder.position.set(x, y, z); holder.rotation.y = rotY || 0;
      def.root.add(holder);
      holder.userData.heightM = heightM;
      return holder;
    }
    function shReserve(def, x, z, r) { (def.excl = def.excl || []).push([x, z, r]); }
    function shFree(def, x, z, r) {
      for (const e of (def.excl || [])) { if (Math.hypot(x - e[0], z - e[1]) < e[2] + r) return false; }
      return true;
    }
    function shPropRadius(p) {
      switch (p.t) {
        case 'well': return 1.3; case 'cottage': return 2.55; case 'lighthouse': return 2.3;
        case 'campfire': return 1.45; case 'bench': return 0.95; case 'palm': return 0.55;
        case 'pine': return 0.8; case 'shiba': return 0.85; case 'redtower': return 4.2; case 'hoianhouse': return 2.5;
        case 'tortoise': return 1.3; case 'toucan': return 0.4; case 'macaw': return 0.4; case 'turtle': return 0.65;
        case 'iguana': return 1.05; case 'flamingo': return 0.55; case 'pelican': return 0.65; case 'sloth': return 0.85; case 'crab': return 0.42; case 'lemur': return 0.62; case 'sealion': return 1.0; case 'marineiguana': return 0.85; case 'seagull': return 0.5; case 'anole': return 0.5; default: return 0.9;
      }
    }
    function shPlaceStoneWall(def, pts, h) {
      for (let i = 0; i < pts.length - 1; i++) {
        const ax = pts[i][0], az = pts[i][1], bx = pts[i + 1][0], bz = pts[i + 1][1];
        const L = Math.hypot(bx - ax, bz - az);
        const segs = Math.max(1, Math.round(L / 2.05));
        const ang = Math.atan2(-(bz - az), bx - ax);
        for (let k = 0; k < segs; k++) {
          const t = (k + 0.5) / segs;
          const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
          const hh = h * (0.95 + ((i * 7 + k * 13) % 5) * 0.022);
          shMakeProp(def, 'shore-wall', x, z, hh, ang + (((i + k) % 2) ? 0.018 : -0.018), { yOff: -0.03 });
        }
      }
    }
    function shAddLighthouseLite(def, p, holder) {
      const hl = p.h || 11.5;
      const y = (holder ? holder.position.y : def.heightAt(p.x, p.z)) + hl * 0.845;
      const g = new T.Group(); g.position.set(p.x, y, p.z);
      const cg = new T.ConeGeometry(Math.max(1.4, hl * 0.06), hl * 6.5, 12, 1, true);
      cg.translate(0, -hl * 3.25, 0); cg.rotateZ(Math.PI / 2);
      const bm = new T.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending, fog: false });
      const bA = new T.Mesh(cg, bm); g.add(bA);
      const bB = new T.Mesh(cg, bm); bB.rotation.y = Math.PI; g.add(bB);
      const gm = new T.SpriteMaterial({ map: glowTex, color: 0xffe2a0, transparent: true, opacity: 0.16, depthWrite: false, blending: T.AdditiveBlending, fog: false });
      const gl = new T.Sprite(gm); gl.scale.set(hl * 0.9, hl * 0.9, 1); g.add(gl);
      g.visible = false;
      def.root.add(g);
      def.beam = { group: g, mat: bm, glowMat: gm };
    }
    function shAttachCampfireFx(def, p, holder) {
      const y0 = holder ? holder.position.y : def.heightAt(p.x, p.z);
      const g = new T.Group(); g.position.set(p.x, y0 + 0.72, p.z); def.root.add(g);
      const gm = new T.SpriteMaterial({ map: glowTex, color: 0xff9a4a, transparent: true, opacity: 0.72, depthWrite: false, blending: T.AdditiveBlending, fog: false });
      const glow = new T.Sprite(gm); glow.position.set(0, 0.45, 0); glow.scale.set(4.4, 4.4, 1); g.add(glow);
      const gm2 = new T.SpriteMaterial({ map: glowTex, color: 0xff8a2e, transparent: true, opacity: 0.42, depthWrite: false, blending: T.AdditiveBlending, fog: false });
      const flame = new T.Sprite(gm2); flame.position.set(0, 0.3, 0); flame.scale.set(1.35, 1.9, 1); g.add(flame);
      const light = new T.PointLight(0xffa24a, 1.2, 26, 1.5); light.position.set(p.x, y0 + 2.0, p.z); def.root.add(light);
      def.fire = { x: p.x, z: p.z, y: y0, light, glowMat: gm, flameMat: gm2, flame, glow, emberAcc: 0 };
    }
    /* ---------- 호이안 노란 회벽 기와집 (v20270101-6) — 노란 회벽 + 붉은 기와 박공지붕 + 처마 등불 ---------- */
    function shHoiAnHouse(def, p) {
      const g = new T.Group();
      const w = p.w || 3.7, d = p.d || 3.0, h = p.h || 2.9;
      const plaster = new T.MeshStandardMaterial({ color: p.col || '#f2c94c', roughness: 0.9, emissive: new T.Color('#7a5c16'), emissiveIntensity: 0.14 });
      const wood = new T.MeshStandardMaterial({ color: '#5a3a22', roughness: 0.85 });
      const tile = new T.MeshStandardMaterial({ color: p.roof || '#9a4632', roughness: 0.78 });
      const body = new T.Mesh(new T.BoxGeometry(w, h, d), plaster); body.position.y = h / 2; g.add(body);
      const hw = w / 2 + 0.3, a = 0.62, rise = hw * Math.tan(a);
      for (const sgn of [-1, 1]) {
        const slab = new T.Mesh(new T.BoxGeometry(hw / Math.cos(a) + 0.15, 0.16, d + 0.8), tile);
        slab.position.set(sgn * hw / 2, h - 0.04 + rise / 2, 0); slab.rotation.z = -sgn * a; g.add(slab);
      }
      const ridge = new T.Mesh(new T.BoxGeometry(0.28, 0.22, d + 0.86), tile); ridge.position.y = h - 0.04 + rise + 0.06; g.add(ridge);
      const door = new T.Mesh(new T.BoxGeometry(0.86, 1.7, 0.1), wood); door.position.set(-w * 0.22, 0.86, d / 2 + 0.03); g.add(door);
      const winMat = new T.MeshStandardMaterial({ color: '#ffe2a0', roughness: 0.5, emissive: new T.Color('#ffb347'), emissiveIntensity: 0.9 });
      const win = new T.Mesh(new T.BoxGeometry(0.78, 0.82, 0.1), winMat); win.position.set(w * 0.2, 1.62, d / 2 + 0.03); g.add(win);
      const lintel = new T.Mesh(new T.BoxGeometry(w + 0.16, 0.2, 0.16), wood); lintel.position.set(0, h - 0.14, d / 2 + 0.05); g.add(lintel);
      const lcol = ['#ff5a46', '#ffb23a', '#ffe066', '#ff8a3a'][Math.floor(Math.abs(p.x * 7 + p.z * 13)) % 4];
      for (const lx of [-w * 0.28, w * 0.28]) {
        const lan = makeLantern(lcol, 0.36);
        lan.position.set(lx, h - 0.42, d / 2 + 0.42); g.add(lan);
      }
      const gm = new T.SpriteMaterial({ map: glowTex, color: 0xffc060, transparent: true, opacity: 0.5, depthWrite: false, blending: T.AdditiveBlending, fog: false });
      const glow = new T.Sprite(gm); glow.position.set(0, h - 0.55, d / 2 + 0.5); glow.scale.set(4.2, 3.2, 1); g.add(glow);
      lanternGlowMats.push(gm);
      const y0 = def.heightAt(p.x, p.z);
      g.position.set(p.x, y0 - 0.06, p.z); g.rotation.y = p.rot || 0;
      def.root.add(g);
      return g;
    }
    /* ---------- 아프리카 펭귄 (볼더스 비치 군락) — mint.gg Magellanic Penguin CC0 GLB (v20270101-8) ----------
       19,582 tris · 1.44 MB · 1.16 × 1.90 × 1.36 m as delivered (upright) → in-game height 0.60–0.70 m.
       모래사장·바위 주변에 배치해 updateShore가 몸을 좌우로 기우는 아장아장 걸음을 시킨다. 충돌 없음(작은 새). */
    function shPenguin(def, p) {
      const c = shoreTemplate('shore-penguin'); if (!c) return null;
      const g = c.src.clone(true);
      g.traverse((o) => {
        if (o.isMesh && o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach((mm) => {
            if (mm.map) { mm.map.encoding = T.sRGBEncoding; mm.map.anisotropy = 4; }
            if (mm.normalMap) mm.normalMap.anisotropy = 2;
            mm.roughness = mm.roughnessMap ? 1.0 : 0.72; mm.metalness = 0.0; mm.needsUpdate = true;
          });
        }
      });
      const h = p.h || 0.64;
      const holder = new T.Group();
      g.position.set(-c.cx, -c.bb.min.y, -c.cz);
      holder.add(g);
      holder.scale.setScalar(h / c.h);
      const y = def.heightAt(p.x, p.z);
      holder.position.set(p.x, y - 0.03, p.z); holder.rotation.y = p.rot || 0;
      def.root.add(holder);
      (def.penguins = def.penguins || []).push({ g: holder, x: p.x, z: p.z, y: y - 0.03, baseRot: p.rot || 0, ph: Math.abs(p.x * 1.7 + p.z * 2.3) % 6.28, sp: 2.4 + (Math.abs(p.x * 0.7 + p.z * 0.3) % 1) * 1.1 });
      return holder;
    }
    function shBuildProps(def) {
      for (const p of def.props) {
        if (p.t === 'pier') {
          // deck top at ~0.88 m; the model's blue water base sits 2.4 m below it, buried inside the terrain tongue & sea
          shMakeProp(def, 'shore-pier', p.x != null ? p.x : 0, p.z != null ? p.z : 24.6, 2.4, 0, { absY: (p.deckY != null ? p.deckY : 1.46) - 2.4 });
        } else if (p.t === 'hoianhouse') {
          // 호이안 노란 회벽 + 기와 지붕 집 (v20270101-6) — 절차적 저폴리지만 깔끔한 박공 기와집
          shHoiAnHouse(def, p);
        } else if (p.t === 'well') {
          shMakeProp(def, 'shore-well', p.x, p.z, p.h || 2.05, p.rot || 0, { yOff: -0.04 });
        } else if (p.t === 'cottage') {
          const r = p.rot != null ? p.rot : (p.face ? Math.atan2(p.face[0] - p.x, p.face[1] - p.z) : 0);
          shMakeProp(def, 'shore-cottage', p.x, p.z, p.h || 4.2, r, { yOff: -0.06 });
        } else if (p.t === 'lighthouse') {
          const hl = shMakeProp(def, 'shore-lighthouse', p.x, p.z, p.h || 11.5, p.rot || 0, { yOff: -0.15 });
          shAddLighthouseLite(def, p, hl);
        } else if (p.t === 'campfire') {
          const cf = shMakeProp(def, 'shore-campfire', p.x, p.z, p.h || 1.15, p.rot || 0, { yOff: -0.05 });
          if (cf) shAttachCampfireFx(def, p, cf);
        } else if (p.t === 'bench') {
          const r = p.rot != null ? p.rot : (p.face ? Math.atan2(p.face[0] - p.x, p.face[1] - p.z) : 0);
          shMakeProp(def, 'shore-bench', p.x, p.z, p.h || 1.02, r, { yOff: -0.02 });
        } else if (p.t === 'palm') {
          shMakeProp(def, 'shore-palm', p.x, p.z, p.h || 6.5, p.rot || 0, { yOff: -0.05 });
        } else if (p.t === 'pine') {
          shMakeProp(def, 'shore-pine', p.x, p.z, p.h || 4.6, p.rot || 0, { yOff: -0.05 });
        } else if (p.t === 'shiba') {
          shMakeProp(def, 'shiba', p.x, p.z, p.h || 0.9, p.rot || 0, {});
        } else if (p.t === 'tortoise') {
          // 세인트헬레나 장수 거북 — 천천히 기어가듯 제자리 주변을 움직이고 고개를 까닥인다
          const hd = shMakeProp(def, 'shore-tortoise', p.x, p.z, p.h || 0.95, p.rot || 0, { yOff: p.yOff != null ? p.yOff : -0.02 });
          if (hd) (def.critters = def.critters || []).push({ g: hd, kind: 'tortoise', x: p.x, z: p.z, baseRot: p.rot || 0, ph: p.ph || 0, sp: p.sp || 0.5, range: p.range == null ? 0.4 : p.range, yOff: p.yOff != null ? p.yOff : -0.02 });
        } else if (p.t === 'toucan' || p.t === 'macaw') {
          // 헤시피(브라질) 투칸·마코앵무 — 횃대 위에서 고개를 까닥이며 가끔 폴짝
          const hd = shMakeProp(def, p.t === 'toucan' ? 'shore-toucan' : 'shore-macaw', p.x, p.z, p.h || 0.42, p.rot || 0, { absY: p.absY != null ? p.absY : (p.perchH != null ? def.heightAt(p.x, p.z) - 0.04 + p.perchH + 0.06 : null), yOff: 0 });
          if (hd) (def.critters = def.critters || []).push({ g: hd, kind: 'bird', x: p.x, z: p.z, y: hd.position.y, baseRot: p.rot || 0, ph: p.ph || 0, sp: p.sp || 1.0 });
        } else if (p.t === 'turtle') {
          // 페르난두 지 노로냐 보호 해변 아기 바다거북 — 둥지에서 바다 쪽으로 느릿느릿 기어간다
          const hd = shMakeProp(def, 'shore-turtle', p.x, p.z, p.h || 0.17, p.rot || 0, { yOff: p.yOff != null ? p.yOff : -0.01 });
          if (hd) (def.critters = def.critters || []).push({ g: hd, kind: 'turtle', ax: p.x, az: p.z, bx: p.bx != null ? p.bx : p.x + 0.5, bz: p.bz != null ? p.bz : p.z + 1.0, ph: p.ph || 0, sp: p.sp || 0.78, yOff: p.yOff != null ? p.yOff : -0.01, r: p.r || 0 });
        } else if (p.t === 'iguana') {
          // 그레나다 그린 이구아나 — 천천히 고개를 까닥이며 꼬리를 살랑, 가끔 제자리 걸음
          const hd = shMakeProp(def, 'shore-iguana', p.x, p.z, p.h || 0.95, p.rot || 0, { yOff: p.yOff != null ? p.yOff : -0.03 });
          if (hd) (def.critters = def.critters || []).push({ g: hd, kind: 'iguana', x: p.x, z: p.z, baseRot: p.rot || 0, ph: p.ph || 0, sp: p.sp || 0.55, range: p.range == null ? 0.35 : p.range, yOff: p.yOff != null ? p.yOff : -0.03 });
        } else if (p.t === 'flamingo') {
          // 세인트루시아 카리브 홍학 — 물가에 서서 긴 목을 우아하게 흔들고 가끔 머리를 숙여 물을 마신다
          const hd = shMakeProp(def, 'shore-flamingo', p.x, p.z, p.h || 1.75, p.rot || 0, { yOff: p.yOff != null ? p.yOff : -0.04 });
          if (hd) (def.critters = def.critters || []).push({ g: hd, kind: 'flamingo', x: p.x, z: p.z, baseRot: p.rot || 0, ph: p.ph || 0, sp: p.sp || 0.8, yOff: p.yOff != null ? p.yOff : -0.04 });
        } else if (p.t === 'pelican') {
          // 세인트루시아 갈색 펠리컨 — 부두·바위에 앉아 고개를 끄덕이며 주변을 살핀다
          const hd = shMakeProp(def, 'shore-pelican', p.x, p.z, p.h || 1.05, p.rot || 0, { yOff: p.yOff != null ? p.yOff : -0.02 });
          if (hd) (def.critters = def.critters || []).push({ g: hd, kind: 'pelican', x: p.x, z: p.z, baseRot: p.rot || 0, ph: p.ph || 0, sp: p.sp || 0.7, yOff: p.yOff != null ? p.yOff : -0.02 });
        } else if (p.t === 'sloth') {
          // 파나마 산블라스 나무늘보 — 나무 그늘 아래 느릿느릿 고개를 돌리고 앞발을 뻗는다
          const hd = shMakeProp(def, 'shore-sloth', p.x, p.z, p.h || 0.95, p.rot || 0, { yOff: p.yOff != null ? p.yOff : -0.03 });
          if (hd) (def.critters = def.critters || []).push({ g: hd, kind: 'sloth', x: p.x, z: p.z, baseRot: p.rot || 0, ph: p.ph || 0, sp: p.sp || 0.32, yOff: p.yOff != null ? p.yOff : -0.03 });
        } else if (p.t === 'dolhareubang') {
          shDolhareubang(def, p.x, p.z, p.rot || 0, p.s || 1);
        } else if (p.t === 'thatch') {
          shJejuThatch(def, p.x, p.z, p.rot || 0, p.s || 1);
        } else if (p.t === 'blossom') {
          shBlossomTree(def, p.x, p.z, p.h || 4.2, p.s || 1);
        } else if (p.t === 'ryugate') {
          shRyuGate(def, p.x, p.z, p.rot || 0, { sign: p.sign, sub: p.sub, span: p.span, h: p.h });
        } else if (p.t === 'shisa') {
          shShisa(def, p.x, p.z, p.rot || 0, p.s || 1, p.tone);
        } else if (p.t === 'zuluhut') {
          shZuluHut(def, p.x, p.z, p.rot || 0, p.s || 1);
        } else if (p.t === 'lemur') {
          // 마다가스카르 갈기꼬리여우원숭이 — 바오밥 그늘을 느릿느릿 옮겨 다니며 고개를 갸웃하고 꼬리를 흔든다
          const hd = shMakeProp(def, 'shore-lemur', p.x, p.z, p.h || 0.78, p.rot || 0, { yOff: p.yOff != null ? p.yOff : -0.02 });
          if (hd) (def.critters = def.critters || []).push({ g: hd, kind: 'lemur', x: p.x, z: p.z, baseRot: p.rot || 0, ph: p.ph || 0, sp: p.sp || 0.42, range: p.range == null ? 0.55 : p.range, yOff: p.yOff != null ? p.yOff : -0.02 });
        } else if (p.t === 'sealion') {
          // 🦭 갈라파고스 바다사자 — 해변·바위에 앉아 고개를 좌우로 크게 돌리고 앞지느러미를 부들부들 (mint.gg Sea Lion CC0 GLB)
          const hd = shMakeProp(def, 'shore-sealion', p.x, p.z, p.h || 1.05, p.rot || 0, { yOff: p.yOff != null ? p.yOff : -0.03 });
          if (hd) (def.critters = def.critters || []).push({ g: hd, kind: 'sealion', x: p.x, z: p.z, baseRot: p.rot || 0, ph: p.ph || 0, sp: p.sp || 0.55, yOff: p.yOff != null ? p.yOff : -0.03 });
        } else if (p.t === 'marineiguana') {
          // 🦎 갈라파고스 바다이구아나 — 검은 현무암 바위 위를 느릿느릿 기어 다니며 고개를 끄덕인다 (mint.gg Marine Iguana CC0 GLB)
          const hd = shMakeProp(def, 'shore-marineiguana', p.x, p.z, p.h || 0.62, p.rot || 0, { yOff: p.yOff != null ? p.yOff : -0.02 });
          if (hd) (def.critters = def.critters || []).push({ g: hd, kind: 'marineiguana', x: p.x, z: p.z, baseRot: p.rot || 0, ph: p.ph || 0, sp: p.sp || 0.48, range: p.range == null ? 0.30 : p.range, yOff: p.yOff != null ? p.yOff : -0.02 });
        } else if (p.t === 'seagull') {
          // 🐦 남태평양 바다새(갈매기) — 백사장에 서서 고개를 좌우로 돌리고 가끔 폴짝 (mint.gg Seagull CC0 GLB)
          const hd = shMakeProp(def, 'shore-seagull', p.x, p.z, p.h || 0.52, p.rot || 0, { yOff: p.yOff != null ? p.yOff : -0.02 });
          if (hd) (def.critters = def.critters || []).push({ g: hd, kind: 'seagull', x: p.x, z: p.z, baseRot: p.rot || 0, ph: p.ph || 0, sp: p.sp || 0.7, yOff: p.yOff != null ? p.yOff : -0.02 });
        } else if (p.t === 'anole') {
          // 🦎 열대 도마뱀(아놀리) — 초록 몸·분홍 목주머니, 풀밭을 느릿느릿 옮겨 다니며 고개를 끄덕 (mint.gg Anole Lizard CC0 GLB)
          const hd = shMakeProp(def, 'shore-anole', p.x, p.z, p.h || 0.36, p.rot || 0, { yOff: p.yOff != null ? p.yOff : -0.02 });
          if (hd) (def.critters = def.critters || []).push({ g: hd, kind: 'anole', x: p.x, z: p.z, baseRot: p.rot || 0, ph: p.ph || 0, sp: p.sp || 0.5, range: p.range == null ? 0.32 : p.range, yOff: p.yOff != null ? p.yOff : -0.02 });
        } else if (p.t === 'crab') {
          // 산블라스 백사장 소라게 — 모래 위를 옆으로 부지런히 오간다
          const hd = shMakeProp(def, 'shore-hermitcrab', p.x, p.z, p.h || 0.30, p.rot || 0, { yOff: p.yOff != null ? p.yOff : -0.01 });
          if (hd) (def.critters = def.critters || []).push({ g: hd, kind: 'crab', ax: p.x, az: p.z, bx: p.bx != null ? p.bx : p.x + 0.8, bz: p.bz != null ? p.bz : p.z + 0.4, ph: p.ph || 0, sp: p.sp || 1.25, yOff: p.yOff != null ? p.yOff : -0.01 });
        } else if (p.t === 'penguin') {
          shPenguin(def, p);
        } else if (p.t === 'wall') {
          shPlaceStoneWall(def, p.pts, p.h || 0.76);
        }
      }
      if (def.props && def.props.length) { def.propsDone = true; }
    }

    /* ---------- soft watercolor flora billboards (crossed quads · canvas-painted) ---------- */
    const shoreFloraTex = {};
    function shFloraTexture(kind) {
      if (shoreFloraTex[kind]) return shoreFloraTex[kind];
      const S = 256; const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
      x.clearRect(0, 0, S, S);
      let s = kind === 'tuft' ? 4211 : 9331; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      const nBlades = kind === 'tuft' ? 28 : 14;
      const greens = ['#6aa356', '#84b866', '#9cc874', '#b3d68c', '#78ad5d'];
      for (let i = 0; i < nBlades; i++) {
        const bx = S * 0.5 + (rnd() - 0.5) * S * 0.34, by = S - 4;
        const tipX = bx + (rnd() - 0.5) * S * 0.66, tipY = S * (0.18 + rnd() * 0.38);
        const cx1 = bx + (tipX - bx) * 0.25 + (rnd() - 0.5) * 28, cy1 = by - (by - tipY) * 0.62;
        x.strokeStyle = greens[Math.floor(rnd() * greens.length)];
        x.lineWidth = 3.6 + rnd() * 3.6; x.lineCap = 'round'; x.globalAlpha = 0.94;
        x.beginPath(); x.moveTo(bx, by); x.quadraticCurveTo(cx1, cy1, tipX, tipY); x.stroke();
      }
      x.globalAlpha = 1;
      const nFl = kind === 'tuft' ? 6 : 13;
      const fcols = ['#fffaf0', '#ffd7e2', '#ffef9c', '#ffe0e8', '#e6d4ff', '#fff3c0'];
      for (let i = 0; i < nFl; i++) {
        const fx = S * 0.5 + (rnd() - 0.5) * S * 0.68, fy = S * (0.16 + rnd() * 0.50), fr = 9 + rnd() * 7;
        const col = fcols[Math.floor(rnd() * fcols.length)];
        x.strokeStyle = '#5d9455'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(fx + (rnd() - 0.5) * 6, S - 4); x.quadraticCurveTo(fx, fy + 20, fx, fy); x.stroke();
        for (let p = 0; p < 5; p++) {
          const a = p / 5 * Math.PI * 2 + i;
          x.fillStyle = col; x.globalAlpha = 0.96; x.beginPath(); x.ellipse(fx + Math.cos(a) * fr * 0.62, fy + Math.sin(a) * fr * 0.62, fr * 0.55, fr * 0.42, a, 0, Math.PI * 2); x.fill();
        }
        x.globalAlpha = 1; x.fillStyle = '#ffb63c'; x.beginPath(); x.arc(fx, fy, fr * 0.34, 0, Math.PI * 2); x.fill();
      }
      const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 2; t.needsUpdate = true;
      shoreFloraTex[kind] = t; return t;
    }
    let _shCrossGeo = null;
    function shCrossGeo() {
      if (_shCrossGeo) return _shCrossGeo;
      const g = new T.BufferGeometry();
      const pos = [], uv = [], nor = [];
      const quad = (ax, az, bx, bz) => {
        pos.push(ax, 0, az, bx, 0, bz, bx, 1, bz, ax, 0, az, bx, 1, bz, ax, 1, az);
        uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
        for (let i = 0; i < 6; i++) nor.push(0, 1, 0);
      };
      quad(-0.5, 0, 0.5, 0); quad(0, -0.5, 0, 0.5);
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
      _shCrossGeo = g; return g;
    }
    function shFlora(def, seed, cfg) {
      cfg = cfg || {};
      let s = (Math.floor(seed * 7717) % 2147483640) + 3; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      const paths = cfg.paths || [];
      const kinds = [
        { key: 'tuft', n: cfg.tufts != null ? cfg.tufts : 140, hMin: 0.42, hMax: 0.85 },
        { key: 'flower', n: cfg.flowers != null ? cfg.flowers : 80, hMin: 0.38, hMax: 0.72 },
      ];
      for (const k of kinds) {
        const mat = new T.MeshStandardMaterial({ map: shFloraTexture(k.key), alphaTest: 0.30, side: T.DoubleSide, roughness: 1.0, metalness: 0, emissive: new T.Color('#5d7a4c'), emissiveIntensity: 0.22 });
        const im = new T.InstancedMesh(shCrossGeo(), mat, k.n);
        const d = new T.Object3D(); let placed = 0, guard = 0;
        while (placed < k.n && guard++ < k.n * 40) {
          const a = rnd() * Math.PI * 2, r = 4.2 + Math.sqrt(rnd()) * 19.6;
          const x = Math.cos(a) * r, z = Math.sin(a) * r;
          if (def.heightAt(x, z) < 0.42) continue;
          if (Math.abs(x) < 2.6 && z > 14) continue;
          if (shPathDist(paths, x, z) < 1.75) continue;
          if (!shFree(def, x, z, 0.55)) continue;
          const h = k.hMin + rnd() * (k.hMax - k.hMin);
          d.position.set(x, def.heightAt(x, z) - 0.04, z);
          d.rotation.set(0, rnd() * Math.PI * 2, 0);
          d.scale.set(h * 1.15, h, h * 1.15);
          d.updateMatrix(); im.setMatrixAt(placed, d.matrix);
          placed++;
        }
        im.count = placed;
        im.instanceMatrix.needsUpdate = true;
        def.root.add(im);
      }
    }

    /* ---------- sloth branch tree (v20270102-3) — thick horizontal bough at ~2.5 m with a leafy crown; the Panama sloth GLB sits on the bough instead of crawling on the sand ---------- */
    function shSlothTree(def, x, z, dir, opts) {
      opts = opts || {};
      const g = new T.Group();
      const bark = new T.MeshStandardMaterial({ color: '#8a6442', roughness: 0.95 });
      const barkD = new T.MeshStandardMaterial({ color: '#6f4e32', roughness: 0.95 });
      const leafA = new T.MeshStandardMaterial({ color: '#3f8a4c', roughness: 0.95 });
      const leafB = new T.MeshStandardMaterial({ color: '#57a35c', roughness: 0.95 });
      const H = opts.h || 2.55;
      const trunk = new T.Mesh(new T.CylinderGeometry(0.22, 0.40, H + 1.25, 9), bark); trunk.position.set(0, (H + 1.25) / 2, 0); trunk.rotation.z = 0.05 * dir; g.add(trunk);
      // main thick bough the sloth rests on (toward the plaza)
      const br = new T.Mesh(new T.CylinderGeometry(0.17, 0.22, 2.3, 9), barkD); br.rotation.z = Math.PI / 2; br.position.set(dir * 0.95, H, 0); g.add(br);
      const brEnd = new T.Mesh(new T.SphereGeometry(0.18, 8, 6), bark); brEnd.position.set(dir * 2.08, H, 0); g.add(brEnd);
      // side twigs
      const br2 = new T.Mesh(new T.CylinderGeometry(0.10, 0.14, 1.5, 8), bark); br2.rotation.z = Math.PI / 2 - dir * 0.42; br2.rotation.y = 0.55; br2.position.set(-dir * 0.40, H + 0.42, -0.34); g.add(br2);
      const br3 = new T.Mesh(new T.CylinderGeometry(0.085, 0.12, 0.95, 7), barkD); br3.rotation.z = Math.PI / 2 + dir * 0.35; br3.rotation.y = -0.4; br3.position.set(dir * 0.25, H - 0.05, 0.48); g.add(br3);
      // leafy crown above the bough
      const crowns = [[0, H + 1.28, 0, 1.55, 0.86, 1.45, leafA], [dir * 0.85, H + 1.55, 0.25, 1.10, 0.66, 1.05, leafB], [-dir * 0.55, H + 1.50, -0.30, 1.02, 0.60, 0.98, leafA], [dir * 0.25, H + 1.92, -0.20, 0.86, 0.54, 0.86, leafB], [dir * 1.25, H + 1.30, 0.42, 0.72, 0.45, 0.70, leafA]];
      crowns.forEach(([cx, cy, cz, sx, sy, sz, m], i) => { const c = new T.Mesh(new T.IcosahedronGeometry(1, 1), m); c.position.set(cx, cy, cz); c.scale.set(sx, sy, sz); c.rotation.y = i * 1.1 + cx; g.add(c); });
      // hanging vine leaf sprigs under the bough tip
      for (let i = 0; i < 3; i++) { const lf = new T.Mesh(new T.SphereGeometry(0.14, 7, 5), leafB); lf.scale.set(0.7, 1.2, 0.4); lf.position.set(dir * (1.4 + i * 0.28), H - 0.28 - i * 0.16, 0.10 * (i - 1)); g.add(lf); }
      const gy = def.heightAt(x, z);
      g.position.set(x, gy - 0.05, z); def.root.add(g);
      shAddCollider(def, x, z, 0.62, 'slothtree');
      return g;
    }

    /* ================================================================ v20270102-3 · 1~6구간 항구별 나라 특색·축제 helpers */
    // 제주 돌하르방 — 현무암 석상 (둥근 모자·큰 눈·코·배·두 손)
    function shDolhareubang(def, x, z, rot, s) {
      s = s || 1; const g = new T.Group();
      const stone = new T.MeshStandardMaterial({ color: '#5f6266', roughness: 0.95, emissive: new T.Color('#2a2c30'), emissiveIntensity: 0.18 });
      const stoneD = new T.MeshStandardMaterial({ color: '#45474b', roughness: 0.96, emissive: new T.Color('#232427'), emissiveIntensity: 0.16 });
      const cap = new T.Mesh(new T.CylinderGeometry(0.46, 0.52, 0.32, 12), stoneD); cap.position.y = 0.16; g.add(cap);
      const body = new T.Mesh(new T.CylinderGeometry(0.40, 0.50, 1.15, 12), stone); body.position.y = 0.86; g.add(body);
      const belly = new T.Mesh(new T.SphereGeometry(0.42, 12, 8), stone); belly.scale.set(1.0, 0.62, 0.72); belly.position.set(0, 0.82, 0.26); g.add(belly);
      const head = new T.Mesh(new T.SphereGeometry(0.42, 14, 10), stone); head.scale.set(1.0, 1.08, 0.95); head.position.y = 1.60; g.add(head);
      const brim = new T.Mesh(new T.CylinderGeometry(0.50, 0.47, 0.14, 14), stoneD); brim.position.y = 1.94; g.add(brim);
      const hat = new T.Mesh(new T.SphereGeometry(0.46, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), stone); hat.scale.y = 0.72; hat.position.y = 1.98; g.add(hat);
      for (const ex of [-0.17, 0.17]) {
        const eye = new T.Mesh(new T.SphereGeometry(0.085, 10, 8), stoneD); eye.scale.z = 0.5; eye.position.set(ex, 1.68, 0.39); g.add(eye);
        const brow = new T.Mesh(new T.BoxGeometry(0.18, 0.05, 0.05), stoneD); brow.position.set(ex, 1.79, 0.40); brow.rotation.z = ex > 0 ? 0.20 : -0.20; g.add(brow);
      }
      const nose = new T.Mesh(new T.BoxGeometry(0.16, 0.26, 0.20), stone); nose.position.set(0, 1.55, 0.45); g.add(nose);
      const mouth = new T.Mesh(new T.BoxGeometry(0.34, 0.07, 0.05), stoneD); mouth.position.set(0, 1.35, 0.40); g.add(mouth);
      for (const hx of [-0.24, 0.24]) { const hand = new T.Mesh(new T.SphereGeometry(0.15, 10, 8), stone); hand.scale.set(1.1, 0.75, 0.5); hand.position.set(hx, 1.02, 0.42); g.add(hand); }
      g.scale.setScalar(s); g.position.set(x, def.heightAt(x, z) - 0.05, z); g.rotation.y = rot || 0; def.root.add(g);
      shAddCollider(def, x, z, 0.58 * s, 'dolhareubang');
      return g;
    }
    // 제주 초가집 — 현무암 담장 아래 흙벽 + 두툼한 짚 지붕 + 새끼줄 띠
    function shJejuThatch(def, x, z, rot, s) {
      s = s || 1; const g = new T.Group();
      const mud = new T.MeshStandardMaterial({ color: '#e3cfa4', roughness: 0.95 });
      const basalt = new T.MeshStandardMaterial({ color: '#55565a', roughness: 0.97 });
      const wood = new T.MeshStandardMaterial({ color: '#7a5533', roughness: 0.9 });
      const straw = new T.MeshStandardMaterial({ color: '#c7a45c', roughness: 0.98 });
      const strawD = new T.MeshStandardMaterial({ color: '#a88744', roughness: 0.98 });
      const w = 3.4, d = 2.7, h = 1.9;
      const base = new T.Mesh(new T.BoxGeometry(w + 0.26, 0.5, d + 0.26), basalt); base.position.y = 0.25; g.add(base);
      const body = new T.Mesh(new T.BoxGeometry(w, h, d), mud); body.position.y = 0.5 + h / 2; g.add(body);
      for (const sx of [-w / 2, w / 2]) for (const sz of [-d / 2, d / 2]) { const p = new T.Mesh(new T.BoxGeometry(0.14, h + 0.16, 0.14), wood); p.position.set(sx, 0.5 + (h + 0.16) / 2, sz); g.add(p); }
      const door = new T.Mesh(new T.BoxGeometry(0.86, 1.5, 0.08), wood); door.position.set(-0.55, 0.5 + 0.75, d / 2 + 0.04); g.add(door);
      const win = new T.Mesh(new T.BoxGeometry(0.62, 0.55, 0.08), new T.MeshStandardMaterial({ color: '#3a3226', roughness: 0.6 })); win.position.set(0.75, 0.5 + 1.05, d / 2 + 0.04); g.add(win);
      for (const wx of [0.46, 0.75, 1.04]) { const bar = new T.Mesh(new T.BoxGeometry(0.05, 0.6, 0.11), wood); bar.position.set(wx, 0.5 + 1.05, d / 2 + 0.05); g.add(bar); }
      const rscale = [w / 4.2 * 1.08, 1, d / 3.5 * 1.08];
      const roof = new T.Mesh(new T.CylinderGeometry(1.5, 3.0, 1.55, 4, 1), straw); roof.rotation.y = Math.PI / 4; roof.scale.set(...rscale); roof.position.y = 0.5 + h + 0.72; g.add(roof);
      const eave = new T.Mesh(new T.CylinderGeometry(3.0, 3.08, 0.30, 4, 1), strawD); eave.rotation.y = Math.PI / 4; eave.scale.set(...rscale); eave.position.y = 0.5 + h + 0.08; g.add(eave);
      const bandM = new T.Mesh(new T.CylinderGeometry(2.25, 2.30, 0.10, 4, 1), strawD); bandM.rotation.y = Math.PI / 4; bandM.scale.set(...rscale); bandM.position.y = 0.5 + h + 0.98; g.add(bandM);
      const ridge = new T.Mesh(new T.BoxGeometry(1.15, 0.16, 0.22), strawD); ridge.position.y = 0.5 + h + 1.50; g.add(ridge);
      g.scale.setScalar(s); g.position.set(x, def.heightAt(x, z) - 0.06, z); g.rotation.y = rot || 0; def.root.add(g);
      shAddCollider(def, x, z, 2.25 * s, 'thatch');
      return g;
    }
    // 제주 왕벚꽃 나무 — 분홍 수관
    function shBlossomTree(def, x, z, h, seed) {
      const g = new T.Group();
      const bark = new T.MeshStandardMaterial({ color: '#6b4c36', roughness: 0.95 });
      const pinkA = new T.MeshStandardMaterial({ color: '#ffb3cc', roughness: 0.95, emissive: new T.Color('#5a2636'), emissiveIntensity: 0.18 });
      const pinkB = new T.MeshStandardMaterial({ color: '#ffd6e2', roughness: 0.95, emissive: new T.Color('#5a2636'), emissiveIntensity: 0.18 });
      h = h || 4.3;
      const trunk = new T.Mesh(new T.CylinderGeometry(0.16, 0.28, h * 0.62, 8), bark); trunk.position.y = h * 0.31; trunk.rotation.z = 0.07 * (((seed || 1) % 2) ? 1 : -1); g.add(trunk);
      const blobs = [[0, h * 0.74, 0, 1.60, 1.05, 1.48], [0.98, h * 0.68, 0.25, 1.10, 0.80, 1.05], [-0.92, h * 0.70, -0.20, 1.05, 0.80, 1.00], [0.25, h * 0.96, -0.15, 1.05, 0.72, 0.95], [-0.20, h * 0.73, 0.86, 0.95, 0.70, 0.90]];
      blobs.forEach(([bx, by, bz, sx, sy, sz], i) => { const m = new T.Mesh(new T.IcosahedronGeometry(1, 1), i % 2 ? pinkB : pinkA); m.position.set(bx, by, bz); m.scale.set(sx, sy, sz); m.rotation.y = i * 1.3; g.add(m); });
      g.position.set(x, def.heightAt(x, z) - 0.05, z); def.root.add(g);
      shAddCollider(def, x, z, 0.34, 'blossom');
      return g;
    }
    // 감귤 바구니 — 엮은 바구니에 주황 감귤이 수북
    function shOrangeBasket(parent, x, y, z, rot, s) {
      const g = new T.Group();
      const weave = new T.MeshStandardMaterial({ color: '#b98a52', roughness: 0.92 });
      const rim = new T.MeshStandardMaterial({ color: '#8a6338', roughness: 0.9 });
      const body = new T.Mesh(new T.CylinderGeometry(0.40, 0.30, 0.34, 12), weave); body.position.y = 0.17; g.add(body);
      const rg = new T.Mesh(new T.TorusGeometry(0.40, 0.045, 6, 14), rim); rg.rotation.x = Math.PI / 2; rg.position.y = 0.34; g.add(rg);
      const om = new T.MeshStandardMaterial({ color: '#ff9226', roughness: 0.55, emissive: new T.Color('#ff7a10'), emissiveIntensity: 0.24 });
      for (let i = 0; i < 8; i++) { const a = i * 0.85; const o = new T.Mesh(new T.SphereGeometry(0.115, 10, 8), om); o.position.set(Math.cos(a) * 0.2 * (i % 2 ? 0.9 : 0.45), 0.38 + (i % 3 === 0 ? 0.06 : 0), Math.sin(a) * 0.2 * (i % 2 ? 0.9 : 0.45)); g.add(o); }
      g.position.set(x, y, z); g.rotation.y = rot || 0; g.scale.setScalar(s || 1); parent.add(g); return g;
    }
    // 류큐 붉은 기와 성문 (슈리몬 모티브) — 붉은 두 기둥 + 흰 회벽 띠 + 두 겹 붉은 기와 지붕 + 현판
    function shRyuGate(def, cx, cz, rot, opts) {
      opts = opts || {}; const g = new T.Group();
      const red = new T.MeshStandardMaterial({ color: '#c8322a', roughness: 0.7, emissive: new T.Color('#4a0e0a'), emissiveIntensity: 0.2 });
      const redD = new T.MeshStandardMaterial({ color: '#9e2420', roughness: 0.72 });
      const tile = new T.MeshStandardMaterial({ color: '#c73a2c', roughness: 0.78, emissive: new T.Color('#3a0e08'), emissiveIntensity: 0.14 });
      const tileD = new T.MeshStandardMaterial({ color: '#8f241c', roughness: 0.8 });
      const cream = new T.MeshStandardMaterial({ color: '#f4ecd6', roughness: 0.85 });
      const stone = new T.MeshStandardMaterial({ color: '#cfc6b0', roughness: 0.95 });
      const sx = opts.span || 1.95, ph = opts.h || 3.35;
      const base = new T.Mesh(new T.BoxGeometry(sx * 2 + 1.9, 0.22, 1.9), stone); base.position.y = 0.11; g.add(base);
      for (const px of [-sx, sx]) {
        const col = new T.Mesh(new T.CylinderGeometry(0.24, 0.28, ph, 12), red); col.position.set(px, 0.2 + ph / 2, 0); g.add(col);
        const foot = new T.Mesh(new T.CylinderGeometry(0.36, 0.42, 0.28, 12), stone); foot.position.set(px, 0.34, 0); g.add(foot);
      }
      const l1 = new T.Mesh(new T.BoxGeometry(sx * 2 + 1.1, 0.34, 0.5), red); l1.position.y = 0.2 + ph - 0.1; g.add(l1);
      const l2 = new T.Mesh(new T.BoxGeometry(sx * 2 + 1.6, 0.26, 0.62), cream); l2.position.y = 0.2 + ph + 0.24; g.add(l2);
      const l3 = new T.Mesh(new T.BoxGeometry(sx * 2 + 1.3, 0.24, 0.5), redD); l3.position.y = 0.2 + ph + 0.48; g.add(l3);
      const tex = makeSignTexture(opts.sign || 'SHUREIMON', { bg: '#f4ecd6', fg: '#1c1c1c', border: '#b5352a', sub: opts.sub || '류큐 붉은 기와 성문 · 슈리몬', subFg: '#7a2a20', w: 1024, h: 256, size: 84, subSize: 38 });
      const pb = new T.Mesh(new T.BoxGeometry(2.3, 0.8, 0.12), tileD); pb.position.set(0, 0.2 + ph - 0.06, 0.28); g.add(pb);
      const pl = new T.Mesh(new T.PlaneGeometry(2.2, 0.72), new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide })); pl.position.set(0, 0.2 + ph - 0.06, 0.35); g.add(pl);
      const mkRoof = (w, dHalf, th, y, ang) => {
        for (const sgn of [-1, 1]) { const slab = new T.Mesh(new T.BoxGeometry(w, th, dHalf / Math.cos(ang) + 0.15), tile); slab.position.set(0, y + Math.sin(ang) * dHalf * 0.5, sgn * dHalf * 0.5); slab.rotation.x = sgn * ang; g.add(slab); }
        const ridge = new T.Mesh(new T.BoxGeometry(w + 0.3, 0.26, 0.34), tileD); ridge.position.set(0, y + Math.sin(ang) * dHalf + 0.06, 0); g.add(ridge);
        for (const ex of [-w / 2 - 0.05, w / 2 + 0.05]) { const orn = new T.Mesh(new T.BoxGeometry(0.28, 0.42, 0.42), tileD); orn.position.set(ex, y + Math.sin(ang) * dHalf + 0.16, 0); g.add(orn); }
      };
      mkRoof(sx * 2 + 2.6, 1.05, 0.18, 0.2 + ph + 0.72, 0.48);
      mkRoof(sx * 2 + 1.5, 0.68, 0.16, 0.2 + ph + 1.38, 0.55);
      for (const px of [-sx - 1.15, sx + 1.15]) { const post = new T.Mesh(new T.CylinderGeometry(0.10, 0.12, 1.5, 8), redD); post.position.set(px, 0.85, 0.0); g.add(post); const rail = new T.Mesh(new T.BoxGeometry(1.55, 0.12, 0.12), red); rail.position.set(px * 0.62, 1.25, 0); g.add(rail); }
      const gy = Math.min(def.heightAt(cx - sx, cz), def.heightAt(cx + sx, cz), def.heightAt(cx, cz));
      g.position.set(cx, gy - 0.06, cz); g.rotation.y = rot || 0; def.root.add(g);
      const cr = Math.cos(rot || 0), sr = Math.sin(rot || 0);
      shAddCollider(def, cx - sx * cr, cz + sx * sr, 0.42, 'ryugate'); shAddCollider(def, cx + sx * cr, cz - sx * sr, 0.42, 'ryugate');
      return g;
    }
    // 오키나와 시사(사자상) — 둥근 몸·큰 머리·갈기 고리·벌린 붉은 입·송곳니·말린 꼬리
    function shShisa(def, x, z, rot, s, tone) {
      s = s || 1; const g = new T.Group();
      const c = tone || '#ece2cc';
      const bodyMat = new T.MeshStandardMaterial({ color: c, roughness: 0.9, emissive: new T.Color('#4a4030'), emissiveIntensity: 0.12 });
      const maneMat = new T.MeshStandardMaterial({ color: tone ? '#d96a2a' : '#c9b48c', roughness: 0.9 });
      const dark = new T.MeshStandardMaterial({ color: '#2a2622', roughness: 0.6 });
      const redM = new T.MeshStandardMaterial({ color: '#c83a2a', roughness: 0.6, emissive: new T.Color('#5a120a'), emissiveIntensity: 0.3 });
      const toothM = new T.MeshStandardMaterial({ color: '#fff8e8', roughness: 0.5 });
      const base = new T.Mesh(new T.BoxGeometry(1.25, 0.28, 1.5), new T.MeshStandardMaterial({ color: '#bdb5a2', roughness: 0.95 })); base.position.y = 0.14; g.add(base);
      const haunch = new T.Mesh(new T.SphereGeometry(0.52, 14, 10), bodyMat); haunch.scale.set(1.0, 1.05, 1.25); haunch.position.set(0, 0.72, -0.28); g.add(haunch);
      const chest = new T.Mesh(new T.SphereGeometry(0.42, 12, 10), bodyMat); chest.scale.set(0.95, 1.15, 0.9); chest.position.set(0, 1.02, 0.20); g.add(chest);
      for (const fx of [-0.22, 0.22]) { const leg = new T.Mesh(new T.CylinderGeometry(0.13, 0.15, 0.62, 8), bodyMat); leg.position.set(fx, 0.52, 0.46); g.add(leg); const paw = new T.Mesh(new T.SphereGeometry(0.16, 8, 6), bodyMat); paw.scale.set(1.05, 0.7, 1.25); paw.position.set(fx, 0.24, 0.56); g.add(paw); }
      const head = new T.Mesh(new T.SphereGeometry(0.46, 16, 12), bodyMat); head.scale.set(1.05, 0.95, 0.95); head.position.set(0, 1.66, 0.30); g.add(head);
      const mane = new T.Mesh(new T.TorusGeometry(0.44, 0.16, 8, 14), maneMat); mane.position.set(0, 1.64, 0.08); mane.rotation.x = 0.3; g.add(mane);
      for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI - Math.PI / 2; const cur = new T.Mesh(new T.SphereGeometry(0.13, 8, 6), maneMat); cur.position.set(Math.cos(a) * 0.40 * (i % 2 ? 1 : 0.85), 1.66 + Math.sin(a) * 0.34, -0.10 + 0.08 * Math.abs(Math.sin(a))); g.add(cur); }
      for (const ex of [-0.17, 0.17]) { const eye = new T.Mesh(new T.SphereGeometry(0.075, 10, 8), dark); eye.position.set(ex, 1.75, 0.72); g.add(eye); const brow = new T.Mesh(new T.SphereGeometry(0.08, 8, 6), maneMat); brow.scale.set(1.3, 0.6, 0.7); brow.position.set(ex, 1.86, 0.72); g.add(brow); }
      const nose = new T.Mesh(new T.SphereGeometry(0.085, 10, 8), dark); nose.position.set(0, 1.62, 0.78); g.add(nose);
      const mouth = new T.Mesh(new T.SphereGeometry(0.20, 12, 8), redM); mouth.scale.set(1.25, 0.55, 0.55); mouth.position.set(0, 1.47, 0.68); g.add(mouth);
      for (const tx of [-0.16, 0.16]) { const tooth = new T.Mesh(new T.ConeGeometry(0.045, 0.14, 5), toothM); tooth.position.set(tx, 1.54, 0.84); g.add(tooth); }
      for (const ex of [-0.34, 0.34]) { const ear = new T.Mesh(new T.ConeGeometry(0.11, 0.24, 6), bodyMat); ear.position.set(ex, 2.04, 0.24); ear.rotation.z = ex > 0 ? -0.4 : 0.4; g.add(ear); }
      for (let i = 0; i < 4; i++) { const t = new T.Mesh(new T.SphereGeometry(0.16 - i * 0.02, 8, 6), maneMat); t.position.set(0.18 * Math.sin(i * 1.2), 1.2 + i * 0.16, -0.82 - i * 0.06); g.add(t); }
      g.scale.setScalar(s); g.position.set(x, def.heightAt(x, z) - 0.04, z); g.rotation.y = rot || 0; def.root.add(g);
      shAddCollider(def, x, z, 0.72 * s, 'shisa');
      return g;
    }
    // 축제 입구 아치 — 두 기둥 + 양면 간판 + 삼각 페넌트 줄 (아래로 걸어 지나갈 수 있다)
    function shFestArch(def, a, b, opts) {
      opts = opts || {};
      const x1 = a[0], z1 = a[1], x2 = b[0], z2 = b[1]; const mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
      const span = Math.hypot(x2 - x1, z2 - z1), H = opts.h || 4.25;
      const gy1 = def.heightAt(x1, z1), gy2 = def.heightAt(x2, z2), gym = def.heightAt(mx, mz);
      const poleM = new T.MeshStandardMaterial({ color: opts.pole || '#f4ead2', roughness: 0.6 });
      const wood = new T.MeshStandardMaterial({ color: '#7d5a36', roughness: 0.9 });
      for (const [px, pz, gy] of [[x1, z1, gy1], [x2, z2, gy2]]) {
        const post = new T.Mesh(new T.CylinderGeometry(0.09, 0.13, H, 8), poleM); post.position.set(px, gy + H / 2, pz); def.root.add(post);
        const knob = new T.Mesh(new T.SphereGeometry(0.20, 10, 8), new T.MeshStandardMaterial({ color: '#ffd23e', roughness: 0.35, metalness: 0.4 })); knob.position.set(px, gy + H + 0.16, pz); def.root.add(knob);
        shAddCollider(def, px, pz, 0.24, 'festpole');
      }
      const ang = Math.atan2(-(z2 - z1), (x2 - x1));   // 간판 판면(로컬 +Z)이 카메라 쪽(정면)을 보도록
      const sw = Math.min(span * 0.66, opts.w || 4.6), shh = sw * 0.24;
      const y = gym + H - 0.62;
      const tex = makeSignTexture(opts.text || 'FESTIVAL', { bg: opts.bg || '#b5352a', fg: opts.fg || '#fff4cc', border: opts.border || '#ffd23e', sub: opts.sub || '', subFg: opts.subFg || '#fff4cc', w: 1024, h: 240, size: 86, subSize: 40 });
      const board = new T.Mesh(new T.BoxGeometry(sw, shh, 0.10), wood); board.position.set(mx, y, mz); board.rotation.y = ang; def.root.add(board);
      const faceMat = new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide });
      const face = new T.Mesh(new T.PlaneGeometry(sw * 0.96, shh * 0.90), faceMat); face.position.set(mx, y, mz); face.rotation.y = ang; face.translateZ(0.068); def.root.add(face);
      const face2 = new T.Mesh(new T.PlaneGeometry(sw * 0.96, shh * 0.90), faceMat); face2.position.set(mx, y, mz); face2.rotation.y = ang; face2.translateZ(-0.068); def.root.add(face2);
      shPennantLine(def, [x1, gy1 + H - 0.05, z1], [x2, gy2 + H - 0.05, z2], opts.sag == null ? 0.55 : opts.sag, opts.n || 14, opts.size || 0.34, opts.cols || ['#ffd23e', '#ff5a46', '#2fa84f', '#2f7ae0', '#ffffff'], 0.17);
      return { mx, mz, y };
    }
    // 핑시 천등 — 하늘로 천천히 떠오르는 따뜻한 등불 (updateShore가 상승·흔들림·페이드를 animate)
    function shSkyLanterns(def, cx, cz, n, seed) {
      let s = Math.floor((seed || 1) * 7919) + 31; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      const gy = def.heightAt(cx, cz);
      for (let i = 0; i < n; i++) {
        const g = new T.Group();
        const col = i % 3 === 0 ? '#ffc46a' : (i % 3 === 1 ? '#ffd98a' : '#ffe3a8');
        const body = new T.Mesh(new T.CylinderGeometry(0.34, 0.24, 0.56, 10, 1, true), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.96, side: T.DoubleSide })); g.add(body);
        const top = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 0.06, 10), new T.MeshBasicMaterial({ color: '#b5652a' })); top.position.y = 0.31; g.add(top);
        const rim = new T.Mesh(new T.TorusGeometry(0.24, 0.035, 6, 12), new T.MeshBasicMaterial({ color: '#8a4a20' })); rim.rotation.x = Math.PI / 2; rim.position.y = -0.30; g.add(rim);
        const spark = new T.Mesh(new T.SphereGeometry(0.10, 8, 6), new T.MeshBasicMaterial({ color: '#fff6c8' })); spark.position.y = -0.24; g.add(spark);
        const gm = new T.SpriteMaterial({ map: glowTex, color: 0xffc060, transparent: true, opacity: 0.6, depthWrite: false, blending: T.AdditiveBlending, fog: false });
        const gl = new T.Sprite(gm); gl.scale.set(3.0, 3.0, 1); g.add(gl);
        const x0 = cx + (rnd() * 2 - 1) * 9.0, z0 = cz + (rnd() * 2 - 1) * 8.0, sc = 0.85 + rnd() * 0.45;
        g.scale.setScalar(sc); g.position.set(x0, gy + 5.5 + rnd() * 4, z0); def.root.add(g);
        (def.skyLanterns = def.skyLanterns || []).push({ g, gm, x: x0, z: z0, y0: gy + 4.2 + rnd() * 4.2, sp: 1 / (34 + rnd() * 18), ph: rnd(), s: sc, dx: (rnd() - 0.5) * 8, dz: -4 - rnd() * 6, sw: 0.5 + rnd() * 0.8 });
      }
    }
    // 줄루 오두막 (둥근 흙벽 + 돔형 짚 지붕 + 새끼줄 띠)
    function shZuluHut(def, x, z, rot, s) {
      s = s || 1; const g = new T.Group();
      const grass = new T.MeshStandardMaterial({ color: '#c49a5a', roughness: 0.97 });
      const grassD = new T.MeshStandardMaterial({ color: '#9c763f', roughness: 0.97 });
      const band = new T.MeshStandardMaterial({ color: '#e8c98a', roughness: 0.9 });
      const wall = new T.Mesh(new T.CylinderGeometry(1.55, 1.65, 1.05, 16), new T.MeshStandardMaterial({ color: '#b98d5e', roughness: 0.95 })); wall.position.y = 0.52; g.add(wall);
      const dome = new T.Mesh(new T.SphereGeometry(1.78, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), grass); dome.scale.y = 1.05; dome.position.y = 0.95; g.add(dome);
      const topknot = new T.Mesh(new T.ConeGeometry(0.34, 0.5, 10), grassD); topknot.position.y = 2.92; g.add(topknot);
      for (const yy of [1.28, 1.86]) { const ring = new T.Mesh(new T.TorusGeometry(1.43 - (yy - 1.28) * 0.35, 0.06, 5, 20), band); ring.rotation.x = Math.PI / 2; ring.position.y = yy; g.add(ring); }
      const door = new T.Mesh(new T.BoxGeometry(0.78, 1.28, 0.25), new T.MeshStandardMaterial({ color: '#4a3520', roughness: 0.9 })); door.position.set(0, 0.68, 1.42); g.add(door);
      const lint = new T.Mesh(new T.BoxGeometry(1.02, 0.12, 0.32), grassD); lint.position.set(0, 1.36, 1.42); g.add(lint);
      g.scale.setScalar(s); g.position.set(x, def.heightAt(x, z) - 0.05, z); g.rotation.y = rot || 0; def.root.add(g);
      shAddCollider(def, x, z, 1.75 * s, 'zuluhut');
      return g;
    }
    // 줄루 소가죽 방패 장식 — 기둥 위 타원 방패(밝은 테두리·검은 중심)
    function shZuluShield(def, x, z, rot, cols) {
      const g = new T.Group(); const wood = new T.MeshStandardMaterial({ color: '#6b4c30', roughness: 0.9 });
      const post = new T.Mesh(new T.CylinderGeometry(0.06, 0.08, 2.1, 6), wood); post.position.y = 1.05; g.add(post);
      const cA = (cols && cols[0]) || '#f4ead2', cB = (cols && cols[1]) || '#2a2a2a';
      const sh = new T.Mesh(new T.SphereGeometry(0.42, 14, 10), new T.MeshStandardMaterial({ color: '#7a4a2a', roughness: 0.86 })); sh.scale.set(0.9, 1.25, 0.16); sh.position.set(0, 1.58, 0.10); g.add(sh);
      const sh2 = new T.Mesh(new T.SphereGeometry(0.30, 12, 8), new T.MeshStandardMaterial({ color: cA, roughness: 0.85 })); sh2.scale.set(0.85, 1.25, 0.16); sh2.position.set(0, 1.58, 0.14); g.add(sh2);
      const sh3 = new T.Mesh(new T.SphereGeometry(0.16, 10, 8), new T.MeshStandardMaterial({ color: cB, roughness: 0.85 })); sh3.scale.set(0.8, 1.3, 0.16); sh3.position.set(0, 1.58, 0.18); g.add(sh3);
      g.position.set(x, def.heightAt(x, z) - 0.04, z); g.rotation.y = rot || 0; def.root.add(g);
      return g;
    }
    // 향신료/바닐라 자루 더미 — 삼베 자루에 알록달록 향신료 산
    function shSpiceSacks(def, x, z, n, seed) {
      let s = Math.floor((seed || 3) * 7919) + 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      const cols = ['#8a5a2a', '#c47a3a', '#3a2418', '#f2b21e', '#ff8a2e', '#b05a2a', '#e6c15a', '#7a3a5a'];
      for (let i = 0; i < n; i++) {
        const a = rnd() * Math.PI * 2, rr = rnd() * 1.4;
        const sx = x + Math.cos(a) * rr, sz = z + Math.sin(a) * rr * 0.8, ci = i % cols.length;
        const y = def.heightAt(sx, sz);
        const sack = new T.Mesh(new T.CylinderGeometry(0.34, 0.27, 0.5, 10), new T.MeshStandardMaterial({ color: '#c9a36a', roughness: 0.95 })); sack.position.set(sx, y + 0.25, sz); def.root.add(sack);
        const mound = new T.Mesh(new T.SphereGeometry(0.30, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshStandardMaterial({ color: cols[ci], roughness: 0.8, emissive: new T.Color(cols[ci]), emissiveIntensity: 0.16 })); mound.scale.y = 0.55; mound.position.set(sx, y + 0.48, sz); def.root.add(mound);
      }
    }
    // 마을 입구 '감귤 시장' 천막 노점 + 귤 바구니 (제주 전용)
    function shJejuTangerineStall(def, x, z, rot, sign, sub) {
      shFestStall(def, { x, z, rot, cols: ['#ff8a2e', '#ffd23e', '#2f8a4a'], sign: sign || 'JEJU GAMGYUL', sub: sub || '🍊 제주 감귤 시장', itemCols: ['#ff9226', '#ffb347', '#ffd23e'], pot: '#ff8a1e', pot2: '#ffe9c4' });
      const g = new T.Group();
      const y0 = def.heightAt(x, z);
      const right = [Math.cos(rot) * 1.75, -Math.sin(rot) * 1.75];
      for (let i = 0; i < 4; i++) shOrangeBasket(g, x + right[0] + (i % 2) * 0.5 - 0.25, y0 + 0.02, z + right[1] + Math.floor(i / 2) * 0.55, i * 0.4, 0.95);
      def.root.add(g);
    }

    /* ---------- shore island factory ---------- */
    function buildShoreIsland(cfg) {
      const def = { id: cfg.id, origin: cfg.origin, radius: 25.5, start: cfg.start, spots: [], spotMap: {}, birds: [], penguins: [], excl: [], props: cfg.props || [], oki: !!cfg.oki, tw: !!cfg.tw, scs: !!cfg.scs, ind: !!cfg.ind, za: !!cfg.za, sat: !!cfg.sat, satTone: cfg.satTone || '', cb: !!cfg.cb, cbTone: cfg.cbTone || '', epac: !!cfg.epac, epacTone: cfg.epacTone || '', spac: !!cfg.spac, spacTone: cfg.spacTone || '', redsoil: !!cfg.redsoil, extraCols: [] };
      def.heightAt = makeShoreHeight(cfg.seed, cfg.bumps);
      const root = new T.Group(); root.position.set(cfg.origin[0], 0, cfg.origin[1]); root.visible = false;
      shoreRoot.add(root); def.root = root;
      // exclusion zones (spots + props) are registered before painting/planting so grass stays off paths & props
      for (const sp of cfg.spots) shReserve(def, sp.x, sp.z, 2.0);
      for (const p of def.props) {
        if (p.t === 'pier') continue;
        if (p.t === 'wall') {
          for (let i = 0; i < p.pts.length - 1; i++) {
            const ax = p.pts[i][0], az = p.pts[i][1], bx = p.pts[i + 1][0], bz = p.pts[i + 1][1];
            const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 1.4));
            for (let k = 0; k <= n; k++) shReserve(def, ax + (bx - ax) * k / n, az + (bz - az) * k / n, 0.9);
          }
        } else shReserve(def, p.x, p.z, shPropRadius(p));
      }
      if (cfg.reserve) cfg.reserve(def);          // 7구간: 광장·축제 무대·둥지 등 큰 볼거리 자리를 미리 비워 둔다(풀·꽃·모래 지형)
      buildShoreTerrain(def, cfg.seed, cfg.paths, cfg.spots);
      for (const sp of cfg.spots) { addShoreSpot(def, sp); def.spots.push(sp); }
      shFlora(def, cfg.seed, { paths: cfg.paths, tufts: cfg.tufts, flowers: cfg.flowers });
      cfg.decorate(def);
      buildShoreColliders(def);
      def.fire = def.fire || null; def.beam = def.beam || null;
      def.glbBuild = shBuildProps;
      shoreDefs[cfg.id] = def;
      return def;
    }

    function shSpot(id, kind, icon, short, label, x, z, extra) {
      return Object.assign({ id, kind, icon, short, label, x, z, r: 2.7 }, extra || {});
    }

    /* ---------- JEJU (제주항 · 노을 · 야자수 · 돌담 · 감귤 가게 · 우물 · 노을 벤치 · 시바견) ---------- */
    buildShoreIsland({
      id: 'jeju', origin: [4200, 0], seed: 1.3,
      bumps: [[-10, -5, 0.55, 6], [9, -6, 0.6, 6], [10, 7, 0.3, 5]],
      paths: [[0, 23, 0, 9.5], [0, 9.5, 8.5, 6.0], [0, 9.5, -7.5, 6.5], [0, 9.5, -2.5, -3.5], [0, 9.5, 11.5, -2.5]],
      start: { x: 0, z: 10.5, yaw: 0 },
      spots: [
        shSpot('water', 'water', '💧', '우물 식수', '우물 식수 보급', -7.5, 6.5),
        shSpot('food', 'food', '🍊', '감귤 좌판', '감귤 좌판 보급', 8.5, 6.0),
        shSpot('heal', 'heal', '🌅', '노을 벤치', '해안 노을 벤치 명상', -2.5, -3.5, { aimYaw: -2.0, aimPitch: 0.08 }),
        shSpot('photo', 'photo', '📸', '방파제 포토', '방파제 포토 스팟', 11.5, -2.5),
      ],
      props: [
        { t: 'pier' },
        { t: 'well', x: -7.5, z: 4.2, h: 2.05, rot: -0.35 },
        { t: 'cottage', x: 8.6, z: 10.2, h: 4.2, face: [8.5, 6.0] },
        { t: 'bench', x: -2.5, z: -3.5, face: [1.14, -1.84], h: 1.02 },
        { t: 'pine', x: -11.5, z: 9.5, h: 5.4, rot: 0.4 },
        { t: 'pine', x: -10.8, z: -6.5, h: 5.0, rot: 1.2 },
        { t: 'pine', x: 13.4, z: -8.6, h: 5.2, rot: 2.1 },
        { t: 'pine', x: -12.8, z: -1.2, h: 4.8, rot: 0.3 },
        { t: 'pine', x: 6.6, z: -9.8, h: 5.2, rot: 1.7 },
        { t: 'pine', x: 15.4, z: 6.8, h: 5.2, rot: 2.8 },
        { t: 'pine', x: -5.6, z: 13.8, h: 5.6, rot: 1.1 },
        { t: 'pine', x: 11.8, z: 12.6, h: 5.0, rot: 2.4 },
        { t: 'pine', x: 1.5, z: -15.8, h: 5.6, rot: 0.8 },
        { t: 'pine', x: -15.8, z: -9.8, h: 5.2, rot: 1.9 },
        { t: 'pine', x: 15.6, z: 0.4, h: 4.7, rot: 0.2 },
        { t: 'shiba', x: 3.6, z: 9.9, h: 0.9, rot: 0.4 },
        { t: 'wall', pts: [[-9.8, 10.8], [-10.9, 5.6], [-10.3, 0.8], [-8.9, -2.2]], h: 0.78 },
        // 제주 특색 (v20270102-3): 돌하르방·초가·왕벚꽃·감귤 시장
        { t: 'dolhareubang', x: -3.1, z: 14.6, rot: 0.20, s: 0.86 },
        { t: 'dolhareubang', x: 3.1, z: 14.6, rot: -0.20, s: 0.86 },
        { t: 'thatch', x: 14.2, z: 14.0, rot: -2.35, s: 1.0 },
        { t: 'blossom', x: -8.2, z: 15.4, h: 4.4, s: 1 },
        { t: 'blossom', x: 7.4, z: -13.7, h: 4.0, s: 2 },
      ],
      decorate(def) {
        const rocks = shRingRocks(def, 11.3, 42);
        for (let i = 0; i < 9; i++) rocks.push({ x: 13.2 + i * 0.42, z: -4.8 - (i % 3) * 0.75, s: 0.95 + (i % 3) * 0.4 });
        rocks.push({ x: 14.8, z: -3.6, s: 1.5 }, { x: 10.4, z: -5.6, s: 1.05 }, { x: 15.4, z: 6.2, s: 1.0 });
        shRocks(def, rocks);
        shOrangeCrate(def.root, 5.9, def.heightAt(5.9, 9.2), 9.2, 0.3);
        shOrangeCrate(def.root, 11.4, def.heightAt(11.4, 9.2), 9.2, -0.35);
        shOrangeCrate(def.root, 7.3, def.heightAt(7.3, 7.9), 7.9, 1.1);
        // 제주 유채꽃 노란 밭 — 넓게 펼친 클러스터 (동선 밖)
        buildFlowerField(def.root, 77, -10.2, 1.8, 2.8, 2.0, 150, def.heightAt, null, 0.48);
        buildFlowerField(def.root, 78, 5.2, 0.6, 2.4, 1.7, 120, def.heightAt, null, 0.48);
        buildFlowerField(def.root, 79, -3.8, -9.6, 2.2, 1.6, 90, def.heightAt, null, 0.48);
        buildFlowerField(def.root, 80, 10.6, 1.4, 1.9, 1.4, 80, def.heightAt, null, 0.48);
        buildFlowerField(def.root, 81, -9.4, -6.4, 1.8, 1.3, 70, def.heightAt, null, 0.48);
        // 제주 감귤 시장 노점 + 귤 바구니 · 유채/왕벚꽃 축제 입구 아치와 가랜드
        shJejuTangerineStall(def, -13.2, 8.4, 1.42, 'JEJU GAMGYUL', '🍊 제주 감귤 시장');
        shFestArch(def, [-4.3, 2.6], [4.3, 2.6], { text: 'JEJU YUCHAE FESTIVAL', sub: '🌼 제주 유채꽃 · 왕벚꽃 축제', bg: '#c8661c', border: '#ffe066', h: 4.05, n: 15, cols: ['#ffe066', '#ffd23e', '#ff8ab0', '#ffffff', '#ffb347'] });
        shPennantLine(def, [-11.6, def.heightAt(-11.6, 6.6) + 4.6, 6.6], [11.6, def.heightAt(11.6, 6.6) + 4.6, 6.6], 1.05, 22, 0.42, ['#ffe066', '#ff8ab0', '#ffd23e', '#ffffff', '#ffb347'], 0.20);
        // distant Hallasan & oreum silhouettes — 완만한 방패형 능선
        const halla = makeShield(128, 52, '#5e7f76', '#9ab1b4', 4.4); halla.position.set(-120, -2.5, -175); def.root.add(halla);
        const ore = makeShield(30, 11, '#5d7c50', '#4a6d4c', 2.2); ore.position.set(-32, -1.2, -46); def.root.add(ore);
        def.yacht = makeShoreYacht(22, 27, 0.5); def.root.add(def.yacht.g);
        shAddGulls(def, 3, 0, -6, 20);
      },
    });

    /* ---------- SEONGSANPO (성산포 · 새벽 · 성산일출봉 실루엣 · 하얀 등대 · 한치 가게 · 약수터 · 일출 벤치) ---------- */
    buildShoreIsland({
      id: 'seongsan', origin: [5200, 0], seed: 2.4,
      bumps: [[9, -5, 0.55, 6], [-9, 5, 0.45, 5], [-7, -6, 0.35, 4]],
      paths: [[0, 23, 0, 9.5], [0, 9.5, -8.1, 6.0], [0, 9.5, 7.8, 6.2], [0, 9.5, -3.0, -3.5], [0, 9.5, 11.2, -2.5]],
      start: { x: 0, z: 10.5, yaw: 0 },
      spots: [
        shSpot('water', 'water', '💧', '약수터 식수', '약수터 식수 보급', 7.8, 6.2),
        shSpot('food', 'food', '🐟', '한치 좌판', '한치 어시장 좌판', -8.1, 6.0),
        shSpot('heal', 'heal', '🌅', '일출 벤치', '일출 벤치 새벽 명상', -3.0, -3.5, { aimYaw: -0.01, aimPitch: 0.15 }),
        shSpot('photo', 'photo', '📸', '해안 포토', '해안 절벽 포토 스팟', 11.2, -2.5),
      ],
      props: [
        { t: 'pier' },
        { t: 'well', x: 7.8, z: 3.9, h: 2.05, rot: 0.5 },
        { t: 'cottage', x: -10.4, z: 3.0, h: 4.2, face: [-8.1, 6.0] },
        { t: 'bench', x: -3.0, z: -3.5, face: [-3.05, -8.5], h: 1.02 },
        { t: 'lighthouse', x: 15.6, z: -9.8, h: 11.5, rot: 0.7 },
        { t: 'palm', x: -12.4, z: 9.6, h: 6.8, rot: 0.5 },
        { t: 'palm', x: 12.6, z: 8.6, h: 6.5, rot: 2.3 },
        { t: 'palm', x: -11.2, z: -4.6, h: 7.0, rot: 1.4 },
        { t: 'palm', x: 7.6, z: 12.8, h: 6.4, rot: 0.9 },
        { t: 'palm', x: -4.6, z: 14.2, h: 6.6, rot: 2.8 },
        { t: 'palm', x: 14.6, z: 13.4, h: 6.0, rot: 1.8 },
        { t: 'palm', x: 5.2, z: -11.8, h: 6.8, rot: 0.2 },
        { t: 'pine', x: -12.2, z: -10.2, h: 4.2, rot: 0.4 },
        { t: 'pine', x: -7.6, z: -12.6, h: 4.6, rot: 1.9 },
        { t: 'pine', x: 18.4, z: -5.0, h: 4.0, rot: 2.5 },
        { t: 'pine', x: 2.4, z: -14.0, h: 4.4, rot: 0.9 },
        { t: 'pine', x: -15.6, z: -6.6, h: 3.8, rot: 1.2 },
        // 제주 특색 (v20270102-3): 일출봉 광장 돌하르방·초가·왕벚꽃
        { t: 'dolhareubang', x: -3.2, z: 14.6, rot: 0.20, s: 0.84 },
        { t: 'dolhareubang', x: 3.2, z: 14.2, rot: -0.20, s: 0.84 },
        { t: 'thatch', x: -14.0, z: 13.6, rot: 2.5, s: 0.96 },
        { t: 'blossom', x: 8.6, z: -13.2, h: 4.2, s: 2 },
      ],
      decorate(def) {
        // 성산일출봉 실루엣 across a narrow bay
        const ilchul = shTuffCone(30, 26); ilchul.position.set(-12, -1.2, -135); def.root.add(ilchul);
        const skirt = makeLand(40, 3, '#d8c69c', '#7c9a72', 3.3); skirt.position.set(-12, -1.4, -135); def.root.add(skirt);
        const ore = makeLand(26, 12, '#82997a', '#5e8468', 6.3); ore.position.set(26, -1.4, -34); def.root.add(ore);
        const rocks = shRingRocks(def, 21.4, 42, [Math.atan2(-1, 0.6)]);
        for (let i = 0; i < 8; i++) rocks.push({ x: 12.8 + i * 0.4, z: -4.9 - (i % 3) * 0.7, s: 0.9 + (i % 3) * 0.38 });
        rocks.push({ x: 14.6, z: -4.1, s: 1.4 }, { x: 10.2, z: -5.6, s: 1.05 });
        shRocks(def, rocks);
        shFishTray(def.root, -7.0, def.heightAt(-7.0, 4.4), 4.4, 0.55);
        shOrangeCrate(def.root, -5.2, def.heightAt(-5.2, 4.6), 4.6, -0.25);
        // 성산 유채꽃 밭 + 귤 바구니 + 일출 축제 아치·가랜드
        buildFlowerField(def.root, 82, -11.0, -1.6, 2.3, 1.7, 120, def.heightAt, null, 0.48);
        buildFlowerField(def.root, 83, 11.2, -8.6, 2.0, 1.5, 96, def.heightAt, null, 0.48);
        buildFlowerField(def.root, 84, 3.4, 2.4, 1.9, 1.4, 80, def.heightAt, null, 0.48);
        shOrangeBasket(def.root, 5.6, def.heightAt(5.6, 8.4), 8.4, 0.4, 1.0);
        shOrangeBasket(def.root, -9.8, def.heightAt(-9.8, 9.4), 9.4, -0.5, 0.95);
        shFestArch(def, [-4.3, 2.6], [4.3, 2.6], { text: 'SEONGSAN ILCHUL FESTIVAL', sub: '🌅 성산일출봉 해맞이 축제', bg: '#1f6f9a', border: '#ffe066', h: 4.05, n: 15, cols: ['#ffe066', '#ffb347', '#ffffff', '#ff8ab0', '#7fd8e8'] });
        shPennantLine(def, [-11.4, def.heightAt(-11.4, 3.6) + 4.6, 3.6], [11.4, def.heightAt(11.4, 3.6) + 4.6, 3.6], 1.0, 22, 0.42, ['#ffe066', '#ffb347', '#ffffff', '#7fd8e8'], 0.20);
        def.yacht = makeShoreYacht(-20, 29, -0.55); def.root.add(def.yacht.g);
        shAddGulls(def, 4, 0, -22, 22);
      },
    });

    /* ---------- CHUJADO (추자도 · 해질녘 → 모닥불 별밤 · 소나무 절벽 · 하얀 등대 · 모닥불 쉼터 · 방어 어시장) ---------- */
    buildShoreIsland({
      id: 'chuja', origin: [6200, 0], seed: 3.7,
      bumps: [[-10, -4, 0.55, 6], [10, -4, 0.45, 5], [-10, 6, 0.35, 5]],
      paths: [[0, 23, 0, 9.5], [0, 9.5, -8.4, 5.2], [0, 9.5, 8.8, 2.5], [0, 9.5, 0, -3.2], [0, 9.5, 9.8, -4.2]],
      start: { x: 0, z: 10.5, yaw: 0 },
      spots: [
        shSpot('water', 'water', '💧', '등대 급수대', '등대 급수대 식수 보급', 8.8, 2.5),
        shSpot('food', 'food', '🐟', '방어 좌판', '방어 여울 좌판 보급', -8.4, 5.2),
        shSpot('heal', 'heal', '🔥', '모닥불 쉼터', '모닥불 쉼터 힐링', 0, -2.4, { aimYaw: -0.08, aimPitch: 0.15 }),
        shSpot('photo', 'photo', '📸', '절벽 전망대', '절벽 전망대 포토 스팟', 9.8, -4.2),
      ],
      props: [
        { t: 'pier' },
        { t: 'well', x: 10.4, z: 1.1, h: 2.05, rot: -0.7 },
        { t: 'cottage', x: -10.2, z: 3.0, h: 4.2, face: [-8.4, 5.2] },
        { t: 'campfire', x: 0, z: -6.6, h: 1.15 },
        { t: 'bench', x: 0, z: -2.4, face: [0, -6.6], h: 1.02 },
        { t: 'bench', x: -2.2, z: -4.5, face: [0, -6.6], h: 1.02 },
        { t: 'bench', x: 2.2, z: -4.4, face: [0, -6.6], h: 1.02 },
        { t: 'lighthouse', x: 15.0, z: -9.5, h: 12.0, rot: 0.5 },
        { t: 'pine', x: -11.8, z: -6.0, h: 4.6, rot: 0.4 },
        { t: 'pine', x: -9.0, z: -11.2, h: 5.0, rot: 1.3 },
        { t: 'pine', x: 8.6, z: -12.8, h: 4.8, rot: 2.0 },
        { t: 'pine', x: -14.6, z: 6.0, h: 4.2, rot: 1.9 },
        { t: 'pine', x: 14.8, z: 6.6, h: 4.4, rot: 2.6 },
        { t: 'pine', x: 5.0, z: 11.8, h: 4.2, rot: 0.3 },
        { t: 'pine', x: -4.6, z: 14.6, h: 4.4, rot: 2.9 },
        { t: 'palm', x: -12.8, z: 11.4, h: 5.8, rot: 0.6 },
        { t: 'palm', x: 12.8, z: 11.2, h: 5.6, rot: 2.2 },
        { t: 'wall', pts: [[-5.4, -9.2], [-1.8, -10.0], [1.8, -10.0], [5.4, -9.2]], h: 0.74 },
        // 제주 특색 (v20270102-3): 돌하르방·초가
        { t: 'dolhareubang', x: -3.0, z: 14.2, rot: 0.20, s: 0.82 },
        { t: 'dolhareubang', x: 3.0, z: 14.6, rot: -0.20, s: 0.82 },
        { t: 'thatch', x: 13.6, z: 14.4, rot: -2.3, s: 0.94 },
      ],
      decorate(def) {
        // pine cliffs behind the island
        const c1 = makeLand(18, 15, '#5f5a52', '#48664f', 8.1); c1.position.set(-25, -2.2, -20); def.root.add(c1);
        const c2 = makeLand(16, 13, '#5f5a52', '#47654e', 9.4); c2.position.set(24, -2.2, -21); def.root.add(c2);
        const c3 = makeLand(12, 9, '#615c54', '#4c6a52', 10.2); c3.position.set(-29, -1.8, 4); def.root.add(c3);
        const rocks = shRingRocks(def, 31.7, 40);
        for (let i = 0; i < 8; i++) rocks.push({ x: 11.2 + i * 0.42, z: -6.0 - (i % 3) * 0.7, s: 0.9 + (i % 3) * 0.36 });
        rocks.push({ x: 13.4, z: -5.4, s: 1.35 }, { x: 8.8, z: -6.6, s: 1.0 });
        shRocks(def, rocks);
        shFishTray(def.root, -7.0, def.heightAt(-7.0, 4.2), 4.2, 0.5);
        shOrangeCrate(def.root, -5.0, def.heightAt(-5.0, 4.2), 4.2, -0.2);
        // 추자도 별밤 축제 — 따뜻한 천등 몇 개가 밤하늘로 오르고, 유채꽃 밭과 귤 바구니
        buildFlowerField(def.root, 85, 9.6, -7.4, 1.9, 1.5, 84, def.heightAt, null, 0.48);
        buildFlowerField(def.root, 86, -10.6, 1.2, 1.8, 1.4, 76, def.heightAt, null, 0.48);
        shOrangeBasket(def.root, 6.2, def.heightAt(6.2, 7.4), 7.4, 0.6, 0.95);
        shFestArch(def, [-4.2, 2.6], [4.2, 2.6], { text: 'CHUJADO STAR NIGHT', sub: '🔥 추자도 별밤 · 모닥불 축제', bg: '#1f3a7a', border: '#ffe066', h: 4.0, n: 14, cols: ['#ffe066', '#ffb347', '#ffffff', '#9a5be0'] });
        shSkyLanterns(def, 0, -14, 7, 5.3);
        def.yacht = makeShoreYacht(-20, 30, -0.5); def.root.add(def.yacht.g);
        shAddGulls(def, 3, 0, -6, 20);
      },
    });

    /* ---------- NAHA (나하항 · 2구간 출발 · 시콰사 주스 · 오키나와 소바 · 에메랄드 해변 · 등대 전망대) ---------- */
    buildShoreIsland({
      id: 'naha', origin: [7200, 0], seed: 4.3, oki: true,
      bumps: [[-10, -5, 0.5, 6], [9, -6, 0.55, 6], [10, 7, 0.28, 5]],
      paths: [[0, 23, 0, 9.5], [0, 9.5, 8.2, 6.2], [0, 9.5, -7.4, 6.4], [0, 9.5, -2.6, -3.4], [0, 9.5, 11.0, -2.4]],
      start: { x: 0, z: 10.5, yaw: 0 },
      spots: [
        shSpot('water', 'water', '\ud83e\udd64', '시콰사 주스', '시콰사 주스 식수 보급', -7.4, 6.4),
        shSpot('food', 'food', '\ud83c\udf5c', '오키나와 소바', '오키나와 소바 보급', 8.2, 6.2),
        shSpot('heal', 'heal', '\ud83c\udfd6\ufe0f', '에메랄드 해변', '에메랄드 해변 힐링', -2.6, -3.4, { aimYaw: -2.0, aimPitch: 0.05 }),
        shSpot('photo', 'photo', '\ud83d\udcf8', '등대 전망대', '등대 전망대 포토 스팟', 11.0, -2.4),
      ],
      props: [
        { t: 'pier' },
        { t: 'well', x: -7.4, z: 4.2, h: 2.05, rot: -0.35 },
        { t: 'cottage', x: 8.4, z: 10.2, h: 4.2, face: [8.2, 6.2] },
        { t: 'bench', x: -2.6, z: -3.4, face: [1.14, -1.84], h: 1.02 },
        { t: 'lighthouse', x: 15.4, z: -9.8, h: 11.5, rot: 0.7 },
        { t: 'palm', x: -11.5, z: 9.5, h: 7.2, rot: 0.4 },
        { t: 'palm', x: -10.8, z: -6.5, h: 6.6, rot: 1.2 },
        { t: 'palm', x: 13.4, z: -6.6, h: 6.9, rot: 2.1 },
        { t: 'palm', x: -12.8, z: -1.2, h: 6.4, rot: 0.3 },
        { t: 'palm', x: 6.6, z: -9.8, h: 6.8, rot: 1.7 },
        { t: 'palm', x: 15.4, z: 6.8, h: 6.8, rot: 2.8 },
        { t: 'palm', x: -5.6, z: 13.8, h: 7.4, rot: 1.1 },
        { t: 'palm', x: 11.8, z: 12.6, h: 6.4, rot: 2.4 },
        { t: 'palm', x: 1.5, z: -15.8, h: 7.2, rot: 0.8 },
        { t: 'palm', x: -15.8, z: -9.8, h: 6.8, rot: 1.9 },
        { t: 'palm', x: 15.6, z: 0.4, h: 6.0, rot: 0.2 },
        { t: 'palm', x: -16.4, z: 4.2, h: 7.0, rot: 1.5 },
        { t: 'palm', x: -6.8, z: -13.4, h: 6.6, rot: 2.6 },
        { t: 'palm', x: 9.2, z: -13.6, h: 7.0, rot: 0.9 },
        { t: 'shiba', x: 3.6, z: 9.9, h: 0.9, rot: 0.4 },
        { t: 'wall', pts: [[-9.8, 10.8], [-10.9, 5.6], [-10.3, 0.8], [-8.9, -2.2]], h: 0.78 },
        // 오키나와 특색 (v20270102-3): 류큐 붉은 기와 성문(슈리몬) + 시사 두 마리
        { t: 'ryugate', x: 0, z: -8.6, rot: 0, sign: 'SHUREIMON', sub: '류큐 붉은 기와 성문 · 슈리몬', span: 2.05, h: 3.5 },
        { t: 'shisa', x: -3.5, z: -6.6, rot: 0.42, s: 1.12 },
        { t: 'shisa', x: 3.5, z: -6.6, rot: -0.42, s: 1.12, tone: '#f2d7b0' },
      ],
      decorate(def) {
        const rocks = shRingRocks(def, 14.2, 42);
        for (let i = 0; i < 9; i++) rocks.push({ x: 12.6 + i * 0.42, z: -4.6 - (i % 3) * 0.75, s: 0.95 + (i % 3) * 0.4 });
        rocks.push({ x: 14.4, z: -3.4, s: 1.5 }, { x: 10.0, z: -5.4, s: 1.05 }, { x: 15.2, z: 6.2, s: 1.0 });
        shRocks(def, rocks);
        shOrangeCrate(def.root, 5.9, def.heightAt(5.9, 9.2), 9.2, 0.3);
        shOrangeCrate(def.root, 11.2, def.heightAt(11.2, 9.2), 9.2, -0.35);
        shFishTray(def.root, 7.1, def.heightAt(7.1, 8.0), 8.0, 1.1);
        // 오키나와 에이사 축제 — 빨강·금색 등불 줄과 축제 입구 아치 + 시콰사·소바 포장마차 천막
        shFestArch(def, [-4.4, 2.6], [4.4, 2.6], { text: 'OKINAWA EISA', sub: '🥁 오키나와 에이사 축제', bg: '#b5352a', border: '#ffd23e', h: 4.05, n: 16, cols: ['#e23c2a', '#ffd23e', '#ffffff', '#ff8a2e'] });
        shFestStall(def, { x: -12.6, z: 8.2, rot: 1.42, cols: ['#c8322a', '#ffd23e', '#1f7a4a'], sign: 'SHIKUWASA', sub: '🥤 시콰사 주스 포장마차', itemCols: ['#ff8a2e', '#ffd23e', '#8fd14a'], pot: '#ff9a2e', pot2: '#ffe9b0' });
        shFestStall(def, { x: 12.8, z: 7.8, rot: -1.42, cols: ['#c8322a', '#ffd23e', '#0f5f9a'], sign: 'OKINAWA SOBA', sub: '🍜 오키나와 소바 노점', itemCols: ['#f2d7a0', '#c8322a', '#4fa84a'], pot: '#9a3a2a', pot2: '#ffe9c4' });
        buildLanternStrings(def.root, [
          { a: [-9.6, def.heightAt(-9.6, 3.6) + 4.75, 3.6], b: [9.6, def.heightAt(9.6, 3.6) + 4.75, 3.6], n: 8, sag: 0.9, size: 0.22, pole: true, baseA: def.heightAt(-9.6, 6.4), baseB: def.heightAt(9.6, 6.4), cols: ['#e23c2a', '#ffd23e', '#ff8a2e', '#c8322a'] },
          { a: [-7.0, def.heightAt(-7.0, -2.2) + 4.85, -2.2], b: [7.0, def.heightAt(7.0, -2.2) + 4.85, -2.2], n: 8, sag: 0.95, size: 0.23, pole: true, baseA: def.heightAt(-7.0, -2.2), baseB: def.heightAt(7.0, -2.2), cols: ['#e23c2a', '#ffd23e', '#c8322a', '#ff8a2e'] },
        ], 44.7, def.extraCols);
        // distant green hills across the emerald bay
        const hill = makeLand(90, 40, '#6fa87a', '#8fc29a', 4.4, true); hill.position.set(-120, -2.5, -175); def.root.add(hill);
        const cay = makeLand(26, 6, '#f0e8d0', '#8fce94', 2.2); cay.position.set(-34, -1.2, -50); def.root.add(cay);
        def.yacht = makeShoreYacht(22, 27, 0.5); def.root.add(def.yacht.g);
        shAddGulls(def, 3, 0, -6, 20);
      },
    });

    /* ---------- ZAMAMI (자마미섬 · 시콰사 소다 · 오키나와 소바 · 후루자마미 해변 · 전망대) ---------- */
    buildShoreIsland({
      id: 'zamami', origin: [8200, 0], seed: 5.6, oki: true,
      bumps: [[9, -5, 0.5, 6], [-9, 5, 0.42, 5], [-7, -6, 0.32, 4]],
      paths: [[0, 23, 0, 9.5], [0, 9.5, -8.1, 6.0], [0, 9.5, 7.8, 6.2], [0, 9.5, -3.0, -3.5], [0, 9.5, 11.2, -2.5]],
      start: { x: 0, z: 10.5, yaw: 0 },
      spots: [
        shSpot('water', 'water', '\ud83e\udd64', '시콰사 소다', '시콰사 소다 식수 보급', 7.8, 6.2),
        shSpot('food', 'food', '\ud83c\udf5c', '오키나와 소바', '오키나와 소바 보급', -8.1, 6.0),
        shSpot('heal', 'heal', '\ud83c\udfd6\ufe0f', '후루자마미 해변', '후루자마미 해변 힐링', -3.0, -3.5, { aimYaw: -0.01, aimPitch: 0.12 }),
        shSpot('photo', 'photo', '\ud83d\udcf8', '전망대 포토', '전망대 포토 스팟', 11.2, -2.5),
      ],
      props: [
        { t: 'pier' },
        { t: 'well', x: 7.8, z: 3.9, h: 2.05, rot: 0.5 },
        { t: 'cottage', x: -10.4, z: 3.0, h: 4.2, face: [-8.1, 6.0] },
        { t: 'bench', x: -3.0, z: -3.5, face: [-3.05, -8.5], h: 1.02 },
        { t: 'lighthouse', x: 15.6, z: -9.8, h: 11.5, rot: 0.7 },
        { t: 'palm', x: -12.4, z: 9.6, h: 7.0, rot: 0.5 },
        { t: 'palm', x: 12.6, z: 8.6, h: 6.8, rot: 2.3 },
        { t: 'palm', x: -11.2, z: -4.6, h: 7.2, rot: 1.4 },
        { t: 'palm', x: 7.6, z: 12.8, h: 6.6, rot: 0.9 },
        { t: 'palm', x: -4.6, z: 14.2, h: 6.8, rot: 2.8 },
        { t: 'palm', x: 14.6, z: 13.4, h: 6.2, rot: 1.8 },
        { t: 'palm', x: 5.2, z: -11.8, h: 7.0, rot: 0.2 },
        { t: 'palm', x: -12.6, z: -10.4, h: 6.6, rot: 0.4 },
        { t: 'palm', x: -7.2, z: -12.8, h: 7.0, rot: 1.9 },
        { t: 'palm', x: 18.0, z: -5.4, h: 6.4, rot: 2.5 },
        { t: 'palm', x: 2.4, z: -14.2, h: 6.8, rot: 0.9 },
        { t: 'palm', x: -15.6, z: -6.6, h: 6.4, rot: 1.2 },
        { t: 'palm', x: -16.2, z: 2.6, h: 6.8, rot: 2.2 },
        { t: 'palm', x: 10.2, z: -8.4, h: 7.2, rot: 1.1 },
        { t: 'palm', x: -9.4, z: 12.8, h: 6.4, rot: 0.7 },
        { t: 'shiba', x: 3.2, z: 9.6, h: 0.9, rot: 0.7 },
        // 오키나와 특색 (v20270102-3): 류큐 성문 + 시사 (작은 섬 축제)
        { t: 'ryugate', x: 0, z: -8.4, rot: 0, sign: 'ZAMAMI FESTIVAL', sub: '류큐 붉은 기와 성문 · 자마미 축제', span: 1.75, h: 3.1 },
        { t: 'shisa', x: -3.1, z: -6.4, rot: 0.4, s: 0.96 },
        { t: 'shisa', x: 3.1, z: -6.4, rot: -0.4, s: 0.96, tone: '#f2d7b0' },
      ],
      decorate(def) {
        const ilchul = makeLand(30, 22, '#6aa85c', '#3d8262', 3.3); ilchul.position.set(-12, -1.4, -135); def.root.add(ilchul);
        const skirt = makeLand(40, 3, '#f4ecd6', '#7fc490', 3.3); skirt.position.set(-12, -1.4, -135); def.root.add(skirt);
        const ore = makeLand(26, 10, '#76ad68', '#55926c', 6.3); ore.position.set(26, -1.4, -34); def.root.add(ore);
        const rocks = shRingRocks(def, 15.7, 42, [Math.atan2(-1, 0.6)]);
        for (let i = 0; i < 8; i++) rocks.push({ x: 12.8 + i * 0.4, z: -4.9 - (i % 3) * 0.7, s: 0.9 + (i % 3) * 0.38 });
        rocks.push({ x: 14.6, z: -4.1, s: 1.4 }, { x: 10.2, z: -5.6, s: 1.05 });
        shRocks(def, rocks);
        shFishTray(def.root, -7.0, def.heightAt(-7.0, 4.4), 4.4, 0.55);
        shOrangeCrate(def.root, -5.2, def.heightAt(-5.2, 4.6), 4.6, -0.25);
        // 자마미 에이사 등불 줄 + 시콰사 포장마차
        shFestStall(def, { x: -12.0, z: 7.6, rot: 1.42, cols: ['#c8322a', '#ffd23e', '#1f7a4a'], sign: 'SHIKUWASA', sub: '🥤 시콰사 주스 포장마차', itemCols: ['#ff8a2e', '#ffd23e', '#8fd14a'], pot: '#ff9a2e', pot2: '#ffe9b0' });
        buildLanternStrings(def.root, [
          { a: [-9.2, def.heightAt(-9.2, 5.8) + 4.1, 5.8], b: [9.2, def.heightAt(9.2, 5.8) + 4.1, 5.8], n: 7, sag: 0.85, size: 0.22, pole: true, baseA: def.heightAt(-9.2, 5.8), baseB: def.heightAt(9.2, 5.8), cols: ['#e23c2a', '#ffd23e', '#c8322a', '#ff8a2e'] },
          { a: [-6.4, def.heightAt(-6.4, -2.4) + 4.2, -2.4], b: [6.4, def.heightAt(6.4, -2.4) + 4.2, -2.4], n: 7, sag: 0.9, size: 0.22, pole: true, baseA: def.heightAt(-6.4, -2.4), baseB: def.heightAt(6.4, -2.4), cols: ['#e23c2a', '#ffd23e', '#c8322a', '#ff8a2e'] },
        ], 54.8, def.extraCols);
        def.yacht = makeShoreYacht(-20, 29, -0.55); def.root.add(def.yacht.g);
        shAddGulls(def, 4, 0, -22, 22);
      },
    });

    /* ---------- ISHIGAKI (이시가키섬 · 2구간 최종 목적지 · 시콰사 주스 · 이시가키 소바 · 에메랄드 해변 · 등대 전망대) ---------- */
    buildShoreIsland({
      id: 'ishigaki', origin: [9200, 0], seed: 6.8, oki: true,
      bumps: [[-10, -4, 0.5, 6], [10, -4, 0.45, 5], [-10, 6, 0.35, 5]],
      paths: [[0, 23, 0, 9.5], [0, 9.5, -8.4, 5.2], [0, 9.5, 8.8, 2.5], [0, 9.5, 0, -3.2], [0, 9.5, 9.8, -4.2]],
      start: { x: 0, z: 10.5, yaw: 0 },
      spots: [
        shSpot('water', 'water', '\ud83e\udd64', '시콰사 주스', '시콰사 주스 식수 보급', 8.8, 2.5),
        shSpot('food', 'food', '\ud83c\udf5c', '이시가키 소바', '이시가키 소바 보급', -8.4, 5.2),
        shSpot('heal', 'heal', '\ud83c\udfd6\ufe0f', '에메랄드 해변', '에메랄드 해변 힐링', 0, -3.0, { aimYaw: -0.08, aimPitch: 0.12 }),
        shSpot('photo', 'photo', '\ud83d\udcf8', '등대 전망대', '등대 전망대 포토 스팟', 9.8, -4.2),
      ],
      props: [
        { t: 'pier' },
        { t: 'well', x: 8.8, z: 0.8, h: 2.05, rot: -0.7 },
        { t: 'cottage', x: -10.2, z: 2.4, h: 4.2, face: [-8.4, 5.2] },
        { t: 'bench', x: 0, z: -3.0, face: [0, -7.2], h: 1.02 },
        { t: 'bench', x: -2.2, z: -5.0, face: [0, -7.2], h: 1.02 },
        { t: 'bench', x: 2.2, z: -4.9, face: [0, -7.2], h: 1.02 },
        { t: 'lighthouse', x: 15.0, z: -9.5, h: 12.0, rot: 0.5 },
        { t: 'palm', x: -11.8, z: -6.0, h: 6.8, rot: 0.4 },
        { t: 'palm', x: -9.0, z: -11.2, h: 7.2, rot: 1.3 },
        { t: 'palm', x: 8.6, z: -12.8, h: 7.0, rot: 2.0 },
        { t: 'palm', x: -14.6, z: 6.0, h: 6.4, rot: 1.9 },
        { t: 'palm', x: 14.8, z: 6.6, h: 6.6, rot: 2.6 },
        { t: 'palm', x: 5.0, z: 11.8, h: 6.4, rot: 0.3 },
        { t: 'palm', x: -4.6, z: 14.6, h: 6.6, rot: 2.9 },
        { t: 'palm', x: -12.8, z: 11.4, h: 6.8, rot: 0.6 },
        { t: 'palm', x: 12.8, z: 11.2, h: 6.6, rot: 2.2 },
        { t: 'palm', x: -15.4, z: 0.4, h: 7.0, rot: 1.0 },
        { t: 'palm', x: 15.8, z: 12.2, h: 6.2, rot: 0.5 },
        { t: 'palm', x: -6.4, z: -14.4, h: 7.0, rot: 1.6 },
        { t: 'palm', x: 3.0, z: -15.2, h: 6.6, rot: 2.4 },
        { t: 'shiba', x: 3.4, z: 9.8, h: 0.9, rot: 0.4 },
        { t: 'wall', pts: [[-5.8, -8.6], [-1.8, -9.4], [1.8, -9.4], [5.8, -8.6]], h: 0.74 },
        // 오키나와 특색 (v20270102-3): 류큐 성문 + 시사
        { t: 'ryugate', x: 0, z: -8.6, rot: 0, sign: 'ISHIGAKI FESTIVAL', sub: '류큐 붉은 기와 성문 · 이시가키 축제', span: 1.9, h: 3.3 },
        { t: 'shisa', x: -3.2, z: -6.4, rot: 0.4, s: 1.02 },
        { t: 'shisa', x: 3.2, z: -6.4, rot: -0.4, s: 1.02, tone: '#f2d7b0' },
      ],
      decorate(def) {
        const c1 = makeLand(18, 14, '#5aa064', '#3d8460', 8.1); c1.position.set(-25, -2.2, -20); def.root.add(c1);
        const c2 = makeLand(16, 12, '#5ea462', '#3d8460', 9.4); c2.position.set(24, -2.2, -21); def.root.add(c2);
        const c3 = makeLand(12, 8, '#5fa062', '#428a64', 10.2); c3.position.set(-29, -1.8, 4); def.root.add(c3);
        const rocks = shRingRocks(def, 16.9, 40);
        for (let i = 0; i < 8; i++) rocks.push({ x: 11.2 + i * 0.42, z: -6.0 - (i % 3) * 0.7, s: 0.9 + (i % 3) * 0.36 });
        rocks.push({ x: 13.4, z: -5.4, s: 1.35 }, { x: 8.8, z: -6.6, s: 1.0 });
        shRocks(def, rocks);
        shFishTray(def.root, -7.0, def.heightAt(-7.0, 4.2), 4.2, 0.5);
        shOrangeCrate(def.root, -5.0, def.heightAt(-5.0, 4.2), 4.2, -0.2);
        // 이시가키 에이사 축제 — 아치 + 등불 줄 + 소바·시콰사 포장마차
        shFestArch(def, [-4.3, 2.6], [4.3, 2.6], { text: 'ISHIGAKI EISA', sub: '🥁 이시가키 에이사 축제', bg: '#b5352a', border: '#ffd23e', h: 4.05, n: 15, cols: ['#e23c2a', '#ffd23e', '#ffffff', '#ff8a2e'] });
        shFestStall(def, { x: 12.4, z: 8.0, rot: -1.42, cols: ['#c8322a', '#ffd23e', '#0f5f9a'], sign: 'ISHIGAKI SOBA', sub: '🍜 이시가키 소바 노점', itemCols: ['#f2d7a0', '#c8322a', '#4fa84a'], pot: '#9a3a2a', pot2: '#ffe9c4' });
        buildLanternStrings(def.root, [
          { a: [-9.4, def.heightAt(-9.4, 3.6) + 4.2, 3.6], b: [9.4, def.heightAt(9.4, 3.6) + 4.2, 3.6], n: 8, sag: 0.9, size: 0.22, pole: true, baseA: def.heightAt(-9.4, 6.2), baseB: def.heightAt(9.4, 6.2), cols: ['#e23c2a', '#ffd23e', '#c8322a', '#ff8a2e'] },
        ], 64.9, def.extraCols);
        def.yacht = makeShoreYacht(-20, 30, -0.5); def.root.add(def.yacht.g);
        shAddGulls(def, 3, 0, -6, 20);
      },
    });

    /* ---------- HUALIEN (화롄항 · 3구간 출발 · 우롱 밀크티 · 루로우판 · 태평양 절벽 전망 · 화롄 등대 포토) ---------- */
    buildShoreIsland({
      id: 'hualien', origin: [10200, 0], seed: 7.3, oki: true, tw: true,
      bumps: [[-10, -5, 0.5, 6], [9, -6, 0.55, 6], [10, 7, 0.28, 5]],
      paths: [[0, 23, 0, 9.5], [0, 9.5, 8.2, 6.2], [0, 9.5, -7.4, 6.4], [0, 9.5, -2.6, -3.4], [0, 9.5, 11.0, -2.4]],
      start: { x: 0, z: 10.5, yaw: 0 },
      spots: [
        shSpot('water', 'water', '\ud83e\uddcb', '우롱 밀크티', '우롱 밀크티 식수 보급', -7.4, 6.4),
        shSpot('food', 'food', '\ud83c\udf71', '루로우판', '화롄 루로우판 보급', 8.2, 6.2),
        shSpot('heal', 'heal', '\ud83c\udf0a', '태평양 절벽 전망', '태평양 절벽 파도 전망 힐링', -2.6, -3.4, { aimYaw: -2.0, aimPitch: 0.09 }),
        shSpot('photo', 'photo', '\ud83d\udcf8', '화롄 등대 포토', '화롄 등대 포토 스팟', 11.0, -2.4),
      ],
      props: [
        { t: 'pier' },
        { t: 'well', x: -7.4, z: 4.2, h: 2.05, rot: -0.35 },
        { t: 'cottage', x: 8.4, z: 10.2, h: 4.2, face: [8.2, 6.2] },
        { t: 'bench', x: -2.6, z: -3.4, face: [1.14, -1.84], h: 1.02 },
        { t: 'lighthouse', x: 15.4, z: -9.8, h: 12.5, rot: 0.7 },
        { t: 'palm', x: -11.5, z: 9.5, h: 7.2, rot: 0.4 },
        { t: 'palm', x: -10.8, z: -6.5, h: 6.6, rot: 1.2 },
        { t: 'palm', x: 13.4, z: -6.6, h: 6.9, rot: 2.1 },
        { t: 'palm', x: -12.8, z: -1.2, h: 6.4, rot: 0.3 },
        { t: 'palm', x: 6.6, z: -9.8, h: 6.8, rot: 1.7 },
        { t: 'palm', x: 15.4, z: 6.8, h: 6.8, rot: 2.8 },
        { t: 'palm', x: -5.6, z: 13.8, h: 7.4, rot: 1.1 },
        { t: 'palm', x: 11.8, z: 12.6, h: 6.4, rot: 2.4 },
        { t: 'palm', x: 1.5, z: -15.8, h: 7.2, rot: 0.8 },
        { t: 'palm', x: -15.8, z: -9.8, h: 6.8, rot: 1.9 },
        { t: 'palm', x: 15.6, z: 0.4, h: 6.0, rot: 0.2 },
        { t: 'palm', x: -16.4, z: 4.2, h: 7.0, rot: 1.5 },
        { t: 'palm', x: -6.8, z: -13.4, h: 6.6, rot: 2.6 },
        { t: 'palm', x: 9.2, z: -13.6, h: 7.0, rot: 0.9 },
        { t: 'shiba', x: 3.6, z: 9.9, h: 0.9, rot: 0.4 },
        { t: 'wall', pts: [[-9.8, 10.8], [-10.9, 5.6], [-10.3, 0.8], [-8.9, -2.2]], h: 0.78 },
      ],
      decorate(def) {
        const rocks = shRingRocks(def, 17.3, 42);
        for (let i = 0; i < 9; i++) rocks.push({ x: 12.6 + i * 0.42, z: -4.6 - (i % 3) * 0.75, s: 0.95 + (i % 3) * 0.4 });
        rocks.push({ x: 14.4, z: -3.4, s: 1.5 }, { x: 10.0, z: -5.4, s: 1.05 }, { x: 15.2, z: 6.2, s: 1.0 });
        shRocks(def, rocks);
        shFishTray(def.root, 7.1, def.heightAt(7.1, 8.0), 8.0, 1.1);
        shOrangeCrate(def.root, 5.9, def.heightAt(5.9, 9.2), 9.2, 0.3);
        // towering Pacific cliff wall across the bay — 회백 대리석 절벽
        const cliff = makeLand(92, 62, '#849390', '#e0e5dd', 4.9, true); cliff.position.set(-118, -2.5, -178); def.root.add(cliff);
        const cliff2 = makeLand(40, 24, '#8c9a96', '#d8ded6', 8.3, true); cliff2.position.set(48, -1.8, -120); def.root.add(cliff2);
        // 타이완 특색 (v20270102-3): 화롄 야시장 부스 + 붉은 제등 줄 + 하늘로 오르는 천등
        shFestArch(def, [-4.3, 2.6], [4.3, 2.6], { text: 'HUALIEN NIGHT MARKET', sub: '🏮 화롄 야시장 · 붉은 제등', bg: '#a8261c', border: '#ffd23e', h: 4.05, n: 15, cols: ['#e23c2a', '#ffd23e', '#ffffff', '#ff8a2e'] });
        shFestStall(def, { x: -12.4, z: 8.0, rot: 1.42, cols: ['#a8261c', '#ffd23e', '#1f7a4a'], sign: 'BUBBLE TEA', sub: '🧋 화롄 버블티', itemCols: ['#c88a4a', '#ffe9c4', '#7a4a2a'], pot: '#a8261c', pot2: '#ffe9c4' });
        shFestStall(def, { x: 12.6, z: 7.6, rot: -1.42, cols: ['#a8261c', '#ffd23e', '#0f5f9a'], sign: 'LU ROU FAN', sub: '🍱 화롄 루로우판', itemCols: ['#c86a2a', '#ffe0a0', '#4fa84a'], pot: '#8a3a1a', pot2: '#ffe9c4' });
        buildLanternStrings(def.root, [
          { a: [-9.6, def.heightAt(-9.6, 3.6) + 4.75, 3.6], b: [9.6, def.heightAt(9.6, 3.6) + 4.75, 3.6], n: 9, sag: 0.9, size: 0.23, pole: true, baseA: def.heightAt(-9.6, 6.2), baseB: def.heightAt(9.6, 6.2), cols: ['#e23c2a', '#ffd23e', '#c8322a'] },
        ], 74.6, def.extraCols);
        shSkyLanterns(def, 0, -12, 6, 7.7);
        def.yacht = makeShoreYacht(22, 27, 0.5); def.root.add(def.yacht.g);
        shAddGulls(def, 3, 0, -6, 20);
      },
    });

    /* ---------- KEELUNG (지룽항 · 버블티 · 지룽 야시장 만두 · 지룽항 노을 · 지룽 등대 포토) ---------- */
    buildShoreIsland({
      id: 'keelung', origin: [11200, 0], seed: 8.6, oki: true, tw: true,
      bumps: [[9, -5, 0.5, 6], [-9, 5, 0.42, 5], [-7, -6, 0.32, 4]],
      paths: [[0, 23, 0, 9.5], [0, 9.5, -8.1, 6.0], [0, 9.5, 7.8, 6.2], [0, 9.5, -3.0, -3.5], [0, 9.5, 11.2, -2.5]],
      start: { x: 0, z: 10.5, yaw: 0 },
      spots: [
        shSpot('water', 'water', '\ud83e\uddcb', '버블티', '지룽 버블티 식수 보급', 7.8, 6.2),
        shSpot('food', 'food', '\ud83c\udf5c', '야시장 만두', '지룽 야시장 만두 보급', -8.1, 6.0),
        shSpot('heal', 'heal', '\ud83c\udf07', '지룽항 노을', '지룽항 노을 힐링', -3.0, -3.5, { aimYaw: -0.01, aimPitch: 0.1 }),
        shSpot('photo', 'photo', '\ud83d\udcf8', '지룽 등대 포토', '지룽 등대 포토 스팟', 11.2, -2.5),
      ],
      props: [
        { t: 'pier' },
        { t: 'well', x: 7.8, z: 3.9, h: 2.05, rot: 0.5 },
        { t: 'cottage', x: -10.4, z: 3.0, h: 4.2, face: [-8.1, 6.0] },
        { t: 'bench', x: -3.0, z: -3.5, face: [-3.05, -8.5], h: 1.02 },
        { t: 'lighthouse', x: 15.6, z: -9.8, h: 11.5, rot: 0.7 },
        { t: 'palm', x: -12.4, z: 9.6, h: 7.0, rot: 0.5 },
        { t: 'palm', x: 12.6, z: 8.6, h: 6.8, rot: 2.3 },
        { t: 'palm', x: -11.2, z: -4.6, h: 7.2, rot: 1.4 },
        { t: 'palm', x: 7.6, z: 12.8, h: 6.6, rot: 0.9 },
        { t: 'palm', x: -4.6, z: 14.2, h: 6.8, rot: 2.8 },
        { t: 'palm', x: 14.6, z: 13.4, h: 6.2, rot: 1.8 },
        { t: 'palm', x: 5.2, z: -11.8, h: 7.0, rot: 0.2 },
        { t: 'palm', x: -12.6, z: -10.4, h: 6.6, rot: 0.4 },
        { t: 'palm', x: -7.2, z: -12.8, h: 7.0, rot: 1.9 },
        { t: 'palm', x: 18.0, z: -5.4, h: 6.4, rot: 2.5 },
        { t: 'palm', x: 2.4, z: -14.2, h: 6.8, rot: 0.9 },
        { t: 'palm', x: -15.6, z: -6.6, h: 6.4, rot: 1.2 },
        { t: 'palm', x: -16.2, z: 2.6, h: 6.8, rot: 2.2 },
        { t: 'palm', x: 10.2, z: -8.4, h: 7.2, rot: 1.1 },
        { t: 'palm', x: -9.4, z: 12.8, h: 6.4, rot: 0.7 },
        { t: 'shiba', x: 3.2, z: 9.6, h: 0.9, rot: 0.7 },
      ],
      decorate(def) {
        const hill = makeLand(30, 22, '#69a86a', '#3d8262', 3.3); hill.position.set(-12, -1.4, -135); def.root.add(hill);
        const skirt = makeLand(40, 3, '#f0e2bc', '#6aa88a', 3.3); skirt.position.set(-12, -1.4, -135); def.root.add(skirt);
        const ore = makeLand(26, 10, '#76a86c', '#4f9270', 6.3); ore.position.set(26, -1.4, -34); def.root.add(ore);
        const rocks = shRingRocks(def, 18.7, 42, [Math.atan2(-1, 0.6)]);
        for (let i = 0; i < 8; i++) rocks.push({ x: 12.8 + i * 0.4, z: -4.9 - (i % 3) * 0.7, s: 0.9 + (i % 3) * 0.38 });
        rocks.push({ x: 14.6, z: -4.1, s: 1.4 }, { x: 10.2, z: -5.6, s: 1.05 });
        shRocks(def, rocks);
        shFishTray(def.root, -7.0, def.heightAt(-7.0, 4.4), 4.4, 0.55);
        shOrangeCrate(def.root, -5.2, def.heightAt(-5.2, 4.6), 4.6, -0.25);
        // 지룽 야시장 — 붉은 제등 줄 + 버블티·만두 스트라이프 부스 + 축제 아치
        shFestArch(def, [-4.3, 2.6], [4.3, 2.6], { text: 'KEELUNG NIGHT MARKET', sub: '🏮 지룽 야시장 · 붉은 제등', bg: '#a8261c', border: '#ffd23e', h: 4.35, n: 16, cols: ['#e23c2a', '#ffd23e', '#ffffff', '#ff8a2e'] });
        shFestStall(def, { x: -12.2, z: 8.2, rot: 1.42, cols: ['#a8261c', '#ffd23e', '#0f5f9a'], sign: 'BUBBLE TEA', sub: '🧋 지룽 버블티', itemCols: ['#c88a4a', '#ffe9c4', '#7a4a2a'], pot: '#a8261c', pot2: '#ffe9c4' });
        shFestStall(def, { x: 12.4, z: 7.8, rot: -1.42, cols: ['#a8261c', '#ffd23e', '#1f7a4a'], sign: 'MIAOKOU DUMPLING', sub: '🥟 지룽 야시장 만두', itemCols: ['#fff4cc', '#ffe9c4', '#4fa84a'], pot: '#8a3a1a', pot2: '#fff4cc' });
        buildLanternStrings(def.root, [
          { a: [-9.6, def.heightAt(-9.6, 3.6) + 4.85, 3.6], b: [9.6, def.heightAt(9.6, 3.6) + 4.85, 3.6], n: 10, sag: 0.95, size: 0.24, pole: true, baseA: def.heightAt(-9.6, 6.4), baseB: def.heightAt(9.6, 6.4), cols: ['#e23c2a', '#ffd23e', '#c8322a'] },
          { a: [-7.4, def.heightAt(-7.4, -1.6) + 4.85, -1.6], b: [7.4, def.heightAt(7.4, -1.6) + 4.85, -1.6], n: 10, sag: 0.95, size: 0.24, pole: true, baseA: def.heightAt(-7.4, -1.6), baseB: def.heightAt(7.4, -1.6), cols: ['#e23c2a', '#ffd23e', '#c8322a'] },
        ], 84.7, def.extraCols);
        def.yacht = makeShoreYacht(-20, 29, -0.55); def.root.add(def.yacht.g);
        shAddGulls(def, 4, 0, -22, 22);
      },
    });

    /* ---------- TAIPEI / TANSHUI (3구간 최종 목적지 · 우롱 버블티 · 단수이 아게이 · 단수이 노을 · 타이베이 101 원경 · 붉은 등대) ---------- */
    buildShoreIsland({
      id: 'taipei', origin: [12200, 0], seed: 9.9, oki: true, tw: true,
      bumps: [[-10, -4, 0.5, 6], [10, -4, 0.45, 5], [-10, 6, 0.35, 5]],
      paths: [[0, 23, 0, 9.5], [0, 9.5, -8.4, 5.2], [0, 9.5, 8.8, 2.5], [0, 9.5, 0, -3.2], [0, 9.5, 9.8, -4.2]],
      start: { x: 0, z: 10.5, yaw: 0 },
      spots: [
        shSpot('water', 'water', '\ud83e\uddcb', '우롱 버블티', '우롱 버블티 식수 보급', 8.8, 2.5),
        shSpot('food', 'food', '\ud83c\udf5c', '단수이 아게이', '단수이 아게이 보급', -8.4, 5.2),
        shSpot('heal', 'heal', '\ud83c\udf07', '단수이 노을', '단수이 강변 노을 힐링', 0, -3.0, { aimYaw: -0.08, aimPitch: 0.12 }),
        shSpot('photo', 'photo', '\ud83d\udcf8', '타이베이 101 원경', '타이베이 101 원경 포토 스팟', 9.8, -4.2),
      ],
      props: [
        { t: 'pier' },
        { t: 'well', x: 8.8, z: 0.8, h: 2.05, rot: -0.7 },
        { t: 'cottage', x: -10.2, z: 2.4, h: 4.2, face: [-8.4, 5.2] },
        { t: 'bench', x: 0, z: -3.0, face: [0, -7.2], h: 1.02 },
        { t: 'bench', x: -2.2, z: -5.0, face: [0, -7.2], h: 1.02 },
        { t: 'bench', x: 2.2, z: -4.9, face: [0, -7.2], h: 1.02 },
        { t: 'redtower', x: 15.2, z: -9.8, h: 17 },
        { t: 'palm', x: -11.8, z: -6.0, h: 6.8, rot: 0.4 },
        { t: 'palm', x: -9.0, z: -11.2, h: 7.2, rot: 1.3 },
        { t: 'palm', x: 8.6, z: -12.8, h: 7.0, rot: 2.0 },
        { t: 'palm', x: -14.6, z: 6.0, h: 6.4, rot: 1.9 },
        { t: 'palm', x: 14.8, z: 6.6, h: 6.6, rot: 2.6 },
        { t: 'palm', x: 5.0, z: 11.8, h: 6.4, rot: 0.3 },
        { t: 'palm', x: -4.6, z: 14.6, h: 6.6, rot: 2.9 },
        { t: 'palm', x: -12.8, z: 11.4, h: 6.8, rot: 0.6 },
        { t: 'palm', x: 12.8, z: 11.2, h: 6.6, rot: 2.2 },
        { t: 'palm', x: -15.4, z: 0.4, h: 7.0, rot: 1.0 },
        { t: 'palm', x: 15.8, z: 12.2, h: 6.2, rot: 0.5 },
        { t: 'palm', x: -6.4, z: -14.4, h: 7.0, rot: 1.6 },
        { t: 'palm', x: 3.0, z: -15.2, h: 6.6, rot: 2.4 },
        { t: 'shiba', x: 3.4, z: 9.8, h: 0.9, rot: 0.4 },
        { t: 'wall', pts: [[-5.8, -8.6], [-1.8, -9.4], [1.8, -9.4], [5.8, -8.6]], h: 0.74 },
      ],
      decorate(def) {
        const c1 = makeLand(18, 14, '#5aa066', '#3d8462', 8.1); c1.position.set(-25, -2.2, -20); def.root.add(c1);
        const c2 = makeLand(16, 12, '#5ea466', '#3d8462', 9.4); c2.position.set(24, -2.2, -21); def.root.add(c2);
        const c3 = makeLand(12, 8, '#5fa064', '#428a66', 10.2); c3.position.set(-29, -1.8, 4); def.root.add(c3);
        const rocks = shRingRocks(def, 19.9, 40);
        for (let i = 0; i < 8; i++) rocks.push({ x: 11.2 + i * 0.42, z: -6.0 - (i % 3) * 0.7, s: 0.9 + (i % 3) * 0.36 });
        rocks.push({ x: 13.4, z: -5.4, s: 1.35 }, { x: 8.8, z: -6.6, s: 1.0 });
        shRocks(def, rocks);
        // signature red lighthouse (붉은 등대) on the point
        const rl = makeLighthouse(15.2, -9.8, 17, 0xe23a2a, def.root);
        rl.position.y = def.heightAt(15.2, -9.8) - 0.15;
        // far Taipei 101 silhouette across the river mouth — 8단 역피라미드 대나무 마디 + 유리 커튼월 + 금빛 마디 밴드
        {
          const t101 = makeTaipei101();
          t101.position.set(-46, -2.4, -205); t101.scale.setScalar(0.80); def.root.add(t101);
        }
        shFishTray(def.root, -7.0, def.heightAt(-7.0, 4.2), 4.2, 0.5);
        shOrangeCrate(def.root, -5.0, def.heightAt(-5.0, 4.2), 4.2, -0.2);
        // 핑시 천등 축제 — 따뜻한 등불이 하늘로 천천히 떠오른다 + 단수이 야시장 부스·붉은 제등 줄
        shFestArch(def, [-4.3, 2.6], [4.3, 2.6], { text: 'PINGXI SKY LANTERN', sub: '🏮 핑시 천등 · 단수이 축제', bg: '#1f3a7a', border: '#ffd23e', h: 4.35, n: 16, cols: ['#ffe066', '#ffb347', '#ffffff', '#e23c2a'] });
        shFestStall(def, { x: -12.4, z: 8.0, rot: 1.42, cols: ['#a8261c', '#ffd23e', '#1f7a4a'], sign: 'AGei', sub: '🍜 단수이 아게이', itemCols: ['#ffe9c4', '#c86a2a', '#ffffff'], pot: '#8a3a1a', pot2: '#ffe9c4' });
        shFestStall(def, { x: 12.6, z: 7.6, rot: -1.42, cols: ['#1f3a7a', '#ffd23e', '#0f5f9a'], sign: 'OOLONG TEA', sub: '🧋 우롱 버블티', itemCols: ['#7a4a2a', '#ffe9c4', '#c88a4a'], pot: '#1f3a7a', pot2: '#ffe9c4' });
        buildLanternStrings(def.root, [
          { a: [-9.6, def.heightAt(-9.6, 3.6) + 4.85, 3.6], b: [9.6, def.heightAt(9.6, 3.6) + 4.85, 3.6], n: 9, sag: 0.95, size: 0.23, pole: true, baseA: def.heightAt(-9.6, 6.2), baseB: def.heightAt(9.6, 6.2), cols: ['#e23c2a', '#ffd23e', '#c8322a'] },
        ], 94.8, def.extraCols);
        shSkyLanterns(def, 0, -13, 12, 9.9);
        def.yacht = makeShoreYacht(-20, 30, -0.5); def.root.add(def.yacht.g);
        shAddGulls(def, 3, 0, -6, 20);
      },
    });

    /* ---------- DA NANG (4구간 출항 · 카페 쓰어다 · 반미·쌀국수 · 미케 해변 산책 · 용다리 전망대) ---------- */
    buildShoreIsland({
      id: 'danang', origin: [13200, 0], seed: 10.3, oki: true, scs: true,
      bumps: [[-10, -5, 0.5, 6], [9, -6, 0.55, 6], [10, 7, 0.28, 5]],
      paths: [[0, 23, 0, 9.5], [0, 9.5, 8.2, 6.2], [0, 9.5, -7.4, 6.4], [0, 9.5, -2.6, -3.4], [0, 9.5, 11.0, -2.4]],
      start: { x: 0, z: 10.5, yaw: 0 },
      spots: [
        shSpot('water', 'water', '\u2615', '카페 쓰어다', '카페 쓰어다 식수 보급', -7.4, 6.4),
        shSpot('food', 'food', '\ud83e\udd56', '반미·쌀국수', '다낭 반미·쌀국수 보급', 8.2, 6.2),
        shSpot('heal', 'heal', '\ud83c\udfd6\ufe0f', '미케 해변 산책', '미케 해변 산책 힐링', -2.6, -3.4, { aimYaw: -0.01, aimPitch: 0.1 }),
        shSpot('photo', 'photo', '\ud83c\udf09', '용다리 전망대', '용다리 전망대 포토 스팟', 11.0, -2.4),
      ],
      props: [
        { t: 'pier' },
        { t: 'well', x: -7.4, z: 4.2, h: 2.05, rot: -0.35 },
        { t: 'hoianhouse', x: 8.4, z: 10.2, h: 2.9, rot: -3.09, col: '#f2c94c' },
        { t: 'hoianhouse', x: 13.0, z: 2.8, h: 2.9, rot: -1.1, col: '#f7d66a' },
        { t: 'bench', x: -2.6, z: -3.4, face: [-3.05, -8.5], h: 1.02 },
        { t: 'lighthouse', x: 15.4, z: -9.8, h: 12.5, rot: 0.7 },
        { t: 'palm', x: -11.5, z: 9.5, h: 7.2, rot: 0.4 },
        { t: 'palm', x: -10.8, z: -6.5, h: 6.6, rot: 1.2 },
        { t: 'palm', x: 13.4, z: -6.6, h: 6.9, rot: 2.1 },
        { t: 'palm', x: -12.8, z: -1.2, h: 6.4, rot: 0.3 },
        { t: 'palm', x: 6.6, z: -9.8, h: 6.8, rot: 1.7 },
        { t: 'palm', x: 15.4, z: 6.8, h: 6.8, rot: 2.8 },
        { t: 'palm', x: -5.6, z: 13.8, h: 7.4, rot: 1.1 },
        { t: 'palm', x: 11.8, z: 12.6, h: 6.4, rot: 2.4 },
        { t: 'palm', x: 1.5, z: -15.8, h: 7.2, rot: 0.8 },
        { t: 'palm', x: -15.8, z: -9.8, h: 6.8, rot: 1.9 },
        { t: 'palm', x: 15.6, z: 0.4, h: 6.0, rot: 0.2 },
        { t: 'palm', x: -16.4, z: 4.2, h: 7.0, rot: 1.5 },
        { t: 'palm', x: -6.8, z: -13.4, h: 6.6, rot: 2.6 },
        { t: 'shiba', x: 3.6, z: 9.9, h: 0.9, rot: 0.4 },
      ],
      decorate(def) {
        const rocks = shRingRocks(def, 18.3, 42);
        for (let i = 0; i < 9; i++) rocks.push({ x: 12.6 + i * 0.42, z: -4.6 - (i % 3) * 0.75, s: 0.95 + (i % 3) * 0.4 });
        rocks.push({ x: 14.4, z: -3.4, s: 1.5 }, { x: 10.0, z: -5.4, s: 1.05 }, { x: 15.2, z: 6.2, s: 1.0 });
        shRocks(def, rocks);
        shFishTray(def.root, 7.1, def.heightAt(7.1, 8.0), 8.0, 1.1);
        shOrangeCrate(def.root, 5.9, def.heightAt(5.9, 9.2), 9.2, 0.3);
        // basket boats resting on My Khe beach (within walk area → colliders)
        for (const [bx, bz, bs, br] of [[-16.6, -7.0, 1.0, 0.6], [10.0, -13.2, 1.05, 1.8]]) {
          shBasketBoat(def.root, bx, def.heightAt(bx, bz) - 0.04, bz, bs, br);
          def.extraCols.push({ x: bx, z: bz, r: 1.25, kind: 'basketboat' });
        }
        // 미케 해변 — 베트남 원색 파라솔·노점·노란 회벽 (v20270102-3)
        for (const [px, pz, pc, ps, pl] of [[-13.6, -9.4, ['#e23c2a', '#ffd23e'], 1.12, 0.09], [9.4, -15.4, ['#2f7ae0', '#ffffff'], 1.06, -0.07], [-15.4, 12.2, ['#ff8a2e', '#ffffff'], 1.0, 0.08], [14.2, -13.4, ['#2fa84f', '#ffd23e'], 1.04, -0.06]]) shBeachParasol(def, px, pz, pc, ps, pl);
        shFestStall(def, { x: -12.8, z: 8.6, rot: 1.42, cols: ['#e23c2a', '#ffd23e', '#f2c94c'], sign: 'MI KHE BEACH', sub: '🏖️ 미케 해변 노점 · 코코넛', itemCols: ['#8fd14a', '#ffe9c4', '#e23c2a'], pot: '#4fa84a', pot2: '#ffe9c4' });
        shFestStall(def, { x: 13.2, z: 8.2, rot: -1.42, cols: ['#f2c94c', '#e23c2a', '#1f7a4a'], sign: 'BANH MI', sub: '🥖 다낭 반미 노점', itemCols: ['#e8b464', '#ffd23e', '#4fa84a'], pot: '#c8762a', pot2: '#ffe9c4' });
        // red & gold lantern strings over the village lane
        buildLanternStrings(def.root, [
          { a: [-9.8, def.heightAt(-9.8, 9.6) + 3.9, 9.6], b: [9.8, def.heightAt(9.8, 9.6) + 3.9, 9.6], n: 8, sag: 0.9, size: 0.42, pole: true, baseA: def.heightAt(-9.8, 9.6), baseB: def.heightAt(9.8, 9.6), cols: ['#ff4a3a', '#ffb23a', '#ffe066', '#ff7a2e'] },
          { a: [-6.2, def.heightAt(-6.2, -0.8) + 3.7, -0.8], b: [6.2, def.heightAt(6.2, -0.8) + 3.7, -0.8], n: 8, sag: 0.8, size: 0.4, pole: true, baseA: def.heightAt(-6.2, -0.8), baseB: def.heightAt(6.2, -0.8), cols: ['#ff4a3a', '#ffb23a', '#ffe066', '#ff7a2e'] },
        ], 41.3, def.extraCols);
        // far river bank + 다낭 용다리 원경 (Dragon Bridge silhouette across the river)
        const bank = makeShield(62, 7, '#4f8c7c', '#7fb8a6', 3.1); bank.position.set(-46, -1.8, -150); def.root.add(bank);
        const bridge = makeDragonBridge(); bridge.position.set(-36, -1.4, -112); bridge.rotation.y = 0.12; bridge.scale.setScalar(0.7); def.root.add(bridge);
        def.yacht = makeShoreYacht(22, 27, 0.5); def.root.add(def.yacht.g);
        shAddGulls(def, 3, 0, -6, 20);
      },
    });

    /* ---------- HOI AN / CHAM (4구간 둘째 항구 · 코코넛 주스 · 까오라우 · 등불 거리 산책 · 산호초 전망대) ---------- */
    buildShoreIsland({
      id: 'hoian', origin: [14200, 0], seed: 11.6, oki: true, scs: true,
      bumps: [[9, -5, 0.5, 6], [-9, 5, 0.42, 5], [-7, -6, 0.32, 4]],
      paths: [[0, 23, 0, 9.5], [0, 9.5, -8.1, 6.0], [0, 9.5, 7.8, 6.2], [0, 9.5, -3.0, -3.5], [0, 9.5, 11.2, -2.5]],
      start: { x: 0, z: 10.5, yaw: 0 },
      spots: [
        shSpot('water', 'water', '\ud83e\udd65', '코코넛 주스', '코코넛 주스 식수 보급', 7.8, 6.2),
        shSpot('food', 'food', '\ud83c\udf5c', '까오라우', '호이안 까오라우 보급', -8.1, 6.0),
        shSpot('heal', 'heal', '\ud83c\udfee', '등불 거리 산책', '호이안 등불 거리 힐링', -3.0, -3.5, { aimYaw: 0.06, aimPitch: 0.2 }),
        shSpot('photo', 'photo', '\ud83e\udeb8', '산호초 전망대', '산호초 전망대 포토 스팟', 11.2, -2.5),
      ],
      props: [
        { t: 'pier' },
        { t: 'well', x: 7.8, z: 3.9, h: 2.05, rot: 0.5 },
        { t: 'hoianhouse', x: -10.4, z: 3.0, h: 2.9, rot: 0.65, col: '#f2c94c' },
        { t: 'hoianhouse', x: 15.2, z: 5.2, h: 2.9, rot: -1.2, col: '#f7d66a' },
        { t: 'hoianhouse', x: 12.6, z: 11.6, h: 2.9, rot: -1.6, col: '#eab944' },
        { t: 'bench', x: -3.0, z: -3.5, face: [-3.05, -8.5], h: 1.02 },
        { t: 'lighthouse', x: 15.6, z: -9.8, h: 12.0, rot: 0.7 },
        { t: 'palm', x: -12.4, z: 9.6, h: 7.0, rot: 0.5 },
        { t: 'palm', x: -11.2, z: -4.6, h: 7.2, rot: 1.4 },
        { t: 'palm', x: 7.6, z: 13.8, h: 6.8, rot: 0.9 },
        { t: 'palm', x: -4.6, z: 14.6, h: 6.8, rot: 2.8 },
        { t: 'palm', x: 14.6, z: 14.6, h: 6.4, rot: 1.8 },
        { t: 'palm', x: 5.2, z: -11.8, h: 7.0, rot: 0.2 },
        { t: 'palm', x: -12.6, z: -10.4, h: 6.6, rot: 0.4 },
        { t: 'palm', x: -7.2, z: -12.8, h: 7.0, rot: 1.9 },
        { t: 'palm', x: 18.0, z: -5.4, h: 6.4, rot: 2.5 },
        { t: 'palm', x: 2.4, z: -14.2, h: 6.8, rot: 0.9 },
        { t: 'palm', x: -15.6, z: -6.6, h: 6.4, rot: 1.2 },
        { t: 'palm', x: -16.2, z: 2.6, h: 6.8, rot: 2.2 },
        { t: 'palm', x: 10.2, z: -8.4, h: 7.2, rot: 1.1 },
        { t: 'palm', x: -9.4, z: 13.4, h: 6.6, rot: 0.7 },
        { t: 'shiba', x: 3.2, z: 9.6, h: 0.9, rot: 0.7 },
      ],
      decorate(def) {
        const rocks = shRingRocks(def, 22.7, 42, [Math.atan2(-1, 0.6)]);
        for (let i = 0; i < 8; i++) rocks.push({ x: 12.8 + i * 0.4, z: -4.9 - (i % 3) * 0.7, s: 0.9 + (i % 3) * 0.38 });
        rocks.push({ x: 14.6, z: -4.1, s: 1.4 }, { x: 10.2, z: -5.6, s: 1.05 });
        shRocks(def, rocks);
        shFishTray(def.root, -7.0, def.heightAt(-7.0, 4.4), 4.4, 0.55);
        shOrangeCrate(def.root, -5.2, def.heightAt(-5.2, 4.6), 4.6, -0.25);
        // Hoi An lantern street — strings of colourful lanterns over the lane + main street
        buildLanternStrings(def.root, [
          { a: [-8.2, def.heightAt(-8.2, -5.2) + 4.1, -5.2], b: [3.4, def.heightAt(3.4, -5.6) + 4.1, -5.6], n: 8, sag: 0.85, size: 0.44, pole: true, baseA: def.heightAt(-8.2, -5.2), baseB: def.heightAt(3.4, -5.6) },
          { a: [-7.6, def.heightAt(-7.6, -8.6) + 4.3, -8.6], b: [2.6, def.heightAt(2.6, -9.0) + 4.3, -9.0], n: 8, sag: 0.85, size: 0.46, pole: true, baseA: def.heightAt(-7.6, -8.6), baseB: def.heightAt(2.6, -9.0) },
          { a: [-10.0, def.heightAt(-10.0, 9.4) + 4.0, 9.4], b: [10.0, def.heightAt(10.0, 9.4) + 4.0, 9.4], n: 9, sag: 1.0, size: 0.44, pole: true, baseA: def.heightAt(-10.0, 9.4), baseB: def.heightAt(10.0, 9.4) },
        ], 31.7, def.extraCols);
        // 호이안 야시장 부스 (v20270102-3) — 3D 등불 거리는 그대로 두고 노점만 보강
        shFestStall(def, { x: -12.8, z: 8.4, rot: 1.42, cols: ['#e0a92a', '#c8322a', '#f2c94c'], sign: 'HOI AN MARKET', sub: '🏮 호이안 등불 야시장', itemCols: ['#ff5a46', '#ffd23e', '#ffe066'], pot: '#c8322a', pot2: '#fff4cc' });
        shFestStall(def, { x: 13.0, z: 8.0, rot: -1.42, cols: ['#c8322a', '#ffd23e', '#e0a92a'], sign: 'CAO LAU', sub: '🍜 호이안 까오라우', itemCols: ['#f2d7a0', '#4fa84a', '#ffe9c4'], pot: '#8a3a1a', pot2: '#ffe9c4' });
        // emerald lagoon coral heads + basket boats resting at the shore edge (outside walk radius)
        const coralA = new T.MeshStandardMaterial({ color: '#3fb7a6', roughness: 0.82 });
        const coralB = new T.MeshStandardMaterial({ color: '#f07a92', roughness: 0.82 });
        [[23.6, -10.8, 1.5, 0], [25.6, -8.2, 1.1, 1], [22.8, -14.6, 1.2, 0], [26.4, -13.2, 0.95, 1]].forEach(([x, z, s, k], i) => {
          const m = new T.Mesh(new T.IcosahedronGeometry(1, 1), k ? coralB : coralA); m.position.set(x, -0.2, z); m.scale.set(s, s * 0.55, s); m.rotation.y = i * 1.3; def.root.add(m);
        });
        for (const [bx, bz, bs, br] of [[22.6, -15.6, 1.1, 0.7], [-21.8, 15.8, 1.05, 2.0]]) {
          shBasketBoat(def.root, bx, def.heightAt(bx, bz) - 0.12, bz, bs, br);
        }
        def.yacht = makeShoreYacht(-20, 29, -0.55); def.root.add(def.yacht.g);
        shAddGulls(def, 4, 0, -22, 22);
      },
    });

    /* ---------- LY SON (4구간 최종 목적지 · 사탕수수 주스 · 마늘 해물탕 · 화산 절벽 산책 · 등대 완주 도장) ---------- */
    buildShoreIsland({
      id: 'lyson', origin: [15200, 0], seed: 12.9, oki: true, scs: true,
      bumps: [[-10, -4, 0.5, 6], [10, -4, 0.45, 5], [-10, 6, 0.35, 5]],
      paths: [[0, 23, 0, 9.5], [0, 9.5, -8.4, 5.2], [0, 9.5, 8.8, 2.5], [0, 9.5, 0, -3.2], [0, 9.5, 9.8, -4.2]],
      start: { x: 0, z: 10.5, yaw: 0 },
      spots: [
        shSpot('water', 'water', '\ud83e\udd64', '사탕수수 주스', '사탕수수 주스 식수 보급', 8.8, 2.5),
        shSpot('food', 'food', '\ud83c\udf72', '마늘 해물탕', '리썬 마늘 해물탕 보급', -8.4, 5.2),
        shSpot('heal', 'heal', '\ud83c\udf0b', '화산 절벽 산책', '화산 절벽 산책 힐링', 0, -3.0, { aimYaw: -0.06, aimPitch: 0.16 }),
        shSpot('photo', 'photo', '\ud83d\udcf8', '등대 완주 도장', '등대 완주 도장 포토 스팟', 9.8, -4.2),
      ],
      props: [
        { t: 'pier' },
        { t: 'well', x: 8.8, z: 0.8, h: 2.05, rot: -0.7 },
        { t: 'hoianhouse', x: -10.2, z: 2.4, h: 2.9, rot: 0.57, col: '#f2c94c' },
        { t: 'bench', x: 0, z: -3.0, face: [0, -7.2], h: 1.02 },
        { t: 'bench', x: -2.2, z: -5.0, face: [0, -7.2], h: 1.02 },
        { t: 'bench', x: 2.2, z: -4.9, face: [0, -7.2], h: 1.02 },
        { t: 'lighthouse', x: 15.2, z: -9.8, h: 13.5, rot: 0.6 },
        { t: 'palm', x: -11.8, z: -6.0, h: 6.8, rot: 0.4 },
        { t: 'palm', x: -9.0, z: -11.2, h: 7.2, rot: 1.3 },
        { t: 'palm', x: 8.6, z: -12.8, h: 7.0, rot: 2.0 },
        { t: 'palm', x: -14.6, z: 6.0, h: 6.4, rot: 1.9 },
        { t: 'palm', x: 14.8, z: 6.6, h: 6.6, rot: 2.6 },
        { t: 'palm', x: 5.0, z: 11.8, h: 6.4, rot: 0.3 },
        { t: 'palm', x: -4.6, z: 14.6, h: 6.6, rot: 2.9 },
        { t: 'palm', x: -12.8, z: 11.4, h: 6.8, rot: 0.6 },
        { t: 'palm', x: 12.8, z: 11.2, h: 6.6, rot: 2.2 },
        { t: 'palm', x: -15.4, z: 0.4, h: 7.0, rot: 1.0 },
        { t: 'palm', x: 15.8, z: 12.2, h: 6.2, rot: 0.5 },
        { t: 'palm', x: -6.4, z: -14.4, h: 7.0, rot: 1.6 },
        { t: 'palm', x: 3.0, z: -15.2, h: 6.6, rot: 2.4 },
        { t: 'shiba', x: 3.4, z: 9.8, h: 0.9, rot: 0.4 },
      ],
      decorate(def) {
        // basalt outcrops on the shore
        const c1 = makeLand(16, 13, '#24262b', '#3e4a47', 8.1, true); c1.position.set(-25, -2.2, -20); def.root.add(c1);
        const c2 = makeLand(14, 11, '#282a2f', '#424d4a', 9.4, true); c2.position.set(24, -2.2, -20); def.root.add(c2);
        // Ly Son volcanic silhouette across the bay — basalt cliffs + blue-green crater ridge with crater lake
        const volcano = makeVolcanoCrater(34, 30, 3.4); volcano.position.set(-12, -1.6, -132); def.root.add(volcano);
        const skirt = makeLand(46, 4, '#d9cdb0', '#6a9f80', 3.3); skirt.position.set(-12, -1.6, -132); def.root.add(skirt);
        const cliffFar = makeLand(40, 34, '#26282d', '#3f4a48', 6.4, true); cliffFar.position.set(48, -2.0, -124); def.root.add(cliffFar);
        const rocks = shRingRocks(def, 19.9, 40);
        for (let i = 0; i < 8; i++) rocks.push({ x: 11.2 + i * 0.42, z: -6.0 - (i % 3) * 0.7, s: 0.9 + (i % 3) * 0.36 });
        rocks.push({ x: 13.4, z: -5.4, s: 1.35 }, { x: 8.8, z: -6.6, s: 1.0 });
        shRocks(def, rocks);
        shFishTray(def.root, -7.0, def.heightAt(-7.0, 4.2), 4.2, 0.5);
        shOrangeCrate(def.root, -5.0, def.heightAt(-5.0, 4.2), 4.2, -0.2);
        // 리썬 어촌 — 바구니배 두 척·어촌 깃발 줄·마늘·해물 노점 (v20270102-3)
        shBasketBoat(def.root, -12.6, def.heightAt(-12.6, -8.4) - 0.06, -8.4, 1.0, 0.75);
        shBasketBoat(def.root, 10.4, def.heightAt(10.4, -12.8) - 0.06, -12.8, 1.05, 2.1);
        def.extraCols.push({ x: -12.6, z: -8.4, r: 1.25, kind: 'basketboat' }, { x: 10.4, z: -12.8, r: 1.25, kind: 'basketboat' });
        shFestArch(def, [-4.2, 2.6], [4.2, 2.6], { text: 'LY SON ISLAND', sub: '🌋 리썬 화산섬 어촌 축제', bg: '#1f6f7a', border: '#ffe066', h: 4.0, n: 14, cols: ['#ffe066', '#7fd8e8', '#ffffff', '#ff8a2e'] });
        shPennantLine(def, [-10.0, def.heightAt(-10.0, -4.6) + 4.0, -4.6], [10.0, def.heightAt(10.0, -4.6) + 4.0, -4.6], 0.95, 20, 0.40, ['#e23c2a', '#ffd23e', '#ffffff', '#2f7ae0'], 0.19);
        shFestStall(def, { x: 12.8, z: 8.2, rot: -1.42, cols: ['#1f6f7a', '#ffd23e', '#e23c2a'], sign: 'GARLIC SEAFOOD', sub: '🍲 리썬 마늘 해물탕', itemCols: ['#fff4cc', '#ff8a4a', '#4fa84a'], pot: '#1f6f7a', pot2: '#ffe9c4' });
        def.yacht = makeShoreYacht(-20, 30, -0.5); def.root.add(def.yacht.g);
        shAddGulls(def, 3, 0, -6, 20);
      },
    });

    /* ---------- PORT LOUIS · MAURITIUS (5구간 출항 · 망고 라씨 · 모리셔스 피시 커리 · 라군 해변 산책 · 수중폭포 전망대) ---------- */
    buildShoreIsland({
      id: 'mauritius', origin: [16200, 0], seed: 14.2, oki: true, ind: true,
      bumps: [[-10, -5, 0.5, 6], [9, -6, 0.55, 6], [10, 7, 0.28, 5]],
      paths: [[0, 23, 0, 9.5], [0, 9.5, -7.4, 6.4], [0, 9.5, 8.2, 6.2], [0, 9.5, -2.6, -3.4], [0, 9.5, 11.0, -2.4]],
      start: { x: 0, z: 10.5, yaw: 0 },
      spots: [
        shSpot('water', 'water', '\ud83e\udd6d', '망고 라씨', '망고 라씨 식수 보급', -7.4, 6.4),
        shSpot('food', 'food', '\ud83c\udf5b', '피시 커리', '모리셔스 피시 커리 보급', 8.2, 6.2),
        shSpot('heal', 'heal', '\ud83c\udfd6\ufe0f', '라군 해변 산책', '모리셔스 라군 해변 힐링', -2.6, -3.4, { aimYaw: -0.01, aimPitch: 0.1 }),
        shSpot('photo', 'photo', '\ud83d\udca7', '수중폭포 전망대', '수중폭포 전망대 포토 스팟', 11.0, -2.4),
      ],
      props: [
        { t: 'pier' },
        { t: 'well', x: -7.4, z: 4.2, h: 2.05, rot: -0.35 },
        { t: 'hoianhouse', x: 8.4, z: 10.2, h: 2.9, rot: -3.09, col: '#a9dcd4', roof: '#c0553a' },
        { t: 'hoianhouse', x: 13.0, z: 2.8, h: 2.9, rot: -1.1, col: '#f7d9a8', roof: '#b54c3a' },
        { t: 'bench', x: -2.6, z: -3.4, face: [-3.05, -8.5], h: 1.02 },
        { t: 'lighthouse', x: -15.0, z: -7.4, h: 12.5, rot: 0.7 },
        { t: 'palm', x: -11.5, z: 9.5, h: 7.2, rot: 0.4 },
        { t: 'palm', x: -10.8, z: -6.5, h: 6.6, rot: 1.2 },
        { t: 'palm', x: 13.4, z: -6.6, h: 6.9, rot: 2.1 },
        { t: 'palm', x: -12.8, z: -1.2, h: 6.4, rot: 0.3 },
        { t: 'palm', x: 6.6, z: -9.8, h: 6.8, rot: 1.7 },
        { t: 'palm', x: 15.4, z: 6.8, h: 6.8, rot: 2.8 },
        { t: 'palm', x: -5.6, z: 13.8, h: 7.4, rot: 1.1 },
        { t: 'palm', x: 11.8, z: 12.6, h: 6.4, rot: 2.4 },
        { t: 'palm', x: 1.5, z: -15.8, h: 7.2, rot: 0.8 },
        { t: 'palm', x: -15.8, z: -9.8, h: 6.8, rot: 1.9 },
        { t: 'palm', x: 15.6, z: 0.4, h: 6.0, rot: 0.2 },
        { t: 'palm', x: -16.4, z: 4.2, h: 7.0, rot: 1.5 },
        { t: 'palm', x: -6.8, z: -13.4, h: 6.6, rot: 2.6 },
        { t: 'shiba', x: 3.6, z: 9.9, h: 0.9, rot: 0.4 },
      ],
      decorate(def) {
        const rocks = shRingRocks(def, 18.3, 42);
        // 흰 산호 바위는 오른쪽 가장자리에만 낙게 놓아 — 수중폭포 전망대(11, −2.4) 앞 라군 시야를 막지 않는다
        for (let i = 0; i < 6; i++) rocks.push({ x: 16.4 + i * 0.42, z: -6.0 - (i % 3) * 0.66, s: 0.8 + (i % 3) * 0.3 });
        rocks.push({ x: 17.2, z: -4.2, s: 1.35 }, { x: 15.4, z: 6.2, s: 1.0 }, { x: 12.4, z: -9.6, s: 1.0 });
        shRocks(def, rocks);
        shFishTray(def.root, 7.1, def.heightAt(7.1, 8.0), 8.0, 1.1);
        shOrangeCrate(def.root, 5.9, def.heightAt(5.9, 9.2), 9.2, 0.3);
        // coral heads along the white-sand lagoon edge (outside the walk area)
        const coralA = new T.MeshStandardMaterial({ color: '#ff8fa3', roughness: 0.82 });
        const coralB = new T.MeshStandardMaterial({ color: '#ffc75a', roughness: 0.82 });
        const coralC = new T.MeshStandardMaterial({ color: '#47d8c8', roughness: 0.82 });
        [[23.8, -13.6, 1.5, 0], [26.4, -10.2, 1.1, 1], [24.8, -17.8, 1.2, 2], [28.6, -15.2, 0.95, 0], [22.6, -19.6, 1.05, 1]].forEach(([x, z, s, k], i) => {
          const m = new T.Mesh(new T.IcosahedronGeometry(1, 1), k === 0 ? coralA : (k === 1 ? coralB : coralC)); m.position.set(x, -0.18, z); m.scale.set(s, s * 0.55, s); m.rotation.y = i * 1.3; def.root.add(m);
        });
        // 포트루이스 크레올 마켓 — 알록달록 천막 + 바닐라·향신료 자루 + 축제 가랜드 (v20270102-3)
        shFestArch(def, [-4.3, 2.6], [4.3, 2.6], { text: 'PORT LOUIS CREOLE MARKET', sub: '🌴 모리셔스 크레올 마켓 · 향신료', bg: '#c8552a', border: '#ffe066', h: 4.05, n: 15, cols: ['#ffd23e', '#ff8a2e', '#2fa84f', '#ffffff', '#2f7ae0'] });
        shFestStall(def, { x: -12.6, z: 8.2, rot: 1.42, cols: ['#c8552a', '#ffd23e', '#2fa84f'], sign: 'VANILLE', sub: '🌿 마다가스카르·모리셔스 바닐라', itemCols: ['#7a4a2a', '#e8c15a', '#3a2418'], pot: '#8a5a2a', pot2: '#ffe9c4' });
        shFestStall(def, { x: 12.8, z: 7.8, rot: -1.42, cols: ['#2f7ae0', '#ffd23e', '#ff8a2e'], sign: 'EPICES', sub: '🌶️ 크레올 향신료 노점', itemCols: ['#e23c2a', '#ffd23e', '#8a5a2a'], pot: '#c8552a', pot2: '#ffe9c4' });
        shFestStall(def, { x: 0.4, z: -11.6, rot: 0.0, cols: ['#ffd23e', '#2fa84f', '#c8552a'], sign: 'DHOLL PURI', sub: '🍛 모리셔스 길거리 음식', itemCols: ['#ffe9c4', '#ffd23e', '#4fa84a'], pot: '#c8762a', pot2: '#ffe9c4' });
        shSpiceSacks(def, -10.2, 6.0, 5, 14.6);
        shSpiceSacks(def, 10.4, 5.6, 4, 14.9);
        shPennantLine(def, [-10.6, def.heightAt(-10.6, 2.4) + 4.3, 2.4], [10.6, def.heightAt(10.6, 2.4) + 4.3, 2.4], 1.0, 22, 0.42, ['#ffd23e', '#ff8a2e', '#2fa84f', '#ffffff', '#2f7ae0'], 0.20);
        // Le Morne monolith silhouette across the bay + coral heads along the white-sand lagoon edge
        const morne = makeIndianPeak(34, 46, '#3f7a5c', '#6f7a68', 4.4, true); morne.position.set(-74, -1.6, -128); def.root.add(morne);
        const morne2 = makeIndianPeak(24, 26, '#3f7a5c', '#5e8068', 6.1, true); morne2.position.set(-112, -1.6, -116); def.root.add(morne2);
        def.yacht = makeShoreYacht(22, 27, 0.5); def.root.add(def.yacht.g);
        shAddGulls(def, 4, 0, -10, 24);
      },
    });

    /* ---------- RÉUNION (5구간 둘째 항구 · 사탕수수 주스 · 크레올 카리 · 화산 봉우리 산책 · 폭포 전망대) ---------- */
    buildShoreIsland({
      id: 'reunion', origin: [17200, 0], seed: 15.5, oki: true, ind: true,
      bumps: [[9, -5, 0.5, 6], [-9, 5, 0.42, 5], [-7, -6, 0.32, 4]],
      paths: [[0, 23, 0, 9.5], [0, 9.5, -8.1, 6.0], [0, 9.5, 7.8, 6.2], [0, 9.5, -3.0, -3.5], [0, 9.5, 11.2, -2.5]],
      start: { x: 0, z: 10.5, yaw: 0 },
      spots: [
        shSpot('water', 'water', '\ud83e\uddc3', '사탕수수 주스', '사탕수수 주스 식수 보급', 7.8, 6.2),
        shSpot('food', 'food', '\ud83c\udf5c', '크레올 카리', '레위니옹 크레올 카리 보급', -8.1, 6.0),
        shSpot('heal', 'heal', '\u26f0\ufe0f', '화산 봉우리 산책', '레위니옹 화산 봉우리 힐링', -3.0, -3.5, { aimYaw: 0.04, aimPitch: 0.19 }),
        shSpot('photo', 'photo', '\ud83d\udca6', '폭포 전망대', '폭포 전망대 포토 스팟', 11.2, -2.5),
      ],
      props: [
        { t: 'pier' },
        { t: 'well', x: 7.8, z: 3.9, h: 2.05, rot: 0.5 },
        { t: 'hoianhouse', x: -10.4, z: 3.0, h: 2.9, rot: 0.65, col: '#f3b9a6', roof: '#8e4a3c' },
        { t: 'hoianhouse', x: 15.2, z: 5.2, h: 2.9, rot: -1.2, col: '#f6e7c8', roof: '#c0553a' },
        { t: 'hoianhouse', x: 12.6, z: 11.6, h: 2.9, rot: -1.6, col: '#f7d9a8', roof: '#a8483a' },
        { t: 'bench', x: -3.0, z: -3.5, face: [-3.05, -8.5], h: 1.02 },
        { t: 'lighthouse', x: 15.6, z: -9.8, h: 12.0, rot: 0.7 },
        { t: 'palm', x: -12.4, z: 9.6, h: 7.0, rot: 0.5 },
        { t: 'palm', x: -11.2, z: -4.6, h: 7.2, rot: 1.4 },
        { t: 'palm', x: 7.6, z: 13.8, h: 6.8, rot: 0.9 },
        { t: 'palm', x: -4.6, z: 14.6, h: 6.8, rot: 2.8 },
        { t: 'palm', x: 14.6, z: 14.6, h: 6.4, rot: 1.8 },
        { t: 'palm', x: 5.2, z: -11.8, h: 7.0, rot: 0.2 },
        { t: 'palm', x: -12.6, z: -10.4, h: 6.6, rot: 0.4 },
        { t: 'palm', x: -7.2, z: -12.8, h: 7.0, rot: 1.9 },
        { t: 'palm', x: 18.0, z: -5.4, h: 6.4, rot: 2.5 },
        { t: 'palm', x: 2.4, z: -14.2, h: 6.8, rot: 0.9 },
        { t: 'palm', x: -15.6, z: -6.6, h: 6.4, rot: 1.2 },
        { t: 'palm', x: -16.2, z: 2.6, h: 6.8, rot: 2.2 },
        { t: 'palm', x: 10.2, z: -8.4, h: 7.2, rot: 1.1 },
        { t: 'palm', x: -9.4, z: 13.4, h: 6.6, rot: 0.7 },
        { t: 'shiba', x: 3.2, z: 9.6, h: 0.9, rot: 0.7 },
      ],
      decorate(def) {
        const rocks = shRingRocks(def, 22.7, 42, [Math.atan2(-1, 0.6)]);
        for (let i = 0; i < 8; i++) rocks.push({ x: 12.8 + i * 0.4, z: -4.9 - (i % 3) * 0.7, s: 0.9 + (i % 3) * 0.38 });
        rocks.push({ x: 14.6, z: -4.1, s: 1.4 }, { x: 10.2, z: -5.6, s: 1.05 });
        shRocks(def, rocks);
        shFishTray(def.root, -7.0, def.heightAt(-7.0, 4.4), 4.4, 0.55);
        shOrangeCrate(def.root, -5.2, def.heightAt(-5.2, 4.6), 4.6, -0.25);
        // 레위니옹 크레올 마켓 — 천막·향신료 자루·가랜드 (v20270102-3)
        shFestArch(def, [-4.2, 2.6], [4.2, 2.6], { text: 'RÉUNION CREOLE FESTIVAL', sub: '🌋 레위니옹 크레올 축제', bg: '#1f6f7a', border: '#ffe066', h: 4.0, n: 14, cols: ['#ffe066', '#ff8a2e', '#2fa84f', '#ffffff'] });
        shFestStall(def, { x: -12.4, z: 8.0, rot: 1.42, cols: ['#1f6f7a', '#ffd23e', '#e23c2a'], sign: 'CARRI CREOLE', sub: '🍲 레위니옹 크레올 카리', itemCols: ['#ff8a4a', '#ffd27a', '#4fa84a'], pot: '#c05a2e', pot2: '#f2e2c4' });
        shFestStall(def, { x: 12.6, z: 7.6, rot: -1.42, cols: ['#e23c2a', '#ffd23e', '#1f7a4a'], sign: 'CANNE À SUCRE', sub: '🧃 사탕수수 주스 노점', itemCols: ['#c8b45a', '#8fd14a', '#ffe9c4'], pot: '#4fa84a', pot2: '#ffe9c4' });
        shSpiceSacks(def, -10.0, 5.8, 4, 15.7);
        shPennantLine(def, [-10.4, def.heightAt(-10.4, 2.2) + 4.2, 2.2], [10.4, def.heightAt(10.4, 2.2) + 4.2, 2.2], 1.0, 20, 0.40, ['#ffe066', '#ff8a2e', '#2fa84f', '#ffffff'], 0.19);
        // jagged volcanic peaks + waterfalls across the bay + red/green ridges (Réunion's Piton des Neiges)
        const peakA = makeIndianPeak(40, 78, '#3f7a5a', '#8094c4', 2.3, false); peakA.position.set(-18, -1.8, -132); def.root.add(peakA);
        const peakB = makeIndianPeak(32, 58, '#3f7a5c', '#6c84b6', 4.8, false); peakB.position.set(26, -1.8, -118); def.root.add(peakB);
        const peakC = makeIndianPeak(26, 50, '#39725a', '#778bb9', 7.1, false); peakC.position.set(-52, -1.8, -112); def.root.add(peakC);
        const ridgeA = makeShield(46, 18, '#96553e', '#3f7f5a', 8.4, 1.5); ridgeA.position.set(38, -1.8, -70); def.root.add(ridgeA);
        const ridgeB = makeShield(40, 15, '#8e503c', '#3c7e58', 3.3, 1.5); ridgeB.position.set(-40, -1.8, -66); def.root.add(ridgeB);
        const fallA = makeFallsMesh(42, 5.2); fallA.position.set(-16, 30, -101); def.root.add(fallA);
        const fallB = makeFallsMesh(26, 3.4); fallB.position.set(22, 22, -93); def.root.add(fallB);
        for (const [fx, fy, fz, fs] of [[-16, 9, -99, 14], [22, 9, -91, 10]]) {
          const gm = new T.SpriteMaterial({ map: glowTex, color: 0xf2fbff, transparent: true, opacity: 0.32, depthWrite: false, blending: T.NormalBlending, fog: true });
          const sp = new T.Sprite(gm); sp.position.set(fx, fy, fz); sp.scale.set(fs, fs * 0.42, 1); def.root.add(sp);
        }
        def.yacht = makeShoreYacht(-20, 29, -0.55); def.root.add(def.yacht.g);
        shAddGulls(def, 4, 0, -22, 22);
      },
    });

    /* ---------- NOSY BE · MADAGASCAR (5구간 최종 목적지 · 바닐라 밀크 · 코코넛 새우 구이 · 바오밥 그늘 힐링 · 바오밥 거리 포토) ---------- */
    buildShoreIsland({
      id: 'nosybe', origin: [18200, 0], seed: 16.8, oki: true, ind: true, redsoil: true,
      bumps: [[-10, -4, 0.5, 6], [10, -4, 0.45, 5], [-10, 6, 0.35, 5]],
      paths: [[0, 23, 0, 9.5], [0, 9.5, -8.4, 5.2], [0, 9.5, 8.8, 2.5], [0, 9.5, 0, -3.0], [0, 9.5, 9.8, -4.2]],
      start: { x: 0, z: 10.5, yaw: 0 },
      spots: [
        shSpot('water', 'water', '\ud83e\udd64', '바닐라 밀크', '바닐라 밀크 식수 보급', 8.8, 2.5),
        shSpot('food', 'food', '\ud83e\udd90', '코코넛 새우 구이', '마다가스카르 코코넛 새우 보급', -8.4, 5.2),
        shSpot('heal', 'heal', '\ud83c\udf33', '바오밥 그늘 힐링', '바오밥나무 그늘 힐링', 0, -3.0, { aimYaw: -0.06, aimPitch: 0.16 }),
        shSpot('photo', 'photo', '\ud83d\udcf8', '바오밥 거리 포토', '바오밥 거리 포토 스팟', 9.8, -4.2),
      ],
      props: [
        { t: 'pier' },
        { t: 'well', x: 8.8, z: 0.8, h: 2.05, rot: -0.7 },
        { t: 'hoianhouse', x: -10.2, z: 2.4, h: 2.9, rot: 0.57, col: '#e9c8a6', roof: '#8e4a3c' },
        { t: 'hoianhouse', x: 14.6, z: 9.8, h: 2.9, rot: -1.3, col: '#f3d2ae', roof: '#a8483a' },
        { t: 'bench', x: 0, z: -3.0, face: [0, -7.2], h: 1.02 },
        { t: 'bench', x: -2.2, z: -5.0, face: [0, -7.2], h: 1.02 },
        { t: 'bench', x: 2.2, z: -4.9, face: [0, -7.2], h: 1.02 },
        { t: 'lighthouse', x: 15.2, z: -9.8, h: 13.5, rot: 0.6 },
        { t: 'palm', x: -11.8, z: -6.0, h: 6.8, rot: 0.4 },
        { t: 'palm', x: -9.0, z: -11.2, h: 7.2, rot: 1.3 },
        { t: 'palm', x: 8.6, z: -12.8, h: 7.0, rot: 2.0 },
        { t: 'palm', x: -14.6, z: 6.0, h: 6.4, rot: 1.9 },
        { t: 'palm', x: 14.8, z: 6.6, h: 6.6, rot: 2.6 },
        { t: 'palm', x: 5.0, z: 11.8, h: 6.4, rot: 0.3 },
        { t: 'palm', x: -4.6, z: 14.6, h: 6.6, rot: 2.9 },
        { t: 'palm', x: -12.8, z: 11.4, h: 6.8, rot: 0.6 },
        { t: 'palm', x: 12.8, z: 11.2, h: 6.6, rot: 2.2 },
        { t: 'palm', x: -15.4, z: 0.4, h: 7.0, rot: 1.0 },
        { t: 'palm', x: 15.8, z: 12.2, h: 6.2, rot: 0.5 },
        { t: 'palm', x: -6.4, z: -14.4, h: 7.0, rot: 1.6 },
        { t: 'palm', x: 3.0, z: -15.2, h: 6.6, rot: 2.4 },
        { t: 'shiba', x: 3.4, z: 9.8, h: 0.9, rot: 0.4 },
        // 마다가스카르 여우원숭이 세 마리 (mint.gg Ring-Tailed Lemur CC0 GLB, v20270102-3)
        { t: 'lemur', x: -1.9, z: -4.6, h: 0.80, rot: 0.7, ph: 0.5, sp: 0.42, range: 0.55 },
        { t: 'lemur', x: 3.1, z: -5.6, h: 0.76, rot: -1.9, ph: 2.2, sp: 0.38, range: 0.42 },
        { t: 'lemur', x: -4.6, z: 1.6, h: 0.72, rot: 2.4, ph: 4.1, sp: 0.34, range: 0.35 },
      ],
      decorate(def) {
        // baobab grove — iconic thick trunks + flat umbrella crowns around the clearing (with trunk colliders)
        const baobabs = [[-14.2, -8.2, 8.0], [12.6, -10.6, 8.4], [-13.6, 10.2, 7.2], [16.2, 5.2, 7.0], [5.6, -15.0, 7.8], [-3.6, -15.4, 8.6], [3.8, -6.4, 7.6]];
        baobabs.forEach(([x, z, h], i) => {
          const bt = makeBaobab(h, 2.1 + i * 1.27); bt.position.set(x, def.heightAt(x, z) - 0.05, z); bt.rotation.y = i * 0.9; def.root.add(bt);
          def.extraCols.push({ x, z, r: 1.15, kind: 'baobab' });
        });
        const rocks = shRingRocks(def, 19.9, 40);
        for (let i = 0; i < 8; i++) rocks.push({ x: 11.2 + i * 0.42, z: -6.0 - (i % 3) * 0.7, s: 0.9 + (i % 3) * 0.36 });
        rocks.push({ x: 13.4, z: -5.4, s: 1.35 }, { x: 8.8, z: -6.6, s: 1.0 });
        shRocks(def, rocks);
        shFishTray(def.root, -7.0, def.heightAt(-7.0, 4.2), 4.2, 0.5);
        shOrangeCrate(def.root, -5.0, def.heightAt(-5.0, 4.2), 4.2, -0.2);
        // red-earth hills + far baobab silhouettes across the bay
        const hillA = makeShield(44, 18, '#96553e', '#3f7f5a', 3.7, 1.55); hillA.position.set(-38, -1.8, -96); def.root.add(hillA);
        const hillB = makeShield(36, 14, '#8e503c', '#3f7d5c', 6.4, 1.55); hillB.position.set(46, -1.8, -84); def.root.add(hillB);
        [[-26, -72, 15], [-10, -82, 17], [8, -76, 14], [26, -70, 16], [-44, -80, 13]].forEach(([x, z, h], i) => { const bt = makeBaobab(h, 3.1 + i * 1.7); bt.position.set(x, -0.6, z); def.root.add(bt); });
        // 바오밥 거리 — 붉은 흙길에 은은한 바오밥 등불 줄과 마을 입구 아치 (석양·밤에 따뜻하게 빛난다)
        shFestArch(def, [-4.2, 2.6], [4.2, 2.6], { text: 'ALLÉE DES BAOBABS', sub: '🌳 마다가스카르 바오밥 거리', bg: '#7a4a22', border: '#ffd23e', h: 4.0, n: 14, cols: ['#ffd23e', '#ff8a2e', '#e8c15a', '#ffffff'], pole: '#f4ead2' });
        buildLanternStrings(def.root, [
          { a: [-8.8, def.heightAt(-8.8, -6.0) + 4.5, -6.0], b: [8.8, def.heightAt(8.8, -6.0) + 4.5, -6.0], n: 9, sag: 0.95, size: 0.42, pole: true, baseA: def.heightAt(-8.8, -6.0), baseB: def.heightAt(8.8, -6.0), cols: ['#ffb347', '#ffd23e', '#ff8a2e'] },
        ], 96.9, def.extraCols);
        shLogBench(def, 6.6, -6.2, 0.4);
        def.yacht = makeShoreYacht(-20, 30, -0.5); def.root.add(def.yacht.g);
        shAddGulls(def, 3, 0, -6, 20);
      },
    });

    /* ---------- RICHARDS BAY · 남아프리카 1항구 (6구간 출항 · 에메랄드 아열대 하구 · 황금 모래 언덕 · 초원 해안) ---------- */
    buildShoreIsland({
      id: 'richardsbay', origin: [19200, 0], seed: 21.4, oki: true, ind: true, za: true,
      bumps: [[-10, -5, 0.5, 6], [9, -6, 0.55, 6], [10, 7, 0.28, 5]],
      paths: [[0, 23, 0, 9.5], [0, 9.5, -7.4, 6.4], [0, 9.5, 8.2, 6.2], [0, 9.5, -2.6, -3.4], [0, 9.5, 11.0, -2.4]],
      start: { x: 0, z: 10.5, yaw: 0 },
      spots: [
        shSpot('water', 'water', '\ud83e\udd6d', '열대 주스', '리차즈베이 열대 주스 식수 보급', -7.4, 6.4),
        shSpot('food', 'food', '\ud83d\udc1f', '브레이 생선 구이', '리차즈베이 브레이 생선 구이 보급', 8.2, 6.2),
        shSpot('heal', 'heal', '\ud83c\udf3e', '황금 사구 산책', '리차즈베이 황금 모래 언덕 힐링', -2.6, -3.4, { aimYaw: -0.02, aimPitch: 0.12 }),
        shSpot('photo', 'photo', '\ud83d\udcf8', '에메랄드 하구 전망대', '에메랄드 하구 전망대 포토 스팟', 11.0, -2.4),
      ],
      props: [
        { t: 'pier' },
        { t: 'well', x: -7.4, z: 4.2, h: 2.05, rot: -0.35 },
        { t: 'hoianhouse', x: 8.4, z: 10.2, h: 2.9, rot: -3.09, col: '#fbe9a8', roof: '#c0553a' },
        { t: 'hoianhouse', x: 13.0, z: 2.8, h: 2.9, rot: -1.1, col: '#a9dcd4', roof: '#3f8a9a' },
        { t: 'bench', x: -2.6, z: -3.4, face: [-3.05, -8.5], h: 1.02 },
        { t: 'lighthouse', x: -15.0, z: -7.4, h: 12.5, rot: 0.7 },
        { t: 'palm', x: -11.5, z: 9.5, h: 7.2, rot: 0.4 },
        { t: 'palm', x: -10.8, z: -6.5, h: 6.6, rot: 1.2 },
        { t: 'palm', x: 13.4, z: -6.6, h: 6.9, rot: 2.1 },
        { t: 'palm', x: -12.8, z: -1.2, h: 6.4, rot: 0.3 },
        { t: 'palm', x: 6.6, z: -9.8, h: 6.8, rot: 1.7 },
        { t: 'palm', x: 15.4, z: 6.8, h: 6.8, rot: 2.8 },
        { t: 'palm', x: -5.6, z: 13.8, h: 7.4, rot: 1.1 },
        { t: 'palm', x: 11.8, z: 12.6, h: 6.4, rot: 2.4 },
        { t: 'palm', x: 1.5, z: -15.8, h: 7.2, rot: 0.8 },
        { t: 'palm', x: -15.8, z: -9.8, h: 6.8, rot: 1.9 },
        { t: 'palm', x: 15.6, z: 0.4, h: 6.0, rot: 0.2 },
        { t: 'palm', x: -16.4, z: 4.2, h: 7.0, rot: 1.5 },
        { t: 'palm', x: -6.8, z: -13.4, h: 6.6, rot: 2.6 },
        { t: 'shiba', x: 3.6, z: 9.9, h: 0.9, rot: 0.4 },
      ],
      decorate(def) {
        const rocks = shRingRocks(def, 18.3, 42);
        for (let i = 0; i < 6; i++) rocks.push({ x: 16.4 + i * 0.42, z: -6.0 - (i % 3) * 0.66, s: 0.8 + (i % 3) * 0.3 });
        rocks.push({ x: 17.2, z: -4.2, s: 1.35 }, { x: 15.4, z: 6.2, s: 1.0 }, { x: 12.4, z: -9.6, s: 1.0 });
        shRocks(def, rocks);
        shFishTray(def.root, 7.1, def.heightAt(7.1, 8.0), 8.0, 1.1);
        shOrangeCrate(def.root, 5.9, def.heightAt(5.9, 9.2), 9.2, 0.3);
        // 황금 모래 언덕 + 초원 해안 구릉이 만 반대편 해안선
        const dune = makeShield(44, 16, '#f3d98f', '#d9bd72', 4.4, 1.35); dune.position.set(-70, -1.6, -128); def.root.add(dune);
        const dune2 = makeShield(30, 11, '#f5dd96', '#dcc078', 7.7, 1.3); dune2.position.set(-110, -1.6, -110); def.root.add(dune2);
        const hill = makeShield(56, 22, '#6fae68', '#3f8a5c', 6.3, 1.4); hill.position.set(26, -1.7, -132); def.root.add(hill);
        const hill2 = makeLand(34, 12, '#66a864', '#3b8560', 8.1); hill2.position.set(76, -1.7, -104); def.root.add(hill2);
        // 리차즈베이 어촌 — 황금 모래 언덕 위 어부 오두막·삼각 깃발·파라솔 (v20270102-3)
        shZuluHut(def, -12.8, -8.6, 0.9, 0.88);
        shFestArch(def, [-4.2, 2.6], [4.2, 2.6], { text: 'RICHARDS BAY', sub: '🌾 리차즈베이 황금 사구 어촌', bg: '#b58a2a', border: '#fff4cc', h: 4.0, n: 14, cols: ['#ffd23e', '#2fa84f', '#ffffff', '#e23c2a'], pole: '#f4ead2' });
        shPennantLine(def, [-10.2, def.heightAt(-10.2, -4.4) + 3.9, -4.4], [10.2, def.heightAt(10.2, -4.4) + 3.9, -4.4], 0.9, 20, 0.40, ['#e23c2a', '#ffd23e', '#2fa84f', '#ffffff'], 0.19);
        shBeachParasol(def, 11.8, -9.4, ['#ffd23e', '#2fa84f'], 1.02, 0.07);
        def.yacht = makeShoreYacht(22, 27, 0.5); def.root.add(def.yacht.g);
        shAddGulls(def, 4, 0, -10, 24);
      },
    });

    /* ---------- DURBAN · 남아프리카 2항구 (골든 마일 해변 · 서핑 파도 · 알록달록 비치 하우스 · 해안 산책로) ---------- */
    buildShoreIsland({
      id: 'durban', origin: [20200, 0], seed: 22.7, oki: true, ind: true, za: true,
      bumps: [[9, -5, 0.5, 6], [-9, 5, 0.42, 5], [-7, -6, 0.32, 4]],
      paths: [[0, 23, 0, 9.5], [0, 9.5, -7.4, 6.4], [0, 9.5, 8.2, 6.2], [0, 9.5, -3.0, -3.5], [0, 9.5, 11.2, -2.5]],
      start: { x: 0, z: 10.5, yaw: 0 },
      spots: [
        shSpot('water', 'water', '\ud83e\udd65', '사탕수수 주스', '더반 사탕수수 주스 식수 보급', -7.4, 6.4),
        shSpot('food', 'food', '\ud83c\udf5b', '버니차우', '더반 버니차우 커리 보급', 8.2, 6.2),
        shSpot('heal', 'heal', '\ud83c\udfd6\ufe0f', '골든 마일 해변', '더반 골든 마일 해변 힐링', -3.0, -3.5, { aimYaw: -0.01, aimPitch: 0.1 }),
        shSpot('photo', 'photo', '\ud83c\udf0a', '서핑 파도 전망대', '서핑 파도 전망대 포토 스팟', 11.2, -2.5),
      ],
      props: [
        { t: 'pier' },
        { t: 'well', x: -7.4, z: 4.2, h: 2.05, rot: 0.5 },
        { t: 'hoianhouse', x: 8.4, z: 10.2, h: 2.9, rot: -3.09, col: '#f7b9c4', roof: '#3f8a9a' },
        { t: 'hoianhouse', x: 13.0, z: 2.8, h: 2.9, rot: -1.1, col: '#fbe9a8', roof: '#e2503c' },
        { t: 'hoianhouse', x: 15.2, z: 6.0, h: 2.9, rot: -1.5, col: '#a9dcd4', roof: '#f2a23a' },
        { t: 'bench', x: -3.0, z: -3.5, face: [-3.05, -8.5], h: 1.02 },
        { t: 'lighthouse', x: 15.6, z: -9.8, h: 12.0, rot: 0.7 },
        { t: 'palm', x: -12.4, z: 9.6, h: 7.0, rot: 0.5 },
        { t: 'palm', x: -11.2, z: -4.6, h: 7.2, rot: 1.4 },
        { t: 'palm', x: 7.6, z: 13.8, h: 6.8, rot: 0.9 },
        { t: 'palm', x: -4.6, z: 14.6, h: 6.8, rot: 2.8 },
        { t: 'palm', x: 14.6, z: 14.0, h: 6.4, rot: 1.8 },
        // 더반 줄루 오두막 두 채 (v20270102-3)
        { t: 'zuluhut', x: -12.9, z: -8.2, rot: 1.1, s: 0.92 },
        { t: 'zuluhut', x: 14.6, z: -11.4, rot: -2.2, s: 0.86 },
        { t: 'palm', x: 5.2, z: -11.8, h: 7.0, rot: 0.2 },
        { t: 'palm', x: -12.6, z: -10.4, h: 6.6, rot: 0.4 },
        { t: 'palm', x: -7.2, z: -12.8, h: 7.0, rot: 1.9 },
        { t: 'palm', x: 18.0, z: -5.4, h: 6.4, rot: 2.5 },
        { t: 'palm', x: 2.4, z: -14.2, h: 6.8, rot: 0.9 },
        { t: 'palm', x: -15.6, z: -6.6, h: 6.4, rot: 1.2 },
        { t: 'palm', x: -16.2, z: 2.6, h: 6.8, rot: 2.2 },
        { t: 'palm', x: 10.2, z: -8.4, h: 7.2, rot: 1.1 },
        { t: 'palm', x: -9.4, z: 13.4, h: 6.6, rot: 0.7 },
        { t: 'shiba', x: 3.2, z: 9.6, h: 0.9, rot: 0.7 },
      ],
      decorate(def) {
        const rocks = shRingRocks(def, 22.7, 42, [Math.atan2(-1, 0.6)]);
        for (let i = 0; i < 8; i++) rocks.push({ x: 12.8 + i * 0.4, z: -4.9 - (i % 3) * 0.7, s: 0.9 + (i % 3) * 0.38 });
        rocks.push({ x: 14.6, z: -4.1, s: 1.4 }, { x: 10.2, z: -5.6, s: 1.05 });
        shRocks(def, rocks);
        shFishTray(def.root, -7.0, def.heightAt(-7.0, 4.4), 4.4, 0.55);
        shOrangeCrate(def.root, -5.2, def.heightAt(-5.2, 4.6), 4.6, -0.25);
        // 더반 골든 마일 — 서핑보드 여섯 개·줄루 공예 비치 마켓 천막·삼각 깃발·방패 장식 (v20270102-3)
        const sbc = ['#ff5a46', '#ffd23e', '#2f7ae0', '#2fa84f', '#ff8a2e', '#9a5be0'];
        [[-11.0, -6.6, 0.3, 0.16], [-10.2, -7.4, -0.4, -0.13], [-12.0, -7.6, 0.9, 0.15], [10.8, -7.4, -0.3, -0.15], [11.8, -6.8, 0.5, 0.12], [12.6, -8.2, -0.8, -0.18]].forEach(([bx, bz, rot, lean], i) => shSurfboard(def, bx, bz, sbc[i], rot, lean));
        shFestStall(def, { x: -11.9, z: 8.6, rot: 1.42, cols: ['#e8a12a', '#2fa84f', '#e23c2a'], sign: 'ZULU CRAFT', sub: '🪡 줄루 공예 · 비치 마켓', itemCols: ['#c49a5a', '#e23c2a', '#ffffff'], pot: '#8a5a2a', pot2: '#ffe9c4' });
        shFestStall(def, { x: 12.3, z: 8.2, rot: -1.42, cols: ['#2fa84f', '#ffd23e', '#e23c2a'], sign: 'BUNNY CHOW', sub: '🍛 더반 버니차우', itemCols: ['#e8c15a', '#ff8a4a', '#4fa84a'], pot: '#c05a2e', pot2: '#ffe9c4' });
        shZuluShield(def, -8.4, 6.0, 0.5, ['#f4ead2', '#2a2a2a']);
        shZuluShield(def, 8.6, 5.8, -0.5, ['#e23c2a', '#f4ead2']);
        shFestArch(def, [-4.3, 2.6], [4.3, 2.6], { text: 'DURBAN GOLDEN MILE', sub: '🌊 더반 골든 마일 · 서핑 축제', bg: '#1f6f9a', border: '#ffe066', h: 4.05, n: 15, cols: ['#ffe066', '#2fa84f', '#ffffff', '#e23c2a'] });
        // 서핑 파도 — 만 앞바다로 밀려드는 하이얀 파도 줄 3겊
        def.root.add(makeSurfArc(0, 8, 44, 56 * DEG, 68 * DEG, 2.6, 0.44, 0.68));
        def.root.add(makeSurfArc(0, 8, 53, 60 * DEG, 58 * DEG, 2.0, 0.42, 0.5));
        def.root.add(makeSurfArc(0, 8, 62, 66 * DEG, 44 * DEG, 1.8, 0.4, 0.36));
        // 블러프 곶 + 푸른 해안 구릉
        const bluff = makeShield(40, 16, '#5aa062', '#3a8060', 2.9, 1.35); bluff.position.set(62, -1.8, -78); def.root.add(bluff);
        const hill = makeShield(52, 20, '#64aa64', '#3d8460', 5.8, 1.4); hill.position.set(-44, -1.7, -128); def.root.add(hill);
        def.yacht = makeShoreYacht(-20, 29, -0.55); def.root.add(def.yacht.g);
        shAddGulls(def, 4, 0, -22, 22);
      },
    });

    /* ---------- CAPE TOWN · 남아프리카 최종 항구 (테이블 마운틴 · 희망봉 등대 · 볼더스 비치 아프리카 펭귄 군락) ---------- */
    buildShoreIsland({
      id: 'capetown', origin: [21200, 0], seed: 23.9, oki: true, ind: true, za: true,
      bumps: [[-10, -4, 0.5, 6], [10, -4, 0.45, 5], [-10, 6, 0.35, 5]],
      paths: [[0, 23, 0, 9.5], [0, 9.5, -7.4, 6.4], [0, 9.5, 8.2, 6.2], [0, 9.5, -2.6, -3.4], [0, 9.5, 16.2, -14.2]],
      start: { x: 0, z: 10.5, yaw: 0 },
      spots: [
        shSpot('water', 'water', '\ud83e\uded6', '루이보스 아이스티', '케이프타운 루이보스 아이스티 식수 보급', -7.4, 6.4),
        shSpot('food', 'food', '\ud83c\udf5f', '케이프 피시앤칩스', '케이프타운 피시앤칩스 보급', 8.2, 6.2),
        shSpot('heal', 'heal', '\u26f0\ufe0f', '테이블 마운틴 힐링', '테이블 마운틴 바라보기 힐링', -2.6, -3.4, { aimYaw: 0.03, aimPitch: 0.3 }),
        shSpot('photo', 'photo', '\ud83d\udc27', '볼더스 비치 펭귄 포토', '볼더스 비치 펭귄 군락 포토 스팟', 16.2, -14.2),
      ],
      props: [
        { t: 'pier' },
        { t: 'well', x: -7.4, z: 4.2, h: 2.05, rot: -0.35 },
        { t: 'hoianhouse', x: 8.4, z: 10.2, h: 2.9, rot: -3.09, col: '#f7b9c4', roof: '#3f8a9a' },
        { t: 'hoianhouse', x: 13.0, z: 2.8, h: 2.9, rot: -1.1, col: '#a9dcd4', roof: '#e2503c' },
        { t: 'bench', x: -2.6, z: -3.4, face: [-3.05, -8.5], h: 1.02 },
        { t: 'lighthouse', x: -15.0, z: -7.4, h: 12.5, rot: 0.7 },
        { t: 'palm', x: -11.5, z: 9.5, h: 7.2, rot: 0.4 },
        { t: 'palm', x: -10.8, z: -6.5, h: 6.6, rot: 1.2 },
        { t: 'palm', x: 13.4, z: -3.4, h: 6.9, rot: 2.1 },
        { t: 'palm', x: -12.8, z: -1.2, h: 6.4, rot: 0.3 },
        { t: 'palm', x: 6.6, z: -9.8, h: 6.8, rot: 1.7 },
        { t: 'palm', x: 15.4, z: 6.8, h: 6.8, rot: 2.8 },
        { t: 'palm', x: -5.6, z: 13.8, h: 7.4, rot: 1.1 },
        { t: 'palm', x: 11.8, z: 12.6, h: 6.4, rot: 2.4 },
        { t: 'palm', x: 1.5, z: -15.8, h: 7.2, rot: 0.8 },
        { t: 'palm', x: -15.8, z: -9.8, h: 6.8, rot: 1.9 },
        { t: 'palm', x: 15.6, z: 0.4, h: 6.0, rot: 0.2 },
        { t: 'palm', x: -16.4, z: 4.2, h: 7.0, rot: 1.5 },
        { t: 'palm', x: -6.8, z: -13.4, h: 6.6, rot: 2.6 },
        { t: 'shiba', x: 3.6, z: 9.9, h: 0.9, rot: 0.4 },
        // 🐧 볼더스 비치 아프리카 펭귄 군락 — 모래사장 가장자리 (반지름 24~25.5 m), 바위 금 맞은편
        { t: 'penguin', x: 21.9, z: -10.2, h: 0.66, rot: 2.6 },
        { t: 'penguin', x: 22.0, z: -12.2, h: 0.70, rot: 2.2 },
        { t: 'penguin', x: 21.0, z: -13.6, h: 0.60, rot: 2.9 },
        { t: 'penguin', x: 19.9, z: -15.0, h: 0.64, rot: 2.0 },
        { t: 'penguin', x: 19.3, z: -16.7, h: 0.62, rot: 2.4 },
        { t: 'penguin', x: 16.1, z: -18.6, h: 0.68, rot: 1.8 },
        { t: 'penguin', x: 13.8, z: -21.3, h: 0.61, rot: 2.7 },
        { t: 'penguin', x: 11.3, z: -21.2, h: 0.58, rot: 2.1 },
      ],
      decorate(def) {
        const rocks = shRingRocks(def, 19.9, 40);
        // 볼더스 비치 — 분홍빛 도는 하이얀 화강암 바위들 (펭귄 군락 바로 뒤, 보행 반경 밖)
        [[25.6, -22.4, 1.55], [28.0, -19.0, 1.25], [29.2, -13.6, 1.05], [23.6, -25.2, 1.3], [28.6, -23.6, 1.1], [30.0, -8.6, 0.95]].forEach(([x, z, s]) => rocks.push({ x, z, s }));
        shRocks(def, rocks);
        shFishTray(def.root, -7.0, def.heightAt(-7.0, 4.4), 4.4, 0.55);
        shOrangeCrate(def.root, -5.2, def.heightAt(-5.2, 4.6), 4.6, -0.25);
        // 보캅(Bo-Kaap) 스타일 원색 포인트 건물 3채 + 간판 (v20270102-3) — 펭귄 군락은 그대로
        shOlindaHouse(def, { x: -12.4, z: -7.4, rot: 0.85, col: '#ff6fa8', roof: '#7a3a4a', w: 3.5, d: 2.9, h: 4.6, shutter: '#2f7a5a' });
        shOlindaHouse(def, { x: 13.4, z: 7.4, rot: -1.2, col: '#5fd8e0', roof: '#3a4a7a', w: 3.5, d: 2.9, h: 4.2, shutter: '#e2503c' });
        shOlindaHouse(def, { x: -13.4, z: 7.2, rot: 1.25, col: '#ffe066', roof: '#4a5a3a', w: 3.3, d: 2.8, h: 4.0, shutter: '#2f4fc0' });
        shViewSign(def, 6.0, 9.4, -0.32, 'BO-KAAP', '🌈 케이프타운 보캅 원색 골목', '#c8425a');
        // 테이블 마운틴 — 만 건너편에 우뚝 솟은 평평한 탁자형 산 + 봉우리들 (데별스피크 · 라이온스헤드)
        const table = makeTableMountain(168, 70, 70, 2.4); table.position.set(-8, -1.6, -162); def.root.add(table);
        const devils = makeIndianPeak(26, 42, '#6d8468', '#a5aca2', 3.3, false); devils.position.set(-112, -1.7, -140); def.root.add(devils);
        const lions = makeIndianPeak(18, 32, '#6d8468', '#aab1a6', 5.1, false); lions.position.set(70, -1.7, -146); def.root.add(lions);
        // 희망봉 앞바다 서핑 파도
        def.root.add(makeSurfArc(0, 8, 47, 58 * DEG, 64 * DEG, 2.4, 0.42, 0.55));
        def.root.add(makeSurfArc(0, 8, 56, 64 * DEG, 50 * DEG, 1.9, 0.4, 0.36));
        def.yacht = makeShoreYacht(-20, 30, -0.5); def.root.add(def.yacht.g);
        shAddGulls(def, 4, 0, -14, 24);
      },
    });

    /* ================================================================ 7구간 · 남대서양 상륙 섬 특색 볼거리 helpers (v20270102-1)
       — 항구마다 완전히 다른 큰 볼거리·살아 움직이는 축제: 헤시피 카니발 & 프레보 우산 거리 · 페르난두 바다거북 보호 캠프 · 세인트헬레나 시계탑 광장 & 야곱의 사다리 — */
    function shAddCollider(def, x, z, r, kind) { (def.extraCols || (def.extraCols = [])).push({ x, z, r, kind: kind || 'sat' }); }
    let _satCobbleTex = null;
    function shSatCobbleTex() {
      if (_satCobbleTex) return _satCobbleTex;
      const S = 256; const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
      g.fillStyle = '#ddd5c2'; g.fillRect(0, 0, S, S);
      let s = 4177; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      for (let row = 0; row < 10; row++) {
        for (let col = -1; col < 10; col++) {
          const w = S / 9.2, h = S / 10;
          const x = col * w + (row % 2) * w * 0.5, y = row * h;
          const l = 172 + Math.floor(rnd() * 54);
          g.fillStyle = 'rgb(' + l + ',' + (l - 9) + ',' + (l - 26) + ')';
          g.beginPath();
          if (g.roundRect) g.roundRect(x + 1.5, y + 1.5, w - 3, h - 3, 5); else g.rect(x + 1.5, y + 1.5, w - 3, h - 3);
          g.fill();
          g.strokeStyle = 'rgba(86,72,50,0.55)'; g.lineWidth = 2.2; g.stroke();
        }
      }
      const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true;
      _satCobbleTex = t; return t;
    }
    function makeSignTexture(text, opts) {
      opts = opts || {}; const key = text + '|' + JSON.stringify(opts); if (_satSignTex[key]) return _satSignTex[key];
      const W = opts.w || 512, H = opts.h || 128;
      const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
      g.fillStyle = opts.bg || '#1b3d8c'; g.fillRect(0, 0, W, H);
      if (opts.border) { g.strokeStyle = opts.border; g.lineWidth = Math.max(4, H * 0.05); g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, W - g.lineWidth, H - g.lineWidth); }
      g.fillStyle = opts.fg || '#fff6d8'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '900 ' + (opts.size || Math.round(H * 0.44)) + 'px "Jua","Pretendard","Noto Sans KR",sans-serif';
      g.fillText(text, W / 2, opts.sub ? H * 0.40 : H * 0.52, W * 0.92);
      if (opts.sub) { g.font = '700 ' + (opts.subSize || Math.round(H * 0.22)) + 'px "Jua","Pretendard","Noto Sans KR",sans-serif'; g.fillStyle = opts.subFg || opts.fg || '#fff6d8'; g.fillText(opts.sub, W / 2, H * 0.76, W * 0.92); }
      const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; t.needsUpdate = true; _satSignTex[key] = t; return t;
    }
    // 지형 높이를 따라 굽은 광장·모래판 바닥 원판 (통통 튀지 않는 자갈 광장·모래 캠프장)
    function shGroundDisc(def, cx, cz, rx, rz, col, opts) {
      opts = opts || {};
      const rings = 5, seg = 44;
      const pos = [], uv = [], colArr = [], idx = [];
      const c0 = new T.Color(col), c1 = new T.Color(opts.edge || col), tc = new T.Color();
      for (let r = 0; r <= rings; r++) {
        const rr = r / rings;
        for (let s = 0; s <= seg; s++) {
          const a = (s / seg) * Math.PI * 2;
          const wob = r === rings ? 1 + 0.045 * Math.sin(a * 5 + cx * 0.3 + cz * 0.2) : 1;
          const px = cx + Math.cos(a) * rx * rr * wob, pz = cz + Math.sin(a) * rz * rr * wob;
          pos.push(px, def.heightAt(px, pz) + (opts.yOff || 0.06), pz);
          uv.push((px - cx) / 2.6, (pz - cz) / 2.6);
          tc.copy(c0).lerp(c1, rr * rr); colArr.push(tc.r, tc.g, tc.b);
        }
      }
      const row = seg + 1;
      for (let r = 0; r < rings; r++) for (let s = 0; s < seg; s++) { const a = r * row + s, b = a + row; idx.push(a, a + 1, b, a + 1, b + 1, b); }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      geo.setAttribute('color', new T.Float32BufferAttribute(colArr, 3));
      geo.setIndex(idx); geo.computeVertexNormals();
      const mat = new T.MeshStandardMaterial({ vertexColors: true, map: opts.map || null, roughness: 0.94, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const mesh = new T.Mesh(geo, mat); mesh.renderOrder = 1; def.root.add(mesh); return mesh;
    }
    // 조지안 가로등 — 짙은 초록 기둥 + 따뜻한 빛 갓 (밤에는 은은하게 발광)
    function shStreetLamp(def, x, z, h) {
      h = h || 4.3; const g = new T.Group();
      const post = new T.MeshStandardMaterial({ color: '#22362c', roughness: 0.55, metalness: 0.35 });
      const base = new T.Mesh(new T.CylinderGeometry(0.20, 0.30, 0.55, 10), post); base.position.y = 0.275; g.add(base);
      const pole = new T.Mesh(new T.CylinderGeometry(0.075, 0.11, h, 8), post); pole.position.y = h / 2; g.add(pole);
      const arm = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.9, 6), post); arm.rotation.z = Math.PI / 2; arm.position.set(0.35, h - 0.25, 0); g.add(arm);
      const lampMat = new T.MeshStandardMaterial({ color: '#fff2c4', emissive: new T.Color('#ffcf7a'), emissiveIntensity: 1.25, roughness: 0.4 });
      const cage = new T.Mesh(new T.CylinderGeometry(0.27, 0.20, 0.5, 6), lampMat); cage.position.set(0.72, h - 0.55, 0); g.add(cage);
      const cap = new T.Mesh(new T.ConeGeometry(0.32, 0.24, 6), post); cap.position.set(0.72, h - 0.18, 0); g.add(cap);
      const gm = new T.SpriteMaterial({ map: glowTex, color: 0xffd48a, transparent: true, opacity: 0.5, depthWrite: false, blending: T.AdditiveBlending, fog: false });
      const gl = new T.Sprite(gm); gl.position.set(0.72, h - 0.55, 0); gl.scale.set(2.6, 2.6, 1); g.add(gl);
      lanternGlowMats.push(gm);
      g.position.set(x, def.heightAt(x, z) - 0.04, z);
      g.rotation.y = Math.atan2(-(-1.5 - z), (0 - x));   // 가로등 팔이 광장 쪽을 향하도록
      def.root.add(g);
      shAddCollider(def, x, z, 0.26, 'lamp');
      return g;
    }
    // 축제·시장 노점 — 스트라이프 천막 + 카운터 + 간판 보드 + 상품 (우물·과일상자 반복 대신 항구별 특색 노점)
    function shFestStall(def, p) {
      const g = new T.Group();
      const wood = new T.MeshStandardMaterial({ color: '#b98452', roughness: 0.85 });
      const woodD = new T.MeshStandardMaterial({ color: '#8a5f38', roughness: 0.88 });
      const cols = p.cols || ['#ff5a46', '#ffd23e', '#2fa84f'];
      const w = p.w || 2.7, d = p.d || 1.3, ch = p.h || 2.75;
      const top = new T.Mesh(new T.BoxGeometry(w, 0.12, d), wood); top.position.y = 1.02; g.add(top);
      const front = new T.Mesh(new T.BoxGeometry(w, 0.86, 0.08), new T.MeshStandardMaterial({ color: cols[0], roughness: 0.8 })); front.position.set(0, 0.55, d / 2 - 0.03); g.add(front);
      const stripe = new T.Mesh(new T.BoxGeometry(w, 0.16, 0.09), new T.MeshStandardMaterial({ color: cols[1], roughness: 0.8 })); stripe.position.set(0, 0.72, d / 2 - 0.02); g.add(stripe);
      for (const sx of [-w / 2 + 0.08, w / 2 - 0.08]) for (const sz of [-d / 2 + 0.08, d / 2 - 0.08]) { const leg = new T.Mesh(new T.BoxGeometry(0.1, 1.0, 0.1), woodD); leg.position.set(sx, 0.5, sz); g.add(leg); }
      for (const sx of [-w / 2 + 0.05, w / 2 - 0.05]) for (const sz of [-d / 2 + 0.05, d / 2 - 0.05]) { const post = new T.Mesh(new T.CylinderGeometry(0.045, 0.05, ch, 6), woodD); post.position.set(sx, ch / 2, sz); g.add(post); }
      const canopy = new T.Mesh(makeStripedCanopy(w * 0.86, 0.72, 8, cols, true), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: T.DoubleSide, emissive: new T.Color('#4a3210'), emissiveIntensity: 0.22 }));
      canopy.rotation.x = -0.20; canopy.position.set(0, ch + 0.06, 0.10); canopy.scale.z = 0.72; g.add(canopy);
      const signTex = makeSignTexture(p.sign || 'STALL', { bg: p.signBg || cols[2] || '#1b3d8c', fg: '#fff4cc', border: '#ffd23e', sub: p.sub || '', w: 1024, h: 192, size: 90, subSize: 40 });
      const boardBack = new T.Mesh(new T.BoxGeometry(w * 1.0, w * 0.2, 0.06), woodD); boardBack.position.set(0, ch - 0.20, d / 2 - 0.12); g.add(boardBack);
      const board = new T.Mesh(new T.PlaneGeometry(w * 0.96, w * 0.96 * 0.19), new T.MeshBasicMaterial({ map: signTex, side: T.DoubleSide })); board.position.set(0, ch - 0.20, d / 2 - 0.08); g.add(board);
      const itemCols = p.itemCols || ['#ffd23e', '#ff8a2e', '#fff0b0'];
      for (let i = 0; i < 5; i++) {
        const it = new T.Mesh(i % 2 ? new T.SphereGeometry(0.115, 10, 8) : new T.CylinderGeometry(0.085, 0.07, 0.22, 10), new T.MeshStandardMaterial({ color: itemCols[i % itemCols.length], roughness: 0.5, emissive: new T.Color(itemCols[i % itemCols.length]), emissiveIntensity: 0.16 }));
        it.position.set(-w * 0.30 + i * w * 0.15, i % 2 ? 1.20 : 1.19, d * 0.16 * ((i % 2) ? 1 : -1)); g.add(it);
      }
      if (p.pot) {
        const pot = new T.Mesh(new T.CylinderGeometry(0.30, 0.24, 0.34, 14), new T.MeshStandardMaterial({ color: p.pot, roughness: 0.6, metalness: 0.1 })); pot.position.set(-w * 0.34, 1.30, 0); g.add(pot);
        const lid = new T.Mesh(new T.SphereGeometry(0.30, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshStandardMaterial({ color: p.pot2 || '#d9d2c2', roughness: 0.5 })); lid.position.set(-w * 0.34, 1.46, 0); lid.scale.y = 0.4; g.add(lid);
      }
      g.position.set(p.x, def.heightAt(p.x, p.z) - 0.03, p.z); g.rotation.y = p.rot || 0; def.root.add(g);
      shAddCollider(def, p.x, p.z, p.colR || 1.5, 'stall');
      return g;
    }
    // 올린다 식민지풍 원색 주택 — 노랑·코랄·코발트·민트·오렌지 회벽 + 흰 필라스터·셔터 + 테라코타 기와 물매지붕 + 2층 발코니
    function shOlindaHouse(def, p) {
      const g = new T.Group();
      const w = p.w || 4.3, d = p.d || 3.3, h = p.h || 6.0;
      const wallCol = p.col || '#ffd23e';
      const wall = new T.MeshStandardMaterial({ color: wallCol, roughness: 0.86, emissive: new T.Color(wallCol), emissiveIntensity: 0.10 });
      const trim = new T.MeshStandardMaterial({ color: '#fbf4e2', roughness: 0.85 });
      const glass = new T.MeshStandardMaterial({ color: '#2a3a4e', roughness: 0.35, metalness: 0.2, emissive: new T.Color('#ffd98a'), emissiveIntensity: 0.35 });
      const tile = new T.MeshStandardMaterial({ color: p.roof || '#d9603c', roughness: 0.78 });
      const body = new T.Mesh(new T.BoxGeometry(w, h, d), wall); body.position.y = h / 2; g.add(body);
      for (const sx of [-w / 2, w / 2]) for (const sz of [-d / 2, d / 2]) { const pl = new T.Mesh(new T.BoxGeometry(0.22, h, 0.22), trim); pl.position.set(sx, h / 2, sz); g.add(pl); }
      const band = new T.Mesh(new T.BoxGeometry(w + 0.1, 0.18, d + 0.1), trim); band.position.y = h * 0.5; g.add(band);
      const eave = new T.Mesh(new T.BoxGeometry(w + 0.5, 0.2, d + 0.5), trim); eave.position.y = h + 0.02; g.add(eave);
      const hw = d / 2 + 0.42, ang = 0.58, rise = hw * Math.tan(ang);
      for (const sgn of [-1, 1]) {
        const slab = new T.Mesh(new T.BoxGeometry(w + 0.56, 0.16, hw / Math.cos(ang) + 0.1), tile);
        slab.position.set(0, h + 0.10 + rise / 2, sgn * hw / 2); slab.rotation.x = sgn * ang; g.add(slab);
      }
      const ridge = new T.Mesh(new T.BoxGeometry(w + 0.64, 0.2, 0.3), tile); ridge.position.y = h + 0.16 + rise; g.add(ridge);
      const winW = 0.72, winH = 1.15; const shCol = p.shutter || '#2f7a5a';
      for (const fy of [h * 0.70, h * 0.27]) {
        for (const fx of [-w * 0.25, w * 0.25]) {
          const fr = new T.Mesh(new T.BoxGeometry(winW + 0.16, winH + 0.16, 0.08), trim); fr.position.set(fx, fy, d / 2 + 0.03); g.add(fr);
          const gl = new T.Mesh(new T.BoxGeometry(winW, winH, 0.10), glass); gl.position.set(fx, fy, d / 2 + 0.05); g.add(gl);
          for (const sgn of [-1, 1]) { const sh = new T.Mesh(new T.BoxGeometry(0.20, winH, 0.05), new T.MeshStandardMaterial({ color: shCol, roughness: 0.7 })); sh.position.set(fx + sgn * (winW / 2 + 0.22), fy, d / 2 + 0.06); g.add(sh); }
        }
      }
      const doorFr = new T.Mesh(new T.BoxGeometry(1.0, 2.05, 0.08), trim); doorFr.position.set(0, 1.05, d / 2 + 0.03); g.add(doorFr);
      const door = new T.Mesh(new T.BoxGeometry(0.82, 1.9, 0.11), new T.MeshStandardMaterial({ color: p.door || '#3f6d9a', roughness: 0.7 })); door.position.set(0, 0.98, d / 2 + 0.05); g.add(door);
      const bal = new T.Mesh(new T.BoxGeometry(w * 0.72, 0.10, 0.5), trim); bal.position.set(0, h * 0.47, d / 2 + 0.28); g.add(bal);
      for (let i = 0; i < 6; i++) { const rl = new T.Mesh(new T.BoxGeometry(0.06, 0.62, 0.06), trim); rl.position.set(-w * 0.33 + i * (w * 0.66 / 5), h * 0.47 + 0.36, d / 2 + 0.5); g.add(rl); }
      const rail = new T.Mesh(new T.BoxGeometry(w * 0.72, 0.08, 0.08), trim); rail.position.set(0, h * 0.47 + 0.68, d / 2 + 0.5); g.add(rail);
      g.position.set(p.x, def.heightAt(p.x, p.z) - 0.08, p.z); g.rotation.y = p.rot || 0; def.root.add(g);
      shAddCollider(def, p.x, p.z, Math.max(w, d) * 0.56, 'house');
      return g;
    }
    // 조지안 스타일 영국령 주택 — 흰/파스텔 회벽 + 흰 격자 6칸 창 + 슬레이트 박공지붕 + 굴뚝
    function shGeorgianHouse(def, p) {
      const g = new T.Group();
      const w = p.w || 4.6, d = p.d || 3.6, h = p.h || 5.8;
      const wallCol = p.col || '#f6efe0';
      const wall = new T.MeshStandardMaterial({ color: wallCol, roughness: 0.86, emissive: new T.Color(wallCol), emissiveIntensity: 0.12 });
      const trim = new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8 });
      const glass = new T.MeshStandardMaterial({ color: '#33465c', roughness: 0.3, metalness: 0.2, emissive: new T.Color('#ffd98a'), emissiveIntensity: 0.30 });
      const slate = new T.MeshStandardMaterial({ color: p.roof || '#4f5a68', roughness: 0.8 });
      const body = new T.Mesh(new T.BoxGeometry(w, h, d), wall); body.position.y = h / 2; g.add(body);
      const ww = 0.78, wh = 1.42;
      const addWin = (fx, fy) => {
        const fr = new T.Mesh(new T.BoxGeometry(ww + 0.18, wh + 0.18, 0.08), trim); fr.position.set(fx, fy, d / 2 + 0.03); g.add(fr);
        const gl = new T.Mesh(new T.BoxGeometry(ww, wh, 0.10), glass); gl.position.set(fx, fy, d / 2 + 0.05); g.add(gl);
        const bv = new T.Mesh(new T.BoxGeometry(0.05, wh, 0.12), trim); bv.position.set(fx, fy, d / 2 + 0.06); g.add(bv);
        for (const gy of [-wh * 0.22, wh * 0.22]) { const bh = new T.Mesh(new T.BoxGeometry(ww, 0.05, 0.12), trim); bh.position.set(fx, fy + gy, d / 2 + 0.06); g.add(bh); }
        const sill = new T.Mesh(new T.BoxGeometry(ww + 0.3, 0.09, 0.2), trim); sill.position.set(fx, fy - wh / 2 - 0.12, d / 2 + 0.08); g.add(sill);
      };
      for (const fx of [-w * 0.27, w * 0.27]) { addWin(fx, h * 0.69); addWin(fx, h * 0.27); }
      const dfr = new T.Mesh(new T.BoxGeometry(1.22, 2.3, 0.12), trim); dfr.position.set(0, 1.16, d / 2 + 0.04); g.add(dfr);
      const door = new T.Mesh(new T.BoxGeometry(0.98, 2.08, 0.14), new T.MeshStandardMaterial({ color: p.door || '#2e5a48', roughness: 0.65 })); door.position.set(0, 1.05, d / 2 + 0.06); g.add(door);
      const fan = new T.Mesh(new T.BoxGeometry(0.98, 0.34, 0.15), glass); fan.position.set(0, 2.26, d / 2 + 0.07); g.add(fan);
      const hw = d / 2 + 0.36, ang = 0.66, rise = hw * Math.tan(ang);
      for (const sgn of [-1, 1]) {
        const slab = new T.Mesh(new T.BoxGeometry(w + 0.5, 0.16, hw / Math.cos(ang) + 0.1), slate); slab.position.set(0, h + 0.08 + rise / 2, sgn * hw / 2); slab.rotation.x = sgn * ang; g.add(slab);
      }
      for (const cx of [-w * 0.3, w * 0.3]) {
        const ch = new T.Mesh(new T.BoxGeometry(0.55, 1.3, 0.55), new T.MeshStandardMaterial({ color: '#c9b8a2', roughness: 0.9 })); ch.position.set(cx, h + rise - 0.1, -d * 0.18); g.add(ch);
        const cp = new T.Mesh(new T.BoxGeometry(0.68, 0.14, 0.68), trim); cp.position.set(cx, h + rise + 0.56, -d * 0.18); g.add(cp);
      }
      g.position.set(p.x, def.heightAt(p.x, p.z) - 0.08, p.z); g.rotation.y = p.rot || 0; def.root.add(g);
      shAddCollider(def, p.x, p.z, Math.max(w, d) * 0.55, 'house');
      return g;
    }
    // 석조 요새 아치 출입문 — 두 석조 교각 + 반원 아치 + 쐐기돌 + 성벽 톱니 + 작은 깃발 (아래로 지나 다닐 수 있다)
    function shCastleGate(def, cx, cz, rot) {
      const g = new T.Group();
      const stone = new T.MeshStandardMaterial({ color: '#e9e0cc', roughness: 0.9, emissive: new T.Color('#5a5446'), emissiveIntensity: 0.10 });
      const stoneD = new T.MeshStandardMaterial({ color: '#cfc5ae', roughness: 0.9 });
      const pierW = 0.9, pierD = 1.1, pierH = 3.4, span = 1.5;
      for (const sx of [-span, span]) {
        const p = new T.Mesh(new T.BoxGeometry(pierW, pierH, pierD), stone); p.position.set(sx, pierH / 2, 0); g.add(p);
        const cap = new T.Mesh(new T.BoxGeometry(pierW + 0.22, 0.22, pierD + 0.22), stoneD); cap.position.set(sx, pierH + 0.11, 0); g.add(cap);
        for (const bx of [-0.25, 0.25]) { const mm = new T.Mesh(new T.BoxGeometry(0.34, 0.38, pierD + 0.1), stone); mm.position.set(sx + bx, pierH + 0.40, 0); g.add(mm); }
        const base = new T.Mesh(new T.BoxGeometry(pierW + 0.28, 0.4, pierD + 0.28), stoneD); base.position.set(sx, 0.2, 0); g.add(base);
      }
      const arch = new T.Mesh(new T.TorusGeometry(span, 0.30, 10, 22, Math.PI), stoneD); arch.position.set(0, pierH - 0.25, 0); g.add(arch);
      const key = new T.Mesh(new T.BoxGeometry(0.5, 0.62, 1.16), stone); key.position.set(0, pierH - 0.25 + span + 0.12, 0); g.add(key);
      const pole = new T.Mesh(new T.CylinderGeometry(0.045, 0.055, 1.5, 6), stoneD); pole.position.set(0, pierH + span + 1.0, 0); g.add(pole);
      const flag = new T.Mesh(new T.PlaneGeometry(1.15, 0.72), new T.MeshStandardMaterial({ color: '#1e3f96', roughness: 0.8, side: T.DoubleSide, emissive: new T.Color('#12285e'), emissiveIntensity: 0.25 })); flag.position.set(0.60, pierH + span + 1.22, 0); g.add(flag);
      const gy = Math.min(def.heightAt(cx - 1, cz), def.heightAt(cx + 1, cz), def.heightAt(cx, cz));
      g.position.set(cx, gy - 0.08, cz); g.rotation.y = rot || 0; def.root.add(g);
      shAddCollider(def, cx - span * Math.cos(rot || 0), cz + span * Math.sin(rot || 0), 0.56, 'gatepier');
      shAddCollider(def, cx + span * Math.cos(rot || 0), cz - span * Math.sin(rot || 0), 0.56, 'gatepier');
      (def.flutters = def.flutters || []).push({ m: flag, base: 0, amp: 0.26, sp: 3.2, ph: 1.1 });
      return g;
    }
    // 나무 안내판 (전망대·캠프 표지)
    function shViewSign(def, x, z, rot, text, sub, bg) {
      const g = new T.Group();
      const wood = new T.MeshStandardMaterial({ color: '#7d5a36', roughness: 0.9 });
      for (const sx of [-1.0, 1.0]) { const post = new T.Mesh(new T.BoxGeometry(0.14, 2.1, 0.14), wood); post.position.set(sx, 1.05, 0); g.add(post); }
      const tex = makeSignTexture(text, { bg: bg || '#1e4a56', fg: '#fff6d8', border: '#ffd23e', sub: sub || '', w: 1024, h: 256, size: 74, subSize: 40 });
      const back = new T.Mesh(new T.BoxGeometry(2.56, 0.96, 0.08), wood); back.position.set(0, 1.62, 0); g.add(back);
      const bd = new T.Mesh(new T.PlaneGeometry(2.5, 0.9), new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide })); bd.position.set(0, 1.62, 0.06); g.add(bd);
      g.position.set(x, def.heightAt(x, z) - 0.04, z); g.rotation.y = rot; def.root.add(g);
      shAddCollider(def, x, z, 0.95, 'sign');
      return g;
    }
    // 깃발 게양대 + 펄럭이는 배너
    function shBannerPole(def, x, z, h, tex, opts) {
      opts = opts || {}; const g = new T.Group();
      const poleM = new T.MeshStandardMaterial({ color: '#f4ead2', roughness: 0.6, metalness: 0.1 });
      const pole = new T.Mesh(new T.CylinderGeometry(0.10, 0.14, h, 8), poleM); pole.position.y = h / 2; g.add(pole);
      const orb = new T.Mesh(new T.SphereGeometry(0.24, 10, 8), new T.MeshStandardMaterial({ color: '#ffd23e', roughness: 0.35, metalness: 0.4 })); orb.position.y = h + 0.18; g.add(orb);
      const bw = opts.w || 2.2, bh = opts.h || 3.4;
      const flag = new T.Mesh(new T.PlaneGeometry(bw, bh), new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide })); flag.position.set(bw / 2 + 0.1, h - bh / 2 - 0.15, 0); g.add(flag);
      g.position.set(x, def.heightAt(x, z) - 0.05, z); g.rotation.y = opts.rot || 0; def.root.add(g);
      shAddCollider(def, x, z, 0.3, 'bannerpole');
      (def.flutters = def.flutters || []).push({ m: flag, base: 0, amp: 0.16, sp: 2.3, ph: x * 0.7 });
      return g;
    }
    // 바다거북 보호 둥지 — 모래 무덤 + 나무 말뚝 12개 + 색색 깃발 울타리 + 안내 팻말
    function shTurtleNest(def, x, z, idx) {
      const g = new T.Group(); const y = def.heightAt(x, z);
      const mound = new T.Mesh(new T.SphereGeometry(1.0, 16, 10), new T.MeshStandardMaterial({ color: '#efd79c', roughness: 1 })); mound.scale.set(1.15, 0.18, 1.0); mound.position.y = 0.06; g.add(mound);
      const flagCols = ['#ff5a46', '#ffd23e', '#2fa84f', '#2f7ae0'];
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const sx = Math.cos(a) * 1.42, sz = Math.sin(a) * 1.02;
        const stake = new T.Mesh(new T.CylinderGeometry(0.04, 0.055, 0.66, 5), new T.MeshStandardMaterial({ color: '#8a6238', roughness: 0.9 })); stake.position.set(sx, 0.33, sz); g.add(stake);
        const col = flagCols[i % flagCols.length];
        const fl = new T.Mesh(new T.PlaneGeometry(0.26, 0.17), new T.MeshStandardMaterial({ color: col, roughness: 0.7, side: T.DoubleSide, emissive: new T.Color(col), emissiveIntensity: 0.2 })); fl.position.set(sx + 0.14, 0.56, sz); fl.rotation.y = a + 0.5; g.add(fl);
        (def.flutters = def.flutters || []).push({ m: fl, base: fl.rotation.y, amp: 0.35, sp: 3.2 + (i % 3) * 0.5, ph: i * 0.9 + idx });
      }
      const tex = makeSignTexture('NINHO ' + (idx + 1), { bg: '#0e6a7a', fg: '#fff3c0', border: '#ffd23e', sub: '🐢 TARTARUGA · 둥지', w: 512, h: 192, size: 62, subSize: 30 });
      const bdG = new T.Group();
      const post = new T.Mesh(new T.CylinderGeometry(0.04, 0.05, 0.9, 5), new T.MeshStandardMaterial({ color: '#8a6238', roughness: 0.9 })); post.position.y = 0.45; bdG.add(post);
      const bb = new T.Mesh(new T.BoxGeometry(0.99, 0.40, 0.04), new T.MeshStandardMaterial({ color: '#7d5a36', roughness: 0.9 })); bb.position.set(0, 0.82, 0); bdG.add(bb);
      const bd = new T.Mesh(new T.PlaneGeometry(0.95, 0.36), new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide })); bd.position.set(0, 0.82, 0.03); bdG.add(bd);
      bdG.position.set(0.2, 0, 1.42); g.add(bdG);
      g.position.set(x, y - 0.03, z); def.root.add(g);
      (def.nests = def.nests || []).push({ x, z, r: 1.9 });
      shAddCollider(def, x, z, 1.45, 'nest');
      return g;
    }
    // 모래에 꽂힌 알록달록 서핑보드
    function shSurfboard(def, x, z, col, rot, lean) {
      const g = new T.Group();
      const board = new T.Mesh(new T.CapsuleGeometry(0.36, 1.85, 4, 10), new T.MeshStandardMaterial({ color: col, roughness: 0.5, emissive: new T.Color(col), emissiveIntensity: 0.14 })); board.scale.z = 0.16; g.add(board);
      const stripe = new T.Mesh(new T.BoxGeometry(0.14, 1.9, 0.075), new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 })); stripe.position.z = 0.05; g.add(stripe);
      const fin = new T.Mesh(new T.ConeGeometry(0.10, 0.34, 5), new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 })); fin.rotation.z = Math.PI; fin.position.set(0, -0.95, -0.10); fin.scale.z = 0.5; g.add(fin);
      g.position.set(x, def.heightAt(x, z) + 0.95, z); g.rotation.set(0.06, rot || 0, lean || 0); def.root.add(g);
      shAddCollider(def, x, z, 0.42, 'board');
      return g;
    }
    // 비치 파라솔 — 알록달록 부채꼴 캐노피 + 흰 기둥
    function shBeachParasol(def, x, z, cols, s, lean) {
      const g = new T.Group();
      const pole = new T.Mesh(new T.CylinderGeometry(0.05, 0.06, 2.9, 6), new T.MeshStandardMaterial({ color: '#f4ead2', roughness: 0.7 })); pole.position.y = 1.45; g.add(pole);
      const cap = new T.Mesh(makeStripedCanopy(1.95, 0.82, 8, cols, true), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: T.DoubleSide, emissive: new T.Color('#4a3210'), emissiveIntensity: 0.18 })); cap.position.y = 2.72; g.add(cap);
      const tip = new T.Mesh(new T.ConeGeometry(0.08, 0.3, 6), new T.MeshStandardMaterial({ color: '#ffd23e', roughness: 0.4 })); tip.position.y = 3.28; g.add(tip);
      g.scale.setScalar(s || 1); g.position.set(x, def.heightAt(x, z) - 0.05, z); g.rotation.z = lean || 0.08; g.rotation.y = x * 0.7; def.root.add(g);
      shAddCollider(def, x, z, 0.3, 'parasol');
      return g;
    }
    // 유목 통나무 벤치
    function shLogBench(def, x, z, rot) {
      const g = new T.Group(); const wood = new T.MeshStandardMaterial({ color: '#b98a5e', roughness: 0.9 }); const woodD = new T.MeshStandardMaterial({ color: '#96704a', roughness: 0.92 });
      const log = new T.Mesh(new T.CylinderGeometry(0.36, 0.38, 3.0, 12), wood); log.rotation.z = Math.PI / 2; log.position.y = 0.62; g.add(log);
      for (const sx of [-1.0, 1.0]) { const st = new T.Mesh(new T.CylinderGeometry(0.34, 0.4, 0.44, 10), woodD); st.position.set(sx, 0.22, 0); g.add(st); }
      g.position.set(x, def.heightAt(x, z) - 0.04, z); g.rotation.y = rot || 0; def.root.add(g);
      shAddCollider(def, x, z, 1.2, 'bench');
      return g;
    }
    // 앵무 횃대 — 원목 기둥 + 좌우로 뻗은 나뭇가지 횃대 + 작은 잎 장식 (헤시피 투칸·마코앵무가 앉는 자리)
    function shBirdPerch(def, x, z, h, opts) {
      opts = opts || {};
      const g = new T.Group();
      const wood = new T.MeshStandardMaterial({ color: '#9a6b42', roughness: 0.92 });
      const woodD = new T.MeshStandardMaterial({ color: '#7a5230', roughness: 0.94 });
      const base = new T.Mesh(new T.CylinderGeometry(0.30, 0.38, 0.28, 8), woodD); base.position.y = 0.14; g.add(base);
      const post = new T.Mesh(new T.CylinderGeometry(0.085, 0.12, h, 7), wood); post.position.y = h / 2; g.add(post);
      const bw = opts.bar || 1.5;
      const bar = new T.Mesh(new T.CylinderGeometry(0.075, 0.095, bw, 7), woodD); bar.rotation.z = Math.PI / 2; bar.position.set(0, h - 0.02, 0); g.add(bar);
      const leafM = new T.MeshStandardMaterial({ color: '#3f9a5a', roughness: 0.8, emissive: new T.Color('#1e5a30'), emissiveIntensity: 0.18 });
      for (const sgn of [-1, 1]) {
        const twig = new T.Mesh(new T.CylinderGeometry(0.03, 0.045, 0.55, 5), wood); twig.rotation.z = sgn * 1.0; twig.position.set(sgn * bw * 0.42, h + 0.18, 0); g.add(twig);
        const leaf = new T.Mesh(new T.SphereGeometry(0.16, 8, 6), leafM); leaf.scale.set(1.4, 0.4, 0.9); leaf.position.set(sgn * bw * 0.5, h + 0.42, 0.06 * sgn); g.add(leaf);
      }
      const gy = def.heightAt(x, z);
      g.position.set(x, gy - 0.04, z); g.rotation.y = opts.rot || 0; def.root.add(g);
      shAddCollider(def, x, z, 0.3, 'perch');
      return g;
    }
    // 무대 조명 빔(가산 합성 원뿔·색이 흘러간다) + 글로우 스프라이트
    function shAddStageBeam(def, x, y, z, colHex, ph, tiltX) {
      const pivot = new T.Group(); pivot.position.set(x, y, z); pivot.rotation.order = 'YXZ'; def.root.add(pivot);
      const len = 22;
      const geo = new T.ConeGeometry(2.1, len, 14, 1, true); geo.translate(0, -len / 2, 0); geo.rotateX(Math.PI / 2);
      const mat = new T.MeshBasicMaterial({ color: colHex, transparent: true, opacity: 0.16, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending, fog: false });
      const beam = new T.Mesh(geo, mat); beam.frustumCulled = false; pivot.add(beam);
      pivot.rotation.x = tiltX != null ? tiltX : 0.42;
      (def.stageBeams = def.stageBeams || []).push({ pivot, mat, ph });
    }
    function shAddStageGlow(def, x, y, z, colHex, ph, size) {
      const mat = new T.SpriteMaterial({ map: glowTex, color: colHex, transparent: true, opacity: 0.72, depthWrite: false, blending: T.AdditiveBlending, fog: false });
      const spr = new T.Sprite(mat); spr.position.set(x, y, z); spr.scale.set(size || 3.4, size || 3.4, 1); def.root.add(spr);
      (def.stageGlows = def.stageGlows || []).push({ mat, spr, ph, size: size || 3.4 });
    }
    // 흩날리는 형형색색 콘페티 — 인스턴스 종이 조각 240장이 광장 위를 나풀거리며 떨어진다
    function shConfetti(def, cx, cz, rx, rz, height, count) {
      const geo = new T.PlaneGeometry(0.27, 0.15);
      const mat = new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide, transparent: true, opacity: 0.96, depthWrite: false, fog: true });
      const im = new T.InstancedMesh(geo, mat, count); im.frustumCulled = false;
      const cols = ['#ffd23e', '#2fa84f', '#2f7ae0', '#ff5a46', '#9a5be0', '#ff8ab0', '#ffffff', '#ff8a2e'];
      const floorY = def.heightAt(cx, cz) + 0.25;
      const parts = [];
      for (let i = 0; i < count; i++) {
        parts.push({ x: cx + (Math.random() * 2 - 1) * rx, y: floorY + Math.random() * height, z: cz + (Math.random() * 2 - 1) * rz, vy: 0.55 + Math.random() * 0.95, sw: 0.5 + Math.random() * 1.2, ph: Math.random() * 6.28, sp: 1.2 + Math.random() * 2.8, ax: Math.random() * 6.28, ay: Math.random() * 6.28, w: 0.7 + Math.random() * 1.1 });
        im.setColorAt(i, new T.Color(cols[i % cols.length]));
      }
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      def.root.add(im);
      return { im, parts, cx, cz, rx, rz, floorY, height, dummy: new T.Object3D() };
    }
    function updateShoreConfetti(conf, dt) {
      const d = conf.dummy; const parts = conf.parts, im = conf.im;
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        p.y -= p.vy * dt; p.ph += p.sw * dt; p.ax += p.sp * dt; p.ay += p.sp * 0.7 * dt;
        if (p.y < conf.floorY) { p.y = conf.floorY + conf.height * (0.75 + Math.random() * 0.35); p.x = conf.cx + (Math.random() * 2 - 1) * conf.rx; p.z = conf.cz + (Math.random() * 2 - 1) * conf.rz; }
        d.position.set(p.x + Math.sin(p.ph) * 0.9, p.y, p.z + Math.cos(p.ph * 0.8) * 0.6);
        d.rotation.set(p.ax, p.ay, p.ax * 0.6);
        d.scale.set(p.w, 1, 1); d.updateMatrix(); im.setMatrixAt(i, d.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
    }
    // 프레보 우산 줄 — 두 점 사이 처지는 줄에 알록달록한 우산이 매달려 각자 팽이처럼 돌고, 삼각 페넌트가 이어진다 (줄 전체가 살랑살랑 흔들림)
    function shFrevoGarland(def, a, b, sag, n, scale, cols, opts) {
      opts = opts || {};
      const ax = a[0], ay = a[1], az = a[2], bx = b[0], by = b[1], bz = b[2];
      const mx = (ax + bx) / 2, my = (ay + by) / 2, mz = (az + bz) / 2;
      const g = new T.Group(); g.position.set(mx, my, mz); def.root.add(g);
      const P = (t) => new T.Vector3((ax + (bx - ax) * t) - mx, (ay + (by - ay) * t - Math.sin(Math.PI * t) * sag) - my, (az + (bz - az) * t) - mz);
      const pts = []; for (let i = 0; i <= 20; i++) pts.push(P(i / 20));
      const curve = new T.CatmullRomCurve3(pts);
      const rope = new T.Mesh(new T.TubeGeometry(curve, 24, 0.035, 5, false), new T.MeshStandardMaterial({ color: '#f6ecd4', roughness: 0.8 })); g.add(rope);
      const pn = opts.pennants == null ? n * 2 : opts.pennants;
      if (pn > 0) {
        const pos = [], col = []; const tc = new T.Color(); const pcols = opts.pcols || FREVO_COLS;
        const hw = opts.tri || 0.17, hh = opts.depth || 0.42;
        for (let i = 0; i < pn; i++) {
          const t = (i + 0.5) / pn;
          const p = P(t), p2 = P(Math.min(1, t + 0.01)), p0 = P(Math.max(0, t - 0.01));
          const tx = p2.x - p0.x, tz = p2.z - p0.z; const tl = Math.hypot(tx, tz) || 1; const ux = tx / tl * hw, uz = tz / tl * hw;
          pos.push(p.x - ux, p.y - 0.03, p.z - uz, p.x + ux, p.y - 0.03, p.z + uz, p.x, p.y - hh, p.z);
          tc.set(pcols[i % pcols.length]);
          for (let k = 0; k < 3; k++) col.push(tc.r, tc.g, tc.b);
        }
        const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); pg.setAttribute('color', new T.Float32BufferAttribute(col, 3)); pg.computeVertexNormals();
        const pm = new T.Mesh(pg, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.72, emissive: new T.Color('#3a2c18'), emissiveIntensity: 0.28 }));
        g.add(pm);
      }
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n; const p = P(t);
        const sc = scale * (0.86 + ((i * 37) % 10) / 42);
        const um = makeFrevoUmbrella(sc, cols || FREVO_COLS, '#f6ecd4');
        um.position.set(p.x, p.y - 0.45 * sc, p.z);
        g.add(um);
        (def.spinners = def.spinners || []).push({ g: um, spin: (i % 2 ? 1 : -1) * (0.9 + ((i * 13) % 7) / 10), ph: i * 1.37, swayAmp: 0.07 });
      }
      (def.garlands = def.garlands || []).push({ g, ph: (mx * 0.13 + mz * 0.07) });
      return g;
    }
    function shPennantLine(def, a, b, sag, n, size, cols, tri) {
      return shFrevoGarland(def, a, b, sag, 0, 1, null, { pennants: n, pcols: cols || FREVO_COLS, tri: tri || 0.19, depth: (size || 0.46) });
    }
    // 카니발 무대 뒤 대형 배너 그림 — 방사형 태양 광선 + CARNAVAL · RECIFE
    let _carnivalBackdropTex = null;
    function carnivalBackdropTexture() {
      if (_carnivalBackdropTex) return _carnivalBackdropTex;
      const W = 1024, H = 512; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
      const cols = ['#ff5a46', '#ffd23e', '#2fa84f', '#2f7ae0', '#ff8a2e', '#9a5be0', '#f25a9a', '#ffd23e'];
      const cx = W / 2, cy = H * 0.50; const N = 24;
      for (let i = 0; i < N; i++) {
        const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2;
        g.fillStyle = cols[i % cols.length]; g.globalAlpha = 0.94;
        g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a0) * W, cy + Math.sin(a0) * W); g.lineTo(cx + Math.cos(a1) * W, cy + Math.sin(a1) * W); g.closePath(); g.fill();
      }
      g.globalAlpha = 1;
      g.fillStyle = '#ffd23e'; g.beginPath(); g.arc(cx, cy, H * 0.26, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#ff8a2e'; g.lineWidth = 14; g.stroke();
      g.fillStyle = '#16277a'; g.font = '900 ' + Math.round(H * 0.17) + 'px "Jua","Pretendard","Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('CARNAVAL', cx, cy + 4, H * 0.52);
      g.fillStyle = 'rgba(22,39,122,0.94)'; g.fillRect(0, H * 0.72, W, H * 0.28);
      g.fillStyle = '#ffd23e'; g.font = '900 ' + Math.round(H * 0.13) + 'px "Jua","Pretendard","Noto Sans KR",sans-serif';
      g.fillText('CARNAVAL · RECIFE', W / 2, H * 0.82, W * 0.92);
      g.fillStyle = '#ffffff'; g.font = '800 ' + Math.round(H * 0.065) + 'px "Jua","Pretendard","Noto Sans KR",sans-serif';
      g.fillText('FREVO DA ALEGRIA · OLINDA', W / 2, H * 0.93, W * 0.92);
      const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; t.needsUpdate = true; _carnivalBackdropTex = t; return t;
    }

    /* ---------- 헤시피(레시피) 카니발 아치 & 무대 (7구간 최종 항구 핵심 하이라이트) ----------
       광장 앞 무대 + 스트라이프 천막 + 카니발 배경 배너 + 스피커 스택 + 황금 반원 아치(색색 보석·태양 크레스트) + 띄우는 배너 */
    function shCarnivalArchStage(def, sz) {
      sz = sz == null ? -13.0 : sz;
      const g = new T.Group(); def.root.add(g);
      const gy = def.heightAt(0, sz);
      g.position.set(0, gy - 0.05, sz);
      const navy = new T.MeshStandardMaterial({ color: '#1b2f7c', roughness: 0.75 });
      const gold = new T.MeshStandardMaterial({ color: '#ffcf3a', roughness: 0.4, metalness: 0.35, emissive: new T.Color('#c98a10'), emissiveIntensity: 0.45 });
      // 무대 데크 + 금색 앞 단 + 계단
      const deck = new T.Mesh(new T.BoxGeometry(10.4, 1.0, 4.6), navy); deck.position.set(0, 0.5, -1.4); g.add(deck);
      const trim = new T.Mesh(new T.BoxGeometry(10.5, 0.16, 0.14), gold); trim.position.set(0, 0.95, 0.92); g.add(trim);
      const step = new T.Mesh(new T.BoxGeometry(3.0, 0.5, 0.7), new T.MeshStandardMaterial({ color: '#283f9c', roughness: 0.75 })); step.position.set(0, 0.25, 1.3); g.add(step);
      // 무대 뒤 대형 카니발 배경 배너(태양 광선 + CARNAVAL · RECIFE)
      const back = new T.Mesh(new T.PlaneGeometry(8.6, 4.3), new T.MeshBasicMaterial({ map: carnivalBackdropTexture() })); back.position.set(0, 3.15, -3.64); g.add(back);
      const bframe = new T.Mesh(new T.BoxGeometry(8.9, 4.6, 0.16), gold); bframe.position.set(0, 3.15, -3.73); g.add(bframe);
      // 스트라이프 천막 지붕 + 앞 스캘럽 + 천막 기둥 4개
      const canCols = ['#ff5a46', '#ffd23e', '#2fa84f', '#2f7ae0', '#ff8a2e', '#9a5be0', '#f25a9a', '#ffd23e'];
      const can = new T.Group(); can.position.set(0, 5.55, -1.4); g.add(can);
      const cw = 11.4 / canCols.length;
      canCols.forEach((c, i) => {
        const m = new T.MeshStandardMaterial({ color: c, roughness: 0.62, side: T.DoubleSide, emissive: new T.Color(c), emissiveIntensity: 0.16 });
        const st = new T.Mesh(new T.BoxGeometry(cw + 0.02, 0.16, 5.2), m); st.position.set(-5.7 + cw * (i + 0.5), 0, 0); can.add(st);
        const sc = new T.Mesh(new T.ConeGeometry(cw * 0.5, 0.62, 4, 1), m); sc.rotation.y = Math.PI / 4; sc.position.set(-5.7 + cw * (i + 0.5), -0.34, 2.6); sc.scale.z = 0.25; can.add(sc);
      });
      for (const [px, pz] of [[-5.4, 1.0], [5.4, 1.0], [-5.4, -3.8], [5.4, -3.8]]) {
        const post = new T.Mesh(new T.CylinderGeometry(0.14, 0.16, 4.55, 8), gold); post.position.set(px, 3.27, pz); g.add(post);
      }
      // 스피커 스택 2세트 (무대 앞 양쪽)
      const spk = new T.MeshStandardMaterial({ color: '#20242c', roughness: 0.8 });
      const coneMat = new T.MeshStandardMaterial({ color: '#4a505c', roughness: 0.6, metalness: 0.2 });
      for (const sx of [-3.7, 3.7]) {
        for (let k = 0; k < 2; k++) {
          const box = new T.Mesh(new T.BoxGeometry(1.35, 1.25, 1.05), spk); box.position.set(sx, 1.68 + k * 1.30, 0.1); g.add(box);
          for (const cx of [-0.3, 0.3]) {
            const cone = new T.Mesh(new T.CylinderGeometry(0.26, 0.20, 0.12, 14), coneMat); cone.rotation.x = Math.PI / 2; cone.position.set(sx + cx, 1.68 + k * 1.30 + (k ? 0.05 : -0.05), 0.66); g.add(cone);
          }
        }
      }
      // 황금 카니발 아치: 두 원색 기둥 + 황금 반원 아치 + 색색 보석 + 띄우는 배너 + 태양 크레스트
      const pillarZ = 2.2;
      const stackCols = ['#ff5a46', '#ffd23e', '#2fa84f', '#2f7ae0', '#ff8a2e'];
      for (const sx of [-6.2, 6.2]) {
        for (let k = 0; k < 5; k++) {
          const bm = new T.MeshStandardMaterial({ color: stackCols[k % stackCols.length], roughness: 0.62, emissive: new T.Color(stackCols[k % stackCols.length]), emissiveIntensity: 0.14 });
          const blk = new T.Mesh(new T.BoxGeometry(0.84, 0.92, 0.84), bm); blk.position.set(sx, 0.46 + k * 0.90, pillarZ); g.add(blk);
        }
        const cap = new T.Mesh(new T.BoxGeometry(1.15, 0.32, 1.15), gold); cap.position.set(sx, 4.62, pillarZ); g.add(cap);
        const orb = new T.Mesh(new T.SphereGeometry(0.40, 14, 10), gold); orb.position.set(sx, 5.08, pillarZ); g.add(orb);
      }
      const arch = new T.Mesh(new T.TorusGeometry(6.2, 0.42, 12, 40, Math.PI), gold); arch.position.set(0, 4.7, pillarZ); g.add(arch);
      for (let i = 1; i < 12; i++) {
        const a = (i / 12) * Math.PI;
        const cc = FREVO_COLS[i % FREVO_COLS.length];
        const gem = new T.Mesh(new T.OctahedronGeometry(0.32, 0), new T.MeshStandardMaterial({ color: cc, roughness: 0.3, metalness: 0.25, emissive: new T.Color(cc), emissiveIntensity: 0.55 }));
        gem.position.set(Math.cos(a) * 6.2, 4.7 + Math.sin(a) * 6.2 + 0.46, pillarZ); gem.rotation.y = i; g.add(gem);
      }
      const crest = new T.Mesh(new T.CylinderGeometry(1.15, 1.15, 0.34, 20), gold); crest.rotation.x = Math.PI / 2; crest.position.set(0, 11.45, pillarZ); g.add(crest);
      const star = new T.Mesh(new T.OctahedronGeometry(0.56, 0), new T.MeshStandardMaterial({ color: '#fff2a0', roughness: 0.25, metalness: 0.35, emissive: new T.Color('#ffd23e'), emissiveIntensity: 0.85 })); star.position.set(0, 11.45, pillarZ + 0.32); star.scale.z = 0.5; g.add(star);
      // 아치에 걸린 카니발 배너
      const bnTex = makeSignTexture('CARNAVAL · RECIFE', { bg: '#16277a', fg: '#ffd23e', border: '#ffd23e', sub: 'FREVO DA ALEGRIA · 2027', subFg: '#ffffff', w: 1024, h: 200, size: 88, subSize: 42 });
      const banner = new T.Mesh(new T.PlaneGeometry(7.6, 1.55), new T.MeshBasicMaterial({ map: bnTex, side: T.DoubleSide })); banner.position.set(0, 6.9, pillarZ + 0.52); g.add(banner);
      const bRod = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 8.0, 6), gold); bRod.rotation.z = Math.PI / 2; bRod.position.set(0, 7.72, pillarZ + 0.52); g.add(bRod);
      // 큰 프레보 우산 두 개가 아치 기둥 위에서 펼쳐진 장식
      for (const sx of [-6.2, 6.2]) {
        const um = makeFrevoUmbrella(1.7, FREVO_COLS, '#ffd23e'); um.position.set(sx, 6.15, pillarZ); g.add(um);
      }
      // 충돌체 (로컬 def.root 좌표 기준)
      for (const sx of [-4.2, -1.4, 1.4, 4.2]) shAddCollider(def, sx, sz + 0.7, 1.0, 'stage');
      shAddCollider(def, -6.2, sz + 2.2, 0.8, 'archpillar'); shAddCollider(def, 6.2, sz + 2.2, 0.8, 'archpillar');
      return g;
    }

    /* ---------- ST HELENA · 남대서양 1항구 (세인트헬레나 커피 · 피시케이크·플로 · 제임스타운 협곡 산책 · 야곱의 사다리 전망대) ---------- */
    buildShoreIsland({
      id: 'sthelena', origin: [22200, 0], seed: 26.4, oki: true, sat: true, satTone: 'sthelena',
      bumps: [[-10, -5, 0.42, 6], [9, -6, 0.45, 6], [10, 6, 0.22, 5]],
      paths: [[0, 23, 0, 9.5], [0, 9.5, -8.0, 6.2], [0, 9.5, 8.2, 6.0], [0, 9.5, -2.2, -2.6], [0, 9.5, -1.6, -11.8], [0, 9.5, 5.4, -4.6]],
      start: { x: 0, z: 10.5, yaw: 0 },
      spots: [
        shSpot('water', 'water', '\u2615', '세인트헬레나 커피', '세인트헬레나 커피 식수 보급', -8.0, 6.2),
        shSpot('food', 'food', '\ud83d\udc1f', '피시케이크 & 플로', '세인트헬레나 피시케이크·플로 보급', 8.2, 6.0),
        shSpot('heal', 'heal', '\ud83c\udfde\ufe0f', '제임스타운 협곡 산책', '제임스타운 협곡 바라보기 힐링', -2.2, -2.6, { aimYaw: 0.02, aimPitch: 0.30 }),
        shSpot('photo', 'photo', '\ud83d\udcf8', '야곱의 사다리 전망대', '야곱의 사다리 전망대 포토 스팟', -1.8, -12.2, { aimYaw: 0.0, aimPitch: 0.22 }),
      ],
      props: [
        { t: 'pier' },
        { t: 'palm', x: -15.4, z: 6.2, h: 7.0, rot: 0.5 },
        { t: 'palm', x: -15.8, z: 10.8, h: 6.6, rot: 1.2 },
        { t: 'palm', x: 15.4, z: 6.6, h: 7.2, rot: 2.1 },
        { t: 'palm', x: 16.2, z: 10.4, h: 6.4, rot: 0.8 },
        { t: 'palm', x: 16.0, z: -11.0, h: 6.8, rot: 1.7 },
        { t: 'palm', x: -15.6, z: -11.4, h: 7.0, rot: 2.6 },
        { t: 'palm', x: 7.4, z: 14.6, h: 6.6, rot: 0.3 },
        { t: 'palm', x: -7.6, z: 14.8, h: 6.8, rot: 1.5 },
        { t: 'pine', x: -11.8, z: 4.4, h: 4.8, rot: 0.3 },
        { t: 'pine', x: 11.4, z: 3.8, h: 4.4, rot: 1.1 },
        { t: 'pine', x: 10.8, z: -3.6, h: 4.6, rot: 2.2 },
        { t: 'bench', x: -1.4, z: 4.6, face: [-1.4, -3.0], h: 1.02 },
        { t: 'bench', x: -8.4, z: -11.4, face: [-2.0, -13.0], h: 1.02 },
        // ☀️ 세인트헬레나의 명물 — 세계 최고령 장수 거북(조너선 모티브)과 친구들 (mint.gg Giant Tortoise CC0 GLB)
        { t: 'tortoise', x: -4.8, z: 2.6, h: 0.80, rot: 0.9, ph: 0.2, sp: 0.5, range: 0.5 },
        { t: 'tortoise', x: -7.2, z: 0.4, h: 0.62, rot: -2.1, ph: 1.7, sp: 0.42, range: 0.32 },
        { t: 'tortoise', x: 7.4, z: 1.4, h: 0.74, rot: -0.8, ph: 3.3, sp: 0.46, range: 0.4 },
        { t: 'tortoise', x: 3.2, z: -11.4, h: 0.52, rot: 2.4, ph: 4.6, sp: 0.38, range: 0.28 },
      ],
      reserve(def) {
        shReserve(def, 0, -1.4, 10.0); shReserve(def, 0, -12.6, 5.2);
        shReserve(def, 4.4, -8.4, 3.0); shReserve(def, -4.0, -7.7, 3.2); shReserve(def, -0.35, -7.9, 2.8);
        shReserve(def, -12.6, 0.4, 3.4); shReserve(def, -13.0, -6.2, 3.4); shReserve(def, 12.4, 0.8, 3.4); shReserve(def, 12.8, -6.4, 3.4);
        shReserve(def, -9.6, 7.9, 2.5); shReserve(def, 9.8, 7.7, 2.5); shReserve(def, -4.6, -12.8, 2.0);
        for (const [lx, lz] of [[-6.2, 3.4], [6.0, 3.2], [-6.4, -5.2], [7.8, -4.6], [0.6, -9.6]]) shReserve(def, lx, lz, 1.2);
        for (const [tx, tz] of [[-4.8, 2.6], [-7.2, 0.4], [7.4, 1.4], [3.2, -11.4]]) shReserve(def, tx, tz, 1.9);
      },
      decorate(def) {
        const gy = def.heightAt;
        // 제임스타운 자갈 광장 + 전망 테라스
        shGroundDisc(def, 0, -1.4, 9.6, 8.4, '#cdbb98', { edge: '#ad9b7c', map: shSatCobbleTex(), yOff: 0.07 });
        shGroundDisc(def, 0, -12.6, 4.8, 3.8, '#c4b696', { edge: '#a3957a', map: shSatCobbleTex(), yOff: 0.08 });
        // ── 석조 시계탑(캐슬) — 광장 오른쪽에 우뚜 선 제임스타운의 상징
        const tw = makeStoneClockTower(10.2, { wall: '#f4eddd', flag: '#243a8c' });
        const tx = 4.4, tz = -8.4, ty = gy(tx, tz);
        tw.group.position.set(tx, ty - 0.12, tz); tw.group.rotation.y = -0.16; def.root.add(tw.group);
        shAddCollider(def, tx, tz, 2.15, 'clocktower');
        (def.flutters = def.flutters || []).push({ m: tw.flag, base: 0, amp: 0.26, sp: 3.1, ph: 0.4 });
        // ── 석조 요새 아치 출입문(왼쪽) + 성곽 벽 + 톱니 (아치 아래로 지나 전망 테라스로)
        shCastleGate(def, -4.0, -7.7, 0.0);
        const wallMat = new T.MeshStandardMaterial({ color: '#e6ddc9', roughness: 0.9, emissive: new T.Color('#5a5446'), emissiveIntensity: 0.10 });
        const wy = gy(-0.35, -7.9);
        const wall = new T.Mesh(new T.BoxGeometry(3.9, 2.5, 0.72), wallMat); wall.position.set(-0.35, wy + 1.22, -7.9); def.root.add(wall);
        for (let i = 0; i < 5; i++) { const mm = new T.Mesh(new T.BoxGeometry(0.48, 0.42, 0.8), wallMat); mm.position.set(-2.1 + i * 0.86, wy + 2.67, -7.9); def.root.add(mm); }
        shAddCollider(def, -1.9, -7.9, 1.0, 'wall'); shAddCollider(def, -0.35, -7.9, 1.0, 'wall'); shAddCollider(def, 1.2, -7.9, 1.0, 'wall');
        // ── 조지안 스타일 영국령 주택 4채 (흰·파스텔)
        shGeorgianHouse(def, { x: -12.6, z: 0.4, rot: 1.32, col: '#f6efe0', roof: '#4f5a68', door: '#2e5a48', h: 5.8 });
        shGeorgianHouse(def, { x: -13.0, z: -6.2, rot: 1.18, col: '#f7dbe2', roof: '#566070', door: '#7a2a34', h: 5.4 });
        shGeorgianHouse(def, { x: 12.4, z: 0.8, rot: -1.34, col: '#d9e8f6', roof: '#4f5a68', door: '#2a4a7c', h: 5.8 });
        shGeorgianHouse(def, { x: 12.8, z: -6.4, rot: -1.12, col: '#fbf1c8', roof: '#5a6470', door: '#3f6d3a', h: 5.4 });
        // ── 조지안 가로등 5개 (광장 둘레)
        for (const [lx, lz] of [[-6.2, 3.4], [6.0, 3.2], [-6.4, -5.2], [7.8, -4.6], [0.6, -9.6]]) shStreetLamp(def, lx, lz, 4.4);
        // ── 커피 노점 & 피시케이크 노점 (우물·과일상자 대신)
        shFestStall(def, { x: -9.6, z: 7.9, rot: 1.96, cols: ['#6b4226', '#ffd23e', '#3a2416'], sign: 'ST HELENA COFFEE', sub: '\u2615 세인트헬레나 커피', itemCols: ['#6b4226', '#f2e2c4', '#d9b382'], pot: '#8a5a32', pot2: '#e8dcc4' });
        shFestStall(def, { x: 9.8, z: 7.7, rot: -1.93, cols: ['#2f6fb0', '#ffffff', '#e2503c'], sign: 'FISHCAKE & PLO', sub: '\ud83d\udc1f 피시케이크 \u00b7 플로', itemCols: ['#f2c46a', '#e9b04e', '#fff0c4'], pot: '#3f6d9a' });
        // ── 전망 테라스 난간 + 안내판 + 망원경
        const balM = new T.MeshStandardMaterial({ color: '#d9cfb8', roughness: 0.9 });
        for (let i = 0; i < 7; i++) { const bx = -3.2 + i * 1.07; const post = new T.Mesh(new T.BoxGeometry(0.22, 1.0, 0.22), balM); post.position.set(bx, gy(bx, -15.2) + 0.5, -15.2); def.root.add(post); }
        const rail = new T.Mesh(new T.BoxGeometry(7.0, 0.14, 0.26), balM); rail.position.set(0, gy(0, -15.2) + 1.02, -15.2); def.root.add(rail);
        shViewSign(def, -4.9, -12.2, 0.35, "JACOB'S LADDER", '\ud83d\udcf8 야곱의 사다리 전망대', '#1e4a56');
        const brz = new T.MeshStandardMaterial({ color: '#c9a24a', roughness: 0.35, metalness: 0.6 });
        for (const [ox, oz] of [[-0.3, 0.2], [0.3, 0.2], [0, -0.3]]) { const lg = new T.Mesh(new T.CylinderGeometry(0.035, 0.045, 1.2, 6), brz); lg.position.set(2.2 + ox, gy(2.2, -13.4) + 0.6, -13.4 + oz); lg.rotation.z = ox * 0.35; lg.rotation.x = oz * 0.35; def.root.add(lg); }
        const tube = new T.Mesh(new T.CylinderGeometry(0.09, 0.13, 1.0, 10), brz); tube.rotation.x = Math.PI / 2 - 0.18; tube.position.set(2.2, gy(2.2, -13.4) + 1.28, -13.4); def.root.add(tube);
        // ── 원경: 검은 현무암 협곡 절벽 + 그린 밸리 + 야곱의 사다리(하얀 계단 + 난간 + 등불)
        const hx = -6, hz0 = -150, hR = 76, hH = 84;
        const hill = makeShield(hR, hH, '#4d7a58', '#2c4438', 3.3, 1); hill.position.set(hx, -1.8, hz0); def.root.add(hill);
        const cliffL = makeIndianPeak(40, 76, '#1c1f23', '#474a4e', 2.6, false); cliffL.position.set(-52, -1.8, -124); def.root.add(cliffL);
        const cliffR = makeIndianPeak(36, 82, '#1c1f23', '#4a4d52', 4.4, false); cliffR.position.set(34, -1.8, -130); def.root.add(cliffR);
        const cliffBack = makeShield(56, 104, '#23272b', '#3a3e42', 5.9, 1); cliffBack.position.set(-4, -1.8, -190); def.root.add(cliffBack);
        const lx0 = -8, lz0 = -101, lx1 = -10, lz1 = -142;
        const ly0 = shieldSurfY(hx, hz0, hR, hH, lx0, lz0, 3.3) - 1.8 + 0.15, ly1 = shieldSurfY(hx, hz0, hR, hH, lx1, lz1, 3.3) - 1.8 + 0.15;
        makeJacobLadder(def.root, lx0, ly0, lz0, lx1, ly1, lz1, 42, { w: 6.0, lampSize: 5.0, lamps: 8, cols: ['#fffaf0', '#f2e8d0'] });
        const rocks = shRingRocks(def, 26.4, 38, [Math.atan2(-1, 0.5)]);
        for (let i = 0; i < 8; i++) rocks.push({ x: -16.4 + i * 0.5, z: 12.4 - (i % 3) * 0.5, s: 0.8 + (i % 3) * 0.3 });
        shRocks(def, rocks);
        def.yacht = makeShoreYacht(-20, 29, -0.55); def.root.add(def.yacht.g);
        shAddGulls(def, 4, 0, -14, 24);
      },
    });

    /* ---------- FERNANDO DE NORONHA · 남대서양 2항구 (아사이 볼 · 모케카 해물 스튜 · 바이아 두 산슈 힐링 · 모로 두 피쿠 전망대) ---------- */
    buildShoreIsland({
      id: 'fernando', origin: [23200, 0], seed: 27.6, oki: true, sat: true, satTone: 'fernando',
      bumps: [[-10, -5, 0.30, 6], [10, -6, 0.32, 6], [9, 7, 0.20, 5]],
      paths: [[0, 23, 0, 9.5], [0, 9.5, -8.0, 6.4], [0, 9.5, 8.2, 6.2], [0, 9.5, -2.6, -5.2], [0, 9.5, 9.2, -7.0]],
      start: { x: 0, z: 10.5, yaw: 0 },
      spots: [
        shSpot('water', 'water', '\ud83e\uded0', '아사이 볼', '페르난두 지 노로냐 아사이 볼 식수 보급', -8.0, 6.4),
        shSpot('food', 'food', '\ud83e\udd90', '모케카 해물 스튜', '페르난두 지 노로냐 모케카 해물 스튜 보급', 8.2, 6.2),
        shSpot('heal', 'heal', '\ud83c\udfd6\ufe0f', '바이아 두 산슈 힐링', '바이아 두 산슈 터콰이즈 바다 바라보기 힐링', -2.6, -5.6, { aimYaw: 0.06, aimPitch: 0.24 }),
        shSpot('photo', 'photo', '\ud83d\udcf8', '모로 두 피쿠 전망대', '모로 두 피쿠 전망대 포토 스팟', 9.2, -7.4, { aimYaw: -0.17, aimPitch: 0.24 }),
      ],
      props: [
        { t: 'pier' },
        { t: 'palm', x: -15.8, z: 6.0, h: 7.2, rot: 0.5 },
        { t: 'palm', x: -16.2, z: 11.0, h: 6.8, rot: 1.3 },
        { t: 'palm', x: 16.0, z: 6.4, h: 7.4, rot: 2.1 },
        { t: 'palm', x: 16.4, z: 10.8, h: 6.6, rot: 0.8 },
        { t: 'palm', x: -16.0, z: -8.6, h: 7.0, rot: 1.7 },
        { t: 'palm', x: 15.8, z: -12.4, h: 6.8, rot: 2.5 },
        { t: 'palm', x: 8.4, z: 15.4, h: 6.6, rot: 0.3 },
        { t: 'palm', x: -8.6, z: 15.2, h: 6.8, rot: 1.5 },
        { t: 'palm', x: -13.8, z: -12.6, h: 7.0, rot: 0.9 },
        { t: 'bench', x: -6.2, z: -8.6, face: [-2.6, -9.6], h: 1.02 },
        // 🐢 보호 해변의 아기 바다거북 네 마리 — 둥지에서 바다 쪽으로 느릿느릿 기어간다 (sea-turtle.glb CC0 재사용)
        { t: 'turtle', x: -6.6, z: 3.3, bx: -5.7, bz: 4.3, h: 0.20, ph: 0.4, sp: 0.72 },
        { t: 'turtle', x: 5.9, z: 2.6, bx: 6.5, bz: 3.8, h: 0.18, ph: 2.1, sp: 0.62 },
        { t: 'turtle', x: -7.6, z: -2.2, bx: -6.8, bz: -1.0, h: 0.19, ph: 1.2, sp: 0.68 },
        { t: 'turtle', x: 3.0, z: -3.8, bx: 3.7, bz: -2.7, h: 0.17, ph: 3.6, sp: 0.58 },
      ],
      reserve(def) {
        shReserve(def, 0, 2.2, 13.0);
        for (const [nx, nz] of [[-7.6, 1.4], [7.6, 1.2], [-8.6, -3.8], [4.6, -5.6]]) shReserve(def, nx, nz, 2.2);
        shReserve(def, -9.4, 7.9, 2.5); shReserve(def, 9.6, 7.7, 2.5);
        shReserve(def, -2.6, -7.0, 2.2); shReserve(def, 9.2, -7.4, 3.4); shReserve(def, 11.8, -9.2, 1.8);
        for (const [bx, bz] of [[-10.6, 2.6], [-11.4, 3.7], [-10.0, 4.6], [10.6, 2.8], [11.4, 3.8], [10.0, 4.7]]) shReserve(def, bx, bz, 1.0);
        for (const [px, pz] of [[-11.8, -0.8], [11.6, -1.6], [-4.4, -8.8], [8.0, -9.4]]) shReserve(def, px, pz, 1.2);
        for (const [tx, tz] of [[-6.6, 3.3], [5.9, 2.6], [-7.6, -2.2], [3.0, -3.8]]) shReserve(def, tx, tz, 1.4);
      },
      decorate(def) {
        const gy = def.heightAt;
        // ── 생태 보호 해변 캠프 — 모래 캠프장 판 (초록 풀밭 대신 밝은 모래)
        shGroundDisc(def, 0, 2.2, 12.8, 12.9, '#f1d488', { edge: '#dfba62', yOff: 0.06 });
        // ── 입구 아치: 유목 기둥 두 개 + 횡목 + 'PROJETO TAMAR' 나무 간판 + 페넌트 줄
        const wood = new T.MeshStandardMaterial({ color: '#a97d52', roughness: 0.92 });
        const woodD = new T.MeshStandardMaterial({ color: '#8a6238', roughness: 0.94 });
        // (v20270102-3) 입구 아치를 낮추고 폭을 줄여 간판이 뒤쪽 모로 두 피쿠 첨탑 상단을 가리지 않게 — 첨탑 꼭대기가 간판 위로 훤히 보인다
        for (const sx of [-3.4, 3.4]) {
          const post = new T.Mesh(new T.CylinderGeometry(0.15, 0.21, 4.1, 8), wood); post.position.set(sx, gy(sx, 3.0) + 2.0, 3.0); post.rotation.z = sx > 0 ? 0.03 : -0.03; def.root.add(post);
          shAddCollider(def, sx, 3.0, 0.36, 'camparch');
        }
        const beamY = gy(0, 3.0) + 4.03;
        const beam = new T.Mesh(new T.BoxGeometry(7.7, 0.30, 0.38), woodD); beam.position.set(0, beamY, 3.0); def.root.add(beam);
        const signTex = makeSignTexture('PROJETO TAMAR', { bg: '#0e6a7a', fg: '#fff3c0', border: '#ffd23e', sub: 'FERNANDO DE NORONHA \u00b7 \ud83d\udc22 바다거북 보호 캠프', w: 1024, h: 224, size: 90, subSize: 42 });
        const signBack = new T.Mesh(new T.BoxGeometry(5.95, 1.36, 0.10), woodD); signBack.position.set(0, beamY - 0.82, 3.02); def.root.add(signBack);
        const sign = new T.Mesh(new T.PlaneGeometry(5.85, 1.27), new T.MeshBasicMaterial({ map: signTex, side: T.DoubleSide })); sign.position.set(0, beamY - 0.82, 3.08); def.root.add(sign);
        for (const sx of [-2.3, 2.3]) { const hk = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.36, 5), woodD); hk.position.set(sx, beamY - 0.13, 3.08); def.root.add(hk); }
        shPennantLine(def, [-3.4, beamY + 0.10, 3.0], [3.4, beamY + 0.10, 3.0], 0.45, 9, 0.36, ['#2fa84f', '#ffd23e', '#2f7ae0', '#ffffff'], 0.18);
        // ── 바다거북 보호 둥지 4곳 (깃발 울타리 + 안내 팻말)
        shTurtleNest(def, -7.6, 1.4, 0);
        shTurtleNest(def, 7.6, 1.2, 1);
        shTurtleNest(def, -8.6, -3.8, 2);
        shTurtleNest(def, 4.6, -5.6, 3);
        // ── 모래에 꽂힌 알록달록 서핑보드 6개
        const bcols = ['#ffd23e', '#ff5a46', '#2f7ae0', '#2fa84f', '#ff8a2e', '#9a5be0'];
        [[-10.6, 2.6, 0.25, 0.15], [-11.4, 3.7, -0.3, -0.12], [-10.0, 4.6, 0.9, 0.18], [10.6, 2.8, -0.3, -0.15], [11.4, 3.8, 0.45, 0.12], [10.0, 4.7, -0.8, -0.18]].forEach(([bx, bz, rot, lean], i) => shSurfboard(def, bx, bz, bcols[i], rot, lean));
        // ── 비치 파라솔 4개
        shBeachParasol(def, -11.8, -0.8, ['#ffd23e', '#2f9ad8'], 1.05, 0.10);
        shBeachParasol(def, 11.6, -1.6, ['#ff5a46', '#ffffff'], 1.0, -0.09);
        shBeachParasol(def, -4.4, -8.8, ['#2fa84f', '#ffd23e'], 1.1, 0.07);
        shBeachParasol(def, 8.0, -9.6, ['#2f7ae0', '#ffffff'], 1.0, -0.08);
        // ── 아사이 볼 노점 & 모케카 노점
        shFestStall(def, { x: -9.4, z: 7.9, rot: 1.96, cols: ['#6a3fc0', '#9a6be8', '#2fa84f'], sign: 'A\u00c7A\u00cd BOWL', sub: '\ud83e\uded0 아사이 볼', itemCols: ['#7a4bd0', '#c9a0ff', '#ffe9a8'], pot: '#5a2fa0', pot2: '#e6d6ff' });
        shFestStall(def, { x: 9.6, z: 7.7, rot: -1.93, cols: ['#ff8a2e', '#ffd23e', '#2f6fb0'], sign: 'MOQUECA', sub: '\ud83e\udd90 모케카 해물 스튜', itemCols: ['#ff8a4a', '#ffd27a', '#ffffff'], pot: '#c05a2e', pot2: '#f2e2c4' });
        // ── 모케카 앞 통나무 벤치(힐링) + 전망 데크·팻말(포토)
        shLogBench(def, -2.6, -7.2, 0);
        shGroundDisc(def, 9.2, -7.4, 2.8, 2.3, '#c9a36a', { edge: '#b08a52', yOff: 0.08 });
        for (let i = 0; i < 5; i++) { const bx = 7.0 + i * 1.1; const post = new T.Mesh(new T.BoxGeometry(0.16, 0.95, 0.16), woodD); post.position.set(bx, gy(bx, -9.8) + 0.48, -9.8); def.root.add(post); }
        const prail = new T.Mesh(new T.BoxGeometry(4.6, 0.12, 0.2), wood); prail.position.set(9.2, gy(9.2, -9.8) + 0.98, -9.8); def.root.add(prail);
        shViewSign(def, 11.6, -9.0, -0.4, 'MORRO DO PICO', '\ud83d\udcf8 모로 두 피쿠 전망대', '#0e6a7a');
        // ── 원경: 모로 두 피쿠(하늘로 솟은 화산 첨탑 바위) + 초록 봉우리들 + 서핑 파도
        const pico = makeMorroDoPico(24, 84, 1.7); pico.position.set(72, -1.8, -144); def.root.add(pico);
        const pkB = makeIndianPeak(36, 44, '#4f8f5c', '#7a776a', 4.1, false); pkB.position.set(-46, -1.8, -152); def.root.add(pkB);
        const pkC = makeIndianPeak(26, 34, '#4f8f5c', '#787568', 6.3, false); pkC.position.set(126, -1.8, -138); def.root.add(pkC);
        def.root.add(makeSurfArc(0, 8, 45, 54 * DEG, 68 * DEG, 2.6, 0.42, 0.62));
        def.root.add(makeSurfArc(0, 8, 54, 60 * DEG, 56 * DEG, 2.0, 0.40, 0.46));
        const rocks = shRingRocks(def, 27.6, 36, [Math.atan2(-1, 0.4)]);
        for (let i = 0; i < 6; i++) rocks.push({ x: 13.4 + i * 0.5, z: -11.8 - (i % 3) * 0.6, s: 0.8 + (i % 3) * 0.3 });
        shRocks(def, rocks);
        def.yacht = makeShoreYacht(20, 29, 0.5); def.root.add(def.yacht.g);
        shAddGulls(def, 4, 0, -18, 26);
      },
    });

    /* ---------- RECIFE (헤시피) · 남대서양 최종 항구 (카이피리냐 무알콜 라임 에이드 · 아카라제 · 프레보 거리 축제 산책 · 카니발 아치 포토) ---------- */
    buildShoreIsland({
      id: 'recife', origin: [24200, 0], seed: 28.9, oki: true, sat: true, satTone: 'recife',
      bumps: [[10, -7, 0.30, 6], [-10, -8, 0.32, 6], [-9, 7, 0.20, 5], [9, 8, 0.20, 5]],
      paths: [[0, 23, 0, 9.5], [0, 9.5, -8.0, 6.4], [0, 9.5, 8.2, 6.2], [0, 9.5, -2.4, -1.6], [0, 9.5, 9.6, 3.2], [0, 9.5, 0, -9.6]],
      start: { x: 0, z: 10.5, yaw: 0 },
      spots: [
        shSpot('water', 'water', '\ud83c\udf79', '카이피리냐(무알콜)', '헤시피 카이피리냐 무알콜 라임 에이드 식수 보급', -8.0, 6.4),
        shSpot('food', 'food', '\ud83e\udf86', '아카라제', '헤시피 아카라제(브라질 콩튀김) 보급', 8.2, 6.2),
        shSpot('heal', 'heal', '\ud83c\udfaa', '프레보 거리 축제 산책', '헤시피 카니발·프레보 거리 축제 힐링', -2.4, -1.6, { aimYaw: 0.0, aimPitch: 0.2 }),
        shSpot('photo', 'photo', '\ud83c\udfad', '카니발 아치 포토', '헤시피 카니발 아치·프레보 우산 포토 스팟', 9.6, 2.6, { aimYaw: 0.36, aimPitch: 0.2 }),
      ],
      props: [
        { t: 'pier' },
        { t: 'palm', x: -16.4, z: 6.6, h: 7.2, rot: 0.5 },
        { t: 'palm', x: -16.8, z: 11.2, h: 6.8, rot: 1.3 },
        { t: 'palm', x: 16.4, z: 6.8, h: 7.4, rot: 2.1 },
        { t: 'palm', x: 16.8, z: 11.0, h: 6.6, rot: 0.8 },
        { t: 'palm', x: -17.6, z: -11.0, h: 7.0, rot: 1.7 },
        { t: 'palm', x: 17.4, z: -12.2, h: 6.8, rot: 2.5 },
        { t: 'palm', x: 9.4, z: 15.8, h: 6.6, rot: 0.3 },
        { t: 'palm', x: -9.6, z: 15.6, h: 6.8, rot: 1.5 },
        { t: 'palm', x: -7.2, z: -15.4, h: 7.0, rot: 0.9 },
        { t: 'palm', x: 7.4, z: -15.8, h: 6.8, rot: 2.2 },
        { t: 'bench', x: -3.4, z: 3.6, face: [-3.4, -6.0], h: 1.02 },
        { t: 'bench', x: 3.4, z: 3.6, face: [3.4, -6.0], h: 1.02 },
        // 🦜 횃대 위의 브라질 투칸 두 마리 (mint.gg Toucan CC0 GLB · 고개 까닥·폴짝)
        { t: 'toucan', x: 6.9, z: -1.8, h: 0.55, rot: 0.35, perchH: 2.75, ph: 0.3, sp: 1.0 },
        { t: 'toucan', x: -7.3, z: 2.4, h: 0.50, rot: -0.6, perchH: 2.55, ph: 2.2, sp: 0.85 },
      ],
      reserve(def) {
        shReserve(def, 0, -2.6, 12.4); shReserve(def, 0, -14.4, 9.0);
        shReserve(def, -14.0, 2.6, 3.5); shReserve(def, -14.8, -4.4, 3.5); shReserve(def, -12.8, -11.2, 3.5);
        shReserve(def, 14.0, 2.2, 3.5); shReserve(def, 14.8, -4.8, 3.5); shReserve(def, 13.0, -11.4, 3.5);
        shReserve(def, 9.6, -6.6, 2.4); shReserve(def, -9.7, 8.4, 2.6); shReserve(def, 9.8, 8.2, 2.6);
        shReserve(def, -9.8, -9.0, 1.6); shReserve(def, 9.8, -9.4, 1.6);
        for (const [px, pz] of [[-8.4, 6.8], [8.4, 6.8], [-8.8, 0.6], [8.8, 0.6], [-8.2, -5.6], [8.2, -5.6], [-8.6, 9.4], [8.6, 9.4]]) shReserve(def, px, pz, 1.1);
        for (const [px, pz] of [[6.9, -1.8], [-7.3, 2.4]]) shReserve(def, px, pz, 1.2);
      },
      decorate(def) {
        const gy = def.heightAt; const SZ = -13.8;
        // ── 카니발 광장 자갈 바닥 (주황빛 도는 축제 광장)
        shGroundDisc(def, 0, -3.0, 11.8, 11.0, '#d29a48', { edge: '#b47e30', map: shSatCobbleTex(), yOff: 0.08 });
        // ── 카니발 아치 & 무대
        shCarnivalArchStage(def, SZ);
        // ── 올린다 원색 식민지풍 주택 6채 (좌우 + 무대 옆)
        shOlindaHouse(def, { x: -14.0, z: 2.6, rot: 1.32, col: '#ffd23e', roof: '#d9603c', door: '#2f6fb0', shutter: '#2f7a5a' });
        shOlindaHouse(def, { x: -14.8, z: -4.4, rot: 1.20, col: '#ff7a5a', roof: '#c24a30', door: '#1b3d8c', shutter: '#ffffff', h: 5.6 });
        shOlindaHouse(def, { x: -12.8, z: -11.4, rot: 0.92, col: '#3f8fe0', roof: '#d9603c', door: '#ffd23e', shutter: '#ffffff', h: 6.2 });
        shOlindaHouse(def, { x: 14.0, z: 2.2, rot: -1.32, col: '#4fd2b0', roof: '#d9603c', door: '#c0402c', shutter: '#2f7a5a', h: 5.6 });
        shOlindaHouse(def, { x: 14.8, z: -4.8, rot: -1.22, col: '#ff9a3c', roof: '#b84a36', door: '#1b3d8c', shutter: '#ffffff' });
        shOlindaHouse(def, { x: 13.0, z: -11.6, rot: -0.9, col: '#b56ae8', roof: '#d9603c', door: '#ffd23e', shutter: '#ffffff', h: 6.2 });
        // ── 거대한 프레보 우산 토템 (광장 오른쪽, 팽이처럼 회전) — 바깥으로 비스듬해 아치를 가리지 않는다
        const totOuter = new T.Group(); const tgx = 10.6, tgz = -5.0, tgy = gy(tgx, tgz);
        totOuter.position.set(tgx, tgy + 4.6, tgz); totOuter.rotation.set(0.05, 0.55, -0.42); def.root.add(totOuter);
        const tot = makeFrevoUmbrella(4.3, FREVO_COLS, '#ffd23e'); totOuter.add(tot);
        (def.spinners = def.spinners || []).push({ g: tot, spin: 0.55, ph: 0.3, swayAmp: 0 });
        shAddCollider(def, tgx, tgz, 0.9, 'totem');
        // ── 우산 가랜드 기둥 8개(광장 좌우, 6.4m) + 광장 위 화사한 하늘을 가로지르는 프레보 우산 줄 + 좌우 옆줄 + 페넌트 줄
        const colsA = ['#ffd23e', '#ff5a46', '#2fa84f', '#2f7ae0', '#ffffff', '#ff8a2e'];
        const gTop = (x, z) => gy(x, z) + 5.45;
        for (const [px, pz] of [[-8.4, 6.8], [8.4, 6.8], [-8.8, 0.6], [8.8, 0.6], [-8.2, -5.6], [8.2, -5.6], [-8.6, 9.4], [8.6, 9.4]]) {
          const pole = new T.Mesh(new T.CylinderGeometry(0.09, 0.13, 6.4, 8), new T.MeshStandardMaterial({ color: '#f4ead2', roughness: 0.6 })); pole.position.set(px, gy(px, pz) + 3.15, pz); def.root.add(pole);
          const knob = new T.Mesh(new T.SphereGeometry(0.22, 10, 8), new T.MeshStandardMaterial({ color: '#ffd23e', roughness: 0.35, metalness: 0.4 })); knob.position.set(px, gy(px, pz) + 6.45, pz); def.root.add(knob);
          shAddCollider(def, px, pz, 0.24, 'garlandpole');
        }
        // 광장 위 전경：아치 무대 바로 위를 가로지르는 메인 프레보 우산 줄
        shFrevoGarland(def, [-8.8, gTop(-8.8, 0.6), 0.6], [8.8, gTop(8.8, 0.6), 0.6], 0.85, 7, 1.0, colsA);
        // 좌우 옆줄 — 앞문 폴에서 광장 뒤로 이어지는 우산 거리
        shFrevoGarland(def, [-8.4, gTop(-8.4, 6.8), 6.8], [-8.2, gTop(-8.2, -5.6), -5.6], 0.55, 7, 0.9, ['#ff8a2e', '#9a5be0', '#f25a9a', '#ffd23e', '#2fa84f', '#2f7ae0']);
        shFrevoGarland(def, [8.4, gTop(8.4, 6.8), 6.8], [8.2, gTop(8.2, -5.6), -5.6], 0.55, 7, 0.9, ['#2fa84f', '#ffd23e', '#2f7ae0', '#ff5a46', '#ffffff', '#9a5be0']);
        // 앞쪽 입구 ~ 광장을 가로지르는 삼각 페넌트(만국기) 가랜드
        shPennantLine(def, [-8.6, gTop(-8.6, 9.4) - 0.5, 9.4], [8.6, gTop(8.6, 9.4) - 0.5, 9.4], 0.75, 26, 0.5, ['#ffd23e', '#2fa84f', '#2f7ae0', '#ff5a46', '#ffffff', '#9a5be0', '#ff8a2e'], 0.22);
        shPennantLine(def, [-8.8, gTop(-8.8, 0.6) + 1.0, 0.6], [8.4, gTop(8.4, 6.8) + 1.0, 6.8], 0.8, 24, 0.48, ['#ffffff', '#ff5a46', '#ffd23e', '#2f7ae0', '#2fa84f', '#f25a9a'], 0.21);
        shPennantLine(def, [-8.4, gTop(-8.4, 6.8) + 1.25, 6.8], [8.8, gTop(8.8, 0.6) + 1.25, 0.6], 0.8, 24, 0.48, ['#ffd23e', '#2f7ae0', '#ff5a46', '#2fa84f', '#ffffff', '#9a5be0'], 0.21);
        // ── 앵무 횃대 2개 (투칸 두 마리) — 광장 좌우
        shBirdPerch(def, 6.9, -1.8, 2.75, { bar: 1.5, rot: 0.3 });
        shBirdPerch(def, -7.3, 2.4, 2.55, { bar: 1.4, rot: -0.4 });
        // ── 카니발 현수막 배너 (거대한 깃발/장식 토템) — 아치 좌우 높은 깃대 + 세로 배너
        shBannerPole(def, -9.8, -9.0, 10.0, makeSignTexture('RECIFE', { bg: '#16277a', fg: '#ffd23e', border: '#ff5a46', sub: 'CARNAVAL', subFg: '#ffffff', w: 512, h: 768, size: 150, subSize: 64 }), { w: 2.0, h: 4.2, rot: 0.7 });
        shBannerPole(def, 9.8, -9.4, 9.4, makeSignTexture('OLINDA', { bg: '#c0392b', fg: '#ffd23e', border: '#ffd23e', sub: 'FREVO', subFg: '#ffffff', w: 512, h: 768, size: 128, subSize: 72 }), { w: 1.9, h: 4.0, rot: -0.7 });
        // ── 노점: 카이피리냐(무알콜 라임 에이드)·아카라제
        shFestStall(def, { x: -9.7, z: 8.4, rot: 1.96, cols: ['#8fcf2a', '#ffd23e', '#1f7a3a'], sign: 'CAIPIRINHA', sub: '\ud83c\udf79 무알콜 라임 에이드', itemCols: ['#bfe83c', '#e8ff8a', '#2fa84f'], pot: '#2f8f3f', pot2: '#d9f2a0' });
        shFestStall(def, { x: 9.8, z: 8.2, rot: -1.93, cols: ['#ffffff', '#ff5a46', '#ffd23e'], sign: 'ACARAJ\u00c9', sub: '\ud83e\udf86 브라질 콩튀김', itemCols: ['#d98a2e', '#b8681e', '#ffd27a'], pot: '#b8681e', pot2: '#ffe0a0' });
        // ── 카니발 조명 빔 & 글로우 (색이 흘러가고 스윕한다)
        const sgy = gy(0, SZ);
        shAddStageBeam(def, -6.2, sgy + 8.2, SZ + 2.2, '#ff5a46', 0.0, 0.36);
        shAddStageBeam(def, 6.2, sgy + 8.2, SZ + 2.2, '#ffd23e', 1.7, 0.36);
        shAddStageBeam(def, -5.4, sgy + 5.9, SZ + 1.2, '#2fa84f', 3.1, 0.30);
        shAddStageBeam(def, 5.4, sgy + 5.9, SZ + 1.2, '#2f7ae0', 4.4, 0.30);
        const glowCols = ['#ff5a46', '#ffd23e', '#2fa84f', '#2f7ae0', '#9a5be0', '#ff8a2e'];
        for (let i = 0; i < 6; i++) {
          const a = ((i + 0.5) / 6) * Math.PI;
          shAddStageGlow(def, Math.cos(a) * 6.2, sgy + 4.7 + Math.sin(a) * 6.2 + 0.5, SZ + 2.5, glowCols[i], i * 1.1, 2.6);
        }
        for (let i = 0; i < 4; i++) shAddStageGlow(def, -4.8 + i * 3.2, sgy + 5.75, SZ + 1.4, glowCols[(i + 2) % 6], i * 1.4 + 0.5, 3.2);
        // ── 흩날리는 형형색색 콘페티
        def.confetti = shConfetti(def, 0, -2.8, 10.5, 9.5, 12.5, 240);
        // ── 원경 서핑 파도·바위·요트·갈매기
        def.root.add(makeSurfArc(0, 8, 47, 56 * DEG, 66 * DEG, 2.6, 0.42, 0.58));
        def.root.add(makeSurfArc(0, 8, 56, 62 * DEG, 52 * DEG, 2.0, 0.40, 0.40));
        const rocks = shRingRocks(def, 28.9, 36, [Math.atan2(-1, 0.25)]);
        [[16.6, -13.0, 1.3], [19.0, -9.4, 1.0], [-17.0, -13.6, 1.2], [17.6, -5.2, 0.95]].forEach(([x, z, s]) => rocks.push({ x, z, s }));
        shRocks(def, rocks);
        def.yacht = makeShoreYacht(-20, 29, -0.55); def.root.add(def.yacht.g);
        shAddGulls(def, 4, 0, -18, 26);
      },
    });

    /* ================================================================ 8구간 · 카리브해 상륙 섬 특색 볼거리 helpers (v20270102-2)
       — 항구마다 완전히 다른 큰 볼거리·살아 움직이는 축제·고유 육상 생물: 그레나다 향신료 시장 & 파스텔 언덕 주택 · 세인트루시아 스틸드럼 & ST. LUCIA CARNIVAL 광장 · 파나마 산블라스 몰라 천막 & 운하 관문 — */
    // 세인트루시아 카니발 무대 배경막 — 무지개 광선 + ST. LUCIA CARNIVAL
    let _luciaStageTex = null;
    function luciaStageBackdropTexture() {
      if (_luciaStageTex) return _luciaStageTex;
      const W = 1024, H = 512; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
      const cx0 = W / 2, cy0 = H * 0.46; const cols = ['#1fc0d8', '#ffd23e', '#ff5a46', '#2fa84f', '#ff8a2e', '#ff4f9a', '#2f7ae0', '#ffd23e', '#1fa8a0'];
      for (let i = 0; i < 20; i++) {
        const a0 = (i / 20) * Math.PI * 2, a1 = ((i + 1) / 20) * Math.PI * 2;
        g.fillStyle = cols[i % cols.length]; g.globalAlpha = 0.94;
        g.beginPath(); g.moveTo(cx0, cy0); g.lineTo(cx0 + Math.cos(a0) * W, cy0 + Math.sin(a0) * W); g.lineTo(cx0 + Math.cos(a1) * W, cy0 + Math.sin(a1) * W); g.closePath(); g.fill();
      }
      g.globalAlpha = 1;
      g.fillStyle = '#ffd23e'; g.beginPath(); g.arc(cx0, cy0, H * 0.24, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#ff6a4a'; g.lineWidth = 14; g.stroke();
      g.fillStyle = '#0f2a7a'; g.font = '900 ' + Math.round(H * 0.16) + 'px "Jua","Pretendard","Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('ST. LUCIA', cx0, cy0 - H * 0.045, H * 0.62);
      g.fillStyle = '#ff5a46'; g.fillText('CARNIVAL', cx0, cy0 + H * 0.085, H * 0.70);
      g.fillStyle = 'rgba(15,42,122,0.94)'; g.fillRect(0, H * 0.72, W, H * 0.28);
      g.fillStyle = '#ffd23e'; g.font = '900 ' + Math.round(H * 0.125) + 'px "Jua","Pretendard","Noto Sans KR",sans-serif';
      g.fillText('ST. LUCIA CARNIVAL', W / 2, H * 0.825, W * 0.92);
      g.fillStyle = '#ffffff'; g.font = '800 ' + Math.round(H * 0.062) + 'px "Jua","Pretendard","Noto Sans KR",sans-serif';
      g.fillText('STEEL PAN · SOCA · KWEYOL FESTIVAL', W / 2, H * 0.935, W * 0.92);
      const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; t.needsUpdate = true; _luciaStageTex = t; return t;
    }
    // 세인트루시아 스틸드럼 카니발 무대 — 틸·코랄 블록 기둥 + 무지개 아치 + 배경막 + 스틸드럼 밴드 + 스피커
    function shLuciaCarnivalStage(def, sz) {
      sz = sz == null ? -13.0 : sz;
      const g = new T.Group(); def.root.add(g);
      const gy = def.heightAt(0, sz);
      g.position.set(0, gy - 0.05, sz);
      const teal = new T.MeshStandardMaterial({ color: '#1fa8a0', roughness: 0.6, emissive: new T.Color('#0e5a56'), emissiveIntensity: 0.22 });
      const coral = new T.MeshStandardMaterial({ color: '#ff6a4a', roughness: 0.6, emissive: new T.Color('#7a2a18'), emissiveIntensity: 0.22 });
      const gold = new T.MeshStandardMaterial({ color: '#ffd23e', roughness: 0.4, metalness: 0.35, emissive: new T.Color('#c98a10'), emissiveIntensity: 0.45 });
      const deck = new T.Mesh(new T.BoxGeometry(10.4, 1.0, 4.6), teal); deck.position.set(0, 0.5, -1.4); g.add(deck);
      const trim = new T.Mesh(new T.BoxGeometry(10.5, 0.16, 0.14), gold); trim.position.set(0, 0.95, 0.92); g.add(trim);
      const step = new T.Mesh(new T.BoxGeometry(3.0, 0.5, 0.7), new T.MeshStandardMaterial({ color: '#178a86', roughness: 0.75 })); step.position.set(0, 0.25, 1.3); g.add(step);
      const back = new T.Mesh(new T.PlaneGeometry(8.6, 4.3), new T.MeshBasicMaterial({ map: luciaStageBackdropTexture() })); back.position.set(0, 3.15, -3.64); g.add(back);
      const bframe = new T.Mesh(new T.BoxGeometry(8.9, 4.6, 0.16), gold); bframe.position.set(0, 3.15, -3.73); g.add(bframe);
      // 틸·코랄·옐로 스트라이프 무대 천막 + 스캘럽 + 기둥
      const canCols = ['#1fc0d8', '#ff6a4a', '#ffd23e', '#1fa8a0', '#ff4f9a', '#ff8a2e', '#2f7ae0', '#ffd23e'];
      const cw = 11.4 / canCols.length;
      canCols.forEach((c, i) => {
        const m = new T.MeshStandardMaterial({ color: c, roughness: 0.62, side: T.DoubleSide, emissive: new T.Color(c), emissiveIntensity: 0.16 });
        const st = new T.Mesh(new T.BoxGeometry(cw + 0.02, 0.16, 5.2), m); st.position.set(-5.7 + cw * (i + 0.5), 0, 0); can_add(st, 0, 5.55, -1.4, g);
        const sc = new T.Mesh(new T.ConeGeometry(cw * 0.5, 0.62, 4, 1), m); sc.rotation.y = Math.PI / 4; sc.scale.z = 0.25; can_add(sc, -5.7 + cw * (i + 0.5), 5.21, 1.2, g);
      });
      function can_add(mesh, x, y, z, parent) { mesh.position.set(x, y, z); parent.add(mesh); }
      for (const px of [-5.4, 5.4]) for (const pz of [1.0, -3.8]) { const post = new T.Mesh(new T.CylinderGeometry(0.14, 0.16, 4.55, 8), gold); post.position.set(px, 3.27, pz); g.add(post); }
      // 스틸드럼 밴드 5대 (무대 위)
      const drumCols = ['#ff5a46', '#ffd23e', '#1fc0d8', '#2fa84f', '#ff4f9a'];
      for (let i = 0; i < 5; i++) { const dr = makeSteelDrum(0.95, i % 2 ? '#e2e6ec' : '#d6c27a', drumCols[i]); dr.position.set(-3.6 + i * 1.8, 1.0, -1.2 + (i % 2) * 0.7); dr.rotation.y = i * 0.5; g.add(dr); }
      // 스피커 스택 2세트
      const spk = new T.MeshStandardMaterial({ color: '#20242c', roughness: 0.8 });
      for (const sx of [-3.7, 3.7]) for (let k = 0; k < 2; k++) { const box = new T.Mesh(new T.BoxGeometry(1.35, 1.25, 1.05), spk); box.position.set(sx, 1.68 + k * 1.30, 0.1); g.add(box); }
      // 카니발 아치 — 틸·코랄 블록 기둥 + 황금 반원 아치 + 색색 보석 + 큰 배너
      const pillarZ = 2.2;
      for (const sx of [-6.2, 6.2]) {
        for (let k = 0; k < 5; k++) { const blk = new T.Mesh(new T.BoxGeometry(0.84, 0.92, 0.84), k % 2 ? coral : teal); blk.position.set(sx, 0.46 + k * 0.90, pillarZ); g.add(blk); }
        const orb = new T.Mesh(new T.SphereGeometry(0.40, 14, 10), gold); orb.position.set(sx, 5.08, pillarZ); g.add(orb);
      }
      const arch = new T.Mesh(new T.TorusGeometry(6.2, 0.42, 12, 40, Math.PI), gold); arch.position.set(0, 4.7, pillarZ); g.add(arch);
      for (let i = 1; i < 12; i++) {
        const a = (i / 12) * Math.PI; const cc = ['#ff4f9a', '#ffd23e', '#1fc0d8', '#2fa84f', '#ff8a2e', '#2f7ae0'][i % 6];
        const gem = new T.Mesh(new T.OctahedronGeometry(0.32, 0), new T.MeshStandardMaterial({ color: cc, roughness: 0.3, metalness: 0.25, emissive: new T.Color(cc), emissiveIntensity: 0.55 }));
        gem.position.set(Math.cos(a) * 6.2, 4.7 + Math.sin(a) * 6.2 + 0.46, pillarZ); gem.rotation.y = i; g.add(gem);
      }
      const bnTex = makeSignTexture('ST. LUCIA CARNIVAL', { bg: '#0f2a7a', fg: '#ffd23e', border: '#1fc0d8', sub: 'STEEL PAN · SOCA · 2027', subFg: '#ffffff', w: 1024, h: 200, size: 86, subSize: 42 });
      const banner = new T.Mesh(new T.PlaneGeometry(7.6, 1.55), new T.MeshBasicMaterial({ map: bnTex, side: T.DoubleSide })); banner.position.set(0, 6.9, pillarZ + 0.52); g.add(banner);
      const bRod = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 8.0, 6), gold); bRod.rotation.z = Math.PI / 2; bRod.position.set(0, 7.72, pillarZ + 0.52); g.add(bRod);
      for (const sx of [-6.2, 6.2]) { const um = makeFrevoUmbrella(1.7, ['#1fc0d8', '#ff6a4a', '#ffd23e', '#ff4f9a', '#2fa84f', '#ffffff'], '#ffd23e'); um.position.set(sx, 6.15, pillarZ); g.add(um); }
      for (const sx of [-4.2, -1.4, 1.4, 4.2]) shAddCollider(def, sx, sz + 0.7, 1.0, 'stage');
      shAddCollider(def, -6.2, sz + 2.2, 0.8, 'archpillar'); shAddCollider(def, 6.2, sz + 2.2, 0.8, 'archpillar');
      return g;
    }
    // 향신료 자루·바구니 디스플레이 (그레나다 시장용)
    function shSpicePile(def, x, z, ci, s) {
      s = s || 1; const y = def.heightAt(x, z);
      const cols = ['#8a5a2a', '#c47a3a', '#3a2418', '#f2b21e', '#ff8a2e', '#b05a2a'];
      const g = new T.Group();
      const sack = new T.Mesh(new T.CylinderGeometry(0.46, 0.36, 0.60, 12), new T.MeshStandardMaterial({ color: '#c9a36a', roughness: 0.95 })); sack.position.y = 0.30; g.add(sack);
      const mound = new T.Mesh(new T.SphereGeometry(0.41, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshStandardMaterial({ color: cols[ci % cols.length], roughness: 0.8, emissive: new T.Color(cols[ci % cols.length]), emissiveIntensity: 0.16 })); mound.scale.y = 0.52; mound.position.y = 0.58; g.add(mound);
      const rim = new T.Mesh(new T.TorusGeometry(0.42, 0.05, 6, 14), new T.MeshStandardMaterial({ color: '#a97d52', roughness: 0.9 })); rim.rotation.x = Math.PI / 2; rim.position.y = 0.60; g.add(rim);
      g.scale.setScalar(s); g.position.set(x, y - 0.02, z); def.root.add(g);
      shAddCollider(def, x, z, 0.45 * s, 'spicesack');
      return g;
    }

    /* ---------- GRENADA · 카리브해 1항구 (라임 주스/소렐 티 · 오일다운 스튜 · 그랜드 안스 해변 · 세인트조지스 향신료 시장) ---------- */
    buildShoreIsland({
      id: 'grenada', origin: [25200, 0], seed: 31.4, oki: true, cb: true, cbTone: 'grenada',
      bumps: [[-10, -5, 0.30, 6], [10, -6, 0.32, 6], [9, 7, 0.20, 5]],
      paths: [[0, 23, 0, 9.5], [0, 9.5, -8.0, 6.4], [0, 9.5, 8.2, 6.2], [0, 9.5, -2.6, -5.0], [0, 9.5, 9.4, -6.8]],
      start: { x: 0, z: 10.5, yaw: 0 },
      spots: [
        shSpot('water', 'water', '\ud83e\udd64', '라임 주스 & 소렐 티', '그레나다 라임 주스·소렐 히비스커스 티 식수 보급', -8.0, 6.4),
        shSpot('food', 'food', '\ud83c\udf72', '오일다운 스튜', '그레나다 오일다운 코코넛 향신료 스튜 보급', 8.2, 6.2),
        shSpot('heal', 'heal', '\ud83c\udfd6\ufe0f', '그랜드 안스 해변', '그랜드 안스 그린터콰이즈 해변 바라보기 힐링', -2.6, -5.2, { aimYaw: 0.06, aimPitch: 0.22 }),
        shSpot('photo', 'photo', '\ud83d\udcf8', '세인트조지스 향신료 시장', '세인트조지스 향신료 시장 포토 스팟', 9.4, -6.8, { aimYaw: -0.16, aimPitch: 0.18 }),
      ],
      props: [
        { t: 'pier' },
        { t: 'palm', x: -15.8, z: 6.2, h: 7.2, rot: 0.5 },
        { t: 'palm', x: -16.2, z: 11.0, h: 6.8, rot: 1.3 },
        { t: 'palm', x: 16.0, z: 6.4, h: 7.4, rot: 2.1 },
        { t: 'palm', x: 16.4, z: 10.8, h: 6.6, rot: 0.8 },
        { t: 'palm', x: -16.4, z: -8.8, h: 7.0, rot: 1.7 },
        { t: 'palm', x: 16.2, z: -11.6, h: 6.8, rot: 2.5 },
        { t: 'palm', x: 8.4, z: 15.4, h: 6.6, rot: 0.3 },
        { t: 'palm', x: -8.6, z: 15.2, h: 6.8, rot: 1.5 },
        { t: 'bench', x: -4.4, z: -8.4, face: [-2.6, -9.6], h: 1.02 },
        // 🦎 그레나다 그린 이구아나 세 마리 (mint.gg Iguana CC0 GLB · 고개 까닥·살랑 꼬리)
        { t: 'iguana', x: -5.8, z: 2.4, h: 0.92, rot: 0.9, ph: 0.3, sp: 0.55, range: 0.35 },
        { t: 'iguana', x: 6.4, z: 0.8, h: 0.78, rot: -1.5, ph: 2.2, sp: 0.48, range: 0.28 },
        { t: 'iguana', x: 1.6, z: -8.8, h: 1.05, rot: 2.4, ph: 3.9, sp: 0.52, range: 0.32 },
      ],
      reserve(def) {
        shReserve(def, 0, 1.4, 12.6);
        shReserve(def, -9.8, 7.8, 2.7); shReserve(def, 9.9, 7.7, 2.7); shReserve(def, 0.4, -10.0, 2.7);
        shReserve(def, -13.2, 2.4, 3.6); shReserve(def, -13.6, -4.2, 3.6); shReserve(def, 13.4, 2.0, 3.6); shReserve(def, 13.6, -4.8, 3.6);
        shReserve(def, 9.4, -6.8, 2.2);
        for (const [px, pz] of [[-8.8, 0.6], [8.8, 0.6], [-8.6, -5.8], [8.6, -5.8]]) shReserve(def, px, pz, 1.1);
        for (const [sx, sz] of [[-7.0, 3.4], [-6.2, 4.2], [-4.6, 3.2], [4.2, 3.0], [5.2, 3.6], [6.6, 2.8], [-2.4, -8.2], [-1.6, -8.8]]) shReserve(def, sx, sz, 0.7);
        for (const [ix, iz] of [[-5.8, 2.4], [6.4, 0.8], [1.6, -8.8]]) shReserve(def, ix, iz, 1.4);
      },
      decorate(def) {
        const gy = def.heightAt;
        // ── 향신료 시장 광장 (자갈 광장)
        shGroundDisc(def, 0, 1.4, 12.0, 11.4, '#e2c98e', { edge: '#c9ae6e', map: shSatCobbleTex(), yOff: 0.07 });
        // ── 파스텔 언덕 주택 4채 — 코랄·민트·옐로·터콰이즈 (그레나다 세인트조지스의 파스텔 항구 마을)
        shOlindaHouse(def, { x: -13.2, z: 2.4, rot: 1.32, col: '#ff9a8a', roof: '#e2604a', door: '#2f6fb0', shutter: '#ffffff', h: 5.8 });
        shOlindaHouse(def, { x: -13.6, z: -4.4, rot: 1.20, col: '#8fe0c4', roof: '#d9704a', door: '#7a2a34', shutter: '#ffffff', h: 5.4 });
        shOlindaHouse(def, { x: 13.4, z: 2.0, rot: -1.32, col: '#ffe066', roof: '#f08a5a', door: '#2e5a48', shutter: '#2f7a5a', h: 5.8 });
        shOlindaHouse(def, { x: 13.6, z: -4.8, rot: -1.22, col: '#5fd8e0', roof: '#e2724a', door: '#1b3d8c', shutter: '#ffffff', h: 5.4 });
        // ── 향신료 시장 노점 3동 + 향신료 자루·바구니 8개
        shFestStall(def, { x: -9.8, z: 7.8, rot: 1.96, cols: ['#ff8a2e', '#ffd23e', '#c04a2a'], sign: 'SPICE MARKET', sub: '🌿 세인트조지스 향신료 시장', itemCols: ['#8a5a2a', '#c47a3a', '#f2b21e'], pot: '#8a5a2a', pot2: '#e8d0a0' });
        shFestStall(def, { x: 9.9, z: 7.7, rot: -1.93, cols: ['#6b4226', '#ffd23e', '#3a2416'], sign: 'NUTMEG · CINNAMON', sub: '🌰 육두구 · 시나몬 · 정향', itemCols: ['#8a5a2a', '#c47a3a', '#3a2418'], pot: '#6b4226', pot2: '#d9b382' });
        shFestStall(def, { x: 0.4, z: -10.0, rot: 0, cols: ['#c04a2a', '#fff0c4', '#8a4a20'], sign: 'GRENADA SPICE', sub: '🌴 향신료의 섬 그레나다', itemCols: ['#f2b21e', '#ff8a2e', '#b05a2a'], pot: '#c04a2a', pot2: '#ffe0a0' });
        const piles = [[-7.0, 3.4, 0], [-6.2, 4.2, 1], [-4.6, 3.2, 2], [4.2, 3.0, 3], [5.2, 3.6, 4], [6.6, 2.8, 5], [-2.4, -8.2, 1], [-1.6, -8.8, 0]];
        for (const pl of piles) shSpicePile(def, pl[0], pl[1], pl[2], 1.0);
        // ── 마린 페넌트 가랜드 (산호·민트·옐로·터콰이즈) 3줄 + 기둥 4개
        for (const [px, pz] of [[-8.8, 0.6], [8.8, 0.6], [-8.6, -5.8], [8.6, -5.8]]) {
          const pole = new T.Mesh(new T.CylinderGeometry(0.09, 0.13, 6.2, 8), new T.MeshStandardMaterial({ color: '#f4ead2', roughness: 0.6 })); pole.position.set(px, gy(px, pz) + 3.05, pz); def.root.add(pole);
          const knob = new T.Mesh(new T.SphereGeometry(0.22, 10, 8), new T.MeshStandardMaterial({ color: '#ff7a5a', roughness: 0.35, metalness: 0.4 })); knob.position.set(px, gy(px, pz) + 6.28, pz); def.root.add(knob);
          shAddCollider(def, px, pz, 0.24, 'garlandpole');
        }
        const gT = (x, z) => gy(x, z) + 5.55;
        shPennantLine(def, [-8.8, gT(-8.8, 0.6), 0.6], [8.8, gT(8.8, 0.6), 0.6], 0.8, 26, 0.50, ['#ff7a5a', '#7fe0c4', '#ffd23e', '#5fd8e0', '#ffffff', '#ff9a3c'], 0.22);
        shPennantLine(def, [-8.8, gT(-8.8, 0.6) + 1.0, 0.6], [-8.6, gT(-8.6, -5.8) + 1.0, -5.8], 0.7, 20, 0.46, ['#5fd8e0', '#ffd23e', '#ff7a5a', '#ffffff'], 0.20);
        shPennantLine(def, [8.8, gT(8.8, 0.6) + 1.0, 0.6], [8.6, gT(8.6, -5.8) + 1.0, -5.8], 0.7, 20, 0.46, ['#7fe0c4', '#ffd23e', '#ff9a3c', '#ffffff'], 0.20);
        // ── 원경: 그레나다 초록 산등성 + 서핑 파도 + 바위·요트·갈매기
        const hillA = makeShield(56, 60, '#4f9a5c', '#357048', 2.6, 1); hillA.position.set(10, -1.8, -168); def.root.add(hillA);
        const hillB = makeIndianPeak(34, 46, '#4f9a5c', '#3f6f4c', 4.4, false); hillB.position.set(-54, -1.8, -146); def.root.add(hillB);
        def.root.add(makeSurfArc(0, 8, 46, 56 * DEG, 66 * DEG, 2.6, 0.42, 0.58));
        def.root.add(makeSurfArc(0, 8, 55, 62 * DEG, 52 * DEG, 2.0, 0.40, 0.40));
        const rocks = shRingRocks(def, 31.4, 36, [Math.atan2(-1, 0.3)]);
        [[15.8, -12.6, 1.2], [18.4, -9.0, 0.95], [-16.4, -13.6, 1.1], [17.0, -5.0, 0.9]].forEach(([x, z, s]) => rocks.push({ x, z, s }));
        shRocks(def, rocks);
        def.yacht = makeShoreYacht(-20, 29, -0.55); def.root.add(def.yacht.g);
        shAddGulls(def, 4, 0, -18, 26);
      },
    });

    /* ---------- ST LUCIA · 카리브해 2항구 (망고 스무디 · 그린피그 & 솔트피시 · 카니발 광장 힐링 · 피통 산 전망대) ---------- */
    buildShoreIsland({
      id: 'stlucia', origin: [26200, 0], seed: 32.7, oki: true, cb: true, cbTone: 'stlucia',
      bumps: [[10, -7, 0.30, 6], [-10, -8, 0.32, 6], [-9, 7, 0.20, 5], [9, 8, 0.20, 5]],
      paths: [[0, 23, 0, 9.5], [0, 9.5, -8.0, 6.4], [0, 9.5, 8.2, 6.2], [0, 9.5, -2.4, -1.8], [0, 9.5, 9.2, -7.2], [0, 9.5, 0, -9.6]],
      start: { x: 0, z: 10.5, yaw: 0 },
      spots: [
        shSpot('water', 'water', '\ud83e\udd6d', '망고 스무디', '세인트루시아 망고 스무디 식수 보급', -8.0, 6.4),
        shSpot('food', 'food', '\ud83c\udf72', '그린피그 & 솔트피시', '세인트루시아 그린피그·솔트피시 보급', 8.2, 6.2),
        shSpot('heal', 'heal', '\ud83c\udf89', '카니발 광장 힐링', 'ST. LUCIA CARNIVAL 광장 축제 속 힐링', -2.4, -1.8, { aimYaw: 0.0, aimPitch: 0.2 }),
        shSpot('photo', 'photo', '\ud83d\udcf8', '피통 산 전망대', '쌍둥이 피통 산 전망대 포토 스팟', 9.2, -7.2, { aimYaw: -0.14, aimPitch: 0.24 }),
      ],
      props: [
        { t: 'pier' },
        { t: 'palm', x: -16.4, z: 6.6, h: 7.2, rot: 0.5 },
        { t: 'palm', x: -16.8, z: 11.2, h: 6.8, rot: 1.3 },
        { t: 'palm', x: 16.4, z: 6.8, h: 7.4, rot: 2.1 },
        { t: 'palm', x: 16.8, z: 11.0, h: 6.6, rot: 0.8 },
        { t: 'palm', x: -17.0, z: -11.0, h: 7.0, rot: 1.7 },
        { t: 'palm', x: 17.2, z: -12.2, h: 6.8, rot: 2.5 },
        { t: 'palm', x: 9.4, z: 15.8, h: 6.6, rot: 0.3 },
        { t: 'palm', x: -9.6, z: 15.6, h: 6.8, rot: 1.5 },
        { t: 'palm', x: -7.2, z: -15.4, h: 7.0, rot: 0.9 },
        { t: 'palm', x: 7.4, z: -15.8, h: 6.8, rot: 2.2 },
        { t: 'bench', x: -3.4, z: 3.6, face: [-3.4, -6.0], h: 1.02 },
        // 🦩 카리브 홍학(플라밍고) 세 마리 — 물가에 서서 우아하게 목을 흔든다 (mint.gg Flamingo CC0 GLB)
        { t: 'flamingo', x: -11.4, z: -0.6, h: 1.78, rot: 1.9, ph: 0.2, sp: 0.8 },
        { t: 'flamingo', x: -12.4, z: 0.8, h: 1.66, rot: 1.6, ph: 1.9, sp: 0.7 },
        { t: 'flamingo', x: -10.4, z: 0.2, h: 1.58, rot: 2.2, ph: 3.4, sp: 0.9 },
        // 🐦 갈색 펠리컨 두 마리 — 부두·바위 가에 앉아 주변을 살핀다 (mint.gg Pelican CC0 GLB)
        { t: 'pelican', x: 11.0, z: 2.4, h: 1.12, rot: -1.2, ph: 0.6, sp: 0.7 },
        { t: 'pelican', x: -11.8, z: 8.8, h: 1.04, rot: 2.0, ph: 2.8, sp: 0.6 },
      ],
      reserve(def) {
        shReserve(def, 0, -2.6, 12.4); shReserve(def, 0, -14.4, 9.0);
        shReserve(def, -14.0, 2.6, 3.5); shReserve(def, -14.8, -4.4, 3.5); shReserve(def, -12.8, -11.2, 3.5);
        shReserve(def, 14.0, 2.2, 3.5); shReserve(def, 14.8, -4.8, 3.5); shReserve(def, 13.0, -11.4, 3.5);
        shReserve(def, 9.6, -6.6, 2.4); shReserve(def, -9.7, 8.4, 2.6); shReserve(def, 9.8, 8.2, 2.6);
        shReserve(def, -9.8, -9.0, 1.6); shReserve(def, 9.8, -9.4, 1.6);
        for (const [px, pz] of [[-8.4, 6.8], [8.4, 6.8], [-8.8, 0.6], [8.8, 0.6], [-8.2, -5.6], [8.2, -5.6], [-8.6, 9.4], [8.6, 9.4]]) shReserve(def, px, pz, 1.1);
        for (const [fx, fz] of [[-11.4, -0.6], [-12.4, 0.8], [-10.4, 0.2], [11.0, 2.4], [-11.8, 8.8]]) shReserve(def, fx, fz, 1.3);
      },
      decorate(def) {
        const gy = def.heightAt; const SZ = -13.8;
        // ── 카니발 광장 자갈 바닥 (터콰이즈·코랄이 도는 축제 광장)
        shGroundDisc(def, 0, -3.0, 11.8, 11.0, '#e8c26a', { edge: '#cfa44e', map: shSatCobbleTex(), yOff: 0.08 });
        // ── ST. LUCIA CARNIVAL 무대·아치
        shLuciaCarnivalStage(def, SZ);
        // ── 트로피컬 틸/코랄 목조 하우스 6채
        shOlindaHouse(def, { x: -14.0, z: 2.6, rot: 1.32, col: '#2fb8b0', roof: '#d9603c', door: '#ffd23e', shutter: '#ffffff' });
        shOlindaHouse(def, { x: -14.8, z: -4.4, rot: 1.20, col: '#ff7a5a', roof: '#c24a30', door: '#1b3d8c', shutter: '#ffffff', h: 5.6 });
        shOlindaHouse(def, { x: -12.8, z: -11.4, rot: 0.92, col: '#ffd23e', roof: '#e2724a', door: '#2f6fb0', shutter: '#2f7a5a', h: 6.2 });
        shOlindaHouse(def, { x: 14.0, z: 2.2, rot: -1.32, col: '#ff9a3c', roof: '#d9603c', door: '#1b3d8c', shutter: '#2f7a5a', h: 5.6 });
        shOlindaHouse(def, { x: 14.8, z: -4.8, rot: -1.22, col: '#4fd2b0', roof: '#b84a36', door: '#c0402c', shutter: '#ffffff' });
        shOlindaHouse(def, { x: 13.0, z: -11.6, rot: -0.9, col: '#3f8fe0', roof: '#d9603c', door: '#ffd23e', shutter: '#ffffff', h: 6.2 });
        // ── 스틸드럼 부스 (스틸팬 밴드) — 광장 오른쪽
        shFestStall(def, { x: 9.8, z: 8.2, rot: -1.93, cols: ['#1fc0d8', '#ffd23e', '#0f2a7a'], sign: 'STEEL PAN', sub: '🥁 스틸드럼 밴드', itemCols: ['#d8dde4', '#ffd23e', '#ff6a4a'], pot: '#1fa8a0', pot2: '#e6f6f4' });
        const drumSpots = [[-8.6, 3.2], [-7.0, 3.4], [-9.6, 2.4], [-8.0, 2.2]];
        for (let i = 0; i < 4; i++) { const dr = makeSteelDrum(1.35, i % 2 ? '#e2e6ec' : '#d6c27a', ['#ff5a46', '#ffd23e', '#1fc0d8', '#2fa84f'][i]); const dx = drumSpots[i][0], dz = drumSpots[i][1]; dr.position.set(dx, gy(dx, dz) - 0.05, dz); dr.rotation.y = i * 0.7; def.root.add(dr); shAddCollider(def, dx, dz, 0.6, 'steeldrum'); }
        // ── 우산·페넌트 가랜드 기둥 8개 + 사탕수수 광장을 가로지르는 페넌트 리본
        const colsA = ['#ff4f9a', '#ffd23e', '#1fc0d8', '#2fa84f', '#ffffff', '#ff8a2e'];
        const gTop = (x, z) => gy(x, z) + 5.45;
        for (const [px, pz] of [[-8.4, 6.8], [8.4, 6.8], [-8.8, 0.6], [8.8, 0.6], [-8.2, -5.6], [8.2, -5.6], [-8.6, 9.4], [8.6, 9.4]]) {
          const pole = new T.Mesh(new T.CylinderGeometry(0.09, 0.13, 6.4, 8), new T.MeshStandardMaterial({ color: '#f4ead2', roughness: 0.6 })); pole.position.set(px, gy(px, pz) + 3.15, pz); def.root.add(pole);
          const knob = new T.Mesh(new T.SphereGeometry(0.22, 10, 8), new T.MeshStandardMaterial({ color: '#1fc0d8', roughness: 0.35, metalness: 0.4 })); knob.position.set(px, gy(px, pz) + 6.45, pz); def.root.add(knob);
          shAddCollider(def, px, pz, 0.24, 'garlandpole');
        }
        shPennantLine(def, [-8.8, gTop(-8.8, 0.6), 0.6], [8.8, gTop(8.8, 0.6), 0.6], 0.85, 26, 0.50, colsA, 0.22);
        shPennantLine(def, [-8.6, gTop(-8.6, 9.4) - 0.5, 9.4], [8.6, gTop(8.6, 9.4) - 0.5, 9.4], 0.75, 26, 0.50, ['#ffd23e', '#2fa84f', '#2f7ae0', '#ff5a46', '#ffffff', '#9a5be0', '#ff8a2e'], 0.22);
        shPennantLine(def, [-8.8, gTop(-8.8, 0.6) + 1.0, 0.6], [8.4, gTop(8.4, 6.8) + 1.0, 6.8], 0.8, 24, 0.48, ['#ffffff', '#ff5a46', '#ffd23e', '#2f7ae0', '#2fa84f', '#f25a9a'], 0.21);
        shPennantLine(def, [-8.4, gTop(-8.4, 6.8) + 1.25, 6.8], [8.8, gTop(8.8, 0.6) + 1.25, 0.6], 0.8, 24, 0.48, ['#ffd23e', '#2f7ae0', '#ff5a46', '#2fa84f', '#ffffff', '#9a5be0'], 0.21);
        // ── 무대 조명 빔 & 글로우 (색이 흘러가고 스윕한다)
        const sgy = gy(0, SZ);
        shAddStageBeam(def, -6.2, sgy + 8.2, SZ + 2.2, '#ff6a4a', 0.0, 0.36);
        shAddStageBeam(def, 6.2, sgy + 8.2, SZ + 2.2, '#ffd23e', 1.7, 0.36);
        shAddStageBeam(def, -5.4, sgy + 5.9, SZ + 1.2, '#1fc0d8', 3.1, 0.30);
        shAddStageBeam(def, 5.4, sgy + 5.9, SZ + 1.2, '#ff4f9a', 4.4, 0.30);
        const glowCols = ['#ff6a4a', '#ffd23e', '#1fc0d8', '#2fa84f', '#ff4f9a', '#ff8a2e'];
        for (let i = 0; i < 6; i++) { const a = ((i + 0.5) / 6) * Math.PI; shAddStageGlow(def, Math.cos(a) * 6.2, sgy + 4.7 + Math.sin(a) * 6.2 + 0.5, SZ + 2.5, glowCols[i], i * 1.1, 2.6); }
        for (let i = 0; i < 4; i++) shAddStageGlow(def, -4.8 + i * 3.2, sgy + 5.75, SZ + 1.4, glowCols[(i + 2) % 6], i * 1.4 + 0.5, 3.2);
        // ── 흩날리는 형형색색 콘페티
        def.confetti = shConfetti(def, 0, -2.8, 10.5, 9.5, 12.5, 240);
        // ── 피통 산 전망 팻말 + 원경 쌍둥이 피통 산
        shViewSign(def, 11.4, -8.8, -0.4, 'THE PITONS', '📸 쌍둥이 피통 산 전망대', '#0f3f6a');
        const pitonA = makePiton(30, 96, 1.5, 0.08); pitonA.position.set(4, -1.8, -152); def.root.add(pitonA);
        const pitonB = makePiton(22, 78, 3.2, -0.07); pitonB.position.set(58, -1.8, -140); def.root.add(pitonB);
        const ridge = makeShield(44, 30, '#4f9a5c', '#357048', 5.5, 1); ridge.position.set(24, -1.8, -178); def.root.add(ridge);
        // ── 비치 파라솔 (틸·코랄·옐로)
        shBeachParasol(def, -12.6, 6.4, ['#1fc0d8', '#ff6a4a'], 1.05, 0.09);
        shBeachParasol(def, 12.4, 9.6, ['#ffd23e', '#1fa8a0'], 1.0, -0.08);
        def.root.add(makeSurfArc(0, 8, 47, 56 * DEG, 66 * DEG, 2.6, 0.42, 0.58));
        def.root.add(makeSurfArc(0, 8, 56, 62 * DEG, 52 * DEG, 2.0, 0.40, 0.40));
        const rocks = shRingRocks(def, 32.7, 36, [Math.atan2(-1, 0.25)]);
        [[16.6, -13.0, 1.3], [19.0, -9.4, 1.0], [-17.0, -13.6, 1.2], [17.6, -5.2, 0.95]].forEach(([x, z, s]) => rocks.push({ x, z, s }));
        shRocks(def, rocks);
        def.yacht = makeShoreYacht(-20, 29, -0.55); def.root.add(def.yacht.g);
        shAddGulls(def, 4, 0, -18, 26);
      },
    });

    /* ---------- PANAMA (COLÓN · SAN BLAS) · 카리브해 최종 항구 (라스파도 빙수 · 파나마 세비체 · 산블라스 백사장 힐링 · 파나마 운하 관문 전망대) ---------- */
    buildShoreIsland({
      id: 'panama', origin: [27200, 0], seed: 34.1, oki: true, cb: true, cbTone: 'panama',
      bumps: [[-10, -5, 0.24, 6], [10, -6, 0.26, 6], [9, 7, 0.18, 5]],
      paths: [[0, 23, 0, 9.5], [0, 9.5, -8.0, 6.4], [0, 9.5, 8.2, 6.2], [0, 9.5, -2.6, -5.4], [0, 9.5, 9.2, -7.2]],
      start: { x: 0, z: 10.5, yaw: 0 },
      spots: [
        shSpot('water', 'water', '\ud83c\udf67', '파나마 라스파도', '파나마 라스파도(과일 빙수) 식수 보급', -8.0, 6.4),
        shSpot('food', 'food', '\ud83e\udd57', '파나마 세비체', '파나마 세비체(라임 절임 생선) 보급', 8.2, 6.2),
        shSpot('heal', 'heal', '\ud83c\udfd6\ufe0f', '산블라스 백사장 힐링', '산블라스 쿠나 얄라 백사장 바라보기 힐링', -2.6, -5.4, { aimYaw: 0.06, aimPitch: 0.22 }),
        shSpot('photo', 'photo', '\ud83d\udcf8', '파나마 운하 관문 전망대', '파나마 운하 관문 전망대 포토 스팟', 9.2, -7.2, { aimYaw: -0.12, aimPitch: 0.20 }),
      ],
      props: [
        { t: 'pier' },
        { t: 'palm', x: -15.8, z: 6.0, h: 7.2, rot: 0.5 },
        { t: 'palm', x: -16.2, z: 11.0, h: 6.8, rot: 1.3 },
        { t: 'palm', x: 16.0, z: 6.4, h: 7.4, rot: 2.1 },
        { t: 'palm', x: 16.4, z: 10.8, h: 6.6, rot: 0.8 },
        { t: 'palm', x: -16.4, z: -9.0, h: 7.0, rot: 1.7 },
        { t: 'palm', x: 16.2, z: -11.8, h: 6.8, rot: 2.5 },
        { t: 'palm', x: 8.4, z: 15.4, h: 6.6, rot: 0.3 },
        { t: 'palm', x: -8.6, z: 15.2, h: 6.8, rot: 1.5 },
        { t: 'bench', x: -5.0, z: -8.6, face: [-2.6, -9.4], h: 1.02 },
        // 🦥 파나마 산블라스 나무늘보 두 마리 — 모래 위가 아니라 광장 양옆 나무의 굵은 가로 가지 위에 앉아 쉰다 (mint.gg Sloth CC0 GLB, v20270102-3)
        { t: 'sloth', x: -3.95, z: 0.50, h: 0.78, rot: 1.5708, ph: 0.4, sp: 0.32, yOff: 2.68 },
        { t: 'sloth', x: 3.85, z: 0.30, h: 0.76, rot: -1.5708, ph: 2.4, sp: 0.28, yOff: 2.68 },
        // 🐚 산블라스 백사장 소라게 세 마리 (mint.gg Hermit Crab CC0 GLB · 옆으로 부지런히)
        { t: 'crab', x: -6.2, z: -2.2, bx: -5.0, bz: -1.2, h: 0.32, ph: 0.3, sp: 1.25, rot: 0.6 },
        { t: 'crab', x: 4.4, z: 2.6, bx: 5.4, bz: 3.4, h: 0.28, ph: 2.0, sp: 1.1, rot: -0.7 },
        { t: 'crab', x: 1.6, z: -4.8, bx: 2.6, bz: -4.0, h: 0.30, ph: 3.5, sp: 1.35, rot: 1.1 },
      ],
      reserve(def) {
        shReserve(def, 0, 1.6, 12.8);
        shReserve(def, -11.6, 2.4, 3.4); shReserve(def, -11.8, -3.8, 3.4); shReserve(def, 11.8, 2.2, 3.4); shReserve(def, 12.2, -5.0, 3.4);
        shReserve(def, -9.7, 8.0, 2.6); shReserve(def, 9.8, 7.8, 2.6);
        shReserve(def, 9.6, -7.4, 2.6); shReserve(def, 11.4, -8.8, 1.8); shReserve(def, -4.0, 9.2, 1.3); shReserve(def, 4.2, 9.2, 1.3);
        for (const [px, pz] of [[-8.8, 0.4], [8.8, 0.4], [-8.4, -5.8], [8.6, -5.8], [0, -9.6]]) shReserve(def, px, pz, 1.1);
        for (const [cx2, cz2] of [[-5.1, 0.5], [5.0, 0.3]]) shReserve(def, cx2, cz2, 2.3);
        for (const [cx2, cz2] of [[-3.95, 0.5], [3.85, 0.3]]) shReserve(def, cx2, cz2, 1.4);
        for (const [cx2, cz2] of [[-5.6, -1.7], [4.9, 3.0], [2.1, -4.4]]) shReserve(def, cx2, cz2, 0.8);
      },
      decorate(def) {
        const gy = def.heightAt;
        // ── 산블라스 백사장 광장 (눈부신 흰 모래)
        shGroundDisc(def, 0, 1.6, 12.6, 12.4, '#f7ecd0', { edge: '#ebd9b0', yOff: 0.06 });
        // ── 쿠나 몰라 천막 4동 (해안 광장 좌우) — 원색 몰라 직물 차양
        const tCols = [['#ff7a2e', '#ffd23e', '#e23c3c'], ['#1fa8a0', '#ff4f9a', '#ffd23e'], ['#ff4f9a', '#2f4fc0', '#ffd23e'], ['#2f4fc0', '#ff7a2e', '#1fa8a0']];
        const tents = [[-11.6, 2.4], [-11.8, -3.8], [11.8, 2.2], [12.2, -5.0]];
        for (let i = 0; i < 4; i++) {
          const tx = tents[i][0], tz = tents[i][1];
          makeMolaTent(def.root, tx, gy(tx, tz), tz, i < 2 ? 1.35 : -1.3, 4.4, tCols[i], i % 2 ? 'B' : 'A');
          shAddCollider(def, tx, tz, 2.0, 'molatent');
        }
        // ── 쿠나 몰라 현수막 깃발 두 기둥 (몰라 직물 판) — 광장 앞
        shBannerPole(def, -4.0, 9.2, 7.4, molaTexture('A'), { w: 2.8, h: 4.0, rot: 0.75 });
        shBannerPole(def, 4.2, 9.2, 7.0, molaTexture('B'), { w: 2.6, h: 3.8, rot: -0.75 });
        // ── 폴라 페트 칠판 노점 2동: 라스파도 빙수 · 세비체
        shFestStall(def, { x: -9.9, z: 9.3, rot: 1.96, cols: ['#ff4f9a', '#ffd23e', '#2f4fc0'], sign: 'RASPAO', sub: '🍧 파나마 라스파도 빙수', itemCols: ['#ff5a8a', '#bfe83c', '#ffffff'], pot: '#e23c6a', pot2: '#ffe0ec' });
        shFestStall(def, { x: 9.9, z: 9.1, rot: -1.93, cols: ['#1fa8a0', '#ffd23e', '#0f3f6a'], sign: 'CEVICHE', sub: '🥗 파나마 세비체', itemCols: ['#bfe83c', '#ff8a4a', '#ffffff'], pot: '#1fa8a0', pot2: '#d9f6f2' });
        // ── 몰라 페넌트 두 줄 (광장 기둥 5개)
        for (const [px, pz] of [[-8.8, 0.4], [8.8, 0.4], [-8.4, -5.8], [8.6, -5.8], [0, -9.6]]) {
          const pole = new T.Mesh(new T.CylinderGeometry(0.09, 0.13, 6.2, 8), new T.MeshStandardMaterial({ color: '#f4ead2', roughness: 0.6 })); pole.position.set(px, gy(px, pz) + 3.05, pz); def.root.add(pole);
          const knob = new T.Mesh(new T.SphereGeometry(0.22, 10, 8), new T.MeshStandardMaterial({ color: '#ffd23e', roughness: 0.35, metalness: 0.4 })); knob.position.set(px, gy(px, pz) + 6.28, pz); def.root.add(knob);
          shAddCollider(def, px, pz, 0.24, 'garlandpole');
        }
        const gT = (x, z) => gy(x, z) + 5.55;
        const molaP = ['#ff7a2e', '#e23c3c', '#ffd23e', '#1fa8a0', '#ff4f9a', '#2f4fc0', '#ffffff'];
        shPennantLine(def, [-8.8, gT(-8.8, 0.4), 0.4], [8.8, gT(8.8, 0.4), 0.4], 0.8, 26, 0.50, molaP, 0.22);
        shPennantLine(def, [-8.8, gT(-8.8, 0.4) + 1.0, 0.4], [-8.4, gT(-8.4, -5.8) + 1.0, -5.8], 0.7, 20, 0.46, molaP.slice().reverse(), 0.20);
        shPennantLine(def, [8.8, gT(8.8, 0.4) + 1.0, 0.4], [8.6, gT(8.6, -5.8) + 1.0, -5.8], 0.7, 20, 0.46, molaP, 0.20);
        // ── 파나마 운하 관문 전망 팻말 + 원경 관문·대교·화물선 실루엣
        shViewSign(def, 11.4, -8.8, -0.4, 'CANAL DE PANAMÁ', '📸 파나마 운하 관문 전망대', '#0f3f6a');
        makeCanalVista(def.root, 8, -172, 0.86);
        const hillP = makeIndianPeak(36, 40, '#4f9a5c', '#3f7050', 4.9, false); hillP.position.set(-64, -1.8, -156); def.root.add(hillP);
        // ── 나무늘보가 앉은 나무 두 그루 (광장 양옆 — 가지가 광장 안쪽으로 뻗는다)
        shSlothTree(def, -5.1, 0.5, 1, { h: 2.55 });
        shSlothTree(def, 5.0, 0.3, -1, { h: 2.55 });
        // ── 비치 파라솔 (몰라 원색)
        shBeachParasol(def, -7.6, 3.8, ['#ff7a2e', '#ffd23e'], 1.05, 0.09);
        shBeachParasol(def, 7.4, 4.4, ['#1fa8a0', '#ff4f9a'], 1.0, -0.08);
        def.root.add(makeSurfArc(0, 8, 46, 54 * DEG, 68 * DEG, 2.4, 0.42, 0.56));
        def.root.add(makeSurfArc(0, 8, 55, 60 * DEG, 54 * DEG, 1.9, 0.40, 0.38));
        const rocks = shRingRocks(def, 34.1, 36, [Math.atan2(-1, 0.3)]);
        [[15.4, -12.8, 1.1], [18.0, -8.8, 0.9], [-16.2, -13.2, 1.0]].forEach(([x, z, s]) => rocks.push({ x, z, s }));
        shRocks(def, rocks);
        def.yacht = makeShoreYacht(20, 29, 0.5); def.root.add(def.yacht.g);
        shAddGulls(def, 4, 0, -18, 26);
      },
    });

    /* ================================================================ 9구간 · 동태평양 상륙 섬 특색 볼거리 helpers (v20270102-4)
       — 항구마다 완전히 다른 큰 볼거리: 발보아 폴레라 축제 광장 & 열대 시장 · 갈라파고스 적도 0° 기념비 & 다윈 연구소 데크 & 현무암 해안 · 마르키즈 불춤 축제 & 티키 거리 & 빵나무 쉼터 — */
    // 발보아 폴레라 축제 무대 배경막 — 빨강·파랑·흰색 사선 폴레라 주름 + 태양 + FESTIVAL DE POLLERAS
    let _epacBalboaBackTex = null;
    function balboaBackdropTexture() {
      if (_epacBalboaBackTex) return _epacBalboaBackTex;
      const W = 1024, H = 512; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
      g.fillStyle = '#f7f2e6'; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? '#e23c3c' : '#2f4fc0'; g.beginPath(); g.moveTo(i * W / 14, 0); g.lineTo(i * W / 14 + W / 28, 0); g.lineTo(i * W / 28 + W / 56 + i * W / 14 - 110, H); g.lineTo(i * W / 14 - 110, H); g.closePath(); g.fill(); }
      g.fillStyle = 'rgba(255,246,225,0.9)'; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(i * W / 14 + W / 28, H * 0.56, 52, 0, Math.PI * 2); g.fill(); }
      const cx0 = W / 2, cy0 = H * 0.44;
      for (let i = 0; i < 16; i++) { const a0 = i / 16 * Math.PI * 2, a1 = (i + 0.5) / 16 * Math.PI * 2; g.fillStyle = i % 2 ? '#ffd23e' : '#ff9a3c'; g.beginPath(); g.moveTo(cx0, cy0); g.lineTo(cx0 + Math.cos(a0) * W, cy0 + Math.sin(a0) * W); g.lineTo(cx0 + Math.cos(a1) * W, cy0 + Math.sin(a1) * W); g.closePath(); g.fill(); }
      g.fillStyle = '#ffd23e'; g.beginPath(); g.arc(cx0, cy0, H * 0.19, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#e23c3c'; g.lineWidth = 14; g.stroke();
      g.fillStyle = '#0f2a6a'; g.fillRect(0, H * 0.80, W, H * 0.20);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.strokeStyle = '#0f2a6a'; g.lineWidth = 12;
      g.font = '900 ' + Math.round(H * 0.13) + 'px "Jua","Pretendard","Noto Sans KR",sans-serif';
      g.strokeText('FESTIVAL DE POLLERAS', W / 2, H * 0.38, W * 0.86); g.fillText('FESTIVAL DE POLLERAS', W / 2, H * 0.38, W * 0.86);
      g.fillStyle = '#ffd23e'; g.font = '800 ' + Math.round(H * 0.07) + 'px "Jua","Pretendard","Noto Sans KR",sans-serif';
      g.fillText('DIABLADAS · TAMBORITO · PANAMÁ 2027', W / 2, H * 0.90, W * 0.94);
      const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; t.needsUpdate = true; _epacBalboaBackTex = t; return t;
    }
    // 마르키즈 축제 무대 배경막 — 에메랄드 봉우리와 바다, 불춤 태양 + FESTIVAL DES MARQUISES
    let _epacMarqBackTex = null;
    function marqStageBackdropTexture() {
      if (_epacMarqBackTex) return _epacMarqBackTex;
      const W = 1024, H = 512; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0f4f9a'); gr.addColorStop(0.5, '#2fb8c8'); gr.addColorStop(1, '#0f7a6a'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.fillStyle = '#1f7a4a'; for (const [bx, bh] of [[140, 300], [330, 400], [540, 260], [720, 360], [900, 290]]) { g.beginPath(); g.moveTo(bx - 170, H); g.quadraticCurveTo(bx - 30, H - bh, bx, H - bh - 40); g.quadraticCurveTo(bx + 44, H - bh, bx + 190, H); g.closePath(); g.fill(); }
      g.fillStyle = '#ff9a2e'; g.beginPath(); g.arc(W / 2, H * 0.56, 112, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffe066'; g.beginPath(); g.arc(W / 2, H * 0.56, 62, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#0c2a4a'; g.fillRect(0, H * 0.80, W, H * 0.20);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff6d8'; g.strokeStyle = '#0c2a4a'; g.lineWidth = 12;
      g.font = '900 ' + Math.round(H * 0.14) + 'px "Jua","Pretendard","Noto Sans KR",sans-serif';
      g.strokeText('FESTIVAL DES MARQUISES', W / 2, H * 0.30, W * 0.9); g.fillText('FESTIVAL DES MARQUISES', W / 2, H * 0.30, W * 0.9);
      g.fillStyle = '#ffd23e'; g.font = '800 ' + Math.round(H * 0.07) + 'px "Jua","Pretendard","Noto Sans KR",sans-serif';
      g.fillText('FIRE DANCE · FLOWER LEI · NUKU HIVA', W / 2, H * 0.90, W * 0.94);
      const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; t.needsUpdate = true; _epacMarqBackTex = t; return t;
    }
    // 발보아 폴레라 축제 무대·아치 (상륙 섬 — 규모 축소판 + 춤추는 폴레라 무용수·탬보리토 드럼 포함)
    function shBalboaFestival(def, SZ) {
      const gy = def.heightAt; const g = new T.Group(); g.position.set(0, gy(0, SZ) - 0.05, SZ); def.root.add(g);
      const red = new T.MeshStandardMaterial({ color: '#e23c3c', roughness: 0.6, emissive: new T.Color('#6a1414'), emissiveIntensity: 0.22 });
      const blue = new T.MeshStandardMaterial({ color: '#2f4fc0', roughness: 0.6, emissive: new T.Color('#12246a'), emissiveIntensity: 0.22 });
      const gold = new T.MeshStandardMaterial({ color: '#ffd23e', roughness: 0.4, metalness: 0.35, emissive: new T.Color('#c98a10'), emissiveIntensity: 0.45 });
      const deck = new T.Mesh(new T.BoxGeometry(24, 1.8, 9), blue); deck.position.set(0, 0.95, -2.6); g.add(deck);
      const trim = new T.Mesh(new T.BoxGeometry(24.4, 0.36, 0.36), gold); trim.position.set(0, 1.85, 1.9); g.add(trim);
      const back = new T.Mesh(new T.PlaneGeometry(19, 8.0), new T.MeshStandardMaterial({ map: balboaBackdropTexture(), emissiveMap: balboaBackdropTexture(), emissive: new T.Color(0xffffff), emissiveIntensity: 0.5, roughness: 0.9, side: T.DoubleSide })); back.position.set(0, 6.1, -7.0); g.add(back);
      const bframe = new T.Mesh(new T.BoxGeometry(19.7, 8.6, 0.36), gold); bframe.position.set(0, 6.1, -7.2); g.add(bframe);
      const canCols = ['#e23c3c', '#ffffff', '#2f4fc0', '#ffd23e', '#e23c3c', '#ffffff', '#2f4fc0', '#ff9a3c'];
      const cw = 25.6 / canCols.length;
      canCols.forEach((c, i) => {
        const m = new T.MeshStandardMaterial({ color: c, roughness: 0.62, side: T.DoubleSide, emissive: new T.Color(c), emissiveIntensity: 0.16 });
        const st = new T.Mesh(new T.BoxGeometry(cw + 0.02, 0.30, 10.4), m); st.position.set(-12.8 + cw * (i + 0.5), 10.6, -2.0); g.add(st);
        const sc = new T.Mesh(new T.ConeGeometry(cw * 0.5, 1.1, 4, 1), m); sc.rotation.y = Math.PI / 4; sc.position.set(-12.8 + cw * (i + 0.5), 9.9, 3.2); sc.scale.z = 0.25; g.add(sc);
      });
      for (const sx of [-12.4, 12.4]) for (const sz of [2.6, -6.9]) { const post = new T.Mesh(new T.CylinderGeometry(0.34, 0.42, 9.2, 8), gold); post.position.set(sx, 4.6, sz); g.add(post); shAddCollider(def, sx, SZ + sz, 0.55, 'festpole'); }
      for (const sx of [-13.8, 13.8]) { for (let k = 0; k < 4; k++) { const bm = k % 2 ? red : blue; const blk = new T.Mesh(new T.BoxGeometry(2.0, 2.2, 2.0), bm); blk.position.set(sx, 1.1 + k * 2.16, 4.2); g.add(blk); } const orb = new T.Mesh(new T.SphereGeometry(1.2, 12, 10), gold); orb.position.set(sx, 10.1, 4.2); g.add(orb); shAddCollider(def, sx, SZ + 4.2, 1.2, 'festpole'); }
      const arch = new T.Mesh(new T.TorusGeometry(13.8, 1.05, 12, 40, Math.PI), gold); arch.position.set(0, 8.4, 4.2); g.add(arch);
      const bnTex = makeSignTexture('FESTIVAL DE POLLERAS', { bg: '#0f2a6a', fg: '#ffd23e', border: '#e23c3c', sub: 'POLLERAS · DIABLADAS · PANAMÁ 2027', subFg: '#ffffff', w: 1024, h: 200, size: 80, subSize: 40 });
      const banner = new T.Mesh(new T.PlaneGeometry(17, 3.5), new T.MeshBasicMaterial({ map: bnTex, side: T.DoubleSide })); banner.position.set(0, 13.4, 5.4); g.add(banner);
      const skirtCols = ['#e23c3c', '#2f4fc0', '#ffd23e', '#2fa8a0', '#ff5a8a', '#ff9a3c'];
      for (let i = 0; i < 4; i++) { const d = makePolleraDancer(1.35, skirtCols[i], '#fbf6ea'); d.position.set(-6.3 + i * 4.2, 1.85, 0.2 + (i % 2) * 1.2); d.rotation.y = 0.25 - i * 0.14; d.rotation.z = Math.sin(i * 1.9) * 0.10; g.add(d); shAddCollider(def, -6.3 + i * 4.2, SZ + 0.6, 0.7, 'dancer'); }
      for (let i = 0; i < 3; i++) { const dr = makeTamboritoDrum(1.25, ['#c0482a', '#8a4a20', '#2f4fc0'][i]); dr.position.set(-8.6 + i * 1.9, 1.85, 2.6); dr.rotation.y = i * 0.5; g.add(dr); }
      return g;
    }
    // 마르키즈 불춤 축제 광장 (상륙 섬) — 티키풍 무대 + 꽃 화환 가랜드 + 불춤 횃불 + 불춤사
    function shMarqFestival(def, SZ) {
      const gy = def.heightAt; const g = new T.Group(); g.position.set(0, gy(0, SZ) - 0.05, SZ); def.root.add(g);
      const wood = new T.MeshStandardMaterial({ color: '#8a6238', roughness: 0.85, emissive: new T.Color('#3a2810'), emissiveIntensity: 0.18 });
      const leaf = new T.MeshStandardMaterial({ color: '#2fa84f', roughness: 0.7, emissive: new T.Color('#124a22'), emissiveIntensity: 0.25, side: T.DoubleSide });
      const straw = new T.MeshStandardMaterial({ color: '#d9b46a', roughness: 0.95 });
      const deck = new T.Mesh(new T.BoxGeometry(22, 1.8, 9), wood); deck.position.set(0, 0.95, -2.6); g.add(deck);
      for (const sx of [-11.2, 11.2]) for (const sz of [1.8, -6.6]) { const post = new T.Mesh(new T.CylinderGeometry(0.32, 0.4, 9.0, 8), wood); post.position.set(sx, 4.5, sz); g.add(post); shAddCollider(def, sx, SZ + sz, 0.5, 'festpole'); }
      const roof = new T.Mesh(new T.ConeGeometry(15.6, 6.8, 8), straw); roof.position.set(0, 12.0, -2.6); g.add(roof);
      const roof2 = new T.Mesh(new T.ConeGeometry(4.8, 2.6, 8), new T.MeshStandardMaterial({ color: '#c29a55', roughness: 0.95 })); roof2.position.set(0, 16.2, -2.6); g.add(roof2);
      const back = new T.Mesh(new T.PlaneGeometry(17, 7.2), new T.MeshStandardMaterial({ map: marqStageBackdropTexture(), emissiveMap: marqStageBackdropTexture(), emissive: new T.Color(0xffffff), emissiveIntensity: 0.5, roughness: 0.9, side: T.DoubleSide })); back.position.set(0, 5.6, -6.8); g.add(back);
      const bframe = new T.Mesh(new T.BoxGeometry(17.7, 7.8, 0.36), wood); bframe.position.set(0, 5.6, -7.0); g.add(bframe);
      const leiCols = ['#ff5a8a', '#ffd23e', '#ff8a2e', '#ffffff', '#ff4f9a', '#c46ae0', '#3fd0a0'];
      const lei = (ax, ay, az, bx, by, bz, sag, n) => {
        for (let i = 0; i <= n; i++) { const t = i / n; const px = ax + (bx - ax) * t, pz = az + (bz - az) * t, py = ay + (by - ay) * t - Math.sin(Math.PI * t) * sag; const fl = new T.Mesh(new T.SphereGeometry(0.36, 8, 6), new T.MeshStandardMaterial({ color: leiCols[i % leiCols.length], roughness: 0.6, emissive: new T.Color(leiCols[i % leiCols.length]), emissiveIntensity: 0.3 })); fl.position.set(px, py, pz); g.add(fl); if (i % 2 === 0) { const lf = new T.Mesh(new T.SphereGeometry(0.26, 6, 5), leaf); lf.scale.set(1.4, 0.5, 0.7); lf.position.set(px + 0.3, py - 0.08, pz); g.add(lf); } }
      };
      lei(-11.2, 8.8, 1.8, 0, 8.1, 2.2, 1.2, 20);
      lei(0, 8.1, 2.2, 11.2, 8.8, 1.8, 1.2, 20);
      lei(-11.2, 7.4, -6.6, 11.2, 7.4, -6.6, 1.5, 22);
      shFestArch(def, [-10.2, 4.2], [10.2, 4.2], { text: 'FESTIVAL DES MARQUISES', sub: '🌺 꽃 화환 · 불춤 축제 · 누쿠히바', bg: '#0f6a5a', fg: '#fff4cc', border: '#ffd23e', h: 7.2, n: 18, cols: ['#ff5a8a', '#ffd23e', '#ffffff', '#ff8a2e', '#3fd0a0'], sag: 0.75, size: 0.42 });
      for (let i = 0; i < 4; i++) makeFireTorch(g, -9.6 + i * 6.4, 1.85, 1.9 + (i % 2) * 0.7, 2.2, i * 1.4);
      // 불춤사 2명 (양옆에서 불칼을 든 자세)
      for (const dx of [-4.6, 4.6]) {
        const dg = new T.Group(); dg.position.set(dx, 1.85, 0.4); g.add(dg);
        const skin = new T.MeshStandardMaterial({ color: '#a86a44', roughness: 0.7 });
        const skirt = new T.MeshStandardMaterial({ color: '#f2e2a8', roughness: 0.85, emissive: new T.Color('#5a4a20'), emissiveIntensity: 0.2 });
        const body = new T.Mesh(new T.CylinderGeometry(0.28, 0.34, 1.05, 10), skin); body.position.y = 1.8; dg.add(body);
        const sk = new T.Mesh(new T.CylinderGeometry(0.38, 0.66, 0.85, 12, 1, true), skirt); sk.position.y = 0.88; dg.add(sk);
        const hd = new T.Mesh(new T.SphereGeometry(0.22, 10, 8), skin); hd.position.y = 2.5; dg.add(hd);
        const cr = new T.Mesh(new T.ConeGeometry(0.22, 0.46, 8), new T.MeshStandardMaterial({ color: '#2a1c16', roughness: 0.8 })); cr.position.y = 2.78; dg.add(cr);
        for (const sx of [-0.5, 0.5]) { const arm = new T.Mesh(new T.CylinderGeometry(0.085, 0.075, 0.74, 7), skin); arm.position.set(sx, 2.12, 0.08); arm.rotation.z = sx > 0 ? -0.8 : 0.8; dg.add(arm); const tn = new T.Mesh(new T.ConeGeometry(0.18, 0.58, 6), new T.MeshBasicMaterial({ color: '#ff9a2e' })); tn.position.set(sx * 1.65, 2.64, 0.12); dg.add(tn); const gm = new T.SpriteMaterial({ map: glowTex, color: 0xff8a2e, transparent: true, opacity: 0.6, depthWrite: false, blending: T.AdditiveBlending, fog: false }); const gl = new T.Sprite(gm); gl.position.set(sx * 1.65, 2.68, 0.12); gl.scale.set(1.8, 1.8, 1); dg.add(gl); }
        shAddCollider(def, dx, SZ + 0.4, 0.6, 'dancer');
      }
      return g;
    }
    // 갈라파고스 검은 현무암 바위 무리 (해안 검은 용암 지대)
    function shBasaltRocks(def, list) {
      const mat = new T.MeshStandardMaterial({ color: '#2c2e30', roughness: 0.96, metalness: 0 });
      const mat2 = new T.MeshStandardMaterial({ color: '#3a3c3e', roughness: 0.95, metalness: 0 });
      list.forEach(([x, z, s, k], i) => {
        const geo = new T.DodecahedronGeometry(1, 0);
        const m = new T.Mesh(geo, i % 2 ? mat2 : mat); m.position.set(x, def.heightAt(x, z) + s * 0.28, z); m.scale.set(s, s * (0.55 + (i % 3) * 0.12), s * (0.8 + (i % 4) * 0.1)); m.rotation.set(i * 0.7, i * 1.3, i * 0.4); def.root.add(m);
        if (s >= 0.85) (def.rockCols || (def.rockCols = [])).push({ x, z, r: s * 0.7 });
      });
    }

    /* ---------- BALBOA (발보아 · 파나마 운하 태평양 출구) · 동태평양 1항구 (파나마 파인애플 주스 · 엠파나다 · 폴레라 축제 광장 · 발보아 갑문 전망대) ---------- */
    buildShoreIsland({
      id: 'balboa', origin: [28200, 0], seed: 35.2, oki: true, epac: true, epacTone: 'balboa',
      bumps: [[-10, -5, 0.28, 6], [10, -6, 0.30, 6], [9, 7, 0.20, 5]],
      paths: [[0, 23, 0, 9.5], [0, 9.5, -8.0, 6.4], [0, 9.5, 8.2, 6.2], [0, 9.5, -2.4, -2.0], [0, 9.5, 9.2, -7.2], [0, 9.5, 0, -9.8]],
      start: { x: 0, z: 10.5, yaw: 0 },
      spots: [
        shSpot('water', 'water', '\ud83c\udf4d', '파나마 파인애플 주스', '파나마 파인애플·망고 주스 식수 보급', -8.0, 6.4),
        shSpot('food', 'food', '\ud83e\udeb3', '파나마 엠파나다', '파나마 엠파나다·산코초 보급', 8.2, 6.2),
        shSpot('heal', 'heal', '\ud83d\udc83', '폴레라 축제 광장', 'FESTIVAL DE POLLERAS 광장 축제 속 힐링', -2.4, -2.0, { aimYaw: 0.0, aimPitch: 0.18 }),
        shSpot('photo', 'photo', '\ud83d\udea2', '발보아 갑문 전망대', '발보아 태평양 갑문·운하 타워 전망 포토 스팟', 9.2, -7.2, { aimYaw: -0.14, aimPitch: 0.22 }),
      ],
      props: [
        { t: 'pier' },
        { t: 'palm', x: -16.2, z: 6.4, h: 7.2, rot: 0.5 },
        { t: 'palm', x: -16.6, z: 11.0, h: 6.8, rot: 1.3 },
        { t: 'palm', x: 16.2, z: 6.6, h: 7.4, rot: 2.1 },
        { t: 'palm', x: 16.6, z: 10.8, h: 6.6, rot: 0.8 },
        { t: 'palm', x: -16.8, z: -9.2, h: 7.0, rot: 1.7 },
        { t: 'palm', x: 16.8, z: -11.8, h: 6.8, rot: 2.5 },
        { t: 'palm', x: 9.0, z: 15.6, h: 6.6, rot: 0.3 },
        { t: 'palm', x: -9.2, z: 15.4, h: 6.8, rot: 1.5 },
        { t: 'bench', x: -3.6, z: 3.8, face: [-3.6, -6.4], h: 1.02 },
        // 🦜 파나마 투칸 두 마리 (mint.gg Toucan CC0 GLB 재사용 — 원목 횃대 위)
        { t: 'toucan', x: 12.2, z: 3.2, h: 0.46, rot: -1.2, ph: 0.4, sp: 0.7, perchH: 1.55 },
        { t: 'toucan', x: 13.2, z: 4.2, h: 0.42, rot: -1.5, ph: 2.4, sp: 0.6, perchH: 1.2 },
        // 🦀 파나마 태평양 백사장 소라게 두 마리 (mint.gg Hermit Crab CC0 GLB 재사용)
        { t: 'crab', x: -11.6, z: 10.4, h: 0.30, rot: 0.3, ph: 0.5, sp: 1.2, bx: -9.4, bz: 11.2 },
        { t: 'crab', x: 10.6, z: 11.8, h: 0.28, rot: -0.4, ph: 2.1, sp: 1.35, bx: 12.4, bz: 10.8 },
      ],
      reserve(def) {
        shReserve(def, 0, -2.6, 12.2); shReserve(def, 0, -14.6, 8.8);
        shReserve(def, -14.2, 2.6, 3.4); shReserve(def, -15.0, -4.4, 3.4); shReserve(def, -12.6, -11.4, 3.4);
        shReserve(def, 14.2, 2.2, 3.4); shReserve(def, 15.0, -4.8, 3.4); shReserve(def, 12.8, -11.6, 3.4);
        shReserve(def, 9.6, -6.8, 2.3); shReserve(def, -9.7, 8.4, 2.6); shReserve(def, 9.8, 8.2, 2.6);
        for (const [px, pz] of [[-8.4, 6.7], [8.4, 6.5], [-8.7, 0.8], [8.7, 0.8], [-8.2, -5.6], [8.2, -5.6], [-8.6, 9.4], [8.6, 9.4]]) shReserve(def, px, pz, 1.1);
        for (const [sx, sz] of [[-7.6, -1.6], [7.6, -1.6], [-5.4, -9.4], [5.4, -9.6]]) shReserve(def, sx, sz, 3.0);
      },
      decorate(def) {
        const gy = def.heightAt; const SZ = -13.8;
        shGroundDisc(def, 0, -3.0, 11.8, 11.0, '#e8c98e', { edge: '#cfa96a', map: shSatCobbleTex(), yOff: 0.08 });
        shBalboaFestival(def, SZ);
        // 파나마 항구 마을 — 빨강·파랑·노랑·흰색 원색 주택 (발보아 구시가지)
        shOlindaHouse(def, { x: -14.2, z: 2.6, rot: 1.32, col: '#ff6a5a', roof: '#d9603c', door: '#ffd23e', shutter: '#ffffff' });
        shOlindaHouse(def, { x: -15.0, z: -4.4, rot: 1.20, col: '#3f7fe0', roof: '#c24a30', door: '#ffd23e', shutter: '#ffffff', h: 5.6 });
        shOlindaHouse(def, { x: -12.6, z: -11.4, rot: 0.92, col: '#ffe066', roof: '#e2724a', door: '#2f6fb0', shutter: '#2f7a5a', h: 6.2 });
        shOlindaHouse(def, { x: 14.2, z: 2.2, rot: -1.32, col: '#2fa8a0', roof: '#d9603c', door: '#1b3d8c', shutter: '#2f7a5a', h: 5.6 });
        shOlindaHouse(def, { x: 15.0, z: -4.8, rot: -1.22, col: '#f4f0e4', roof: '#b84a36', door: '#c0402c', shutter: '#2f6fb0' });
        shOlindaHouse(def, { x: 12.8, z: -11.6, rot: -0.9, col: '#ff9a3c', roof: '#d9603c', door: '#ffd23e', shutter: '#ffffff', h: 6.2 });
        // 열대 시장 노점 2동 (시장 아치 + 과일 노점)
        shFestStall(def, { x: -9.7, z: 8.4, rot: 1.96, cols: ['#ff7a2e', '#ffd23e', '#2f8a4a'], sign: 'MERCADO DEL PACÍFICO', sub: '🍍 발보아 열대 열매 시장', itemCols: ['#ffd23e', '#ff9226', '#6aa84a'], pot: '#c04a2a', pot2: '#ffe9c4' });
        shFestStall(def, { x: 9.8, z: 8.2, rot: -1.93, cols: ['#e23c3c', '#fff0c4', '#2f4fc0'], sign: 'EMPANADAS · CEVICHE', sub: '🥟 파나마 엠파나다 · 세비체', itemCols: ['#e8c070', '#ffe9c4', '#ffd23e'], pot: '#8a2a2a', pot2: '#ffe0a0' });
        // 폴레라 자수 햇빛 가림막 4동 (광장 좌우 — 파나마 전통 프린지 차양)
        const shCols = [['#e23c3c', '#fff4e0', '#2f4fc0'], ['#ffd23e', '#e23c3c', '#ffffff'], ['#2fa8a0', '#ffd23e', '#e23c3c'], ['#ff9a3c', '#2f4fc0', '#ffffff']];
        const shadePts = [[-7.6, -1.6], [7.6, -1.6], [-5.4, -9.4], [5.4, -9.6]];
        for (let i = 0; i < 4; i++) { const sx = shadePts[i][0], sz = shadePts[i][1]; makePolleraShade(def.root, sx, gy(sx, sz), sz, i < 2 ? 0 : 0.1 * (i === 2 ? 1 : -1), 4.6, shCols[i]); }
        // 파나마 국기 색 페넌트 가랜드 3줄 + 기둥 4개
        for (const [px, pz] of [[-8.4, 6.7], [8.4, 6.5], [-8.7, 0.8], [8.7, 0.8]]) {
          const pole = new T.Mesh(new T.CylinderGeometry(0.09, 0.13, 6.2, 8), new T.MeshStandardMaterial({ color: '#f4ead2', roughness: 0.6 })); pole.position.set(px, gy(px, pz) + 3.05, pz); def.root.add(pole);
          const knob = new T.Mesh(new T.SphereGeometry(0.22, 10, 8), new T.MeshStandardMaterial({ color: '#e23c3c', roughness: 0.35, metalness: 0.4 })); knob.position.set(px, gy(px, pz) + 6.28, pz); def.root.add(knob);
          shAddCollider(def, px, pz, 0.24, 'garlandpole');
        }
        const gT = (x, z) => gy(x, z) + 5.55;
        shPennantLine(def, [-8.4, gT(-8.4, 6.7), 6.7], [8.4, gT(8.4, 6.5), 6.5], 0.8, 26, 0.50, ['#e23c3c', '#2f4fc0', '#ffffff', '#ffd23e', '#ff9a3c', '#2fa8a0'], 0.22);
        shPennantLine(def, [-8.4, gT(-8.4, 6.7) + 1.0, 6.7], [-8.7, gT(-8.7, 0.8) + 1.0, 0.8], 0.7, 20, 0.46, ['#2f4fc0', '#ffffff', '#e23c3c', '#ffd23e'], 0.20);
        shPennantLine(def, [8.4, gT(8.4, 6.5) + 1.0, 6.5], [8.7, gT(8.7, 0.8) + 1.0, 0.8], 0.7, 20, 0.46, ['#e23c3c', '#ffd23e', '#2f4fc0', '#ffffff'], 0.20);
        // 발보아 갑문 전망 팻말 + 원경 태평양 갑문 (미터 게이트 · 관제 타워 · 화물선 · 아메리카 대교)
        shViewSign(def, 11.4, -8.8, -0.4, 'CANAL DE PANAMÁ · PACÍFICO', '🚢 발보아 태평양 갑문 전망대', '#0f3f6a');
        makeBalboaLockVista(def.root, 4, -150, 1.0);
        // 원경 계단식 언덕 초록 + 파도 + 바위
        const hillA = makeShield(56, 56, '#4f9a5c', '#357048', 2.6, 1); hillA.position.set(34, -1.8, -172); def.root.add(hillA);
        const hillB = makeIndianPeak(32, 44, '#4f9a5c', '#3f6f4c', 4.4, false); hillB.position.set(-48, -1.8, -152); def.root.add(hillB);
        def.root.add(makeSurfArc(0, 8, 46, 56 * DEG, 66 * DEG, 2.6, 0.42, 0.58));
        def.root.add(makeSurfArc(0, 8, 55, 62 * DEG, 52 * DEG, 2.0, 0.40, 0.40));
        const rocks = shRingRocks(def, 35.2, 36, [Math.atan2(-1, 0.3)]);
        [[16.4, -12.8, 1.2], [19.0, -9.2, 0.95], [-17.0, -13.8, 1.1], [17.6, -5.2, 0.9]].forEach(([x, z, s]) => rocks.push({ x, z, s }));
        shRocks(def, rocks);
        def.yacht = makeShoreYacht(-20, 29, -0.55); def.root.add(def.yacht.g);
        shAddGulls(def, 4, 0, -18, 26);
      },
    });

    /* ---------- GALÁPAGOS (갈라파고스 · 산타크루스) · 동태평양 2항구 (다윈 급수대 · 갈라파고스 세비체 · 적도 0° 광장 · 적도 기념비) ---------- */
    buildShoreIsland({
      id: 'galapagos', origin: [29200, 0], seed: 36.4, oki: false, epac: true, epacTone: 'galapagos',
      bumps: [[10, -7, 0.24, 6], [-10, -8, 0.26, 6], [-8, 7, 0.18, 5], [8, 8, 0.18, 5]],
      paths: [[0, 23, 0, 9.5], [0, 9.5, -8.0, 6.4], [0, 9.5, 8.2, 6.2], [0, 9.5, -2.2, -1.6], [0, 9.5, 9.2, -7.2], [0, 9.5, 0, -9.8], [0, 9.5, -8.6, -5.6]],
      start: { x: 0, z: 10.5, yaw: 0 },
      spots: [
        shSpot('water', 'water', '\ud83d\udca7', '다윈 급수대', '찰스 다윈 연구소 급수대 식수 보급', -8.0, 6.4),
        shSpot('food', 'food', '\ud83c\udf72', '갈라파고스 세비체', '갈라파고스 세비체 보급', 8.2, 6.2),
        shSpot('heal', 'heal', '\ud83c\udf0d', '적도 0° 광장', '적도 0°00′ 광장에서 힐링', -2.2, -1.6, { aimYaw: 0.0, aimPitch: 0.20 }),
        shSpot('photo', 'photo', '\ud83d\udcf8', '적도 기념비 포토', '적도 0° 기념비 포토 스팟', 9.2, -7.2, { aimYaw: -0.12, aimPitch: 0.30 }),
      ],
      props: [
        { t: 'pier' },
        { t: 'palm', x: -16.6, z: 6.8, h: 6.8, rot: 0.5 },
        { t: 'palm', x: 16.8, z: 7.0, h: 7.0, rot: 2.1 },
        { t: 'palm', x: -17.4, z: -11.4, h: 6.6, rot: 1.7 },
        { t: 'palm', x: 17.6, z: -12.4, h: 6.8, rot: 2.5 },
        { t: 'palm', x: -9.6, z: 15.8, h: 6.4, rot: 1.5 },
        { t: 'palm', x: 9.8, z: 15.6, h: 6.4, rot: 0.3 },
        { t: 'bench', x: 3.4, z: 4.0, face: [3.4, -6.4], h: 1.02 },
        // 🦭 갈라파고스 바다사자 세 마리 (mint.gg Sea Lion CC0 GLB · 고개를 크게 돌리고 포효)
        { t: 'sealion', x: -11.8, z: -7.4, h: 1.06, rot: 1.3, ph: 0.4, sp: 0.55 },
        { t: 'sealion', x: -13.0, z: -5.6, h: 0.82, rot: 1.7, ph: 2.3, sp: 0.5 },
        { t: 'sealion', x: 11.4, z: 10.6, h: 0.98, rot: -1.1, ph: 4.0, sp: 0.6 },
        // 🦎 갈라파고스 바다이구아나 네 마리 (mint.gg Marine Iguana CC0 GLB · 현무암 검정)
        { t: 'marineiguana', x: 6.6, z: 2.0, h: 0.62, rot: -1.4, ph: 0.7, sp: 0.48, range: 0.30 },
        { t: 'marineiguana', x: -6.4, z: 0.6, h: 0.56, rot: 1.9, ph: 2.5, sp: 0.42, range: 0.26 },
        { t: 'marineiguana', x: 2.2, z: -8.8, h: 0.66, rot: 2.6, ph: 4.2, sp: 0.46, range: 0.28 },
        { t: 'marineiguana', x: -12.6, z: 3.4, h: 0.60, rot: 0.8, ph: 5.6, sp: 0.5, range: 0.24 },
        // 🐢 갈라파고스 땅거북 두 마리 (mint.gg Giant Tortoise CC0 GLB 재사용 — 장수 거북)
        { t: 'tortoise', x: 8.0, z: -5.4, h: 0.72, rot: -1.9, ph: 0.8, sp: 0.30, range: 0.30 },
        { t: 'tortoise', x: -8.4, z: 9.4, h: 0.66, rot: 1.2, ph: 3.1, sp: 0.26, range: 0.25 },
      ],
      reserve(def) {
        shReserve(def, 0, -2.6, 12.2); shReserve(def, 0, -14.8, 7.6);
        shReserve(def, -14.4, 2.4, 3.4); shReserve(def, -14.8, -4.6, 3.4);
        shReserve(def, 14.4, 2.2, 3.4); shReserve(def, 14.6, -4.8, 3.4);
        shReserve(def, -9.0, -6.4, 6.6); shReserve(def, 9.6, -6.8, 2.3); shReserve(def, -9.7, 8.4, 2.6); shReserve(def, 9.8, 8.2, 2.6);
        for (const [px, pz] of [[-8.4, 6.7], [8.4, 6.5], [-8.7, 0.8], [8.7, 0.8], [-8.2, -5.6], [8.2, -5.6]]) shReserve(def, px, pz, 1.1);
        for (const [sx, sz] of [[-11.8, -7.4], [-13.0, -5.6], [11.4, 10.6], [6.6, 2.0], [-6.4, 0.6], [2.2, -8.8], [-12.6, 3.4], [8.0, -5.4], [-8.4, 9.4]]) shReserve(def, sx, sz, 1.5);
      },
      decorate(def) {
        const gy = def.heightAt; const SZ = -13.8;
        // 현무암 광장 (검은 용암 자갈 바닥)
        shGroundDisc(def, 0, -3.0, 11.6, 10.8, '#7a7a70', { edge: '#585850', map: shSatCobbleTex(), yOff: 0.08 });
        // 적도 0° 기념비 (섬 안 광장 뒤) + 0° 황금선
        makeEquatorMonument(def.root, 0, gy(0, -23.5) - 0.1, -23.5, 0.36);
        const eqLine = new T.Mesh(new T.BoxGeometry(19, 0.07, 0.55), new T.MeshStandardMaterial({ color: '#ffd23e', roughness: 0.4, metalness: 0.3, emissive: new T.Color('#c98a10'), emissiveIntensity: 0.5 }));
        eqLine.position.set(0, gy(0, -7.4) + 0.13, -7.4); def.root.add(eqLine);
        // 다윈 연구소 목조 데크 (왼쪽 — 망원경 + 생태 안내판 3개)
        makeDarwinDeck(def.root, -9.0, gy(-9.0, -6.4) + 0.06, -6.4, 0.22);
        // 찰스 다윈 연구소 — 흰 벽 + 바다 파란 지붕 (갈라파고스식 연구소 건물)
        shOlindaHouse(def, { x: -14.4, z: 2.4, rot: 1.32, col: '#f4f0e6', roof: '#2f6fa8', door: '#1f4f7a', shutter: '#2f6fa8', h: 5.4 });
        shOlindaHouse(def, { x: -14.8, z: -4.6, rot: 1.20, col: '#e8e2d2', roof: '#3f7fb8', door: '#2a5a8a', shutter: '#3f7fb8', h: 5.0 });
        shOlindaHouse(def, { x: 14.4, z: 2.2, rot: -1.32, col: '#f4f0e6', roof: '#2f6fa8', door: '#1f4f7a', shutter: '#2f6fa8', h: 5.4 });
        shOlindaHouse(def, { x: 14.6, z: -4.8, rot: -1.22, col: '#dbe4e4', roof: '#3f7fb8', door: '#2a5a8a', shutter: '#2f6fa8', h: 5.0 });
        // 급수대·세비체 노점 (간판)
        shFestStall(def, { x: -9.7, z: 8.4, rot: 1.96, cols: ['#1fa8a0', '#ffd23e', '#0f5f6a'], sign: 'AGUA · DARWIN', sub: '💧 다윈 연구소 급수대', itemCols: ['#bfe8f0', '#fff0c4', '#8ad8e0'], pot: '#1f7a8a', pot2: '#e6f6f4' });
        shFestStall(def, { x: 9.8, z: 8.2, rot: -1.93, cols: ['#2f6fa8', '#fff0c4', '#ffd23e'], sign: 'CEVICHE GALÁPAGOS', sub: '🐟 갈라파고스 세비체', itemCols: ['#f2c94c', '#ff8a5a', '#8ad868'], pot: '#2f5a8a', pot2: '#ffe9c4' });
        // 적도 0° 안내 표지 + 현무암 해안 바위 + 멀리 화산 실루엣
        shViewSign(def, 11.4, -8.8, -0.4, 'LATITUD 0°00′00″', '🌍 적도 위를 걷는 곳 — 갈라파고스', '#123c6a');
        shBasaltRocks(def, [[-14.8, -11.2, 1.5], [-17.6, -8.0, 1.05], [15.8, -11.6, 1.35], [18.2, -7.6, 1.0], [12.4, 12.4, 1.15], [-13.8, 11.2, 1.2], [3.0, -16.8, 1.05], [-5.0, -15.6, 0.9]]);
        const volcA = makeShield(62, 42, '#3f5a4c', '#2c3432', 2.2, 1); volcA.position.set(20, -1.8, -168); def.root.add(volcA);
        const volcB = makeShield(46, 32, '#456052', '#30393a', 4.6, 1); volcB.position.set(-44, -1.8, -150); def.root.add(volcB);
        def.root.add(makeSurfArc(0, 8, 47, 56 * DEG, 66 * DEG, 2.6, 0.42, 0.58));
        def.root.add(makeSurfArc(0, 8, 56, 62 * DEG, 52 * DEG, 2.0, 0.40, 0.40));
        const rocks = shRingRocks(def, 36.4, 32, [Math.atan2(-1, 0.25)]);
        [[17.0, -13.4, 1.1], [19.4, -9.8, 0.95], [-17.8, -13.8, 1.1]].forEach(([x, z, s]) => rocks.push({ x, z, s }));
        shRocks(def, rocks);
        def.yacht = makeShoreYacht(-20, 29, -0.55); def.root.add(def.yacht.g);
        shAddGulls(def, 4, 0, -18, 26);
      },
    });

    /* ---------- MARQUISAS (마르키즈 · 누쿠히바) · 동태평양 최종 항구 (코코넛 워터 · 구운 브레드프루트 · 불춤 축제 광장 · 티키 조각상) ---------- */
    buildShoreIsland({
      id: 'marquesas', origin: [30200, 0], seed: 37.8, oki: true, epac: true, epacTone: 'marquesas',
      bumps: [[10, -7, 0.30, 6], [-10, -8, 0.32, 6], [-9, 7, 0.20, 5], [9, 8, 0.20, 5]],
      paths: [[0, 23, 0, 9.5], [0, 9.5, -8.0, 6.4], [0, 9.5, 8.2, 6.2], [0, 9.5, -2.4, -2.0], [0, 9.5, 9.2, -7.2], [0, 9.5, 0, -9.8]],
      start: { x: 0, z: 10.5, yaw: 0 },
      spots: [
        shSpot('water', 'water', '\ud83e\udd65', '코코넛 워터', '마르키즈 코코넛 워터 식수 보급', -8.0, 6.4),
        shSpot('food', 'food', '\ud83c\udf5e', '구운 브레드프루트', '마르키즈 우무(구운 브레드프루트) 보급', 8.2, 6.2),
        shSpot('heal', 'heal', '\ud83d\udd25', '불춤 축제 광장', 'FESTIVAL DES MARQUISES 불춤 축제 속 힐링', -2.4, -2.0, { aimYaw: 0.0, aimPitch: 0.18 }),
        shSpot('photo', 'photo', '\ud83d\uddff', '티키 조각상', '누쿠히바 티키 조각상 포토 스팟', 9.2, -7.2, { aimYaw: -0.14, aimPitch: 0.22 }),
      ],
      props: [
        { t: 'pier' },
        { t: 'palm', x: -16.4, z: 6.6, h: 7.2, rot: 0.5 },
        { t: 'palm', x: -16.8, z: 11.2, h: 6.8, rot: 1.3 },
        { t: 'palm', x: 16.4, z: 6.8, h: 7.4, rot: 2.1 },
        { t: 'palm', x: 16.8, z: 11.0, h: 6.6, rot: 0.8 },
        { t: 'palm', x: -17.0, z: -11.0, h: 7.0, rot: 1.7 },
        { t: 'palm', x: 17.2, z: -12.2, h: 6.8, rot: 2.5 },
        { t: 'palm', x: 9.4, z: 15.8, h: 6.6, rot: 0.3 },
        { t: 'palm', x: -9.6, z: 15.6, h: 6.8, rot: 1.5 },
        { t: 'palm', x: -7.2, z: -15.4, h: 7.0, rot: 0.9 },
        { t: 'palm', x: 7.4, z: -15.8, h: 6.8, rot: 2.2 },
        { t: 'bench', x: -3.4, z: 3.6, face: [-3.4, -6.0], h: 1.02 },
        // 🦀 마르키즈 백사장 소라게 두 마리 (mint.gg Hermit Crab CC0 GLB 재사용)
        { t: 'crab', x: -11.4, z: 10.8, h: 0.30, rot: 0.3, ph: 0.4, sp: 1.2, bx: -9.2, bz: 11.6 },
        { t: 'crab', x: 10.4, z: 12.0, h: 0.28, rot: -0.4, ph: 2.0, sp: 1.3, bx: 12.2, bz: 11.0 },
      ],
      reserve(def) {
        shReserve(def, 0, -2.6, 12.0); shReserve(def, 0, -14.6, 8.6);
        shReserve(def, -14.4, 2.6, 3.4); shReserve(def, -15.0, -4.6, 3.4); shReserve(def, -12.8, -11.4, 3.4);
        shReserve(def, 14.4, 2.2, 3.4); shReserve(def, 15.0, -4.8, 3.4); shReserve(def, 13.0, -11.6, 3.4);
        shReserve(def, 9.6, -6.8, 2.3); shReserve(def, -9.7, 8.4, 2.6); shReserve(def, 9.8, 8.2, 2.6);
        for (const [px, pz] of [[-8.4, 6.7], [8.4, 6.5], [-8.7, 0.8], [8.7, 0.8], [-8.2, -5.6], [8.2, -5.6], [-8.6, 9.4], [8.6, 9.4]]) shReserve(def, px, pz, 1.1);
        for (const [tx, tz] of [[-10.6, -1.4], [10.4, -1.6], [-6.2, -9.0], [6.4, -9.2], [-11.6, 1.6], [11.4, 1.4]]) shReserve(def, tx, tz, 1.5);
      },
      decorate(def) {
        const gy = def.heightAt; const SZ = -13.8;
        shGroundDisc(def, 0, -3.0, 11.8, 11.0, '#e2c48a', { edge: '#c7a660', map: shSatCobbleTex(), yOff: 0.08 });
        shMarqFestival(def, SZ);
        // 폴리네시아 목조·코랄 돌집 5채 (따뜻한 나무·크림 + 초록 지붕)
        shOlindaHouse(def, { x: -14.4, z: 2.6, rot: 1.32, col: '#f6e6c8', roof: '#8a5a34', door: '#5a3a20', shutter: '#4f9a6a' });
        shOlindaHouse(def, { x: -15.0, z: -4.6, rot: 1.20, col: '#e8c78e', roof: '#a86a3a', door: '#5a3a20', shutter: '#5a8a5a', h: 5.6 });
        shOlindaHouse(def, { x: -12.8, z: -11.4, rot: 0.92, col: '#c98a4a', roof: '#b98a4a', door: '#f6e6c8', shutter: '#f2d9a8', h: 6.0 });
        shOlindaHouse(def, { x: 14.4, z: 2.2, rot: -1.32, col: '#f2d9a8', roof: '#a86a3a', door: '#5a3a20', shutter: '#5a8a5a', h: 5.6 });
        shOlindaHouse(def, { x: 15.0, z: -4.8, rot: -1.22, col: '#a86a3a', roof: '#8a5a34', door: '#f6e6c8', shutter: '#f2d9a8' });
        shOlindaHouse(def, { x: 13.0, z: -11.6, rot: -0.9, col: '#f6e6c8', roof: '#5a8a5a', door: '#5a3a20', shutter: '#4f9a6a', h: 6.0 });
        // 코코넛 워터·우무(빵나무) 노점
        shFestStall(def, { x: -9.7, z: 8.4, rot: 1.96, cols: ['#3fd0a0', '#ffd23e', '#0f7a6a'], sign: 'EAU DE COCO', sub: '🥥 마르키즈 코코넛 워터', itemCols: ['#8a5a2a', '#f6f0e0', '#6aa84a'], pot: '#0f7a6a', pot2: '#e6f6f0' });
        shFestStall(def, { x: 9.8, z: 8.2, rot: -1.93, cols: ['#ff8a2e', '#ffd23e', '#8a5a2a'], sign: 'URU · BROCHETTES', sub: '🍞 구운 브레드프루트(우무)', itemCols: ['#8a6a3a', '#ffd23e', '#6aa84a'], pot: '#a86a3a', pot2: '#ffe9c4' });
        // 티키 조각상 6기 (광장 좌우·입구) — makeTiki
        const tikis = [[-10.6, -1.4, 0.25, 1.0, '#7a5a3a'], [10.4, -1.6, -0.25, 1.0, '#8a5a34'], [-6.2, -9.0, 0.5, 0.85, '#6a4a30'], [6.4, -9.2, -0.5, 0.85, '#7a5a3a'], [-11.6, 1.6, 1.0, 0.8, '#8a5a34'], [11.4, 1.4, -1.0, 0.8, '#6a4a30']];
        for (const [tx, tz, tr, ts, tc] of tikis) { makeTiki(def.root, tx, gy(tx, tz) - 0.04, tz, tr, ts, tc); shAddCollider(def, tx, tz, 1.0 * ts, 'tiki'); }
        // 코코넛·빵나무 쉼터 2동
        makeBreadfruitShelter(def.root, -12.2, gy(-12.2, 11.0), 11.0, 0.5, 0.72);
        makeBreadfruitShelter(def.root, 12.6, gy(12.6, 11.2), 11.2, -0.5, 0.72);
        // 꽃 화환·페넌트 가랜드 기둥 4개 + 페넌트
        const colsA = ['#ff5a8a', '#ffd23e', '#3fd0a0', '#ff8a2e', '#ffffff', '#c46ae0'];
        const gTop = (x, z) => gy(x, z) + 5.45;
        for (const [px, pz] of [[-8.4, 6.7], [8.4, 6.5], [-8.7, 0.8], [8.7, 0.8], [-8.6, 9.4], [8.6, 9.4]]) {
          const pole = new T.Mesh(new T.CylinderGeometry(0.09, 0.13, 6.4, 8), new T.MeshStandardMaterial({ color: '#f4ead2', roughness: 0.6 })); pole.position.set(px, gy(px, pz) + 3.15, pz); def.root.add(pole);
          const knob = new T.Mesh(new T.SphereGeometry(0.22, 10, 8), new T.MeshStandardMaterial({ color: '#ff5a8a', roughness: 0.35, metalness: 0.4 })); knob.position.set(px, gy(px, pz) + 6.45, pz); def.root.add(knob);
          shAddCollider(def, px, pz, 0.24, 'garlandpole');
        }
        shPennantLine(def, [-8.7, gTop(-8.7, 0.8), 0.8], [8.7, gTop(8.7, 0.8), 0.8], 0.85, 26, 0.50, colsA, 0.22);
        shPennantLine(def, [-8.6, gTop(-8.6, 9.4) - 0.5, 9.4], [8.6, gTop(8.6, 9.4) - 0.5, 9.4], 0.75, 26, 0.50, ['#3fd0a0', '#ffd23e', '#ff5a8a', '#ffffff', '#ff8a2e'], 0.22);
        // 티키 전망 팻말 + 원경 뾰족한 에메랄드 화산 봉우리 (우아포우 첨탑)
        shViewSign(def, 11.4, -8.8, -0.4, 'TIKI · NUKU HIVA', '🗿 마르키즈 티키 조각상 · 누쿠히바', '#5a3a20');
        const spA = makeMarqSpire(28, 94, 1.5, 0.06); spA.position.set(4, -1.8, -160); def.root.add(spA);
        const spB = makeMarqSpire(20, 78, 3.2, -0.06); spB.position.set(56, -1.8, -146); def.root.add(spB);
        const spC = makeMarqSpire(14, 58, 5.1, 0.04); spC.position.set(-42, -1.8, -138); def.root.add(spC);
        const ridgeM = makeShield(44, 28, '#4f9a5c', '#357048', 5.5, 1); ridgeM.position.set(18, -1.8, -184); def.root.add(ridgeM);
        // 비치 파라솔 (꽃 색)
        shBeachParasol(def, -12.6, 6.4, ['#3fd0a0', '#ffd23e'], 1.05, 0.09);
        shBeachParasol(def, 12.4, 9.6, ['#ff5a8a', '#ffd23e'], 1.0, -0.08);
        def.root.add(makeSurfArc(0, 8, 47, 56 * DEG, 66 * DEG, 2.6, 0.42, 0.58));
        def.root.add(makeSurfArc(0, 8, 56, 62 * DEG, 52 * DEG, 2.0, 0.40, 0.40));
        const rocks = shRingRocks(def, 37.8, 36, [Math.atan2(-1, 0.25)]);
        [[16.8, -13.2, 1.3], [19.2, -9.6, 1.0], [-17.2, -13.8, 1.2], [17.8, -5.4, 0.95]].forEach(([x, z, s]) => rocks.push({ x, z, s }));
        shRocks(def, rocks);
        def.yacht = makeShoreYacht(-20, 29, -0.55); def.root.add(def.yacht.g);
        shAddGulls(def, 4, 0, -18, 26);
      },
    });

    /* ================================================================ 10구간 · 남태평양 상륙 섬 특색 볼거리 helpers (v20270102-5)
       — 보라보라: 오테마누산 원경·수상 방갈로·라군 코코넛 쉼터·꽃 목걸이/우쿨렐레 시장 ·
         통가: 라칼라카 전통 춤·북 축제·석회암 해안 절벽·타파 천 아치·폴리네시아 목조 카누 ·
         피지: BULA! 환영 아치·카바 세리머니 오두막·히비스커스 꽃 장식·컬러풀 남태평양 비치 마켓 — */
    let _spacTongaBackTex = null;
    function tongaStageBackdropTexture() {
      if (_spacTongaBackTex) return _spacTongaBackTex;
      const W = 1024, H = 512; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0f4f9e'); gr.addColorStop(0.5, '#2fb8c8'); gr.addColorStop(1, '#0f8a7a'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.fillStyle = '#1f8a52'; for (const [bx, bh] of [[140, 330], [340, 420], [560, 290], [760, 390], [920, 310]]) { g.beginPath(); g.moveTo(bx - 170, H); g.quadraticCurveTo(bx - 30, H - bh, bx, H - bh - 40); g.quadraticCurveTo(bx + 44, H - bh, bx + 190, H); g.closePath(); g.fill(); }
      // 통가 국기 — 붉은 바탕 + 왼쪽 위 흰 사각형 안의 붉은 십자
      g.fillStyle = '#c8102e'; g.fillRect(W * 0.40, H * 0.10, 210, 132);
      g.fillStyle = '#ffffff'; g.fillRect(W * 0.40, H * 0.10, 92, 70);
      g.fillStyle = '#c8102e'; g.fillRect(W * 0.40 + 36, H * 0.10 + 10, 20, 50); g.fillRect(W * 0.40 + 18, H * 0.10 + 24, 56, 22);
      g.fillStyle = '#0c2a4a'; g.fillRect(0, H * 0.82, W, H * 0.18);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff6d8'; g.strokeStyle = '#0c2a4a'; g.lineWidth = 12;
      g.font = '900 ' + Math.round(H * 0.14) + 'px "Jua","Pretendard","Noto Sans KR",sans-serif';
      g.strokeText('LAKALAKA · TONGA', W / 2, H * 0.34, W * 0.92); g.fillText('LAKALAKA · TONGA', W / 2, H * 0.34, W * 0.92);
      g.fillStyle = '#ffd23e'; g.font = '800 ' + Math.round(H * 0.075) + 'px "Jua","Pretendard","Noto Sans KR",sans-serif';
      g.fillText('TAPA · LALI DRUMS · VAVAʻU 2027', W / 2, H * 0.91, W * 0.92);
      const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; t.needsUpdate = true; _spacTongaBackTex = t; return t;
    }
    // 통가 라칼라카 축제 무대 (상륙 섬 축소판) — 타파 천 차양·초가 지붕·랄리 북 3대·라칼라카 무용수 4명
    function shTongaFestival(def, SZ) {
      const gy = def.heightAt; const g = new T.Group(); g.position.set(0, gy(0, SZ) - 0.05, SZ); def.root.add(g);
      const wood = new T.MeshStandardMaterial({ color: '#8a5a34', roughness: 0.86, emissive: new T.Color('#3a2410'), emissiveIntensity: 0.16 });
      const woodD = new T.MeshStandardMaterial({ color: '#5f3d20', roughness: 0.88 });
      const thatch = new T.MeshStandardMaterial({ color: '#c9a25a', roughness: 0.96 });
      const thatchD = new T.MeshStandardMaterial({ color: '#a27c42', roughness: 0.96 });
      const deck = new T.Mesh(new T.BoxGeometry(22, 1.8, 9), wood); deck.position.set(0, 0.95, -2.6); g.add(deck);
      const trim = new T.Mesh(new T.BoxGeometry(22.4, 0.34, 0.34), thatchD); trim.position.set(0, 1.85, 1.9); g.add(trim);
      for (const sx of [-11.2, 11.2]) for (const sz of [1.8, -6.6]) { const post = new T.Mesh(new T.CylinderGeometry(0.32, 0.4, 9.0, 8), wood); post.position.set(sx, 4.5, sz); g.add(post); shAddCollider(def, sx, SZ + sz, 0.5, 'festpole'); }
      const roof = new T.Mesh(new T.ConeGeometry(15.6, 6.8, 8), thatch); roof.position.set(0, 12.0, -2.6); g.add(roof);
      const roof2 = new T.Mesh(new T.ConeGeometry(4.8, 2.6, 8), thatchD); roof2.position.set(0, 16.2, -2.6); g.add(roof2);
      const back = new T.Mesh(new T.PlaneGeometry(17, 7.2), new T.MeshStandardMaterial({ map: tongaStageBackdropTexture(), emissiveMap: tongaStageBackdropTexture(), emissive: new T.Color(0xffffff), emissiveIntensity: 0.5, roughness: 0.9, side: T.DoubleSide })); back.position.set(0, 5.6, -6.8); g.add(back);
      const bframe = new T.Mesh(new T.BoxGeometry(17.7, 7.8, 0.36), woodD); bframe.position.set(0, 5.6, -7.0); g.add(bframe);
      // 타파 천 차양 띠 (적토·베이지·짙은 갈색)
      const canT = ['#8e4a2a', '#e9d8b4', '#c0553a', '#5a3a24', '#e9d8b4', '#8e4a2a', '#c0553a', '#e9d8b4'];
      const cwT = 23.6 / canT.length;
      canT.forEach((c, i) => { const m = new T.MeshStandardMaterial({ color: c, roughness: 0.7, side: T.DoubleSide, emissive: new T.Color(c), emissiveIntensity: 0.14 }); const st = new T.Mesh(new T.BoxGeometry(cwT + 0.02, 0.30, 10.2), m); st.position.set(-11.8 + cwT * (i + 0.5), 10.6, -2.0); g.add(st); const sc = new T.Mesh(new T.ConeGeometry(cwT * 0.5, 1.1, 4, 1), m); sc.rotation.y = Math.PI / 4; sc.position.set(-11.8 + cwT * (i + 0.5), 9.9, 3.0); sc.scale.z = 0.25; g.add(sc); });
      // 타파 천 아치 (축제 광장 입구) — 통가 전통 문양 천 간판 + 감은 기둥
      shFestArch(def, [-10.2, 4.2], [10.2, 4.2], { text: 'TAPA · NGATU', sub: '🧵 통가 전통 문양 천 · 라칼라카 축제', bg: '#7a4226', fg: '#fff4dc', border: '#c0553a', h: 7.4, n: 18, cols: ['#8e4a2a', '#e9d8b4', '#c0553a', '#5a3a24', '#ffd23e'], sag: 0.75, size: 0.42 });
      for (const sx of [-10.2, 10.2]) { const wrap = new T.Mesh(new T.BoxGeometry(0.42, 3.6, 0.42), tapaMaterial(0.8, 2.2)); wrap.position.set(sx, gy(sx, 4.2) + 1.85, 4.2); def.root.add(wrap); }
      { const tp = new T.Mesh(new T.PlaneGeometry(6.2, 1.5), tapaMaterial(3, 1)); tp.position.set(0, gy(0, 4.2) + 7.44, 4.14); def.root.add(tp); }
      // 랄리 북 3대 + 라칼라카 무용수 4명
      for (let i = 0; i < 3; i++) makeLaliDrum(g, -6.8 + i * 2.8, 1.85, 1.8 + (i % 2) * 0.6, (i - 1) * 0.25, 1.0, 2.2);
      const dSk = ['#f2e2a8', '#e9d8b4', '#f6d8b0', '#f2e2a8'];
      for (let i = 0; i < 4; i++) { const d = makePolynesianDancer(1.32, dSk[i], '#e9d8b4'); d.position.set(-6.2 + i * 4.1, 1.85, 0.2 + (i % 2) * 1.2); d.rotation.y = 0.25 - i * 0.14; d.rotation.z = Math.sin(i * 1.9) * 0.10; g.add(d); shAddCollider(def, -6.2 + i * 4.1, SZ + 0.6, 0.65, 'dancer'); }
      return g;
    }
    // 피지 히비스커스 꽃 덤불 — 초록 잎 사이로 크게 핀 부용꽃 3송이
    function shHibiscusBush(def, x, z, sc, ci) {
      const gy = def.heightAt(x, z); const g = new T.Group(); g.position.set(x, gy - 0.04, z); g.scale.setScalar(sc || 1); def.root.add(g);
      const leafM = new T.MeshStandardMaterial({ color: '#2f8a4a', roughness: 0.85, emissive: new T.Color('#124a22'), emissiveIntensity: 0.2 });
      for (let k = 0; k < 5; k++) { const lf = new T.Mesh(new T.SphereGeometry(0.52, 8, 6), leafM); lf.scale.set(1.25, 0.62, 1.05); lf.position.set(Math.cos(k * 1.3) * 0.62, 0.42 + (k % 2) * 0.22, Math.sin(k * 1.3) * 0.62); g.add(lf); }
      const cols = ['#ff3f6a', '#ff5a8a', '#ff7a3c', '#e83a5a'];
      for (let k = 0; k < 3; k++) makeHibiscus(g, Math.cos(k * 2.1 + (ci || 0)) * 0.72, 0.86 + (k % 2) * 0.30, Math.sin(k * 2.1 + (ci || 0)) * 0.72, 0.78, cols[((ci || 0) + k) % cols.length], [0.18, k * 1.4, 0.08]);
      shAddCollider(def, x, z, 0.55 * (sc || 1), 'bush');
      return g;
    }
    // 피지 BULA! 환영 아치 (상륙 섬) — makeBulaArch 축소판 + 기둥 충돌체
    function shBulaWelcomeArch(def, SZ) {
      const gy = def.heightAt;
      const span = 8.4, H = 5.8, AZ = 4.2;   // 광장 입구(z=4.2) — 도착 길에서 정면으로 반기는 BULA! 아치
      makeBulaArch(def.root, 0, gy(0, AZ) - 0.05, AZ, span, H);
      for (const sx of [-span, span]) shAddCollider(def, sx, AZ, 0.95, 'archpost');
      return true;
    }
    // 피지 카바 세리머니 쉼터 — makeKavaHut 축소판 + 충돌체
    function shFijiKavaBure(def, SZ) {
      const gy = def.heightAt; const s = 0.66;
      makeKavaHut(def.root, 0, gy(0, SZ) - 0.05, SZ, 0, s);
      shAddCollider(def, 0, SZ, 2.7 * s + 0.35, 'kavabure');
      return true;
    }

    let _spacBoraBackTex = null;
    /* ---------- BORABORA (보라보라 · 프렌치 폴리네시아) · 10구간 1항구 (코코넛 워터 · 타히티 포아송 크뤼 · 라군 오버워터 빌라 · 오테마누산 전망) ---------- */
    buildShoreIsland({
      id: 'borabora', origin: [31200, 0], seed: 38.6, oki: true, spac: true, spacTone: 'borabora',
      bumps: [[10, -7, 0.26, 6], [-10, -8, 0.28, 6], [-9, 7, 0.20, 5], [9, 8, 0.20, 5]],
      paths: [[0, 23, 0, 9.5], [0, 9.5, -8.0, 6.4], [0, 9.5, 8.2, 6.2], [0, 9.5, -2.4, -2.0], [0, 9.5, 9.2, -7.2], [0, 9.5, 0, -9.8]],
      start: { x: 0, z: 10.5, yaw: 0 },
      spots: [
        shSpot('water', 'water', '🥥', '코코넛 워터', '보라보라 코코넛 워터 식수 보급', -8.0, 6.4),
        shSpot('food', 'food', '🐟', '타히티 포아송 크뤼', '타히티 포아송 크뤼(코코넛 라임 생선) 보급', 8.2, 6.2),
        shSpot('heal', 'heal', '🌺', '라군 오버워터 빌라', '터콰이즈 라군 위 수상 방갈로 데크에서 힐링', -2.4, -2.0, { aimYaw: 0.0, aimPitch: 0.18 }),
        shSpot('photo', 'photo', '🏔️', '오테마누산 전망', '뾰족한 현무암 봉우리 오테마누산 전망 포토 스팟', 9.2, -7.2, { aimYaw: -0.14, aimPitch: 0.24 }),
      ],
      props: [
        { t: 'pier' },
        { t: 'palm', x: -16.4, z: 6.6, h: 7.4, rot: 0.5 },
        { t: 'palm', x: -16.8, z: 11.2, h: 7.0, rot: 1.3 },
        { t: 'palm', x: 16.4, z: 6.8, h: 7.6, rot: 2.1 },
        { t: 'palm', x: 16.8, z: 11.0, h: 6.8, rot: 0.8 },
        { t: 'palm', x: -17.0, z: -9.4, h: 7.2, rot: 1.7 },
        { t: 'palm', x: 17.2, z: -12.2, h: 7.0, rot: 2.5 },
        { t: 'palm', x: 9.4, z: 15.8, h: 6.8, rot: 0.3 },
        { t: 'palm', x: -9.6, z: 15.6, h: 7.0, rot: 1.5 },
        { t: 'bench', x: -3.4, z: 3.6, face: [-3.4, -6.0], h: 1.02 },
        // 🦎 열대 도마뱀(아놀리) 네 마리 (mint.gg Anole Lizard CC0 GLB · 초록 몸·분홍 목주머니)
        { t: 'anole', x: 6.2, z: 1.4, h: 0.36, rot: -1.4, ph: 0.6, sp: 0.5, range: 0.32 },
        { t: 'anole', x: -6.0, z: 0.6, h: 0.32, rot: 1.8, ph: 2.4, sp: 0.44, range: 0.28 },
        { t: 'anole', x: 1.8, z: 4.4, h: 0.38, rot: 2.6, ph: 4.1, sp: 0.48, range: 0.30 },
        { t: 'anole', x: -12.4, z: 4.2, h: 0.34, rot: 0.8, ph: 5.5, sp: 0.5, range: 0.26 },
        // 🦀 코라게 두 마리 (mint.gg Hermit Crab CC0 GLB 재사용)
        { t: 'crab', x: -11.4, z: 10.8, h: 0.30, rot: 0.3, ph: 0.4, sp: 1.2, bx: -9.2, bz: 11.6 },
        { t: 'crab', x: 10.6, z: 12.0, h: 0.28, rot: -0.4, ph: 2.0, sp: 1.3, bx: 12.4, bz: 11.0 },
      ],
      reserve(def) {
        shReserve(def, 0, -2.8, 12.4); shReserve(def, 0, -14.4, 8.8);
        shReserve(def, -14.4, 2.6, 3.4); shReserve(def, -15.0, -4.6, 3.4); shReserve(def, -12.8, -11.4, 3.4);
        shReserve(def, 14.4, 2.2, 3.4); shReserve(def, 15.0, -4.8, 3.4); shReserve(def, 13.0, -11.6, 3.4);
        shReserve(def, 9.6, -6.8, 2.3); shReserve(def, -9.7, 8.4, 2.6); shReserve(def, 9.8, 8.2, 2.6);
        for (const [px, pz] of [[-8.4, 6.7], [8.4, 6.5], [-8.7, 0.8], [8.7, 0.8], [-8.2, -5.6], [8.2, -5.6], [-8.6, 9.4], [8.6, 9.4]]) shReserve(def, px, pz, 1.1);
        for (const [tx, tz] of [[6.2, 1.4], [-6.0, 0.6], [1.8, 4.4], [-12.4, 4.2], [-11.4, 10.8], [10.6, 12.0]]) shReserve(def, tx, tz, 1.2);
        shReserve(def, -18.8, -16.0, 4.0); shReserve(def, 18.8, -16.0, 4.0);
      },
      decorate(def) {
        const gy = def.heightAt; const SZ = -13.8;
        shGroundDisc(def, 0, -3.0, 11.8, 11.0, '#e8cf9c', { edge: '#cfae72', map: shSatCobbleTex(), yOff: 0.08 });
        shBoraboraPlaza(def, SZ);
        // 보라보라 폴리네시아 주택 6채 (흰·크림 벽 + 터콰이즈·코랄·파랑 지붕)
        shOlindaHouse(def, { x: -14.4, z: 2.6, rot: 1.32, col: '#fff8ec', roof: '#2f8a9a', door: '#2f6a8a', shutter: '#3fa0a8' });
        shOlindaHouse(def, { x: -15.0, z: -4.6, rot: 1.20, col: '#ffe9d2', roof: '#3fa0a8', door: '#8a4a2a', shutter: '#2f8a9a', h: 5.6 });
        shOlindaHouse(def, { x: -12.8, z: -11.4, rot: 0.92, col: '#d8f6f0', roof: '#2f8a9a', door: '#5a3a20', shutter: '#ffffff', h: 6.0 });
        shOlindaHouse(def, { x: 14.4, z: 2.2, rot: -1.32, col: '#fff4dc', roof: '#2f9a8a', door: '#2f6a8a', shutter: '#3fa0a8', h: 5.6 });
        shOlindaHouse(def, { x: 15.0, z: -4.8, rot: -1.22, col: '#fbe3c8', roof: '#4f7f9a', door: '#8a4a2a', shutter: '#2f8a9a' });
        shOlindaHouse(def, { x: 13.0, z: -11.6, rot: -0.9, col: '#fff8ec', roof: '#3a8fa0', door: '#2f6a8a', shutter: '#f2d9a8', h: 6.0 });
        // 코코넛·꽃 목걸이(레이)·우쿨렐레 노점 2동
        shFestStall(def, { x: -9.7, z: 8.4, rot: 1.96, cols: ['#ff5a8a', '#ffd23e', '#1fb8c8'], sign: 'LEI · FLEURS', sub: '🌺 보라보라 꽃 목걸이 · 코코넛 워터', itemCols: ['#ff5a8a', '#ffd23e', '#ffffff'], pot: '#0f7a8a', pot2: '#e6f6f0' });
        shFestStall(def, { x: 9.8, z: 8.2, rot: -1.93, cols: ['#1fb8c8', '#fff0c4', '#2f8a6a'], sign: 'UKULÉLÉ · PERLES', sub: '🎵 우쿨렐레 · 타히티 진주', itemCols: ['#b5763e', '#f6f0e0', '#3fd0a0'], pot: '#8a5a2a', pot2: '#ffe9c4' });
        for (const [ux, uz, ur] of [[-10.6, 8.0, 0.4], [10.2, 8.0, -0.4]]) makeUkulele(def.root, ux, gy(ux, uz) + 1.32, uz, ur, 0.84);
        // 라군 코코넛 쉼터 2동 + 코코넛 더미
        makeBreadfruitShelter(def.root, -12.2, gy(-12.2, 11.0), 11.0, 0.5, 0.72);
        makeBreadfruitShelter(def.root, 12.6, gy(12.6, 11.2), 11.2, -0.5, 0.72);
        // 수상 방갈로 (라군 위 — 좌우 옆쪽 물 위로 3채) + 연결 데크
        makeOverwaterBungalow(def.root, -18.8, 0.55, -16.0, 0.95, 0.78);
        makeOverwaterBungalow(def.root, 18.8, 0.55, -16.0, -0.95, 0.78);
        makeOverwaterBungalow(def.root, -17.6, 0.55, -23.4, 0.4, 0.62);
        // 꽃 목걸이·페넌트 가랜드 기둥 6개 + 레이 가랜드
        const leiCols = ['#ff5a8a', '#ffd23e', '#ff8a2e', '#ffffff', '#ff4f9a', '#3fd0a0'];
        for (const [px, pz] of [[-8.4, 6.7], [8.4, 6.5], [-8.7, 0.8], [8.7, 0.8], [-8.6, 9.4], [8.6, 9.4]]) {
          const pole = new T.Mesh(new T.CylinderGeometry(0.09, 0.13, 6.4, 8), new T.MeshStandardMaterial({ color: '#f4ead2', roughness: 0.6 })); pole.position.set(px, gy(px, pz) + 3.15, pz); def.root.add(pole);
          const knob = new T.Mesh(new T.SphereGeometry(0.22, 10, 8), new T.MeshStandardMaterial({ color: '#ff5a8a', roughness: 0.35, metalness: 0.4 })); knob.position.set(px, gy(px, pz) + 6.45, pz); def.root.add(knob);
          shAddCollider(def, px, pz, 0.24, 'garlandpole');
        }
        const gTop = (x, z) => gy(x, z) + 5.45;
        const addLei = (a, b, sag, n) => {
          for (let i = 0; i <= n; i++) { const t = i / n; const px = a[0] + (b[0] - a[0]) * t, pz = a[2] + (b[2] - a[2]) * t, py = a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * sag; const fl = new T.Mesh(new T.SphereGeometry(0.17, 7, 5), new T.MeshStandardMaterial({ color: leiCols[i % leiCols.length], roughness: 0.6, emissive: new T.Color(leiCols[i % leiCols.length]), emissiveIntensity: 0.3 })); fl.position.set(px, py, pz); def.root.add(fl); }
        };
        addLei([-8.4, gTop(-8.4, 6.7), 6.7], [8.4, gTop(8.4, 6.5), 6.5], 0.8, 20);
        addLei([-8.7, gTop(-8.7, 0.8), 0.8], [8.7, gTop(8.7, 0.8), 0.8], 0.85, 20);
        shPennantLine(def, [-8.6, gTop(-8.6, 9.4) - 0.4, 9.4], [8.6, gTop(8.6, 9.4) - 0.4, 9.4], 0.75, 24, 0.50, ['#ff5a8a', '#ffd23e', '#3fd0a0', '#ffffff', '#ff8a2e'], 0.22);
        // 오테마누산 전망 팻말 + 원경 뾰족한 오테마누산(현무암 봉우리) + 에메랄드 능선
        shViewSign(def, 11.4, -8.8, -0.4, 'MT. OTEMANU · BORA BORA', '🏔️ 오테마누산 전망 · 보라보라', '#1f5a7a');
        const otA = makeOtemanuPeak(28, 104, 2.2, 0.05); otA.position.set(2, -1.8, -164); def.root.add(otA);
        const otB = makeOtemanuPeak(18, 72, 4.1, -0.06); otB.position.set(50, -1.8, -148); def.root.add(otB);
        const otC = makeOtemanuPeak(13, 54, 5.6, 0.04); otC.position.set(-40, -1.8, -140); def.root.add(otC);
        const ridgeB = makeShield(46, 28, '#4f9a5c', '#357048', 5.8, 1); ridgeB.position.set(16, -1.8, -186); def.root.add(ridgeB);
        shBeachParasol(def, -12.6, 6.6, ['#2ee8d6', '#ffd23e'], 1.05, 0.09);
        shBeachParasol(def, 12.4, 9.8, ['#ff5a8a', '#ffffff'], 1.0, -0.08);
        def.root.add(makeSurfArc(0, 8, 47, 56 * DEG, 66 * DEG, 2.6, 0.42, 0.58));
        def.root.add(makeSurfArc(0, 8, 56, 62 * DEG, 52 * DEG, 2.0, 0.40, 0.40));
        const rocks = shRingRocks(def, 38.6, 36, [Math.atan2(-1, 0.25)]);
        [[16.8, -13.2, 1.3], [19.2, -9.6, 1.0], [-17.2, -13.8, 1.2], [17.8, -5.4, 0.95]].forEach(([x, z, s]) => rocks.push({ x, z, s }));
        shRocks(def, rocks);
        def.yacht = makeShoreYacht(-20, 29, -0.55); def.root.add(def.yacht.g);
        shAddGulls(def, 4, 0, -18, 26);
      },
    });

    function boraboraBackdropTexture() {
      if (_spacBoraBackTex) return _spacBoraBackTex;
      const W = 1024, H = 512; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0a52d2'); gr.addColorStop(0.45, '#2e9cf0'); gr.addColorStop(0.72, '#3af0d2'); gr.addColorStop(1, '#0f9fb0'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      // 오테마누산 실루엣
      g.fillStyle = '#2f6a4c'; g.beginPath(); g.moveTo(40, H); g.lineTo(270, H * 0.28); g.lineTo(340, H * 0.42); g.lineTo(430, H * 0.16); g.lineTo(560, H * 0.62); g.lineTo(650, H); g.closePath(); g.fill();
      g.fillStyle = '#3f4a52'; g.beginPath(); g.moveTo(392, H * 0.30); g.lineTo(430, H * 0.16); g.lineTo(470, H * 0.32); g.lineTo(452, H * 0.55); g.lineTo(420, H * 0.40); g.closePath(); g.fill();
      // 수상 방갈로 실루엣 (초가 지붕 + 데크)
      for (let i = 0; i < 5; i++) { const bx = 560 + i * 88, by = H * 0.74 - (i % 2) * 16; g.fillStyle = '#c9a25a'; g.beginPath(); g.moveTo(bx - 50, by); g.lineTo(bx, by - 56); g.lineTo(bx + 50, by); g.closePath(); g.fill(); g.fillStyle = '#f4e6cc'; g.fillRect(bx - 28, by, 56, 30); g.fillStyle = '#87613c'; g.fillRect(bx - 44, by + 30, 88, 8); }
      g.fillStyle = 'rgba(255,255,255,0.22)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(600 + i * 88, H * 0.86, 54, 8, 0, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#0f5a8a'; g.fillRect(0, H * 0.82, W, H * 0.18);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff6d8'; g.strokeStyle = '#0f3a6a'; g.lineWidth = 12;
      g.font = '900 ' + Math.round(H * 0.13) + 'px "Jua","Pretendard","Noto Sans KR",sans-serif';
      g.strokeText('BORA BORA · LEI & UKULÉLÉ', W / 2, H * 0.22, W * 0.92); g.fillText('BORA BORA · LEI & UKULÉLÉ', W / 2, H * 0.22, W * 0.92);
      g.fillStyle = '#ffd23e'; g.font = '800 ' + Math.round(H * 0.07) + 'px "Jua","Pretendard","Noto Sans KR",sans-serif';
      g.fillText('MT. OTEMANU · OVERWATER VILLAS · MARCHÉ DU LAGON', W / 2, H * 0.91, W * 0.94);
      const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; t.needsUpdate = true; _spacBoraBackTex = t; return t;
    }
    // 보라보라 라군 시장 광장 — 초가 지붕 파레(개방 파빌리온) + 라군·오테마누산·수상 방갈로 배경막 + 미니 수상 방갈로 + 꽃 목걸이·우쿨렐레
    function shBoraboraPlaza(def, SZ) {
      const gy = def.heightAt; const g = new T.Group(); g.position.set(0, gy(0, SZ) - 0.05, SZ); def.root.add(g);
      const wood = new T.MeshStandardMaterial({ color: '#8a5a34', roughness: 0.88, emissive: new T.Color('#3a2410'), emissiveIntensity: 0.14 });
      const woodD = new T.MeshStandardMaterial({ color: '#5f3d20', roughness: 0.9 });
      const thatch = new T.MeshStandardMaterial({ color: '#c9a25a', roughness: 0.96 });
      const thatchD = new T.MeshStandardMaterial({ color: '#a27c42', roughness: 0.96 });
      const deck = new T.Mesh(new T.BoxGeometry(22, 1.8, 9), wood); deck.position.set(0, 0.95, -2.6); g.add(deck);
      const trim = new T.Mesh(new T.BoxGeometry(22.4, 0.34, 0.34), thatchD); trim.position.set(0, 1.85, 1.9); g.add(trim);
      for (const sx of [-11.2, 11.2]) for (const sz of [1.8, -6.6]) { const post = new T.Mesh(new T.CylinderGeometry(0.32, 0.40, 8.8, 8), wood); post.position.set(sx, 4.4, sz); g.add(post); shAddCollider(def, sx, SZ + sz, 0.5, 'festpole'); }
      const roof = new T.Mesh(new T.ConeGeometry(15.6, 6.6, 8), thatch); roof.position.set(0, 11.6, -2.6); g.add(roof);
      const roof2 = new T.Mesh(new T.ConeGeometry(4.8, 2.6, 8), thatchD); roof2.position.set(0, 15.6, -2.6); g.add(roof2);
      const back = new T.Mesh(new T.PlaneGeometry(17, 7.2), new T.MeshStandardMaterial({ map: boraboraBackdropTexture(), emissiveMap: boraboraBackdropTexture(), emissive: new T.Color(0xffffff), emissiveIntensity: 0.5, roughness: 0.9, side: T.DoubleSide })); back.position.set(0, 5.6, -6.8); g.add(back);
      const bframe = new T.Mesh(new T.BoxGeometry(17.7, 7.8, 0.36), woodD); bframe.position.set(0, 5.6, -7.0); g.add(bframe);
      // 무대 위 미니 수상 방갈로(초가 지붕 + 데크) — 포토 스팟의 주인공
      makeOverwaterBungalow(g, 3.8, 1.85, -2.2, 0.28, 0.80);
      shAddCollider(def, 3.8, SZ - 2.2, 2.2, 'bungalow');
      // 우쿨렐레 3개 + 꽃 목걸이 가랜드 2줄 + 꽃 화환
      makeUkulele(g, -5.6, 3.05, -0.6, 0.5, 1.05);
      makeUkulele(g, -3.9, 3.05, -1.4, -0.3, 0.9);
      makeUkulele(g, -7.0, 3.05, -2.0, 0.9, 0.8);
      const leiCols = ['#ff5a8a', '#ffd23e', '#ff8a2e', '#ffffff', '#ff4f9a', '#3fd0a0'];
      const lei = (ax, ay, az, bx, by, bz, sag, n) => { for (let i = 0; i <= n; i++) { const t = i / n; const px = ax + (bx - ax) * t, pz = az + (bz - az) * t, py = ay + (by - ay) * t - Math.sin(Math.PI * t) * sag; const fl = new T.Mesh(new T.SphereGeometry(0.34, 8, 6), new T.MeshStandardMaterial({ color: leiCols[i % leiCols.length], roughness: 0.6, emissive: new T.Color(leiCols[i % leiCols.length]), emissiveIntensity: 0.3 })); fl.position.set(px, py, pz); g.add(fl); } };
      lei(-11.2, 8.7, 1.8, 0, 8.0, 2.2, 1.2, 20);
      lei(0, 8.0, 2.2, 11.2, 8.7, 1.8, 1.2, 20);
      lei(-11.2, 7.3, -6.6, 11.2, 7.3, -6.6, 1.5, 22);
      return g;
    }

    /* ---------- TONGA (통가 · 바바우) · 10구간 2항구 (바바우 샘물 · 통가 오타 이카 · 라칼라카 축제 광장 · 폴리네시아 카누) ---------- */
    buildShoreIsland({
      id: 'tonga', origin: [32200, 0], seed: 39.9, oki: true, spac: true, spacTone: 'tonga',
      bumps: [[10, -7, 0.26, 6], [-10, -8, 0.28, 6], [-9, 7, 0.20, 5], [9, 8, 0.20, 5]],
      paths: [[0, 23, 0, 9.5], [0, 9.5, -8.0, 6.4], [0, 9.5, 8.2, 6.2], [0, 9.5, -2.4, -2.0], [0, 9.5, 9.2, -7.2], [0, 9.5, 0, -9.8]],
      start: { x: 0, z: 10.5, yaw: 0 },
      spots: [
        shSpot('water', 'water', '💧', '바바우 샘물', '통가 바바우 석회암 샘물 식수 보급', -8.0, 6.4),
        shSpot('food', 'food', '🐟', '통가 오타 이카', '통가 오타 이카(코코넛 라임 생선) 보급', 8.2, 6.2),
        shSpot('heal', 'heal', '🥁', '라칼라카 축제 광장', 'LAKALAKA 전통 북·춤 축제 속에서 힐링', -2.4, -2.0, { aimYaw: 0.0, aimPitch: 0.18 }),
        shSpot('photo', 'photo', '🛶', '폴리네시아 카누', '통가 폴리네시아 목조 카누 포토 스팟', 9.2, -7.2, { aimYaw: -0.14, aimPitch: 0.22 }),
      ],
      props: [
        { t: 'pier' },
        { t: 'palm', x: -16.4, z: 6.6, h: 7.2, rot: 0.5 },
        { t: 'palm', x: -16.8, z: 11.2, h: 6.8, rot: 1.3 },
        { t: 'palm', x: 16.4, z: 6.8, h: 7.4, rot: 2.1 },
        { t: 'palm', x: 16.8, z: 11.0, h: 6.6, rot: 0.8 },
        { t: 'palm', x: -17.0, z: -11.0, h: 7.0, rot: 1.7 },
        { t: 'palm', x: 17.2, z: -12.2, h: 6.8, rot: 2.5 },
        { t: 'palm', x: 9.4, z: 15.8, h: 6.6, rot: 0.3 },
        { t: 'palm', x: -9.6, z: 15.6, h: 6.8, rot: 1.5 },
        { t: 'palm', x: -7.2, z: -15.4, h: 7.0, rot: 0.9 },
        { t: 'palm', x: 7.4, z: -15.8, h: 6.8, rot: 2.2 },
        { t: 'bench', x: -3.4, z: 3.6, face: [-3.4, -6.0], h: 1.02 },
        // 🐦 남태평양 바다새(갈매기) 네 마리 (mint.gg Seagull CC0 GLB · 백사장에 서서 두리번)
        { t: 'seagull', x: -11.6, z: 10.4, h: 0.52, rot: 0.8, ph: 0.5, sp: 0.7 },
        { t: 'seagull', x: 11.0, z: 10.8, h: 0.50, rot: -0.5, ph: 2.0, sp: 0.65 },
        { t: 'seagull', x: -13.6, z: 6.6, h: 0.48, rot: 1.6, ph: 3.4, sp: 0.72 },
        { t: 'seagull', x: 13.4, z: 6.9, h: 0.50, rot: -1.7, ph: 4.9, sp: 0.68 },
        // 🦀 코라게 두 마리 (mint.gg Hermit Crab CC0 GLB 재사용)
        { t: 'crab', x: -10.6, z: 12.2, h: 0.30, rot: 0.3, ph: 0.4, sp: 1.2, bx: -8.6, bz: 12.8 },
        { t: 'crab', x: 10.2, z: 12.8, h: 0.28, rot: -0.4, ph: 2.1, sp: 1.3, bx: 12.0, bz: 12.0 },
      ],
      reserve(def) {
        shReserve(def, 0, -2.8, 12.4); shReserve(def, 0, -14.4, 8.8);
        shReserve(def, -14.4, 2.6, 3.4); shReserve(def, -15.0, -4.6, 3.4); shReserve(def, -12.8, -11.4, 3.4);
        shReserve(def, 14.4, 2.2, 3.4); shReserve(def, 15.0, -4.8, 3.4); shReserve(def, 13.0, -11.6, 3.4);
        shReserve(def, 9.6, -6.8, 2.3); shReserve(def, -9.7, 8.4, 2.6); shReserve(def, 9.8, 8.2, 2.6);
        for (const [px, pz] of [[-8.4, 6.7], [8.4, 6.5], [-8.7, 0.8], [8.7, 0.8], [-8.2, -5.6], [8.2, -5.6], [-8.6, 9.4], [8.6, 9.4]]) shReserve(def, px, pz, 1.1);
        for (const [tx, tz] of [[-11.6, 10.4], [11.0, 10.8], [-13.6, 6.6], [13.4, 6.9], [-10.6, 12.2], [10.2, 12.8]]) shReserve(def, tx, tz, 1.2);
        shReserve(def, -19.4, -13.6, 4.2); shReserve(def, 19.4, -13.6, 4.2);
        shReserve(def, -10.2, 4.2, 1.2); shReserve(def, 10.2, 4.2, 1.2); shReserve(def, 15.6, -13.0, 2.0);
      },
      decorate(def) {
        const gy = def.heightAt; const SZ = -13.8;
        // 흰 산호 석회암 자갈 광장
        shGroundDisc(def, 0, -3.0, 11.8, 11.0, '#efe6cc', { edge: '#cfc4a4', map: shSatCobbleTex(), yOff: 0.08 });
        shTongaFestival(def, SZ);
        // 통가 주택 6채 (크림·흰 회벽 + 적갈색·주황 지붕)
        shOlindaHouse(def, { x: -14.4, z: 2.6, rot: 1.32, col: '#fbf4e2', roof: '#c0553a', door: '#7a4226', shutter: '#b84a32' });
        shOlindaHouse(def, { x: -15.0, z: -4.6, rot: 1.20, col: '#f6ead0', roof: '#b84a32', door: '#5a3a20', shutter: '#c0553a', h: 5.6 });
        shOlindaHouse(def, { x: -12.8, z: -11.4, rot: 0.92, col: '#fff8ea', roof: '#d2694a', door: '#5a3a20', shutter: '#8e4a2a', h: 6.0 });
        shOlindaHouse(def, { x: 14.4, z: 2.2, rot: -1.32, col: '#f9ecd8', roof: '#c0553a', door: '#7a4226', shutter: '#b84a32', h: 5.6 });
        shOlindaHouse(def, { x: 15.0, z: -4.8, rot: -1.22, col: '#efe3c8', roof: '#a8483a', door: '#5a3a20', shutter: '#c0553a' });
        shOlindaHouse(def, { x: 13.0, z: -11.6, rot: -0.9, col: '#fbf4e2', roof: '#c96a4a', door: '#5a3a20', shutter: '#8e4a2a', h: 6.0 });
        // 오타 이카·타파 천 노점 2동
        shFestStall(def, { x: -9.7, z: 8.4, rot: 1.96, cols: ['#c0553a', '#e9d8b4', '#5a3a24'], sign: 'OTA IKA · TONGA', sub: '🐟 통가 오타 이카 · 코코넛 라임', itemCols: ['#e9d8b4', '#c0553a', '#6aa84a'], pot: '#7a4226', pot2: '#e6f6f0' });
        shFestStall(def, { x: 9.8, z: 8.2, rot: -1.93, cols: ['#8e4a2a', '#e9d8b4', '#ffd23e'], sign: 'TAPA · NGATU', sub: '🧵 통가 전통 문양 천 · 조각', itemCols: ['#8e4a2a', '#e9d8b4', '#ffd23e'], pot: '#5a3a1c', pot2: '#ffe9c4' });
        // 석회암 해안 절벽 — 섬 좌우 가장자리 + 원경 병풍 절벽
        makeLimestoneCliff(def.root, -19.6, gy(-19.6, -13.6) - 0.6, -13.6, 12, 7.6, 0.9); shAddCollider(def, -19.6, -13.6, 3.6, 'cliff');
        makeLimestoneCliff(def.root, 19.6, gy(19.6, -13.6) - 0.6, -13.6, 12, 7.0, -0.9); shAddCollider(def, 19.6, -13.6, 3.6, 'cliff');
        makeLimestoneCliff(def.root, -6, -1.8, -166, 58, 34, 0.05);
        makeLimestoneCliff(def.root, 46, -1.8, -150, 34, 24, -0.2);
        const ridgeT = makeShield(46, 28, '#5f9a6c', '#3f7456', 3.7, 1); ridgeT.position.set(-36, -1.8, -150); def.root.add(ridgeT);
        // 폴리네시아 목조 카누 — 라군에 떠 있는 두 척 + 무대 옆 백사장에 올려둔 한 척
        makeTonganCanoe(def.root, -15.4, 0.45, -22.2, 0.55, 0.82);
        makeTonganCanoe(def.root, 15.2, 0.45, -22.6, -0.62, 0.78);
        makeTonganCanoe(def.root, 15.6, gy(15.6, -13.0) + 0.32, -13.0, -1.05, 0.74); shAddCollider(def, 15.6, -13.0, 1.7, 'canoe');
        // 타파 천·페넌트 가랜드 기둥 + 가랜드
        for (const [px, pz] of [[-8.4, 6.7], [8.4, 6.5], [-8.7, 0.8], [8.7, 0.8], [-8.6, 9.4], [8.6, 9.4]]) {
          const pole = new T.Mesh(new T.CylinderGeometry(0.09, 0.13, 6.4, 8), new T.MeshStandardMaterial({ color: '#c0553a', roughness: 0.65 })); pole.position.set(px, gy(px, pz) + 3.15, pz); def.root.add(pole);
          const knob = new T.Mesh(new T.SphereGeometry(0.22, 10, 8), new T.MeshStandardMaterial({ color: '#ffd23e', roughness: 0.35, metalness: 0.4 })); knob.position.set(px, gy(px, pz) + 6.45, pz); def.root.add(knob);
          shAddCollider(def, px, pz, 0.24, 'garlandpole');
        }
        const gTop = (x, z) => gy(x, z) + 5.45;
        const tapaCols = ['#8e4a2a', '#e9d8b4', '#c0553a', '#5a3a24', '#ffd23e'];
        shPennantLine(def, [-8.4, gTop(-8.4, 6.7), 6.7], [8.4, gTop(8.4, 6.5), 6.5], 0.8, 26, 0.52, tapaCols, 0.24);
        shPennantLine(def, [-8.7, gTop(-8.7, 0.8), 0.8], [8.7, gTop(8.7, 0.8), 0.8], 0.85, 26, 0.52, ['#e9d8b4', '#c0553a', '#5a3a24', '#ffd23e'], 0.24);
        shPennantLine(def, [-8.6, gTop(-8.6, 9.4) - 0.4, 9.4], [8.6, gTop(8.6, 9.4) - 0.4, 9.4], 0.75, 24, 0.50, ['#c0553a', '#e9d8b4', '#8e4a2a', '#ffffff', '#ffd23e'], 0.22);
        // 타파 천·카누 전망 팻말 + 비치 파라솔
        shViewSign(def, 11.4, -8.8, -0.4, 'TAPA · NGATU · TONGA', '🛶 통가 바바우 · 폴리네시아 카누', '#7a4226');
        shBeachParasol(def, -12.6, 6.6, ['#c0553a', '#e9d8b4'], 1.05, 0.09);
        shBeachParasol(def, 12.4, 9.8, ['#ffd23e', '#8e4a2a'], 1.0, -0.08);
        def.root.add(makeSurfArc(0, 8, 47, 56 * DEG, 66 * DEG, 2.6, 0.42, 0.58));
        def.root.add(makeSurfArc(0, 8, 56, 62 * DEG, 52 * DEG, 2.0, 0.40, 0.40));
        const rocks = shRingRocks(def, 39.9, 34, [Math.atan2(-1, 0.25)]);
        [[16.4, -12.8, 1.2], [19.0, -9.2, 0.95], [-17.0, -13.8, 1.1], [17.6, -5.4, 0.9]].forEach(([x, z, s]) => rocks.push({ x, z, s }));
        shRocks(def, rocks);
        def.yacht = makeShoreYacht(-20, 29, -0.55); def.root.add(def.yacht.g);
        shAddGulls(def, 4, 0, -18, 26);
      },
    });

    /* ---------- FIJI (피지 · 난디) · 10구간 최종 항구 (피지 코코넛 워터 · 구운 타로 & 코코넛 · 카바 세리머니 쉼터 · BULA 환영 아치) ---------- */
    buildShoreIsland({
      id: 'fiji', origin: [33200, 0], seed: 41.2, oki: true, spac: true, spacTone: 'fiji',
      bumps: [[10, -7, 0.28, 6], [-10, -8, 0.30, 6], [-9, 7, 0.20, 5], [9, 8, 0.20, 5]],
      paths: [[0, 23, 0, 9.5], [0, 9.5, -8.0, 6.4], [0, 9.5, 8.2, 6.2], [0, 9.5, -2.4, -2.0], [0, 9.5, 9.2, -7.2], [0, 9.5, 0, -9.8]],
      start: { x: 0, z: 10.5, yaw: 0 },
      spots: [
        shSpot('water', 'water', '🥥', '피지 코코넛 워터', '피지 코코넛 워터 식수 보급', -8.0, 6.4),
        shSpot('food', 'food', '🍠', '구운 타로 & 코코넛', '피지 구운 타로 & 코코넛 보급', 8.2, 6.2),
        shSpot('heal', 'heal', '🤝', '카바 세리머니 쉼터', 'YAQUNA 카바 세리머니 오두막에서 힐링', -2.4, -2.0, { aimYaw: 0.0, aimPitch: 0.16 }),
        shSpot('photo', 'photo', '🌺', 'BULA 환영 아치', 'BULA! 환영 아치 · 히비스커스 포토 스팟', 9.2, -7.2, { aimYaw: 2.46, aimPitch: 0.16 }),
      ],
      props: [
        { t: 'pier' },
        { t: 'palm', x: -16.4, z: 6.6, h: 7.4, rot: 0.5 },
        { t: 'palm', x: -16.8, z: 11.2, h: 7.0, rot: 1.3 },
        { t: 'palm', x: 16.4, z: 6.8, h: 7.6, rot: 2.1 },
        { t: 'palm', x: 16.8, z: 11.0, h: 6.8, rot: 0.8 },
        { t: 'palm', x: -17.0, z: -11.0, h: 7.2, rot: 1.7 },
        { t: 'palm', x: 17.2, z: -12.2, h: 7.0, rot: 2.5 },
        { t: 'palm', x: 9.4, z: 15.8, h: 6.8, rot: 0.3 },
        { t: 'palm', x: -9.6, z: 15.6, h: 7.0, rot: 1.5 },
        { t: 'bench', x: -3.4, z: 3.6, face: [-3.4, -6.0], h: 1.02 },
        // 🦎 열대 도마뱀(아놀리) 네 마리
        { t: 'anole', x: 6.2, z: 1.6, h: 0.36, rot: -1.4, ph: 0.5, sp: 0.5, range: 0.30 },
        { t: 'anole', x: -6.2, z: 1.0, h: 0.33, rot: 1.8, ph: 2.3, sp: 0.44, range: 0.26 },
        { t: 'anole', x: 2.4, z: 4.6, h: 0.38, rot: 2.5, ph: 4.0, sp: 0.48, range: 0.28 },
        { t: 'anole', x: -12.6, z: 4.4, h: 0.34, rot: 0.9, ph: 5.4, sp: 0.5, range: 0.24 },
        // 🐦 남태평양 바다새(갈매기) 세 마리
        { t: 'seagull', x: -11.6, z: 10.4, h: 0.52, rot: 0.8, ph: 0.6, sp: 0.7 },
        { t: 'seagull', x: 11.0, z: 10.8, h: 0.50, rot: -0.5, ph: 2.1, sp: 0.65 },
        { t: 'seagull', x: 13.2, z: 6.6, h: 0.50, rot: -1.7, ph: 4.8, sp: 0.68 },
        { t: 'crab', x: -10.4, z: 12.4, h: 0.30, rot: 0.3, ph: 0.4, sp: 1.2, bx: -8.4, bz: 13.0 },
      ],
      reserve(def) {
        shReserve(def, 0, -2.8, 12.2); shReserve(def, 0, -14.4, 8.6);
        shReserve(def, -14.4, 2.6, 3.4); shReserve(def, -15.0, -4.6, 3.4); shReserve(def, -12.8, -11.4, 3.4);
        shReserve(def, 14.4, 2.2, 3.4); shReserve(def, 15.0, -4.8, 3.4); shReserve(def, 13.0, -11.6, 3.4);
        shReserve(def, 9.6, -6.8, 2.3); shReserve(def, -9.7, 8.4, 2.6); shReserve(def, 9.8, 8.2, 2.6);
        for (const [px, pz] of [[-8.4, 6.7], [8.4, 6.5], [-8.7, 0.8], [8.7, 0.8], [-8.2, -5.6], [8.2, -5.6], [-8.6, 9.4], [8.6, 9.4]]) shReserve(def, px, pz, 1.1);
        for (const [tx, tz] of [[6.2, 1.6], [-6.2, 1.0], [2.4, 4.6], [-12.6, 4.4], [-11.6, 10.4], [11.0, 10.8], [13.2, 6.6], [-10.4, 12.4]]) shReserve(def, tx, tz, 1.2);
        for (const [hx, hz] of [[-12.9, -6.4], [12.9, -5.4], [-13.2, 4.8], [13.6, 4.6]]) shReserve(def, hx, hz, 1.6);
        shReserve(def, -8.6, 4.2, 1.2); shReserve(def, 8.6, 4.2, 1.2);
      },
      decorate(def) {
        const gy = def.heightAt; const SZ = -13.8;
        shGroundDisc(def, 0, -3.0, 11.8, 11.0, '#ead8a8', { edge: '#c8b47c', map: shSatCobbleTex(), yOff: 0.08 });
        // BULA! 환영 아치 + 카바 세리머니 오두막(부레)
        shBulaWelcomeArch(def, SZ);
        shFijiKavaBure(def, SZ);
        // 피지 원색 주택 6채 (옐로·코랄·터콰이즈·핑크·민트·오렌지)
        shOlindaHouse(def, { x: -14.4, z: 2.6, rot: 1.32, col: '#ffe066', roof: '#d94f4a', door: '#2f6a8a', shutter: '#2f8a9a' });
        shOlindaHouse(def, { x: -15.0, z: -4.6, rot: 1.20, col: '#ff8a6a', roof: '#2f8a9a', door: '#7a1a2a', shutter: '#ffe066', h: 5.6 });
        shOlindaHouse(def, { x: -12.8, z: -11.4, rot: 0.92, col: '#7fe0d4', roof: '#e29a3a', door: '#1f4a5a', shutter: '#ffffff', h: 6.0 });
        shOlindaHouse(def, { x: 14.4, z: 2.2, rot: -1.32, col: '#ffb6c8', roof: '#3f7a5a', door: '#7a1a4a', shutter: '#ffe066', h: 5.6 });
        shOlindaHouse(def, { x: 15.0, z: -4.8, rot: -1.22, col: '#c8f0a0', roof: '#d94f4a', door: '#2f5a2a', shutter: '#ff8a6a' });
        shOlindaHouse(def, { x: 13.0, z: -11.6, rot: -0.9, col: '#ffb347', roof: '#4a6ab0', door: '#5a3a20', shutter: '#7fe0d4', h: 6.0 });
        // 컬러풀 남태평양 비치 마켓 노점 2동
        shFestStall(def, { x: -9.7, z: 8.4, rot: 1.96, cols: ['#ffd23e', '#1fb8c8', '#ff5a8a'], sign: 'NADI BEACH MARKET', sub: '🌺 피지 비치 마켓 · 코코넛 · 과일', itemCols: ['#ffd23e', '#ff8a2e', '#6aa84a'], pot: '#0f7a6a', pot2: '#e6f6f0' });
        shFestStall(def, { x: 9.8, z: 8.2, rot: -1.93, cols: ['#1fb8c8', '#fff0c4', '#ff8a3c'], sign: 'KOKODA · HIBISCUS', sub: '🐟 피지 코코다 · 히비스커스 공예', itemCols: ['#ff5a8a', '#e8c070', '#ffe9c4'], pot: '#0f5a7a', pot2: '#ffe9c4' });
        // 히비스커스 꽃 덤불 4곳 + 광장 꽃 장식
        shHibiscusBush(def, -12.9, -6.4, 1.0, 1);
        shHibiscusBush(def, 12.9, -5.4, 0.95, 2);
        shHibiscusBush(def, -13.2, 4.8, 1.0, 3);
        shHibiscusBush(def, 13.6, 4.6, 0.95, 4);
        makeHibiscus(def.root, -16.8, gy(-16.8, 8.6) + 2.6, 8.6, 1.1, '#ff3f6a', [0.2, 0.6, 0.15]);
        makeHibiscus(def.root, 16.8, gy(16.8, 8.8) + 2.6, 8.8, 1.1, '#ff5a8a', [0.2, -0.6, -0.15]);
        // 깃발 가랜드 (핑크·터콰이즈·옐로·화이트) 3줄
        const fCols = ['#ff5a8a', '#ffd23e', '#1fb8c8', '#ffffff', '#ff8a3c', '#2fa84f'];
        for (const [px, pz] of [[-8.4, 6.7], [8.4, 6.5], [-8.7, 0.8], [8.7, 0.8], [-8.6, 9.4], [8.6, 9.4]]) {
          const pole = new T.Mesh(new T.CylinderGeometry(0.09, 0.13, 6.4, 8), new T.MeshStandardMaterial({ color: '#f4ead2', roughness: 0.6 })); pole.position.set(px, gy(px, pz) + 3.15, pz); def.root.add(pole);
          const knob = new T.Mesh(new T.SphereGeometry(0.22, 10, 8), new T.MeshStandardMaterial({ color: px < 0 ? '#ff5a8a' : '#1fb8c8', roughness: 0.35, metalness: 0.4 })); knob.position.set(px, gy(px, pz) + 6.45, pz); def.root.add(knob);
          shAddCollider(def, px, pz, 0.24, 'garlandpole');
        }
        const gTop = (x, z) => gy(x, z) + 5.45;
        shPennantLine(def, [-8.4, gTop(-8.4, 6.7), 6.7], [8.4, gTop(8.4, 6.5), 6.5], 0.8, 26, 0.50, fCols, 0.22);
        shPennantLine(def, [-8.7, gTop(-8.7, 0.8), 0.8], [8.7, gTop(8.7, 0.8), 0.8], 0.85, 26, 0.50, fCols, 0.22);
        shPennantLine(def, [-8.6, gTop(-8.6, 9.4) - 0.4, 9.4], [8.6, gTop(8.6, 9.4) - 0.4, 9.4], 0.75, 24, 0.50, ['#1fb8c8', '#ffd23e', '#ff5a8a', '#ffffff', '#2fa84f'], 0.22);
        // BULA!·피지 전망 팻말 + 원경 초록 화산 능선
        shViewSign(def, 11.4, -8.8, -0.4, 'BULA! · NADI · FIJI', '🌺 피지 난디 · 비치 마켓', '#0f6a5a');
        const hillA = makeShield(46, 40, '#4f9a5c', '#357048', 2.8, 1); hillA.position.set(8, -1.8, -156); def.root.add(hillA);
        const hillB = makeIndianPeak(34, 54, '#4f9a5c', '#3f6f4c', 4.4, false); hillB.position.set(-44, -1.8, -142); def.root.add(hillB);
        const hillC = makeShield(30, 24, '#58a468', '#3a7650', 5.9, 1); hillC.position.set(48, -1.8, -140); def.root.add(hillC);
        // 비치 파라솔 · 파도 · 바위
        shBeachParasol(def, -12.6, 6.6, ['#ff5a8a', '#ffd23e'], 1.05, 0.09);
        shBeachParasol(def, 12.4, 9.8, ['#1fb8c8', '#ffffff'], 1.0, -0.08);
        def.root.add(makeSurfArc(0, 8, 47, 56 * DEG, 66 * DEG, 2.6, 0.42, 0.58));
        def.root.add(makeSurfArc(0, 8, 56, 62 * DEG, 52 * DEG, 2.0, 0.40, 0.40));
        const rocks = shRingRocks(def, 41.2, 36, [Math.atan2(-1, 0.25)]);
        [[16.8, -13.2, 1.3], [19.2, -9.6, 1.0], [-17.2, -13.8, 1.2], [17.8, -5.4, 0.95]].forEach(([x, z, s]) => rocks.push({ x, z, s }));
        shRocks(def, rocks);
        def.yacht = makeShoreYacht(-20, 29, -0.55); def.root.add(def.yacht.g);
        shAddGulls(def, 4, 0, -18, 26);
      },
    });

    /* ---------- shore particle pool (water drops · sparkles · embers) ---------- */
    const shPool = (() => {
      const N = 220;
      const geom = new T.BufferGeometry();
      const pos = new Float32Array(N * 3); for (let i = 0; i < N; i++) pos[i * 3 + 1] = -999;
      const col = new Float32Array(N * 3); col.fill(1);
      geom.setAttribute('position', new T.BufferAttribute(pos, 3));
      geom.setAttribute('color', new T.BufferAttribute(col, 3));
      const mat = new T.PointsMaterial({ size: 0.36, map: glowTex, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, blending: T.AdditiveBlending, sizeAttenuation: true, fog: false });
      const pts = new T.Points(geom, mat); pts.frustumCulled = false; pts.visible = false;
      shoreRoot.add(pts);
      const parts = []; for (let i = 0; i < N; i++) parts.push({ life: 0, max: 1, vx: 0, vy: 0, vz: 0, g: 0 });
      return { N, geom, pos, col, pts, parts, head: 0 };
    })();
    const _shCol = new T.Color();
    function shSpawn(x, y, z, vx, vy, vz, life, color, grav) {
      const i = shPool.head; shPool.head = (shPool.head + 1) % shPool.N;
      const p = shPool.parts[i]; p.life = life; p.max = life; p.vx = vx; p.vy = vy; p.vz = vz; p.g = grav || 0;
      shPool.pos[i * 3] = x; shPool.pos[i * 3 + 1] = y; shPool.pos[i * 3 + 2] = z;
      _shCol.set(color); shPool.col[i * 3] = _shCol.r; shPool.col[i * 3 + 1] = _shCol.g; shPool.col[i * 3 + 2] = _shCol.b;
      shPool.pts.visible = true;
    }

    function islandBurst(portId, spotId) {
      const def = shoreDefs[portId]; if (!def) return;
      const sp = def.spotMap[spotId]; if (!sp) return;
      const ox = def.origin[0], oz = def.origin[1];
      const cx = ox + sp.x, cz = oz + sp.z, cy = sp.y;
      const rnd = Math.random;
      if (spotId === 'water') {
        for (let i = 0; i < 44; i++) {
          const a = rnd() * Math.PI * 2, r = rnd() * 0.8;
          shSpawn(cx + Math.cos(a) * r, cy + 0.9 + rnd() * 0.5, cz + Math.sin(a) * r, Math.cos(a) * (0.6 + rnd() * 1.5), 1.9 + rnd() * 2.5, Math.sin(a) * (0.6 + rnd() * 1.5), 0.9 + rnd() * 0.7, i % 2 ? '#8fe3ff' : '#d4f6ff', -5.5);
        }
      } else if (spotId === 'food') {
        for (let i = 0; i < 36; i++) {
          const a = rnd() * Math.PI * 2, r = rnd() * 1.3;
          shSpawn(cx + Math.cos(a) * r, cy + 1.1 + rnd() * 1.1, cz + Math.sin(a) * r, Math.cos(a) * (0.25 + rnd() * 0.7), 0.8 + rnd() * 1.6, Math.sin(a) * (0.25 + rnd() * 0.7), 1.0 + rnd() * 0.8, ['#ffd27a', '#ff9a5a', '#fff0b0', '#ffb066'][i % 4], -1.2);
        }
      } else if (spotId === 'heal') {
        for (let i = 0; i < 40; i++) {
          const a = rnd() * Math.PI * 2, r = 0.4 + rnd() * 1.9;
          shSpawn(cx + Math.cos(a) * r, cy + 0.8 + rnd() * 1.8, cz + Math.sin(a) * r, Math.cos(a) * 0.2, 0.35 + rnd() * 0.8, Math.sin(a) * 0.2, 1.4 + rnd() * 1.2, i % 3 === 0 ? '#ffb066' : (i % 3 === 1 ? '#ffe0a0' : '#bfffe0'), -0.25);
        }
      } else {
        for (let i = 0; i < 34; i++) {
          const a = (i / 34) * Math.PI * 2;
          shSpawn(cx + Math.cos(a) * 0.5, cy + 1.2 + rnd() * 0.5, cz + Math.sin(a) * 0.5, Math.cos(a) * (1.1 + rnd() * 1.4), 0.6 + rnd() * 1.4, Math.sin(a) * (1.1 + rnd() * 1.4), 0.9 + rnd() * 0.6, i % 2 ? '#ffffff' : '#ffe6a8', -1.4);
        }
      }
    }

    function updateShore(dt, time, st) {
      const is = st.island; if (!is) return;
      const def = shoreDefs[is.portId]; if (!def) return;
      const done = is.done || {};
      for (const sp of def.spots) {
        const ok = !!done[sp.id];
        const near = is.near === sp.id;
        const pulse = 0.5 + 0.5 * Math.sin(time * 3.2 + sp.x * 0.7);
        sp.ringMat.color.setHex(ok ? 0x8dffc0 : (near ? 0xfff4c2 : 0xffd27a));
        sp.glowMat.color.setHex(ok ? 0x66ffb0 : 0xffc66a);
        const sc = (near ? 1.14 : 1) + pulse * 0.07;
        sp.ring.scale.set(sc, sc, sc);
        sp.ringMat.opacity = ok ? 0.78 : (near ? 1.0 : 0.68 + pulse * 0.26);
        sp.glowMat.opacity = (ok ? 0.30 : 0.40) + pulse * 0.22;
        const wantTex = ok ? sp.texD : sp.texA;
        if (sp.spr.material.map !== wantTex) { sp.spr.material.map = wantTex; sp.spr.material.needsUpdate = true; }
        sp.spr.position.y = sp.y + 2.85 + Math.sin(time * 1.8 + sp.z) * 0.05;
      }
      if (def.foam) {
        def.foam[0].material.opacity = 0.30 + 0.10 * Math.sin(time * 1.3);
        def.foam[1].material.opacity = 0.17 + 0.08 * Math.sin(time * 1.0 + 1.4);
      }
      if (def.yacht) {
        def.yacht.g.position.y = Math.sin(time * 0.9) * 0.18 - 0.05;
        def.yacht.g.rotation.z = Math.sin(time * 0.7 + 1) * 0.03;
      }
      if (def.penguins && def.penguins.length) {
        for (let i = 0; i < def.penguins.length; i++) {
          const pg = def.penguins[i], t = time * pg.sp + pg.ph;
          pg.g.rotation.y = pg.baseRot + Math.sin(t * 0.5) * 0.32;        // 천천히 좌우로 둘러본다
          pg.g.rotation.z = Math.sin(t) * 0.085;                           // 아장아장 좌우로 기우뚱
          pg.g.position.y = pg.y + Math.abs(Math.sin(t)) * 0.035;          // 작은 폴짝
          pg.g.position.x = pg.x + Math.sin(t * 0.5) * 0.12;               // 제자리 아장아장
        }
      }
      // ── 7구간 축제 애니메이션: 프레보 우산 회전·흔들림, 가랜드 흔들림, 거대 우산 토템 회전, 펄럭이는 깃발, 콘페티, 무대 조명 ──
      if (def.spinners) for (const s of def.spinners) {
        s.g.rotation.y = s.ph + time * s.spin;
        s.g.rotation.z = Math.sin(time * 1.35 + s.ph) * (s.swayAmp == null ? 0.07 : s.swayAmp);
      }
      if (def.garlands) for (const gr of def.garlands) {
        gr.g.rotation.z = Math.sin(time * 0.62 + gr.ph) * 0.022;
        gr.g.rotation.x = Math.sin(time * 0.48 + gr.ph * 1.7) * 0.018;
      }
      if (def.flutters) for (const fl of def.flutters) fl.m.rotation.y = fl.base + Math.sin(time * fl.sp + fl.ph) * fl.amp;
      // ── 7구간 항구별 고유 육지·해안 생물의 가벼운 움직임 (거북 느리게 기기·고개 까닥 / 앵무 횃대 까닥·폴짝 / 아기 바다거북 기어가기) ──
      if (def.critters) for (const c of def.critters) {
        const t = time * c.sp + c.ph;
        if (c.kind === 'tortoise') {
          const nx = c.x + Math.sin(c.baseRot) * Math.sin(t) * c.range, nz = c.z + Math.cos(c.baseRot) * Math.sin(t) * c.range;
          c.g.position.set(nx, def.heightAt(nx, nz) + c.yOff + Math.abs(Math.sin(time * 2.2 + c.ph)) * 0.018, nz);
          c.g.rotation.y = c.baseRot + Math.sin(t * 0.6) * 0.45;                       // 천천히 주위를 두리번
          c.g.rotation.z = Math.sin(time * 1.7 + c.ph) * 0.028;                        // 무게중심을 좌우로
          c.g.rotation.x = Math.sin(time * 1.1 + c.ph) * 0.032;                        // 고개를 끄덕
        } else if (c.kind === 'iguana') {
          // 그레나다 그린 이구아나 — 제자리 주변을 느릿느릿 옮겨 다니며 고개를 까닥인다
          const nx = c.x + Math.sin(c.baseRot) * Math.sin(t) * c.range, nz = c.z + Math.cos(c.baseRot) * Math.sin(t) * c.range;
          c.g.position.set(nx, def.heightAt(nx, nz) + c.yOff + Math.abs(Math.sin(time * 2.4 + c.ph)) * 0.012, nz);
          c.g.rotation.y = c.baseRot + Math.sin(t * 0.55) * 0.38;
          c.g.rotation.z = Math.sin(time * 1.2 + c.ph) * 0.02;
          c.g.rotation.x = Math.sin(time * 1.5 + c.ph) * 0.03;
        } else if (c.kind === 'flamingo') {
          // 카리브 홍학 — 긴 목을 우아하게 기울이고 가끔 머리를 숙여 물을 마신다
          const dip = Math.pow(Math.max(0, Math.sin(time * 0.55 + c.ph)), 10);
          c.g.position.set(c.x, def.heightAt(c.x, c.z) + c.yOff, c.z);
          c.g.rotation.y = c.baseRot + Math.sin(t * 0.4) * 0.22;
          c.g.rotation.x = 0.05 + Math.sin(time * 0.9 + c.ph) * 0.04 + dip * 0.42;
          c.g.rotation.z = Math.sin(time * 0.7 + c.ph * 1.3) * 0.025;
        } else if (c.kind === 'pelican') {
          // 갈색 펠리컨 — 고개를 좌우로 돌리며 부리를 살짝 끄덕인다
          c.g.rotation.y = c.baseRot + Math.sin(t * 0.5) * 0.42;
          c.g.rotation.x = Math.sin(time * 1.4 + c.ph) * 0.05;
          c.g.rotation.z = Math.sin(time * 1.1 + c.ph) * 0.03;
        } else if (c.kind === 'sloth') {
          // 나무늘보 — 아주 느릿느릿 고개를 돌리고 앞발을 살짝 들어 올린다
          c.g.rotation.y = c.baseRot + Math.sin(t * 0.5) * 0.44;
          c.g.rotation.x = Math.sin(t * 0.8) * 0.05;
          c.g.rotation.z = Math.sin(t * 1.1) * 0.03;
        } else if (c.kind === 'sealion') {
          // 갈라파고스 바다사자 — 상체를 세우고 고개를 좌우로 크게 돌리며 앞지느러미를 살랑, 가끔 포효하듯 고개를 젖힌다
          const roar = Math.pow(Math.max(0, Math.sin(time * 0.5 + c.ph)), 12);
          c.g.position.set(c.x, def.heightAt(c.x, c.z) + c.yOff + Math.abs(Math.sin(time * 1.6 + c.ph)) * 0.012, c.z);
          c.g.rotation.y = c.baseRot + Math.sin(t * 0.5) * 0.42;
          c.g.rotation.x = Math.sin(time * 1.2 + c.ph) * 0.05 - roar * 0.22;
          c.g.rotation.z = Math.sin(time * 1.8 + c.ph) * 0.035;
        } else if (c.kind === 'marineiguana') {
          // 갈라파고스 바다이구아나 — 현무암 위를 느릿느릿 옮겨 다니며 고개를 끄덕인다
          const nx = c.x + Math.sin(c.baseRot) * Math.sin(t) * c.range, nz = c.z + Math.cos(c.baseRot) * Math.sin(t) * c.range;
          c.g.position.set(nx, def.heightAt(nx, nz) + c.yOff + Math.abs(Math.sin(time * 2.2 + c.ph)) * 0.012, nz);
          c.g.rotation.y = c.baseRot + Math.sin(t * 0.5) * 0.40;
          c.g.rotation.z = Math.sin(time * 1.1 + c.ph) * 0.02;
          c.g.rotation.x = Math.sin(time * 1.4 + c.ph) * 0.035;
        } else if (c.kind === 'seagull') {
          // 남태평양 바다새(갈매기) — 백사장에 서서 고개를 좌우로 두리번, 가끔 폴짝 뛴다
          const hop = Math.pow(Math.max(0, Math.sin(time * 1.4 + c.ph)), 14);
          c.g.position.set(c.x, def.heightAt(c.x, c.z) + c.yOff + hop * 0.06, c.z);
          c.g.rotation.y = c.baseRot + Math.sin(t * 0.6 + c.ph) * 0.46;
          c.g.rotation.x = Math.sin(time * 1.3 + c.ph) * 0.045 - hop * 0.10;
          c.g.rotation.z = Math.sin(time * 1.1 + c.ph) * 0.025;
        } else if (c.kind === 'anole') {
          // 열대 도마뱀(아놀리) — 풀밭을 느릿느릿 옮겨 다니며 고개를 끄덕인다
          const nx = c.x + Math.sin(c.baseRot) * Math.sin(t) * c.range, nz = c.z + Math.cos(c.baseRot) * Math.sin(t) * c.range;
          c.g.position.set(nx, def.heightAt(nx, nz) + c.yOff + Math.abs(Math.sin(time * 2.2 + c.ph)) * 0.010, nz);
          c.g.rotation.y = c.baseRot + Math.sin(t * 0.5) * 0.38;
          c.g.rotation.z = Math.sin(time * 1.1 + c.ph) * 0.02;
          c.g.rotation.x = Math.sin(time * 1.4 + c.ph) * 0.035;
        } else if (c.kind === 'lemur') {
          // 갈기꼬리여우원숭이 — 네 발로 천천히 옮겨 다니고 고개를 갸웃, 꼬리를 살랑
          const nx = c.x + Math.sin(c.baseRot) * Math.sin(t) * c.range, nz = c.z + Math.cos(c.baseRot) * Math.sin(t) * c.range;
          c.g.position.set(nx, def.heightAt(nx, nz) + c.yOff + Math.abs(Math.sin(time * 3.1 + c.ph)) * 0.014, nz);
          c.g.rotation.y = c.baseRot + Math.sin(t * 0.7) * 0.40;
          c.g.rotation.z = Math.sin(time * 2.3 + c.ph) * 0.03;
          c.g.rotation.x = Math.sin(time * 1.6 + c.ph) * 0.035;
        } else if (c.kind === 'crab') {
          // 소라게 — 모래 위를 옆으로 부지런히 오가며 집게발을 부들부들
          const u = 0.5 + 0.5 * Math.sin(time * c.sp + c.ph);
          const nx = c.ax + (c.bx - c.ax) * u, nz = c.az + (c.bz - c.az) * u;
          const dir = Math.cos(time * c.sp + c.ph) >= 0 ? 1 : -1;
          c.g.position.set(nx, def.heightAt(nx, nz) + c.yOff + Math.abs(Math.sin(time * 7 + c.ph)) * 0.02, nz);
          c.g.rotation.y = Math.atan2((c.bx - c.ax) * dir, (c.bz - c.az) * dir) + Math.sin(time * c.sp + c.ph) * 0.3;
          c.g.rotation.z = Math.sin(time * 8 + c.ph) * 0.06;
        } else if (c.kind === 'turtle') {
          const u = 0.5 + 0.5 * Math.sin(time * c.sp + c.ph);
          const nx = c.ax + (c.bx - c.ax) * u, nz = c.az + (c.bz - c.az) * u;
          const dir = Math.cos(time * c.sp + c.ph) >= 0 ? 1 : -1;
          c.g.position.set(nx, def.heightAt(nx, nz) + c.yOff + Math.abs(Math.sin(time * 5.2 + c.ph)) * 0.012, nz);
          c.g.rotation.y = Math.atan2((c.bx - c.ax) * dir, (c.bz - c.az) * dir) + Math.sin(time * 4.0 + c.ph) * 0.22;   // 뒤뚱뒤뚱
          c.g.rotation.z = Math.sin(time * 4.4 + c.ph) * 0.07;
        } else {
          // 횃대 위 앵무 — 고개를 좌우로 까닥이다 가끔 폴짝
          c.g.rotation.y = c.baseRot + Math.sin(t * 0.9) * 0.44;
          c.g.rotation.z = Math.sin(t * 3.0) * 0.05;
          c.g.rotation.x = Math.sin(t * 1.7) * 0.06;
          const hop = Math.pow(Math.max(0, Math.sin(time * 1.05 + c.ph * 2.7)), 18);
          c.g.position.y = c.y + hop * 0.08;
        }
      }
      if (def.skyLanterns) for (const L of def.skyLanterns) {
        const u = (time * L.sp + L.ph) % 1;
        L.g.position.set(L.x + Math.sin(time * 0.5 * L.sw + L.ph * 6.28) * 1.8 + u * L.dx, L.y0 + u * 46, L.z + Math.cos(time * 0.42 * L.sw + L.ph * 4.1) * 1.4 + u * L.dz);
        L.g.rotation.y = time * 0.5 + L.ph * 6;
        L.g.rotation.z = Math.sin(time * 0.9 + L.ph * 5) * 0.10;
        const vis = Math.min(1, u * 6) * Math.min(1, (1 - u) * 2.2);
        L.g.visible = vis > 0.03;
        L.gm.opacity = 0.55 * vis * (0.8 + 0.2 * Math.sin(time * 2.2 + L.ph * 9));
      }
      if (def.confetti) updateShoreConfetti(def.confetti, dt);
      // 9구간 마르키즈 불춤 횃불 — 불꽃이 일렁이고 글로우가 맥동한다
      if (def.root && def.root.userData && def.root.userData.torches) for (const tg of def.root.userData.torches) {
        const u = tg.userData; if (!u) continue;
        u.fl1.scale.set(1 + 0.14 * Math.sin(time * 9 + u.ph), 1 + 0.22 * Math.sin(time * 11 + u.ph * 1.7), 1 + 0.14 * Math.cos(time * 8 + u.ph));
        u.fl2.scale.set(1 + 0.12 * Math.sin(time * 12 + u.ph + 1), 1 + 0.18 * Math.sin(time * 13 + u.ph), 1);
        u.fl1.rotation.z = 0.10 * Math.sin(time * 6 + u.ph); u.fl2.rotation.z = 0.12 * Math.cos(time * 7 + u.ph);
        u.gm.opacity = 0.5 + 0.16 * Math.sin(time * 8 + u.ph * 1.3);
      }
      if (def.stageBeams) for (const b of def.stageBeams) {
        b.pivot.rotation.y = Math.sin(time * 0.75 + b.ph) * 0.85;
        b.mat.color.setHSL((time * 0.07 + b.ph * 0.13) % 1, 0.85, 0.62);
        b.mat.opacity = 0.11 + 0.07 * Math.sin(time * 2.6 + b.ph);
      }
      if (def.stageGlows) for (const gl of def.stageGlows) {
        gl.mat.color.setHSL((time * 0.09 + gl.ph * 0.17) % 1, 0.9, 0.64);
        const gs = gl.size * (1 + 0.18 * Math.sin(time * 3.4 + gl.ph));
        gl.spr.scale.set(gs, gs, 1);
        gl.mat.opacity = 0.55 + 0.30 * Math.sin(time * 4.1 + gl.ph * 1.3);
      }
      if (def.birds) {
        for (let i = 0; i < def.birds.length; i++) {
          const g = def.birds[i], u = g.userData;
          const a = time * u.sp + u.ph;
          g.position.set(u.cx + Math.cos(a) * u.r, u.h + Math.sin(time * 0.6 + i) * 1.4, u.cz + Math.sin(a) * u.r);
          g.rotation.y = Math.PI - a; g.rotation.z = Math.sin(time * u.flap + i) * 0.1;
          const fl = Math.sin(time * u.flap + i) * 0.5;
          u.wl.rotation.z = -0.12 - fl * 0.55; u.wr.rotation.z = 0.12 + fl * 0.55;
        }
      }
      if (def.fire) {
        const f = def.fire;
        const nw = cur.night;
        f.light.intensity = (0.72 + nw * 1.45) * (0.82 + 0.18 * Math.sin(time * 15.3) + 0.08 * Math.sin(time * 27.1));
        f.glowMat.opacity = (0.42 + nw * 0.22) * (0.85 + 0.15 * Math.sin(time * 13.7));
        f.flameMat.opacity = 0.30 + 0.15 * Math.sin(time * 17.1) + 0.06 * Math.sin(time * 9.3);
        const fs = 1 + Math.sin(time * 12.5) * 0.10 + Math.sin(time * 21.3) * 0.06;
        f.flame.scale.set(1.35 + Math.sin(time * 9.1) * 0.08, 1.9 * fs, 1);
        f.flame.position.x = Math.sin(time * 5.2) * 0.04;
        f.emberAcc = (f.emberAcc || 0) + dt;
        const ox = def.origin[0] + f.x, oz = def.origin[1] + f.z, oy = f.y + 0.78;
        while (f.emberAcc > 0.05) {
          f.emberAcc -= 0.05;
          shSpawn(ox + (Math.random() - 0.5) * 0.5, oy + Math.random() * 0.4, oz + (Math.random() - 0.5) * 0.5,
            (Math.random() - 0.5) * 0.5, 1.1 + Math.random() * 1.5, (Math.random() - 0.5) * 0.5,
            0.8 + Math.random() * 0.9, Math.random() < 0.5 ? '#ffb066' : '#ff7a3a', 0.5);
        }
      }
      if (def.beam) {
        const b = def.beam;
        b.group.rotation.y += dt * 0.55;
        b.mat.opacity = cur.beam * 0.22;
        b.glowMat.opacity = 0.14 + cur.beam * 0.9;
        b.group.visible = cur.beam > 0.015;
      }
      // particle pool
      let any = false;
      for (let i = 0; i < shPool.N; i++) {
        const p = shPool.parts[i]; if (p.life <= 0) continue;
        p.life -= dt; any = true;
        if (p.life <= 0) { shPool.pos[i * 3 + 1] = -999; continue; }
        p.vy += p.g * dt;
        shPool.pos[i * 3] += p.vx * dt; shPool.pos[i * 3 + 1] += p.vy * dt; shPool.pos[i * 3 + 2] += p.vz * dt;
      }
      shPool.geom.attributes.position.needsUpdate = true;
      shPool.geom.attributes.color.needsUpdate = true;
      shPool.pts.visible = any;
    }

    // QA: 한 섬의 라벨드 프롭(새 나라 특색 소품)과 충돌체 수·경계 밖 여부를 돌려준다
    function shoreDefSummary(portId) {
      const d = shoreDefs[portId]; if (!d) return null;
      const tags = ['dolhareubang', 'thatch', 'blossom', 'ryugate', 'shisa', 'zuluhut', 'lemur', 'sloth', 'iguana', 'flamingo', 'pelican', 'penguin', 'sealion', 'marineiguana', 'seagull', 'anole'];
      const out = {};
      out.colliders = (d.colliders || []).length;
      out.critters = (d.critters || []).length;
      out.spinners = (d.spinners || []).length;
      out.garlands = (d.garlands || []).length;
      out.skyLanterns = (d.skyLanterns || []).length;
      out.props = {};
      for (const p of (d.props || [])) if (tags.includes(p.t)) out.props[p.t] = (out.props[p.t] || 0) + 1;
      out.extraCols = (d.extraCols || []).length;
      // props outside walk radius or sinking below terrain sanity
      out.badY = [];
      for (const p of (d.props || [])) {
        if (p.x == null) continue;
        const gy = d.heightAt(p.x, p.z);
        if (gy < 0.15) out.badY.push([p.t, p.x, p.z, +gy.toFixed(2)]);
      }
      return out;
    }
    // (v20270102-4) 섬을 떠날 때 그 섬이 올려 둔 큰 GL 텍스처(1024² 지형 map·bump·rough + 간판·배지 캔버스)를 GPU에서 내린다.
    // 섬을 여러 곳 돌아다니면 업로드된 텍스처가 쌓여(섬당 ~25장, 1024² 3장) 소프트웨어 렌더러/저사양 폰에서 WebGL 컨텍스트가
    // 끊기고, 복구 뒤 캔버스 텍스처(지형 바닥·축제 간판)가 검게 남던 문제(타이베이 단수이 바닥·현수막)의 원인.
    // dispose()는 GPU 메모리만 반납하고 캔버스 이미지는 그대로 두므로, 다시 들어오면 three.js가 자동으로 재업로드한다.
    function releaseShoreTextures(def) {
      if (!def || !def.root) return 0;
      const set = new Set();
      def.root.traverse((o) => {
        const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : null;
        if (mats) for (const m of mats) { for (const k in m) { const v = m[k]; if (v && v.isTexture) set.add(v); } }
        if (o.isLight && o.shadow && o.shadow.map) { o.shadow.map.dispose(); o.shadow.map = null; }
      });
      for (const t of set) { try { t.dispose(); } catch (e) { /* ignore */ } }
      // 정점 버퍼도 함께 — 섬마다 수백 개의 작은 메시(지오메트리)가 GPU 메모리에 남지 않도록. dispose 후 다시 그리면 three.js가 속성에서 재업로드한다
      const geos = new Set();
      def.root.traverse((o) => { if ((o.isMesh || o.isInstancedMesh || o.isPoints || o.isLine) && o.geometry) geos.add(o.geometry); });
      for (const g of geos) { try { g.dispose(); } catch (e) { /* ignore */ } }
      return set.size + geos.size;
    }
    function setIslandActive(portId) {
      const prev = shoreActiveId;
      shoreActiveId = portId || null;
      if (prev && prev !== shoreActiveId && shoreDefs[prev]) releaseShoreTextures(shoreDefs[prev]);
      for (const k in shoreDefs) shoreDefs[k].root.visible = (k === shoreActiveId);
      // 다시 들어온 섬의 캔버스 텍스처는 dispose 이후 자동 재업로드되지만, 혹시 이전 컨텍스트 복구 직후라면 확실히 다시 올린다
      if (shoreActiveId && shoreDefs[shoreActiveId]) {
        const d = shoreDefs[shoreActiveId];
        d.root.traverse((o) => {
          const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : null;
          if (mats) for (const m of mats) { for (const k in m) { const v = m[k]; if (v && v.isTexture && v.isCanvasTexture) { /* three re-uploads disposed textures on next draw */ } } }
        });
      }
    }
    function getIslandInfo(portId) {
      const d = shoreDefs[portId]; if (!d) return null;
      return {
        id: portId, origin: d.origin, radius: d.radius, start: d.start, playerR: SHORE_PLAYER_R,
        colliders: (d.colliders || []).map(c => c.type === 'circle' ? { type: 'circle', x: c.x, z: c.z, r: c.r, kind: c.kind } : { type: 'seg', ax: c.ax, az: c.az, bx: c.bx, bz: c.bz, r: c.r, kind: c.kind }),
        spots: d.spots.map(s => ({ id: s.id, kind: s.kind, icon: s.icon, short: s.short, label: s.label, x: s.x, z: s.z, y: s.y, r: s.r, aimYaw: s.aimYaw, aimPitch: s.aimPitch })),
        penguins: (d.penguins || []).map(p => ({ x: p.x, z: p.z, y: p.y })),
        penguinCount: (d.penguins || []).length,
        nests: (d.nests || []).map(p => ({ x: p.x, z: p.z, r: p.r })),
        nestCount: (d.nests || []).length,
        heightAt: (x, z) => d.heightAt(x, z),
      };
    }

    /* ================================================================ WORLD API */
    const cur = buildPal('sunset');
    let tgt = buildPal('sunset');
    let palName = 'sunset';
    let palBoost = 1;
    const boatPos = new T.Vector3();
    const boatQuat = new T.Quaternion();
    let pitchS = 0, rollS = 0, heaveS = 0;
    let camMode = 'sail';
    let underwaterMode = false;
    let underK = 0;
    const camBlend = { active: false, t: 0, dur: 0.9, fromPos: new T.Vector3(), fromQuat: new T.Quaternion(), fromFov: 70 };
    function blendCam(dur) {
      camBlend.active = true; camBlend.t = 0; camBlend.dur = dur || 0.8;
      camBlend.fromPos.copy(camera.position); camBlend.fromQuat.copy(camera.quaternion); camBlend.fromFov = camera.fov;
    }

    const PAL_SUFFIX = { jeju: '', okinawa: 'Oki', taiwan: 'Tw', southchinasea: 'Scs', indian: 'Ind', southafrica: 'Za', southatlantic: 'Sat', caribbean: 'Cb', eastpacific: 'Epac', southpacific: 'Spac' };
    // 해역별 라군(얕은 물) 범위 (m) — 인도양은 모리셔스 라군이 넓어 뎁스 페이드를 가장 길게 보여 준다 / 카리브해는 크리스탈 아쿠아 라군이 가장 넓다
    const SHOAL_RANGE = { jeju: 120, okinawa: 150, taiwan: 105, southchinasea: 130, indian: 150, southafrica: 108, southatlantic: 150, caribbean: 165, eastpacific: 150, southpacific: 170 };
    function paletteKeyFor(name) {
      const sfx = PAL_SUFFIX[resolveRegion()] || '';
      return (sfx && PAL[name + sfx]) ? name + sfx : name;
    }
    function setPalette(name, instant, boost) {
      if (!PAL[name]) return;
      const key = paletteKeyFor(name);
      tgt = buildPal(key); palName = name; palBoost = boost || 1;
      if (instant) { const n = buildPal(key); for (const k in cur) { if (cur[k] && cur[k].copy) cur[k].copy(n[k]); else cur[k] = n[k]; } }
    }
    // Region switch (3구간 타이완 ↔ 2구간 오키나와 ↔ 1구간 제주): island sets, shoal highlight, underwater tint & palette.
    function applyWorldRegion(r) {
      const oki = r === 'okinawa', tw = r === 'taiwan', scs = r === 'southchinasea', ind = r === 'indian', za = r === 'southafrica', sat = r === 'southatlantic', cb = r === 'caribbean', epac = r === 'eastpacific', spac = r === 'southpacific';
      islandGroup.visible = !oki && !tw && !scs && !ind && !za && !sat && !cb && !epac && !spac;
      okiGroup.visible = oki;
      if (twGroup) twGroup.visible = tw;
      if (typeof scsGroup !== 'undefined' && scsGroup) scsGroup.visible = scs;
      if (typeof indianGroup !== 'undefined' && indianGroup) indianGroup.visible = ind;
      if (typeof saGroup !== 'undefined' && saGroup) saGroup.visible = za;
      if (typeof satGroup !== 'undefined' && satGroup) satGroup.visible = sat;
      if (typeof cbGroup !== 'undefined' && cbGroup) cbGroup.visible = cb;
      if (typeof epacGroup !== 'undefined' && epacGroup) epacGroup.visible = epac;
      if (typeof spacGroup !== 'undefined' && spacGroup) spacGroup.visible = spac;
      const ports = spac ? SPAC_PORTS : (epac ? EPAC_PORTS : (cb ? CB_PORTS : (sat ? SAT_PORTS : (za ? SA_PORTS : (ind ? INDIAN_PORTS : (scs ? SOUTHCHINA_PORTS : (tw ? TAIWAN_PORTS : (oki ? OKINAWA_PORTS : PORTS))))))));
      for (let i = 0; i < 3; i++) { const p = ports[i]; if (oceanUni.uIslands.value[i]) oceanUni.uIslands.value[i].set(p.x, p.z, p.R, i * 2.1); }
      oceanUni.uShoal.value = SHOAL_RANGE[r] || 130;
      if (uwRegionTint) {
        // Okinawa: bright coral sand; Taiwan: golden sand + deep teal caustics; South China Sea: warm cream sand + turquoise caustics; Indian Ocean: white coral sand + aqua caustics; South Atlantic: pale golden sand + bright turquoise caustics; Caribbean: crystal-aqua/white coral sand
        uwRegionTint.sandMat.color.set(spac ? '#fffaf0' : (epac ? '#fff8e8' : (cb ? '#fffaf0' : (sat ? '#fff6e2' : (za ? '#fff2d8' : (ind ? '#fffaf0' : (oki ? '#fff7ea' : (scs ? '#fff3dc' : (tw ? '#fff2d8' : '#ffffff'))))))))); uwRegionTint.sandMat.needsUpdate = true;
        uwRegionTint.coralMat.emissiveIntensity = spac ? 0.38 : (epac ? 0.36 : (cb ? 0.38 : (sat ? 0.34 : (za ? 0.24 : (ind ? 0.32 : (oki ? 0.34 : (scs ? 0.30 : (tw ? 0.26 : 0.2))))))));
        uwRegionTint.sandUni.uCaustCol.value.set(spac ? '#d8fff8' : (epac ? '#d4fff4' : (cb ? '#d8fff8' : (sat ? '#e0fff8' : (za ? '#cfeaf2' : (ind ? '#d8fff8' : (oki ? '#eafff4' : (scs ? '#d4fff4' : (tw ? '#d9fff2' : '#e9f7e8')))))))));
      }
      if (PAL[palName]) setPalette(palName, false, 2.4);
    }
    worldRegionHook = applyWorldRegion;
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
      lerpPal(cur, tgt, 1 - Math.exp(-dt * 1.8 * palBoost));
      if (palBoost > 1) {
        let pd = 0;
        for (const k of NUM_KEYS) pd = Math.max(pd, Math.abs(cur[k] - tgt[k]));
        for (const k of COLOR_KEYS) pd = Math.max(pd, Math.abs(cur[k].r - tgt[k].r), Math.abs(cur[k].g - tgt[k].g), Math.abs(cur[k].b - tgt[k].b));
        if (pd < 0.004) palBoost = 1;
      }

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
      skyUni.uPanoSunsetAmt.value = panoReady.sunset ? 1 : 0;
      skyUni.uPanoNightAmt.value = panoReady.night ? 1 : 0;
      skyUni.uPanoUnderAmt.value = panoReady.under ? 1 : 0;
      const panoNightW = clamp(cur.night, 0, 1);
      skyUni.uPanoNightMix.value = panoNightW;
      skyUni.uPanoDayMix.value = clamp((cur.sunEl - 14) / 28, 0, 1) * (1 - panoNightW);
      skyUni.uUnderNightMix.value = panoNightW;
      skyUni.uUnderTint.value.setRGB(lerp(0.94, 0.13, panoNightW), lerp(1.0, 0.28, panoNightW), lerp(1.0, 0.46, panoNightW));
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
      oceanUni.uTime.value = time; oceanUni.uAmp.value = st.amp * (camMode === 'island' ? 0.22 : 1);   // calm shore swell in 1st-person island mode so waves never flood the beach
      if (camMode === 'island' && st.island && shoreDefs[st.island.portId]) {
        const so = shoreDefs[st.island.portId].origin; oceanUni.uShore.value.set(so[0], so[1], 31.2);
        // 섬 산책 중에도 해변 앞바다가 얕은 에메랄드 라군처럼 보이게 — 현재 섬을 얕은 물 중심으로 둔다 (v20270101-7)
        for (let i = 0; i < 3; i++) {
          const v = oceanUni.uIslands.value[i]; if (!v) continue;
          if (i === 0) v.set(so[0], so[1], 29.2, 0); else v.set(9e5, 9e5, 1, 0);
        }
      } else {
        oceanUni.uShore.value.set(0, 0, 0);
        // 섬 산책을 마치면 현재 해역의 섬들로 되돌린다 (섬 모드에서 바꿨던 uIslands 복원)
        const rports = REGION_PORTS[resolveRegion()] || PORTS;
        for (let i = 0; i < 3; i++) { const p = rports[i]; if (oceanUni.uIslands.value[i]) oceanUni.uIslands.value[i].set(p.x, p.z, p.R, i * 2.1); }
      }
      oceanUni.uNight.value = cur.night; oceanUni.uClear.value = st.oceanClear; oceanUni.uWind.value = st.windFactor;
      oceanUni.uCamPos.value.copy(camera.position);
      oceanUni.uSunDir.value.copy(sunDir); oceanUni.uMoonDir.value.copy(moonDir);
      oceanUni.uSunColor.value.copy(cur.sunColor); oceanUni.uMoonColor.value.copy(cur.moonColor);
      oceanUni.uDeep.value.copy(cur.oceanDeep); oceanUni.uShallow.value.copy(cur.oceanShallow);
      oceanUni.uFoam.value.copy(cur.oceanFoam); oceanUni.uSkyTop.value.copy(cur.skyTop); oceanUni.uSkyHorizon.value.copy(cur.skyHorizon);
      oceanUni.uFogColor.value.copy(cur.fogColor); oceanUni.uGlowColor.value.copy(cur.oceanGlow);
      uwFogCol.copy(cur.uwFog);
      oceanUni.uUwFogColor.value.copy(uwFogCol); oceanUni.uUwFogDensity.value = UW_FOG_DENSITY;
      oceanUni.uUwShallow.value.copy(cur.uwShallow); oceanUni.uUwDeep.value.copy(cur.uwDeep);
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
      abyss.position.set(st.reefAt ? st.reefAt.x : camera.position.x, -9.6, st.reefAt ? st.reefAt.z : camera.position.z);
      abyssMat.color.copy(uwFogCol);

      /* lights + fog */
      hemi.color.copy(cur.hemiSky); hemi.groundColor.copy(cur.hemiGround); hemi.intensity = cur.hemiInt;
      // v20261230-2: 크롬·스테인리스는 낮·노을엔 밝게 반짝이고, 밤엔 반사를 낮춰 어두운 밤 분위기를 지킨다
      if (CHROME_ENV && MAT.chrome && MAT.chrome.isMeshStandardMaterial) {
        MAT.chrome.envMapIntensity = 1.34 - clamp(cur.night, 0, 1) * 0.86;
      }
      const lightDir = cur.night > 0.5 ? moonDir : sunDir;
      sunLight.position.copy(lightDir).multiplyScalar(400);
      sunLight.color.copy(cur.dirColor); sunLight.intensity = cur.dirInt;
      if (underK > 0.001) {
        // soft watercolor underwater light: cream-teal hemisphere + gentle sun from above
        hemi.color.lerp(cur.uwShallow, 0.55 * underK); hemi.groundColor.lerp(cur.uwDeep, 0.5 * underK);
        hemi.intensity = lerp(hemi.intensity, cur.uwHemi, underK);
        sunLight.color.lerp(cur.uwSun, 0.6 * underK);
        sunLight.intensity = lerp(sunLight.intensity, cur.uwDir, underK);
      }
      airFog.color.copy(cur.fogColor);
      if (underwaterMode) { uwFog.color.copy(uwFogCol); uwFog.density = UW_FOG_DENSITY; }
      renderer.toneMappingExposure = cur.exposure;
      // soft fill light for the underwater garden
      uwLight.intensity = underwaterMode ? (0.2 + cur.night * 0.12) : 0;
      uwLight.color.copy(cur.uwShallow).lerp(new T.Color(0xffffff), 0.3);
      uwLight.position.copy(camera.position);

      /* night lights */
      windowMats.forEach(m => { m.opacity = cur.winGlow; });
      lanternGlowMats.forEach(m => { m.opacity = 0.20 + cur.winGlow * 0.68; });
      beaconSprites.forEach(m => { m.opacity = 0.15 + cur.beam * 1.3; });
      // soft-fade lighthouse beam cylinders out while the cinematic breach is active so nothing cuts across the glowing whale
      beamBreachDim += ((BREACH.active ? 0 : 1) - beamBreachDim) * Math.min(1, dt * 5.5);
      beamMats.forEach(m => { m.opacity = cur.beam * 0.16 * beamBreachDim; });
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

      /* moored CC0 rowboats bob gently on the swell */
      for (let i = 0; i < GLB.boats.length; i++) {
        const rb = GLB.boats[i];
        const wy = waveY(rb.x, rb.z, time);
        rb.mesh.position.y = wy - 0.15 + Math.sin(time * 1.25 + rb.phase) * 0.05;
        rb.mesh.rotation.set(Math.cos(time * 0.8 + rb.phase) * 0.045, rb.rot + Math.sin(time * 0.35 + rb.phase) * 0.07, Math.sin(time * 1.05 + rb.phase) * 0.06, 'YXZ');
      }

      /* underwater garden follow */
      if (st.reefAt) {
        reefGroup.position.set(st.reefAt.x, 0, st.reefAt.z);
        reefGroup.rotation.y = -(st.reefAt.heading || 0) * DEG;
      }
      reefGroup.visible = (st.phase === 'fishing' || st.phase === 'swim');
      if (reefGroup.visible) {
        if (fishShapes) {
          const fishingNow = st.phase === 'fishing';
          fishShapes.visible = fishingNow && !glbFishActive;
          if (glbBobberGroup) glbBobberGroup.visible = fishingNow && glbFishActive;
          if (fishShapes.visible) {
            fishShapes.position.set(4.4, -1.15, -1.4); fishShapes.scale.setScalar(0.68);
            fishShapes.children.forEach((fg, i) => {
              const u = fg.userData; const a = time * u.sp + u.ph;
              fg.position.set(Math.cos(a) * u.r, Math.sin(time * 0.8 + i) * 0.15, Math.sin(a) * u.r);
              fg.rotation.y = -a + Math.PI * 0.5 + Math.sin(time * 6 + i) * 0.12;
              if (u.tail) u.tail.rotation.y = Math.sin(time * 9 + i * 0.7) * 0.55;
            });
          }
        }
        updateFishSchools(time);
        shafts.forEach(s => { s.material.opacity = (cur.night > 0.5 ? 0.05 : 0.2) * (0.7 + 0.3 * Math.sin(time * 0.5 + s.userData.ph)); });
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

      /* 1st-person island shore diorama (phase 'island') */
      const shoreNow = camMode === 'island' && !!st.island && !!shoreDefs[st.island.portId];
      shoreRoot.visible = shoreNow;
      if (shoreNow) updateShore(dt, time, st);

      /* flight & creatures */
      updateCreatures(dt, time, st, boatPos, boatQuat);
      updateBreach(dt, time, st);
      {
        const bioAlpha = smooth(0.32, 0.78, cur.night);
        nightBioGroup.visible = bioAlpha > 0.02;
        if (nightBioGroup.visible && nightBioGroup.userData.update) {
          nightBioGroup.userData.update(time, bioAlpha, boatPos, st.phase === 'swim');
        }
      }
      updateParticles(dt, time);

      /* ---------- camera pose ---------- */
      let tp = _v1, tq = _q1, tfov = camera.aspect < 0.8 ? 76 : (camera.aspect < 1.25 ? 66 : 58);
      if (camMode === 'island' && st.island) {
        const is = st.island; const idef = shoreDefs[is.portId];
        if (idef) {
          tp.set(idef.origin[0] + is.x, idef.heightAt(is.x, is.z) + 1.62 + (is.bob || 0) + (is.cineY || 0), idef.origin[1] + is.z);
          _e1.set(is.pitch || 0, is.yaw || 0, 0, 'YXZ');
          tq.setFromEuler(_e1);
          tfov = camera.aspect < 0.8 ? 70 : 60;
        }
      } else if (camMode === 'swim' && st.swim) {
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

      /* underwater atmosphere blend (uses the freshly posed camera) */
      const camUnderNow = camera.position.y < 0.02;
      underK += ((camUnderNow ? 1 : 0) - underK) * Math.min(1, dt * 9);
      if (underK < 0.002) underK = 0; else if (underK > 0.998) underK = 1;
      skyUni.uUnder.value = underK; oceanUni.uUnder.value = underK;
      skyUni.uUwFog.value.copy(uwFogCol); skyUni.uUwDeep.value.copy(cur.uwDeep); skyUni.uUwShallow.value.copy(cur.uwShallow);
      oceanMat.depthWrite = !(camUnderNow || clear > 0.02);
      abyss.visible = (camUnderNow || clear > 0.02);
      if (sandUni) { sandUni.uTime.value = time; sandUni.uCaust.value = (1 - cur.night * 0.9) * 0.11; }
      kelpTimeU.value = time;
      boat.visible = underK < 0.5;   // keep the overhead hull out of the underwater view
      return cur;
    }

    function setUnderwater(on) {
      underwaterMode = !!on;
      scene.fog = underwaterMode ? uwFog : airFog;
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

    /* ---------- QA hooks (v20270101-4): creature positions + water margins, island walk collision resolver ---------- */
    function qaCreaturePositions() {
      const out = [];
      if (whaleGroup.visible) out.push({ name: BREACH.active ? 'breach-whale' : 'whale', x: CRE.whalePos.x, z: CRE.whalePos.z, margin: BREACH.active ? 30 : CRE_MARGIN.whale });
      if (BREACH.active) {
        const tx = BREACH.spotX, tz = BREACH.spotZ, dx = BREACH.dirX, dz = BREACH.dirZ, half = BREACH.travel * 0.5;
        out.push({ name: 'breach-exit', x: tx - dx * half, z: tz - dz * half, margin: 34 });
        out.push({ name: 'breach-mid', x: tx, z: tz, margin: 34 });
        out.push({ name: 'breach-dive', x: tx + dx * half, z: tz + dz * half, margin: 34 });
      }
      if (whaleSharkGroup.visible) out.push({ name: 'whaleshark', x: whaleSharkGroup.position.x, z: whaleSharkGroup.position.z, margin: CRE_MARGIN.whaleShark });
      if (spermWhaleGroup.visible) out.push({ name: 'spermwhale', x: spermWhaleGroup.position.x, z: spermWhaleGroup.position.z, margin: CRE_MARGIN.spermwhale });
      if (dugongGroup.visible) out.push({ name: 'dugong', x: dugongGroup.position.x, z: dugongGroup.position.z, margin: CRE_MARGIN.dugong });
      if (mantaGroup.visible) out.push({ name: 'mantaray', x: mantaGroup.position.x, z: mantaGroup.position.z, margin: CRE_MARGIN.mantaray });
      if (orcaGroup.visible) out.push({ name: 'orca', x: orcaGroup.position.x, z: orcaGroup.position.z, margin: CRE_MARGIN.orca });
      if (seaTurtleGroup.visible) out.push({ name: 'seaturtle', x: seaTurtleGroup.position.x, z: seaTurtleGroup.position.z, margin: CRE_MARGIN.seaturtle });
      if (hammerheadGroup.visible) out.push({ name: 'hammerhead', x: hammerheadGroup.position.x, z: hammerheadGroup.position.z, margin: CRE_MARGIN.hammerhead });
      if (swordfishGroup.visible) out.push({ name: 'swordfish', x: swordfishGroup.position.x, z: swordfishGroup.position.z, margin: CRE_MARGIN.swordfish });
      if (sailfishGroup.visible) out.push({ name: 'sailfish', x: sailfishGroup.position.x, z: sailfishGroup.position.z, margin: CRE_MARGIN.sailfish });
      if (dolphinGroup.visible) dolphins.forEach((d, i) => { if (d.g.visible) out.push({ name: 'dolphin' + i, x: d.g.position.x, z: d.g.position.z, margin: CRE_MARGIN.dolphin }); });
      if (sealGroup.visible) seals.forEach((s, i) => out.push({ name: 'seal' + i, x: s.g.position.x, z: s.g.position.z, margin: CRE_MARGIN.seal }));
      if (sharkGroup.visible) out.push({ name: 'shark', x: sharkGroup.position.x, z: sharkGroup.position.z, margin: CRE_MARGIN.shark });
      if (coastGroup.visible) out.push({ name: 'coast', x: coastGroup.position.x, z: coastGroup.position.z, margin: CRE_MARGIN.coast });
      if (turtle.visible) out.push({ name: 'turtle', x: CRE.turtlePos.x, z: CRE.turtlePos.z, margin: CRE_MARGIN.turtle });
      if (reefGroup.visible && jellyGroups[0]) out.push({ name: 'jelly', x: CRE.jellyPos.x, z: CRE.jellyPos.z, margin: CRE_MARGIN.jelly });
      if (reefGroup.visible) {
        const ry = reefGroup.rotation.y, rpx = reefGroup.position.x, rpz = reefGroup.position.z, cr = Math.cos(ry), sr = Math.sin(ry);
        if (!glbFishActive) for (const sc2 of fishSchools) for (const fg of sc2.fish) {
          if (!fg.visible) continue;
          const lx = fg.position.x, lz = fg.position.z;
          out.push({ name: 'fishP', x: rpx + lx * cr + lz * sr, z: rpz - lx * sr + lz * cr, margin: CRE_MARGIN.fish });
        }
        if (glbFishActive) for (const gs of glbFishSets) {
          const arr = gs.mesh.instanceMatrix.array;
          for (let i = 0; i < gs.inst.length; i++) {
            const lx = arr[i * 16 + 12], lz = arr[i * 16 + 14];
            out.push({ name: 'fishG:' + gs.kind, x: rpx + lx * cr + lz * sr, z: rpz - lx * sr + lz * cr, margin: CRE_MARGIN.fish });
          }
        }
      }
      return out;
    }
    function qaIslands() {
      const r = resolveRegion();
      return {
        region: r,
        islands: (REGION_PORTS[r] || PORTS).map(p => ({ id: p.id, name: p.name, x: p.x, z: p.z, R: p.R })),
        reefs: (REGION_REEFS[r] || REEFS).map(p => ({ x: p.x, z: p.z, r: p.r })),
      };
    }
    function resolveIslandMove(portId, x0, z0, x1, z1, pr) {
      const def = shoreDefs[portId]; if (!def) return { x: x1, z: z1 };
      return resolveShoreMove(def, x0, z0, x1, z1, pr);
    }

    return {
      renderer, scene, camera, boatPos, boatQuat, cur,
      resize, update, render, setPalette, setCamMode, blendCam, setUnderwater, capture, waveY,
      GLB, panoReady, whaleGroup, whaleTail, glbFishSets, glbBobberSets,
      setIslandActive, getIslandInfo, islandBurst, resolveIslandMove,
      qa: { creatures: qaCreaturePositions, islands: qaIslands, isOpenWater, safeOceanPoint, openWaterOffset, breach: breachInfo, whalePos: () => CRE.whalePos, dolphinGroup, sealGroup, sharkGroup, coastGroup, turtle, whaleSharkGroup, spermWhaleGroup, dugongGroup, mantaGroup, orcaGroup, reefGroup },
      prefetchShore: loadShoreModels,
      whenShoreReady: () => loadShoreModels(),
      isShoreReady: () => GLB.shoreReady,
      getSeason: resolveSeason, getRegion: resolveRegion,
      getSpeciesInfo: () => ({ region: resolveRegion(), season: resolveSeason(), seasonKo: SEASON_KO[resolveSeason()], regionLabel: GLB.regionLabel, seasonTitle: GLB.seasonTitle, species: GLB.species, wildlife: GLB.wildlife }),
      whaleSharkInfo: () => ({ ready: whaleSharkReady, on: CRE.whaleSharkOn, mode: CRE.whaleSharkMode, swimT: CRE.whaleSharkSwimT, pos: CRE.whaleSharkPos }),
      spermWhaleInfo: () => ({ ready: spermWhaleReady, on: CRE.spermWhaleOn, mode: CRE.spermWhaleMode, swimT: CRE.spermSwimT, pos: CRE.spermWhalePos }),
      dugongInfo: () => ({ ready: dugongReady, on: CRE.dugongOn, mode: CRE.dugongMode, swimT: CRE.dugongSwimT, pos: CRE.dugongPos }),
      shoreDef: (id) => shoreDefSummary(id),
      THREE: T,
      mantaRayInfo: () => ({ ready: mantaReady, on: CRE.mantarayOn, mode: CRE.mantarayMode, swimT: CRE.mantaSwimT, pos: CRE.mantarayPos, span: MANTA_SPAN }),
      orcaInfo: () => ({ ready: orcaReady, on: CRE.orcaOn, mode: CRE.orcaMode, swimT: CRE.orcaSwimT, pos: CRE.orcaPos, len: ORCA_LEN }),
      seaTurtleInfo: () => ({ ready: seaTurtleReady, on: CRE.seaturtleOn, mode: CRE.seaturtleMode, swimT: CRE.seaturtleSwimT, pos: CRE.seaturtlePos, len: SEA_TURTLE_LEN }),
      hammerheadInfo: () => ({ ready: hammerheadReady, on: CRE.hammerheadOn, mode: CRE.hammerheadMode, swimT: CRE.hammerheadSwimT, pos: CRE.hammerheadPos, len: HAMMER_LEN }),
      swordfishInfo: () => ({ ready: swordfishReady, on: CRE.swordfishOn, mode: CRE.swordfishMode, swimT: CRE.swordfishSwimT, pos: CRE.swordfishPos, len: SWORD_LEN }),
      sailfishInfo: () => ({ ready: sailfishReady, on: CRE.sailfishOn, mode: CRE.sailfishMode, swimT: CRE.sailfishSwimT, pos: CRE.sailfishPos, len: SAIL_LEN }),
      marineInfo: () => ({
        dolphin: { ready: dolphinGlbReady, len: DOLPHIN_LEN, pod: DOLPHIN_POD, parts: dolphins.filter((d) => d.glb).length },
        seal: { ready: sealGlbReady, len: SEAL_LEN, parts: seals.filter((s) => s.glb).length },
        shark: { ready: sharkGlbReady, len: SHARK_LEN },
        spermwhale: { ready: spermWhaleReady, len: SPERM_WHALE_LEN },
        dugong: { ready: dugongReady, len: DUGONG_LEN },
        mantaray: { ready: mantaReady, span: MANTA_SPAN },
        orca: { ready: orcaReady, len: ORCA_LEN },
        seaturtle: { ready: seaTurtleReady, len: SEA_TURTLE_LEN },
        hammerhead: { ready: hammerheadReady, len: HAMMER_LEN },
        swordfish: { ready: swordfishReady, len: SWORD_LEN },
        sailfish: { ready: sailfishReady, len: SAIL_LEN },
      }),
      getCamMode: () => camMode,
      CRE,
      startBreach, breachAim, breachInfo, endBreach, isBreachActive: () => BREACH.active,
      cameraFwd(out) {
        return (out || new T.Vector3()).set(0, 0, -1).applyQuaternion(camera.quaternion);
      },
    };
  }

  window.YW = {
    create: createWorld,
    PORTS, REEFS, OKINAWA_PORTS, OKINAWA_REEFS, TAIWAN_PORTS, TAIWAN_REEFS, SOUTHCHINA_PORTS, SOUTHCHINA_REEFS, INDIAN_PORTS, INDIAN_REEFS, SA_PORTS, SA_REEFS, SAT_PORTS, SAT_REEFS, CB_PORTS, CB_REEFS, EPAC_PORTS, EPAC_REEFS, SPAC_PORTS, SPAC_REEFS, REGION_PORTS, REGION_REEFS, REGION_BOUND, WAVES, PAL, dirFromAzEl,
    REGION_SEASON_SPECIES, SEASONS, SEASON_KO, seasonFromMonth, autoSeason,
    getSeason: resolveSeason, getRegion: resolveRegion,
    setSeason: window.YW_SET_SEASON, setRegion: window.YW_SET_REGION,
  };
})();
