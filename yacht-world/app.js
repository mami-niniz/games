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
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const rand = (a, b) => a + Math.random() * (b - a);
  const randi = n => Math.floor(Math.random() * n);
  const pad2 = n => String(n).padStart(2, '0');

  /* ---------------------------------------------------------------- data */
  const YW = window.YW;
  const PORT_SETS = { jeju: YW.PORTS, okinawa: YW.OKINAWA_PORTS, taiwan: YW.TAIWAN_PORTS, southchinasea: YW.SOUTHCHINA_PORTS, indian: YW.INDIAN_PORTS, southafrica: YW.SA_PORTS, southatlantic: YW.SAT_PORTS, caribbean: YW.CB_PORTS, eastpacific: YW.EPAC_PORTS, southpacific: YW.SPAC_PORTS, homecoming: YW.HOME_PORTS };
  const REEF_SETS = { jeju: YW.REEFS, okinawa: YW.OKINAWA_REEFS, taiwan: YW.TAIWAN_REEFS, southchinasea: YW.SOUTHCHINA_REEFS, indian: YW.INDIAN_REEFS, southafrica: YW.SA_REEFS, southatlantic: YW.SAT_REEFS, caribbean: YW.CB_REEFS, eastpacific: YW.EPAC_REEFS, southpacific: YW.SPAC_REEFS, homecoming: YW.HOME_REEFS };
  const PORTS = YW.PORTS.slice();       // active region ports (contents swapped on region switch)
  const REEFS = YW.REEFS.slice();
  YW.PORTS[0].note = '첫 출항 · 제주 바람을 맞으며';
  YW.PORTS[1].note = '일출봉 아래 하얀 등대에 닻을 내렸다';
  YW.PORTS[2].note = '여울과 바위 절벽의 섬 — 42해리 완주!';
  YW.OKINAWA_PORTS[0].note = '2구간 출항 · 에메랄드 산호 바다';
  YW.OKINAWA_PORTS[1].note = '산호초와 야자수 그늘의 작은 섬';
  YW.OKINAWA_PORTS[2].note = '에메랄드빛 마지막 섬 — 2구간 완주!';
  YW.TAIWAN_PORTS[0].note = '3구간 출항 · 태평양 절벽 아래 화롄항';
  YW.TAIWAN_PORTS[1].note = '야시장 불빛과 등대가 반기는 북부 항구';
  YW.TAIWAN_PORTS[2].note = '붉은 등대와 강변 노을 — 3구간 완주!';
  YW.SOUTHCHINA_PORTS[0].note = '4구간 출항 · 미케 해변과 용다리가 반기는 다낭항';
  YW.SOUTHCHINA_PORTS[1].note = '노란 회벽과 색색 등불의 호이안(참섬) 옛 거리';
  YW.SOUTHCHINA_PORTS[2].note = '현무암 절벽과 푸른 분화구의 화산섬 — 4구간 완주!';
  YW.INDIAN_PORTS[0].note = '5구간 출항 · 하얀 산호 백사장과 에메랄드 라군의 모리셔스';
  YW.INDIAN_PORTS[1].note = '푸른 화산 봉우리와 폭포, 검은 현무암 해변의 레위니옹';
  YW.INDIAN_PORTS[2].note = '바오밥나무와 붉은 흙의 섬 — 마다가스카르 노시베, 5구간 완주!';
  YW.SA_PORTS[0].note = '6구간 출항 · 에메랄드 아열대 하구와 황금 모래 언덕의 리차즈베이';
  YW.SA_PORTS[1].note = '골든 마일 긴 해변과 서핑 파도, 알록달록 비치 하우스의 더반';
  YW.SA_PORTS[2].note = '테이블 마운틴과 희망봉 등대, 볼더스 비치 펭귄 군락 — 케이프타운, 6구간 완주!';
  YW.SAT_PORTS[0].note = '7구간 출항 · 검은 현무암 협곡과 야곱의 사다리, 제임스타운 광장의 세인트헬레나';
  YW.SAT_PORTS[1].note = '바다거북 보호 캠프와 모로 두 피쿠, 터콰이즈 바다의 페르난두 지 노로냐';
  YW.SAT_PORTS[2].note = '올린다 원색 골목과 카니발·프레보 우산 축제 — 헤시피, 7구간 완주!';
  YW.CB_PORTS[0].note = '8구간 출항 · 파스텔 언덕 주택과 향신료 시장, 향신료의 섬 그레나다';
  YW.CB_PORTS[1].note = '쌍둥이 피통 산과 스틸드럼 카니발 광장 — 세인트루시아';
  YW.CB_PORTS[2].note = '쿠나 몰라 천막과 파나마 운하 관문 — 파나마(산블라스), 8구간 완주!';
  YW.EPAC_PORTS[0].note = '9구간 출항 · 파나마 운하 태평양 출구, 폴레라 축제와 열대 시장의 발보아';
  YW.EPAC_PORTS[1].note = '적도 0° 기념비와 다윈 연구소, 현무암 해안의 갈라파고스';
  YW.EPAC_PORTS[2].note = '뾰족한 에메랄드 화산과 티키·불춤 축제 — 마르키즈(누쿠히바), 9구간 완주!';
  YW.SPAC_PORTS[0].note = '10구간 출항 · 뾰족한 오테마누산과 수상 방갈로, 꽃 목걸이·우쿨렐레 시장의 보라보라';
  YW.SPAC_PORTS[1].note = '석회암 절벽과 라칼라카 전통 북·춤 축제, 타파 천 아치의 통가(바바우)';
  YW.SPAC_PORTS[2].note = 'BULA! 환영 아치와 카바 세리머니, 히비스커스 비치 마켓 — 피지(난디), 10구간 완주!';
  YW.HOME_PORTS[0].note = '11구간 귀항 출항 · 붉은 사암 절벽과 민딜 비치 선셋 마켓, 원주민 도트 토템의 다윈(호주)';
  YW.HOME_PORTS[1].note = '린자니 화산과 찬디 벤타르 석문, 바틱 천막·대나무 가제보·꽃 공양의 롬복(인도네시아)';
  YW.HOME_PORTS[2].note = '에메랄드 카르스트 첨탑과 SINULOG·PAHIYAS 아치, 방카 보트 — 팔라완(필리핀), 11구간 세계일주 완주!';
  const REGION_NAME = { jeju: '제주', okinawa: '오키나와', taiwan: '타이완', southchinasea: '남중국해', indian: '인도양', southafrica: '남아프리카', southatlantic: '남대서양', caribbean: '카리브해', eastpacific: '동태평양', southpacific: '남태평양', homecoming: '귀항' };
  const STAGE_NO = { jeju: 1, okinawa: 2, taiwan: 3, southchinasea: 4, indian: 5, southafrica: 6, southatlantic: 7, caribbean: 8, eastpacific: 9, southpacific: 10, homecoming: 11 };
  const STAGE_ROUTE = { jeju: '제주항 → 성산포 → 추자도', okinawa: '나하항 → 자마미섬 → 이시가키섬', taiwan: '화롄항 → 지룽항 → 타이베이(단수이)', southchinasea: '다낭항 → 호이안(참섬) → 리썬섬', indian: '포트루이스 → 레위니옹 → 노시베', southafrica: '리차즈베이 → 더반 → 케이프타운', southatlantic: '세인트헬레나 → 페르난두 지 노로냐 → 헤시피', caribbean: '그레나다 → 세인트루시아 → 파나마(산블라스)', eastpacific: '발보아(파나마운하) → 갈라파고스 → 마르키즈(누쿠히바)', southpacific: '보라보라 → 통가(바바우) → 피지(난디)', homecoming: '다윈 → 롬복 → 팔라완(필리핀) → 제주 귀항' };
  const REGION_TITLE = { jeju: { x: 120, z: 30, heading: 262 }, okinawa: { x: 20565, z: 555, heading: 255 }, taiwan: { x: 40081, z: 592, heading: 68 }, southchinasea: { x: 60077, z: 565, heading: 104 }, indian: { x: 80329, z: 1701, heading: 71 }, southafrica: { x: 98007, z: 2796, heading: 58 }, southatlantic: { x: 118456, z: 266, heading: 315 }, caribbean: { x: 140436, z: 700, heading: 327 }, eastpacific: { x: 158880, z: 1640, heading: 210 }, southpacific: { x: 179360, z: 600, heading: 100 }, homecoming: { x: 200860, z: 4075, heading: 106 } };
  const REGION_START = { jeju: { x: 120, z: 30, heading: 102 }, okinawa: { x: 20565, z: 555, heading: 274 }, taiwan: { x: 40081, z: 592, heading: 292 }, southchinasea: { x: 60077, z: 565, heading: 286 }, indian: { x: 80329, z: 1701, heading: 251 }, southafrica: { x: 100110, z: 655, heading: 260 }, southatlantic: { x: 120575, z: 2172, heading: 312 }, caribbean: { x: 140290, z: 950, heading: 309 }, eastpacific: { x: 158100, z: 20, heading: 162 }, southpacific: { x: 178520, z: 330, heading: 100 }, homecoming: { x: 200900, z: 4095, heading: 105 } };
  const REGION_DAY0 = { jeju: 0, okinawa: 2, taiwan: 0, southchinasea: 2, indian: 2, southafrica: 2, southatlantic: 2, caribbean: 2, eastpacific: 2, southpacific: 2, homecoming: 0 };
  const REGION_CLOCK0 = { jeju: 17 * 60 + 20, okinawa: 10 * 60 + 30, taiwan: 17 * 60 + 50, southchinasea: 10 * 60 + 40, indian: 10 * 60 + 20, southafrica: 10 * 60 + 15, southatlantic: 10 * 60 + 30, caribbean: 10 * 60 + 30, eastpacific: 10 * 60 + 30, southpacific: 10 * 60 + 30, homecoming: 17 * 60 + 40 };
  const OKI_FISH = [
    { id: 'mahima', region: 'okinawa', name: '만새기', rarity: 2, habitat: '나하 앞바다', kind: 'oval', body: '#2fb8a8', belly: '#ffe27a', fin: '#1a8a8e', pattern: 'mahima', note: '에메랄드빛 몸에 노란 줄무늬, 바다의 마히마히' },
    { id: 'butterfly', region: 'okinawa', name: '노랑나비고기', rarity: 1, habitat: '자마미 산호초', kind: 'round', body: '#ffd23e', belly: '#fff7cc', fin: '#ffb020', pattern: 'butterfly', note: '산호초 사이를 나비처럼 나는 노란 친구' },
    { id: 'cowfish', region: 'okinawa', name: '거북복', rarity: 2, habitat: '이시가키 산호초', kind: 'oval', body: '#f0c83a', belly: '#fff2c0', fin: '#b98a1e', pattern: 'box', note: '단단한 상자 몸통에 뿔 두 개, 동그란 눈이 귀여워요' },
    { id: 'akamachi', region: 'okinawa', name: '빨간도미', rarity: 2, habitat: '자마미 여울', kind: 'oval', body: '#e8453e', belly: '#ffd0b0', fin: '#b82e2e', pattern: 'spot', note: '오키나와 사람들이 아끼는 새빨간 명품 도미' },
    { id: 'marlin', region: 'okinawa', name: '청새치', rarity: 3, habitat: '이시가키 앞바다', kind: 'marlin', body: '#2a5fa8', belly: '#dfeaf8', fin: '#153f7a', pattern: 'sheen', note: '긴 창처럼 생긴 주둥이, 파도 위로 솟는 바다의 왕' },
    { id: 'clownfish', region: 'okinawa', name: '흰동가리', rarity: 1, habitat: '자마미 산호초', kind: 'oval', body: '#ff7a2e', belly: '#ffd0a0', fin: '#ff5a1a', pattern: 'clown', note: '주황 몸에 하얀 줄무늬 — 말미잘 곁의 작은 친구' },
    { id: 'whaleshark', region: 'okinawa', name: '고래상어', rarity: 3, special: true, habitat: '오키나와 츄라우미 해역', kind: 'whaleshark', body: '#24466e', belly: '#eef4f8', fin: '#183254', pattern: 'whalegrid', note: '바다에서 가장 큰 물고기 — 흰 물방울 무늬의 온순한 신사' },
  ];

  const ISLAND_KINDS = ['water', 'food', 'heal', 'photo'];
  const ISLAND_THEME = {
    jeju: { pal: 'sunset', cine: '🌅 노을 멍때리기…', cineShort: '🌅 해안 노을 벤치', healName: '노을 명상', healToast: '🌅 노을 벤치에서 바다를 바라보며 힐링 😌 -30' },
    seongsan: { pal: 'dawn', cine: '🌅 성산일출봉 새벽을 바라보며…', cineShort: '🌅 일출 벤치 새벽', healName: '일출 명상', healToast: '🌅 성산일출봉을 바라보며 힐링 😌 -30' },
    chuja: { pal: 'sunset', cine: '🔥 모닥불 타닥타닥 · 별밤이 내려와요…', cineShort: '🔥 모닥불 별밤', healName: '모닥불 힐링', healToast: '🔥 모닥불과 별밤 속 힐링 😌 -30' },
    naha: { pal: 'day', cine: '🏖️ 에메랄드 해변 파도 소리…', cineShort: '🏖️ 에메랄드 해변', healName: '에메랄드 해변 힐링', healToast: '🏖️ 에메랄드 해변에서 힐링 😌 -30' },
    zamami: { pal: 'day', cine: '🏖️ 후루자마미 해변 파도 소리…', cineShort: '🏖️ 후루자마미 해변', healName: '후루자마미 해변 힐링', healToast: '🏖️ 후루자마미 해변에서 힐링 😌 -30' },
    ishigaki: { pal: 'day', cine: '🏖️ 에메랄드 해변 노을빛 산책…', cineShort: '🏖️ 에메랄드 해변', healName: '에메랄드 해변 힐링', healToast: '🏖️ 에메랄드 해변에서 힐링 😌 -30' },
    hualien: { pal: 'sunset', cine: '🌊 태평양 절벽 아래 파도 소리…', cineShort: '🌊 태평양 절벽 전망', healName: '태평양 절벽 힐링', healToast: '🌊 태평양 절벽 파도를 바라보며 힐링 😌 -30' },
    keelung: { pal: 'sunset', cine: '🌇 지룽항 노을이 번져 가요…', cineShort: '🌇 지룽항 노을', healName: '지룽항 노을 힐링', healToast: '🌇 지룽항 노을을 바라보며 힐링 😌 -30' },
    taipei: { pal: 'sunset', cine: '🌇 단수이 강변 노을 · 101이 멀리 빛나요…', cineShort: '🌇 단수이 강변 노을', healName: '단수이 노을 힐링', healToast: '🌇 단수이 강변 노을 속 힐링 😌 -30' },
    danang: { pal: 'day', cine: '🏖️ 미케 해변 파도 소리…', cineShort: '🏖️ 미케 해변 산책', healName: '미케 해변 힐링', healToast: '🏖️ 미케 해변을 산책하며 힐링 😌 -30' },
    hoian: { pal: 'sunset', cine: '🏮 호이안 등불 거리 · 색색 등불이 흔들려요…', cineShort: '🏮 등불 거리 산책', healName: '등불 거리 힐링', healToast: '🏮 호이안 등불 거리에서 힐링 😌 -30' },
    lyson: { pal: 'day', cine: '🌋 화산 절벽 바람 소리…', cineShort: '🌋 화산 절벽 산책', healName: '화산 절벽 힐링', healToast: '🌋 리썬 화산 절벽을 바라보며 힐링 😌 -30' },
    mauritius: { pal: 'day', cine: '🏖️ 라군 파도 소리…', cineShort: '🏖️ 라군 해변', healName: '라군 해변 힐링', healToast: '🏖️ 모리셔스 라군 해변에서 힐링 😌 -30' },
    reunion: { pal: 'day', cine: '⛰️ 화산 봉우리와 폭포 바람…', cineShort: '⛰️ 화산 봉우리 산책', healName: '화산 봉우리 힐링', healToast: '⛰️ 레위니옹 화산 봉우리를 바라보며 힐링 😌 -30' },
    nosybe: { pal: 'sunset', cine: '🌳 바오밥 그늘 아래 노을이 내려와요…', cineShort: '🌳 바오밥 그늘', healName: '바오밥 그늘 힐링', healToast: '🌳 바오밥나무 그늘에서 힐링 😌 -30' },
    richardsbay: { pal: 'day', cine: '🌾 황금 모래 언덕 바람 소리…', cineShort: '🌾 황금 사구 산책', healName: '황금 사구 힐링', healToast: '🌾 리차즈베이 황금 모래 언덕에서 힐링 😌 -30' },
    durban: { pal: 'day', cine: '🏖️ 골든 마일 파도 소리…', cineShort: '🏖️ 골든 마일 해변', healName: '골든 마일 힐링', healToast: '🏖️ 더반 골든 마일 해변에서 힐링 😌 -30' },
    capetown: { pal: 'day', cine: '⛰️ 테이블 마운틴이 우뚝 솟아 있어요…', cineShort: '⛰️ 테이블 마운틴', healName: '테이블 마운틴 힐링', healToast: '⛰️ 테이블 마운틴을 바라보며 힐링 😌 -30' },
    sthelena: { pal: 'day', cine: '🏞️ 현무암 협곡과 야곱의 사다리를 바라보며…', cineShort: '🏞️ 제임스타운 협곡', healName: '제임스타운 협곡 힐링', healToast: '🏞️ 제임스타운 협곡과 야곱의 사다리를 바라보며 힐링 😌 -30' },
    fernando: { pal: 'day', cine: '🏖️ 바이아 두 산슈 터콰이즈 파도 소리…', cineShort: '🏖️ 바이아 두 산슈', healName: '바이아 두 산슈 힐링', healToast: '🏖️ 바이아 두 산슈 터콰이즈 바다에서 힐링 😌 -30' },
    recife: { pal: 'day', cine: '🎪 프레보 우산이 돌고 콘페티가 흩날려요…', cineShort: '🎪 프레보 거리 축제', healName: '프레보 축제 힐링', healToast: '🎪 카니발·프레보 축제 속에서 힐링 😌 -30' },
    grenada: { pal: 'day', cine: '🌿 향신료 향기와 파스텔 언덕 마을이 반겨요…', cineShort: '🌿 향신료의 섬 그레나다', healName: '그랜드 안스 해변 힐링', healToast: '🏖️ 그랜드 안스 그린터콰이즈 해변에서 힐링 😌 -30' },
    stlucia: { pal: 'day', cine: '⛰️ 쌍둥이 피통 산과 스틸드럼 소리가 들려와요…', cineShort: '⛰️ 쌍둥이 피통 산', healName: '카니발 광장 힐링', healToast: '🎉 ST. LUCIA CARNIVAL 광장 축제 속에서 힐링 😌 -30' },
    panama: { pal: 'day', cine: '🚢 산블라스 몰라 천막과 운하 관문이 보여요…', cineShort: '🚢 파나마 운하 관문', healName: '산블라스 백사장 힐링', healToast: '🏖️ 산블라스 쿠나 얄라 백사장에서 힐링 😌 -30' },
    balboa: { pal: 'day', cine: '💃 폴레라 치마가 빙글빙글 · 탬보리토 북소리가 들려와요…', cineShort: '💃 폴레라 축제 광장', healName: '폴레라 축제 힐링', healToast: '💃 FESTIVAL DE POLLERAS 광장 축제 속에서 힐링 😌 -30' },
    galapagos: { pal: 'day', cine: '🌍 적도 0° 기념비 아래, 바다이구아나와 바다사자가 반겨요…', cineShort: '🌍 적도 0° 광장', healName: '적도 0° 힐링', healToast: '🌍 적도 0°00′ 광장에서 태평양을 바라보며 힐링 😌 -30' },
    marquesas: { pal: 'day', cine: '🔥 불춤 횃불이 타오르고 꽃 화환이 흔들려요…', cineShort: '🔥 불춤 축제 광장', healName: '불춤 축제 힐링', healToast: '🔥 FESTIVAL DES MARQUISES 불춤 축제 속에서 힐링 😌 -30' },
    borabora: { pal: 'day', cine: '🌺 터콰이즈 라군 위 수상 방갈로가 반짝여요…', cineShort: '🌺 보라보라 터콰이즈 라군', healName: '라군 오버워터 빌라 힐링', healToast: '🌺 BORA BORA 터콰이즈 라군 위에서 힐링 😌 -30' },
    tonga: { pal: 'day', cine: '🥁 라칼라카 북소리와 타파 천이 물결쳐요…', cineShort: '🥁 라칼라카 축제 광장', healName: '라칼라카 축제 힐링', healToast: '🥁 LAKALAKA · TONGA 축제 속에서 힐링 😌 -30' },
    fiji: { pal: 'day', cine: '🌺 BULA! 히비스커스 꽃이 활짝 피었어요…', cineShort: '🌺 BULA! 환영 아치', healName: '카바 세리머니 힐링', healToast: '🤝 YAQUNA 카바 세리머니 오두막에서 힐링 😌 -30' },
    darwin: { pal: 'sunset', cine: '🌅 민딜 비치 선셋 마켓 위로 황금빛 노을이 번져요…', cineShort: '🌅 민딜 비치 선셋 마켓', healName: '민딜 비치 노을 힐링', healToast: '🌅 민딜 비치 선셋 마켓 노을 아래서 힐링 😌 -30' },
    lombok: { pal: 'day', cine: '🛕 찬디 벤타르 석문 사이로 린자니 화산이 우뚝 솟아 있어요…', cineShort: '🛕 찬디 벤타르 · 린자니', healName: '찬디 벤타르 광장 힐링', healToast: '🛕 찬디 벤타르 석문 광장에서 힐링 😌 -30' },
    philippines: { pal: 'day', cine: '🎉 SINULOG·PAHIYAS 축제 아치와 에메랄드 카르스트 절벽이 반짝여요…', cineShort: '🎉 SINULOG·PAHIYAS 아치', healName: '에메랄드 카르스트 해변 힐링', healToast: '🏝️ 팔라완 에메랄드 카르스트 해변에서 힐링 😌 -30' },
  };
  // 수직 5단 기어 레버(위 → 아래): +2 전진 빠름 · +1 전진 보통 · 0 정지 · -1 후진 보통 · -2 후진 빠름
  const GEAR_MIN = -2, GEAR_MAX = 2;
  const GEAR_POWER = { '-2': -1.1, '-1': -0.6, '0': 0, '1': 0.9, '2': 1.6 };
  const GEAR_LABEL = { '2': '전진 빠름', '1': '전진 보통', '0': '정지', '-1': '후진 보통', '-2': '후진 빠름' };
  const GEAR_ARROW = { '2': '▲▲', '1': '▲', '0': '●', '-1': '▼', '-2': '▼▼' };
  const GEAR_TOAST = { '2': '⏫ 전진 빠름 — 최고 속도!', '1': '🔼 전진 보통', '0': '⏸ 정지', '-1': '🔽 후진 보통', '-2': '⏬ 후진 빠름 — 최고 후진 속도' };
  const fmtCoord = p => `${Math.abs(p.lat).toFixed(4)}°${p.lat < 0 ? 'S' : 'N'}, ${Math.abs(p.lon).toFixed(4)}°${p.lon < 0 ? 'W' : 'E'}`;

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
  for (const f of FISH) f.region = f.region || 'jeju';
  const TW_FISH = [
    { id: 'whiteseabass', region: 'taiwan', name: '대만흰살농어', rarity: 2, habitat: '단수이 강어귀', kind: 'long', body: '#5f7f96', belly: '#f2f6fa', fin: '#3b5a72', pattern: 'sheen', note: '강어귀와 연안을 드나드는 은빛 사냥꾼 — 타이완 해협의 대표 어종' },
    { id: 'yellowfin', region: 'taiwan', name: '황다랑어', rarity: 3, habitat: '타이완 해협 먼바다', kind: 'long', body: '#1f4f8c', belly: '#dfe8f2', fin: '#ffd23e', pattern: 'yellowfin', note: '금빛 지느러미가 번뜩이는 대양의 질주자' },
    { id: 'silverhairtail', region: 'taiwan', name: '은갈치', rarity: 2, habitat: '화롄 앞 심해', kind: 'long', body: '#dfe8ee', belly: '#fbfdff', fin: '#9fb4c4', pattern: 'sheen', note: '은빛 칼날처럼 길게 빛나는 심해의 띠' },
    { id: 'flyingfish', region: 'taiwan', name: '날치', rarity: 1, habitat: '지룽 앞바다', kind: 'flying', body: '#4a8fc0', belly: '#eef6fb', fin: '#9fd8f0', pattern: 'none', note: '날개 같은 가슴지느러미로 파도 위를 날아오르는 친구' },
    { id: 'tigerpuffer', region: 'taiwan', name: '자주복', rarity: 2, habitat: '화롄 항구 주변', kind: 'round', body: '#3f5e86', belly: '#f4f1e2', fin: '#d7b544', pattern: 'puffer', note: '복슬복슬 둥근 몸에 자줏빛 무늬, 바다의 복주머니' },
    { id: 'yellowtail', region: 'taiwan', name: '부시리', rarity: 2, habitat: '지룽·단수이 여울', kind: 'long', body: '#3f8a7a', belly: '#e8f2ea', fin: '#f2c93c', pattern: 'stripe', note: '노란 옆줄이 선명한 힘센 방어과 물고기' },
  ];
  for (const f of TW_FISH) f.region = f.region || 'taiwan';
  FISH.push(...TW_FISH);
  const SCS_FISH = [
    { id: 'barramundi', region: 'southchinasea', name: '바라문디', rarity: 2, habitat: '다낭 강어귀', kind: 'long', body: '#c6cfd1', belly: '#f6f1e2', fin: '#d9b24a', pattern: 'barra', note: '은빛 몸에 황금빛 광택 — 베트남 강어귀와 맹그로브를 드나드는 사냥꾼' },
    { id: 'giantgrouper', region: 'southchinasea', name: '큰바리(자이언트 그루퍼)', rarity: 3, habitat: '참섬 산호초', kind: 'oval', body: '#6d5a44', belly: '#d9c9a8', fin: '#4f3f30', pattern: 'grouper', note: '산호초 바위처럼 큰 바리과의 왕 — 암갈색 반점이 숨어 있는 외투' },
    { id: 'parrotfish', region: 'southchinasea', name: '앵무고기(패럿피시)', rarity: 1, habitat: '참섬 산호초', kind: 'oval', body: '#2fb8b0', belly: '#ffd6de', fin: '#f27aa0', pattern: 'parrot', note: '청록빛 몸에 분홍 지느러미 — 산호를 갉아 먹는 부리 입의 친구' },
    { id: 'napoleon', region: 'southchinasea', name: '나폴레옹피시(혹돔)', rarity: 3, habitat: '리썬섬 여울', kind: 'oval', body: '#2f9f8f', belly: '#c9f0e2', fin: '#1f7f74', pattern: 'napoleon', note: '이마의 혹과 청록 물결 무늬 — 남중국해 산호초의 큰 어른' },
    { id: 'yellowtailsnapper', region: 'southchinasea', name: '노랑꼬리 스내퍼', rarity: 1, habitat: '리썬섬 산호초', kind: 'long', body: '#8fa3b5', belly: '#eef2f5', fin: '#ffd23e', pattern: 'stripe', note: '노란 꼬리와 옆줄이 선명한 산호초의 작은 질주자' },
    { id: 'redsnapper', region: 'southchinasea', name: '붉은퉁돔(레드 스내퍼)', rarity: 2, habitat: '다낭 먼바다', kind: 'oval', body: '#e2503e', belly: '#ffc9b0', fin: '#c23a2c', pattern: 'redsnap', note: '다낭 먼바다의 새빨간 명품 도미 — 저녁 노을빛을 닮았다' },
  ];
  for (const f of SCS_FISH) f.region = f.region || 'southchinasea';
  FISH.push(...SCS_FISH);
  const INDIAN_FISH = [
    { id: 'gianttrevally', region: 'indian', name: '자이언트 트레발리', rarity: 2, habitat: '모리셔스 라군', kind: 'oval', body: '#7f98ae', belly: '#f2f7fb', fin: '#34506c', pattern: 'trevally', note: '은청색 둥근 몸에 넓은 이마와 금빛 갈래꼬리 — 모리셔스 라군의 사냥꾼' },
    { id: 'indiantuna', region: 'indian', name: '인도양 참다랑어', rarity: 3, habitat: '인도양 외해', kind: 'long', body: '#1c4a8e', belly: '#e6eef8', fin: '#ffd23e', pattern: 'yellowfin', note: '금빛 지느러미와 기름지느러미가 번뜩이는 인도양 대양의 질주자' },
    { id: 'redbellybutterfly', region: 'indian', name: '붉은배 나비고기', rarity: 1, habitat: '노시베 산호초', kind: 'round', body: '#ffd84a', belly: '#ff7a5a', fin: '#ffb23a', pattern: 'redbelly', note: '노란 몸에 붉은 배, 눈을 가로지르는 검은 띠가 선명한 산호초 나비' },
    { id: 'cobaltblue', region: 'indian', name: '코발트블루 탕', rarity: 2, habitat: '레위니옹 여울', kind: 'oval', body: '#1f5be0', belly: '#9fc4ff', fin: '#ffd23e', pattern: 'cobalt', note: '깊은 코발트블루 몸에 먹빛 팔레트 무늬와 노란 꼬리 — 레위니옹 여울의 보석' },
    { id: 'indianmackerel', region: 'indian', name: '인도고등어', rarity: 1, habitat: '포트루이스 앞바다', kind: 'long', body: '#3d8aa8', belly: '#eef5f8', fin: '#275e78', pattern: 'indmack', note: '등 쪽의 물결치는 검은 줄무늬가 멋진 은빛 인도양 회유어' },
    { id: 'goldenboxfish', region: 'indian', name: '황금거북복', rarity: 2, habitat: '모리셔스 산호초', kind: 'oval', body: '#ffcf3a', belly: '#fff3c4', fin: '#d99a1e', pattern: 'goldbox', note: '단단한 상자 몸통에 황금빛 점박이 — 모리셔스 산호초의 작은 보물' },
  ];
  for (const f of INDIAN_FISH) f.region = f.region || 'indian';
  FISH.push(...INDIAN_FISH);
  const SA_FISH = [
    { id: 'snook', region: 'southafrica', name: '스누크', rarity: 2, habitat: '리차즈베이 하구', kind: 'long', body: '#6f9aa6', belly: '#f1f7f2', fin: '#d9c24a', pattern: 'snook', note: '하구와 맹그로브를 드나드는 은청색 포식자 — 옆구리의 검은 옆줄이 표식' },
    { id: 'yellowtailza', region: 'southafrica', name: '옐로테일(방어)', rarity: 2, habitat: '더반 앞바다', kind: 'long', body: '#8fa98c', belly: '#eef2e0', fin: '#ffd23e', pattern: 'yellowtailza', note: '은올리브 등에 금빛 꼬리·지느러미가 번뜩이는 방어과의 질주자' },
    { id: 'redstumpnose', region: 'southafrica', name: '레드스텀프노즈', rarity: 2, habitat: '케이프타운 연안', kind: 'oval', body: '#e25a52', belly: '#ffd6c8', fin: '#c0403c', pattern: 'stumpnose', note: '이마가 둥글게 솟은 붉은 도미 — 희망봉 여울의 명물' },
    { id: 'capebream', region: 'southafrica', name: '케이프브림', rarity: 1, habitat: '더반 항구 주변', kind: 'oval', body: '#c3cfd9', belly: '#f6f8fa', fin: '#5f7a92', pattern: 'bream', note: '은빛 몸에 어두운 세로 무늬 — 남아프리카 연안의 대표 잡어' },
    { id: 'kob', region: 'southafrica', name: '코볼트(남아공민어)', rarity: 3, habitat: '희망봉 여울', kind: 'long', body: '#9aa57e', belly: '#eef0dc', fin: '#6f7a4a', pattern: 'kob', note: '동잿빛 은올리브 몸에 힘 꼬리 — 희망봉 여울을 지키는 사냥꾼' },
    { id: 'sardine', region: 'southafrica', name: '사딘(정어리)', rarity: 1, habitat: '더반 사딘 런', kind: 'long', body: '#4f93b6', belly: '#eef6fb', fin: '#2f6a8a', pattern: 'sardine', note: '등의 짙은 푸른빛과 은빛 옆줄 — 수십만 마리가 떼 지어 회유하는 정어리' },
  ];
  for (const f of SA_FISH) f.region = f.region || 'southafrica';
  FISH.push(...SA_FISH);
  const SAT_FISH = [
    { id: 'bluemarlin', region: 'southatlantic', name: '블루마린', rarity: 3, habitat: '남대서양 먼바다', kind: 'marlin', body: '#1f5fc0', belly: '#d8ecff', fin: '#163f8c', pattern: 'bluemarlin', note: '긴 창 주둥이와 사파이어빛 등 — 남대서양 대양을 가르는 최고의 유영자' },
    { id: 'sailfish', region: 'southatlantic', name: '세일피시', rarity: 3, habitat: '페르난두 앞바다', kind: 'marlin', body: '#2a7ad8', belly: '#e6f2ff', fin: '#1b4fa0', pattern: 'sail', note: '돛처럼 우뚝 선 큰 등지느러미와 은청색 몸 — 바다 위의 쾌속 돛단배' },
    { id: 'barracuda', region: 'southatlantic', name: '바라쿠다', rarity: 2, habitat: '헤시피 방파제', kind: 'long', body: '#7f95a4', belly: '#eef4f8', fin: '#4f6a7c', pattern: 'barracuda', note: '날렵한 은청색 몸에 검은 세로 무늬 — 헤시피 방파제의 포식자' },
    { id: 'kingfish', region: 'southatlantic', name: '킹피시(킹마커렐)', rarity: 2, habitat: '세인트헬레나 여울', kind: 'long', body: '#5f8aa8', belly: '#eaf2f6', fin: '#ffd23e', pattern: 'kingfish', note: '은청색 몸에 금빛 옆줄과 갈래꼬리 — 세인트헬레나 여울의 힘센 사냥꾼' },
    { id: 'yfsnapper', region: 'southatlantic', name: '옐로핀 스내퍼', rarity: 2, habitat: '페르난두 라군', kind: 'oval', body: '#f2c94c', belly: '#fff3c4', fin: '#ffd23e', pattern: 'yfsnapper', note: '몸 가득 노란 줄무늬와 금빛 지느러미 — 터콰이즈 라군의 화사한 주민' },
    { id: 'rainbowrunner', region: 'southatlantic', name: '레인보우러너', rarity: 1, habitat: '남대서양 표층', kind: 'long', body: '#3f8fd0', belly: '#fff3c4', fin: '#ffd23e', pattern: 'rainbow', note: '등은 사파이어, 옆줄은 노랑·분홍 — 무리 지어 빛의 띠처럼 달리는 물고기' },
  ];
  for (const f of SAT_FISH) f.region = f.region || 'southatlantic';
  FISH.push(...SAT_FISH);
  const CB_FISH = [
    { id: 'tarpon', region: 'caribbean', name: '타폰', rarity: 3, habitat: '그레나다 맹그로브 여울', kind: 'long', body: '#c8d4dc', belly: '#f6fafc', fin: '#5f7384', pattern: 'tarpon', note: '은빛 큰비늘과 큰 눈, 공기로 숨 쉬며 맹그로브 여울을 지키는 카리브의 은빛 강자' },
    { id: 'bonefish', region: 'caribbean', name: '본피시', rarity: 2, habitat: '산블라스 천해 플랫', kind: 'long', body: '#9fc0c4', belly: '#f4faf6', fin: '#6f9a9c', pattern: 'bonefish', note: '은청록 등에 가늘고 긴 몸, 얕은 모래 플랫을 무리 지어 누비는 플라이 낚시의 꿈' },
    { id: 'frenchangel', region: 'caribbean', name: '프렌치엔젤피시', rarity: 2, habitat: '세인트루시아 피통 산 산호초', kind: 'round', body: '#1f3f9a', belly: '#ffd23e', fin: '#ffd23e', pattern: 'frenchangel', note: '검은 몸의 노란 세로 줄무늬와 파란 입술 — 카리브 산호초의 우아한 천사' },
    { id: 'queentrigger', region: 'caribbean', name: '퀸트리거피시', rarity: 2, habitat: '그레나다 산호초', kind: 'oval', body: '#2f6fd0', belly: '#9fd8f0', fin: '#ffd23e', pattern: 'queentrigger', note: '하늘빛 몸에 노란 테두리 능선과 초승달 무늬 — 카리브 인기 관상어' },
    { id: 'bluetang', region: 'caribbean', name: '블루탕', rarity: 1, habitat: '카리브 전역 산호초', kind: 'round', body: '#1f5fe0', belly: '#3f8ff0', fin: '#ffd23e', pattern: 'bluetang', note: '로열 블루 몸에 검은 팔레트 무늬와 노란 꼬리 — 산호초를 노니는 작은 도리' },
    { id: 'hogfish', region: 'caribbean', name: '호그피시', rarity: 2, habitat: '파나마 산블라스 라군', kind: 'oval', body: '#f28a8a', belly: '#fff0e8', fin: '#e2604a', pattern: 'hogfish', note: '길게 뻗은 돼지코 주둥이와 코랄빛 몸 — 모래를 뒤져 조개를 찾는 사냥꾼' },
  ];
  for (const f of CB_FISH) f.region = f.region || 'caribbean';
  FISH.push(...CB_FISH);
  const EPAC_FISH = [
    { id: 'galapagoshark', region: 'eastpacific', name: '갈라파고스상어', rarity: 3, habitat: '갈라파고스 현무암 바다', kind: 'long', body: '#6f8496', belly: '#eef2f4', fin: '#3f5568', pattern: 'galapagoshark', note: '짙은 회청색 등과 흰 배, 현무암 바다를 유유히 순찰하는 갈라파고스의 상어' },
    { id: 'roosterfish', region: 'eastpacific', name: '루스터피시(수탉고기)', rarity: 3, habitat: '파나마 발보아 연안', kind: 'long', body: '#8fa4b8', belly: '#f4f8fb', fin: '#2a4a7a', pattern: 'roosterfish', note: '등지느러미가 닭벼슬처럼 길게 솟은 은청색 대형 어 — 발보아 연안 낚시의 왕' },
    { id: 'yellowfintuna', region: 'eastpacific', name: '황다랑어', rarity: 2, habitat: '동태평양 먼바다', kind: 'oval', body: '#1f4f9a', belly: '#e6f0fa', fin: '#ffd23e', pattern: 'yellowfin', note: '짙은 코발트 등에 금빛 지느러미 — 태평양 대양을 가르는 빠른 참치' },
    { id: 'skipjack', region: 'eastpacific', name: '가다랑어', rarity: 1, habitat: '발보아 갑문 앞바다', kind: 'oval', body: '#2f6aa8', belly: '#eef4fa', fin: '#153f6a', pattern: 'tiger', note: '배 쪽을 따라 검은 줄무늬가 흐르는, 무리 지어 헤엄치는 가다랑어' },
    { id: 'moorishidol', region: 'eastpacific', name: '깃대돌돔', rarity: 2, habitat: '갈라파고스 산호초', kind: 'round', body: '#f4ead2', belly: '#fffaf0', fin: '#ffd23e', pattern: 'moorishidol', note: '노랑·흰색·검정 굵은 세로 줄무늬와 길게 뻗은 등지느러미 — 현무암 산호초의 화려한 주민' },
    { id: 'corvina', region: 'eastpacific', name: '코비나민어', rarity: 2, habitat: '파나마 발보아 어시장 여울', kind: 'oval', body: '#c9d4dc', belly: '#f8fbfd', fin: '#7a8a98', pattern: 'corvina', note: '은빛 몸에 반짝이는 비늘 — 파나마 세비체에 꼭 들어가는 바다의 선물' },
  ];
  for (const f of EPAC_FISH) f.region = f.region || 'eastpacific';
  FISH.push(...EPAC_FISH);
  const SPAC_FISH = [
    { id: 'regalangelfish', region: 'southpacific', name: '로열엔젤피시', rarity: 2, habitat: '보라보라 터콰이즈 라군', kind: 'round', body: '#ffd83a', belly: '#fff6d0', fin: '#1f6fd0', pattern: 'regal', note: '노랑·흰색·검정 세로 줄무늬와 눈을 가로지르는 파란 띠 — 폴리네시아 라군의 우아한 천사' },
    { id: 'bluechromis', region: 'southpacific', name: '블루그린크로미스', rarity: 1, habitat: '보라보라 산호초', kind: 'round', body: '#1fd8c8', belly: '#c8fff4', fin: '#1fa8d8', pattern: 'chromis', note: '전기처럼 반짝이는 청록빛 작은 물고기 — 산호 가지 사이를 무리 지어 오가요' },
    { id: 'hawkfish', region: 'southpacific', name: '매부리고기(호크피시)', rarity: 2, habitat: '통가 바바우 산호초', kind: 'oval', body: '#c96a4a', belly: '#f6d8b8', fin: '#8a3a2a', pattern: 'hawkfish', note: '갈색·적토빛 얼룩 무늬와 높은 등지느러미 — 산호 위에 매처럼 앉아 먹이를 노려요' },
    { id: 'cleanerwrasse', region: 'southpacific', name: '클리너놀래기', rarity: 1, habitat: '통가 바바우 여울', kind: 'long', body: '#1f7fd8', belly: '#eef8ff', fin: '#12283c', pattern: 'cleaner', note: '검은 옆줄 위로 파란 줄이 번뜩이는 작은 청소부 — 큰 물고기 곁을 누비며 청소해 줘요' },
    { id: 'lionfish', region: 'southpacific', name: '쏠배감펭(라이언피시)', rarity: 2, habitat: '피지 마마누다 산호초', kind: 'round', body: '#c8323c', belly: '#fff0e0', fin: '#e8a03a', pattern: 'lionfish', note: '붉은·흰색 가로 줄무늬와 부채처럼 뻗은 가시 지느러미 — 남태평양 산호초의 화려한 사냥꾼' },
    { id: 'coraltrout', region: 'southpacific', name: '산호송어', rarity: 3, habitat: '피지 난디 앞바다', kind: 'oval', body: '#d83a4a', belly: '#ffd8c8', fin: '#a82a3a', pattern: 'coraltrout', note: '붉은 몸 가득 푸른 점박이 — 피지 산호초에 숨어 사는 귀한 주민' },
  ];
  for (const f of SPAC_FISH) f.region = f.region || 'southpacific';
  FISH.push(...SPAC_FISH);
  const HOME_FISH = [
    { id: 'barramundi', region: 'homecoming', name: '바라문디(호주 농어)', rarity: 2, habitat: '다윈 맹그로브 강어귀', kind: 'oval', body: '#8f9c6c', belly: '#f2eed2', fin: '#5f6c3c', pattern: 'barramundi', note: '은빛 비늘에 짙은 옆줄, 윗입이 큰 호주 대표 어 — 다윈 바라문디 그릴의 주인공' },
    { id: 'mangrovesnapper', region: 'homecoming', name: '망그로브 붉은도미', rarity: 2, habitat: '다윈 맹그로브 뿌리 여울', kind: 'oval', body: '#dc5238', belly: '#ffd8c0', fin: '#a83a26', pattern: 'mangrove', note: '붉은 몸에 옅은 가로 줄무늬 — 맹그로브 뿌리 사이를 드나드는 다윈의 붉은 도미' },
    { id: 'lemuru', region: 'homecoming', name: '렘루루 정어리', rarity: 1, habitat: '롬복 해협', kind: 'long', body: '#3f88b8', belly: '#e8f6ff', fin: '#2a5f8a', pattern: 'lemuru', note: '은빛 옆줄과 푸른 등 — 롬복 어부들이 기다리는 작은 정어리 떼' },
    { id: 'lombokgrouper', region: 'homecoming', name: '롬복 산호바리', rarity: 2, habitat: '롬복 산호초', kind: 'oval', body: '#c2623c', belly: '#f8e0c0', fin: '#8a3e22', pattern: 'lombokgrouper', note: '붉은 갈색 몸에 옅은 점박이 — 롬복 산호초의 듬직한 주민' },
    { id: 'milkfish', region: 'homecoming', name: '방구스(밀크피시)', rarity: 1, habitat: '팔라완 연안 양식장 여울', kind: 'oval', body: '#c8d4dc', belly: '#fbfdff', fin: '#7f95a6', pattern: 'milkfish', note: '매끈한 은백색 몸 — 필리핀 국민 생선, 시니강 수프에 푹 끓여요' },
    { id: 'lapulapu', region: 'homecoming', name: '라풀라푸(필리핀 붉은바리)', rarity: 3, habitat: '팔라완 카르스트 바다', kind: 'oval', body: '#d83a3c', belly: '#ffd8c4', fin: '#9a2426', pattern: 'lapulapu', note: '선명한 붉은 몸에 점박이 — 필리핀 명예의 생선, 시니강의 왕' },
  ];
  for (const f of HOME_FISH) f.region = f.region || 'homecoming';
  FISH.push(...HOME_FISH);
  for (const f of FISH) f.region = f.region || 'jeju';
  FISH.push(...OKI_FISH);
  const FISH_BY_ID = Object.fromEntries(FISH.map(f => [f.id, f]));
  const RARITY_LABEL = { 1: '흔함', 2: '보기 드묾', 3: '아주 드묾' };
  const RARITY_WEIGHT = { 1: 6, 2: 2.6, 3: 1.05 };

  // 특별한 조우 — habitat 은 실제 출현 해역과 1:1로 맞춘다(도감 배지 + 확률 조우 풀이 같은 규칙을 쓴다).
  //   · 혹등고래: 제주·오키나와·타이완·남중국해 모든 해역의 회유로 (전 해역)
  //   · 점박이물개: 찬바다 서식 — 제주 해역의 가을~겨울에만 (오키나와·타이완·남중국해에서는 만날 수 없음)
  //   · 발광 해파리: 어느 해역이든 밤바다 수영에서
  //   · 남방큰돌고래: 제주 해역 전용 (다른 해역에서는 나오지 않음)
  //   · 고래상어: 오키나와 전용 스페셜 (FISH 쪽 관찰 등록 — SPECIALS 배지 없음)
  //   · 향유고래: 타이완 · 화롄 해역 전용
  //   · 듀공(바다소): 남중국해 · 베트남 연안 전용
  const SPECIALS = [
    { id: 'whale', emoji: '🐋', name: '혹등고래', habitat: '전 해역', note: '멈춘 배 옆에서 분수를 뿜었다' },
    { id: 'seal', emoji: '🦭', name: '점박이물개', habitat: '제주 · 가을~겨울', note: '물고기를 나눠 주니 함께 헤엄쳤다' },
    { id: 'jelly', emoji: '✨', name: '발광 해파리', habitat: '밤바다 수영 · 전 해역', note: '밤바다 수영 중 만난 은은한 빛' },
    { id: 'spermwhale', emoji: '🐳', name: '향유고래', habitat: '타이완 · 화롄 해역', note: '화롄 앞바다 깊은 물에서 만난 거대한 향유고래' },
    { id: 'dugong', emoji: '🌿', name: '듀공(바다소)', habitat: '남중국해 · 베트남 연안', note: '해초를 뜯으며 느긋하게 헤엄치는 온순한 바다소' },
    { id: 'mantaray', emoji: '🐠', name: '만타레이(쥐가오리)', habitat: '인도양 · 모리셔스·레위니옹', note: '넓은 날개를 펄럭이며 우아하게 헤엄쳐 지나갔다' },
    { id: 'orca', emoji: '🐋', name: '범고래(오르카)', habitat: '남아프리카 · 케이프타운·희망봉', note: '높은 등지느러미로 물결을 가르며 배 곁을 유유히 지나갔다' },
    { id: 'seaturtle', emoji: '🐢', name: '푸른바다거북', habitat: '남대서양 · 페르난두 지 노로냐', note: '둥근 갑각과 앞지느러미로 물결을 가르며 배 곁을 유유히 헤엄쳤다' },
    { id: 'hammerhead', emoji: '🦈', name: '귀상어(해머헤드)', habitat: '카리브해 · 그레나다·세인트루시아', note: '망치 모양 머리를 좌우로 흔들며 높은 등지느러미로 물결을 가르고 지나갔다' },
    { id: 'swordfish', emoji: '🗡️', name: '황새치(소드피시)', habitat: '동태평양 · 파나마운하·갈라파고스·마르키즈', note: '긴 창 주둥이와 높은 등지느러미로 사파이어 물결을 가르며 배 곁을 유유히 헤엄쳤다' },
    { id: 'sailfish', emoji: '🐟', name: '세일피시(청새치)', habitat: '남태평양 · 보라보라·통가·피지', note: '돛처럼 높은 등지느러미를 세우고 터콰이즈 물결을 가르며 배 곁을 유유히 헤엄쳤다' },
    { id: 'bluefintuna', emoji: '🐟', name: '참다랑어(블루핀튠)', habitat: '귀항 항로 · 다윈·롬복·팔라완', note: '짙은 청회색 등과 은백색 배로 황금 물결을 빠르게 가르며 귀항 길을 함께 헤엄쳤다' },
  ];
  const SPECIAL_BY_ID = Object.fromEntries(SPECIALS.map(s => [s.id, s]));
  // 점박이물개가 실제로 나올 수 있는 해역·계절 (startRandomEncounter 풀과 도감 배지가 함께 본다)
  const SEAL_REGIONS = ['jeju'];
  const SEAL_SEASONS = ['autumn', 'winter'];
  const sealAllowed = (region, season) => SEAL_REGIONS.includes(region) && SEAL_SEASONS.includes(season);
  // 나라별 대표 특수동물 — 해역 전용 배타 규칙 (조우 풀·forceEvent·수영 관찰이 모두 같은 표를 본다)
  //   🇰🇷 제주: 남방큰돌고래 + 점박이물개(가을~겨울) · 🇯🇵 오키나와: 고래상어 · 🇹🇼 타이완: 향유고래 · 🇻🇳 남중국해: 듀공 · 인도양: 만타레이 · 🇿🇦 남아프리카: 범고래(orca)
  const SPECIAL_REGION = { seal: 'jeju', whaleshark: 'okinawa', spermwhale: 'taiwan', dugong: 'southchinasea', mantaray: 'indian', orca: 'southafrica', seaturtle: 'southatlantic', hammerhead: 'caribbean', swordfish: 'eastpacific', sailfish: 'southpacific', bluefintuna: 'homecoming' };
  const specialAllowed = (type, region, season) => {
    if (type === 'dolphin') return region === 'jeju';
    if (type === 'seal') return sealAllowed(region, season);
    if (SPECIAL_REGION[type]) return SPECIAL_REGION[type] === region;
    return true;
  };

  const LEGS_BY_REGION = {
    jeju: [
      { from: 'jeju', to: 'seongsan', nm: 18, bearing: 102, spot: '산호초 낚시터 · 제주 앞바다', boosts: ['제주', '성산포'] },
      { from: 'seongsan', to: 'chuja', nm: 24, bearing: 338, spot: '여울 낚시터 · 추자도', boosts: ['추자도'] },
    ],
    okinawa: [
      { from: 'naha', to: 'zamami', nm: 18, bearing: 278, spot: '산호초 낚시터 · 나하 앞바다', boosts: ['나하', '자마미'] },
      { from: 'zamami', to: 'ishigaki', nm: 28, bearing: 235, spot: '에메랄드 산호초 · 이시가키 앞바다', boosts: ['이시가키'] },
    ],
    taiwan: [
      { from: 'hualien', to: 'keelung', nm: 19, bearing: 294, spot: '타이완 해협 낚시터 · 화롄 앞바다', boosts: ['화롄', '지룽'] },
      { from: 'keelung', to: 'taipei', nm: 22, bearing: 242, spot: '단수이 강어귀 · 타이베이 앞바다', boosts: ['단수이', '지룽'] },
    ],
    southchinasea: [
      { from: 'danang', to: 'hoian', nm: 21, bearing: 286, spot: '남중국해 낚시터 · 다낭 앞바다', boosts: ['다낭', '참섬'] },
      { from: 'hoian', to: 'lyson', nm: 26, bearing: 246, spot: '리썬섬 여울 · 호이안 앞바다', boosts: ['리썬', '참섬', '호이안'] },
    ],
    indian: [
      { from: 'mauritius', to: 'reunion', nm: 28, bearing: 251, spot: '인도양 라군 낚시터 · 모리셔스 앞바다', boosts: ['모리셔스', '포트루이스'] },
      { from: 'reunion', to: 'nosybe', nm: 58, bearing: 318, spot: '마다가스카르 여울 · 레위니옹 앞바다', boosts: ['노시베', '레위니옹', '마다가스카르'] },
    ],
    southafrica: [
      { from: 'richardsbay', to: 'durban', nm: 86, bearing: 218, spot: '인도양 연안 낚시터 · 더반 앞바다', boosts: ['더반', '리차즈베이', '콰줄루'] },
      { from: 'durban', to: 'capetown', nm: 210, bearing: 242, spot: '희망봉 여울 낚시터 · 케이프타운 앞바다', boosts: ['케이프타운', '희망봉'] },
    ],
    southatlantic: [
      { from: 'sthelena', to: 'fernando', nm: 62, bearing: 312, spot: '남대서양 낚시터 · 페르난두 지 노로냐 앞바다', boosts: ['페르난두', '노로냐'] },
      { from: 'fernando', to: 'recife', nm: 16, bearing: 196, spot: '헤시피 방파제 낚시터 · 보아 비아젬 앞바다', boosts: ['헤시피', '레시피', '올린다'] },
    ],
    caribbean: [
      { from: 'grenada', to: 'stlucia', nm: 112, bearing: 12, spot: '세인트루시아 피통 산 여울 낚시터 · 카리브 산호초', boosts: ['세인트루시아', '피통', '카리브'] },
      { from: 'stlucia', to: 'panama', nm: 1240, bearing: 282, spot: '산블라스 라군 낚시터 · 파나마 운하 앞바다', boosts: ['파나마', '산블라스', '쿠나'] },
    ],
    eastpacific: [
      { from: 'balboa', to: 'galapagos', nm: 890, bearing: 200, spot: '동태평양 사파이어 여울 낚시터 · 갈라파고스 앞바다', boosts: ['갈라파고스', '적도', '동태평양'] },
      { from: 'galapagos', to: 'marquesas', nm: 2880, bearing: 255, spot: '마르키즈 화산섬 앞바다 낚시터 · 동태평양 대양', boosts: ['마르키즈', '누쿠히바', '태평양'] },
    ],
    southpacific: [
      { from: 'borabora', to: 'tonga', nm: 1080, bearing: 253, spot: '남태평양 터콰이즈 라군 낚시터 · 보라보라 앞바다', boosts: ['보라보라', '터콰이즈', '남태평양'] },
      { from: 'tonga', to: 'fiji', nm: 420, bearing: 78, spot: '피지 마마누다 산호초 낚시터 · 난디 앞바다', boosts: ['피지', '난디', '마마누다'] },
    ],
    homecoming: [
      { from: 'darwin', to: 'lombok', nm: 880, bearing: 286, spot: '다윈 맹그로브 바라문디 낚시터 · 호주 북부 앞바다', boosts: ['다윈', '바라문디', '호주'] },
      { from: 'lombok', to: 'philippines', nm: 1120, bearing: 12, spot: '팔라완 카르스트 낚시터 · 술루해 앞바다', boosts: ['팔라완', '필리핀', '카르스트'] },
    ],
  };
  const LEGS = LEGS_BY_REGION.jeju.slice();
  const MILK_RUN = [
    { no: 1, name: '제주 앞바다', sub: '제주항→성산포→추자도' },
    { no: 2, name: '오키나와 산호 바다', sub: '나하항→자마미섬→이시가키섬' },
    { no: 3, name: '타이완 해협', sub: '화롄항→지룽항→타이베이' },
    { no: 4, name: '남중국해', sub: '다낭→호이안→리썬섬' },
    { no: 5, name: '인도양', sub: '포트루이스→레위니옹→노시베' },
    { no: 6, name: '남아프리카', sub: '리차즈베이→더반→케이프타운' },
    { no: 7, name: '남대서양', sub: '세인트헬레나→페르난두지노로냐→헤시피' },
    { no: 8, name: '카리브해', sub: '그레나다→세인트루시아→파나마' },
    { no: 9, name: '동태평양', sub: '파나마운하→갈라파고스→마르키즈' },
    { no: 10, name: '남태평양', sub: '보라보라→통가→피지' },
    { no: 11, name: '귀항 엔딩', sub: '다윈→롬복→필리핀→제주' },
  ];
  // 선실 요리 — 항해 중인 해역의 현지 레시피만 나온다 (1구간 제주 / 2구간 오키나와 / 3구간 타이완).
  // 계산 규칙은 기존과 동일: fish=잡은 물고기 소모, food=식량 소모, water=수분 변화(+보급/-소모), stress=스트레스 감소.
  const RECIPES_BY_REGION = {
    jeju: [
      { id: 'mauguk', name: '🍲 옥돔 미역국', desc: '잡은 물고기 1마리 · 🐟 식량 -8 · 💧 +2', fish: 1, food: 8, stress: 24, water: 2 },
      { id: 'mulhoe', name: '🍣 제주 물회', desc: '잡은 물고기 1마리 · 🐟 식량 -10 · 💧 +6', fish: 1, food: 10, stress: 20, water: 6 },
      { id: 'ramen', name: '🍜 해물 라면', desc: '🐟 식량 -14 · 💧 -3', fish: 0, food: 14, stress: 16, water: -3 },
      { id: 'salad', name: '🥗 감귤 샐러드', desc: '🐟 식량 -4', fish: 0, food: 4, stress: 10, water: 0 },
    ],
    okinawa: [
      { id: 'okisoba', name: '🍜 오키나와 소바', desc: '🐟 식량 -12 · 💧 +2', fish: 0, food: 12, stress: 18, water: 2 },
      { id: 'goya', name: '🥗 고야 참푸루', desc: '🐟 식량 -6 · 💧 +1', fish: 0, food: 6, stress: 15, water: 1 },
      { id: 'shikuwasa', name: '🍹 시콰사 에이드', desc: '🐟 식량 -2 · 💧 +14', fish: 0, food: 2, stress: 12, water: 14 },
      { id: 'okisashimi', name: '🍣 오키나와 사시미 정식', desc: '잡은 물고기 1마리 · 🐟 식량 -10 · 💧 +4', fish: 1, food: 10, stress: 22, water: 4 },
    ],
    taiwan: [
      { id: 'luroufan', name: '🍚 루로우판', desc: '🐟 식량 -14 · 💧 -2', fish: 0, food: 14, stress: 20, water: -2 },
      { id: 'jilungdumpling', name: '🥟 지룽 만두', desc: '🐟 식량 -9 · 💧 -1', fish: 0, food: 9, stress: 15, water: -1 },
      { id: 'bubbletea', name: '🧋 우롱 버블티', desc: '🐟 식량 -3 · 💧 +12', fish: 0, food: 3, stress: 12, water: 12 },
      { id: 'taiwanseafood', name: '🍲 타이완 해물탕', desc: '잡은 물고기 1마리 · 🐟 식량 -12 · 💧 +6', fish: 1, food: 12, stress: 26, water: 6 },
    ],
    southchinasea: [
      { id: 'pho', name: '🍜 베트남 쌀국수(퍼)', desc: '🐟 식량 -10 · 💧 +4', fish: 0, food: 10, stress: 22, water: 4 },
      { id: 'banhmi', name: '🥖 다낭 반미', desc: '🐟 식량 -8', fish: 0, food: 8, stress: 18, water: 0 },
      { id: 'caucasua', name: '☕ 연유 아이스커피(카페 쓰어다)', desc: '🐟 식량 -2 · 💧 +2', fish: 0, food: 2, stress: 14, water: 2 },
      { id: 'seafoodlau', name: '🍲 해물 러우(베트남 핫팟)', desc: '잡은 물고기 1마리 · 🐟 식량 -8 · 💧 +4', fish: 1, food: 8, stress: 26, water: 4 },
    ],
    indian: [
      { id: 'fishcurry', name: '🍛 모리셔스 피시 커리', desc: '잡은 물고기 1마리 · 🐟 식량 -10 · 💧 +3', fish: 1, food: 10, stress: 26, water: 3 },
      { id: 'coconutshrimp', name: '🍤 인도양 코코넛 새우', desc: '🐟 식량 -12 · 💧 +2', fish: 0, food: 12, stress: 20, water: 2 },
      { id: 'vanillamango', name: '🥭 바닐라 망고 샐러드', desc: '🐟 식량 -4 · 💧 +6', fish: 0, food: 4, stress: 14, water: 6 },
      { id: 'madagrill', name: '🦞 마다가스카르 해물 구이', desc: '잡은 물고기 1마리 · 🐟 식량 -9 · 💧 +4', fish: 1, food: 9, stress: 28, water: 4 },
    ],
    southafrica: [
      { id: 'bunnychow', name: '🍛 버니차우(더반 커리)', desc: '🐟 식량 -14 · 💧 -2', fish: 0, food: 14, stress: 26, water: -2 },
      { id: 'braai', name: '🔥 브라이 해물 구이', desc: '잡은 물고기 1마리 · 🐟 식량 -10 · 💧 +3', fish: 1, food: 10, stress: 28, water: 3 },
      { id: 'capefishchips', name: '🍟 케이프 피시앤칩스', desc: '잡은 물고기 1마리 · 🐟 식량 -9 · 💧 +2', fish: 1, food: 9, stress: 22, water: 2 },
      { id: 'rooibos', name: '🫖 루이보스 아이스티', desc: '🐟 식량 -2 · 💧 +10', fish: 0, food: 2, stress: 14, water: 10 },
    ],
    southatlantic: [
      { id: 'moqueca', name: '🦐 모케카(브라질 해물 스튜)', desc: '잡은 물고기 1마리 · 🐟 식량 -10 · 💧 +4', fish: 1, food: 10, stress: 28, water: 4 },
      { id: 'acaraje', name: '🧆 아카라제(브라질 콩튀김)', desc: '🐟 식량 -13 · 💧 -1', fish: 0, food: 13, stress: 24, water: -1 },
      { id: 'acaibowl', name: '🫐 아사이 볼', desc: '🐟 식량 -4 · 💧 +8', fish: 0, food: 4, stress: 16, water: 8 },
      { id: 'caipirinha', name: '🍋 카이피리냐(무알콜 라임 에이드)', desc: '🐟 식량 -2 · 💧 +14', fish: 0, food: 2, stress: 14, water: 14 },
    ],
    caribbean: [
      { id: 'oildown', name: '🥥 오일다운(그레나다 코코넛 향신료 스튜)', desc: '🐟 식량 -12 · 💧 +3', fish: 0, food: 12, stress: 28, water: 3 },
      { id: 'jerk', name: '🍗 카리브 저크 치킨 & 생선', desc: '잡은 물고기 1마리 · 🐟 식량 -10 · 💧 +2', fish: 1, food: 10, stress: 30, water: 2 },
      { id: 'ceviche', name: '🐟 파나마 세비체', desc: '잡은 물고기 1마리 · 🐟 식량 -7 · 💧 +5', fish: 1, food: 7, stress: 24, water: 5 },
      { id: 'mangopunch', name: '🥭 망고 라임 펀치', desc: '🐟 식량 -3 · 💧 +13', fish: 0, food: 3, stress: 16, water: 13 },
    ],
    eastpacific: [
      { id: 'sancocho', name: '🍲 파나마 산코초(닭고기·생선 뿌리 스튜)', desc: '🐟 식량 -12 · 💧 +3', fish: 0, food: 12, stress: 28, water: 3 },
      { id: 'galapagoshceviche', name: '🐟 갈라파고스 세비체', desc: '잡은 물고기 1마리 · 🐟 식량 -7 · 💧 +5', fish: 1, food: 7, stress: 26, water: 5 },
      { id: 'poissoncru', name: '🥥 폴리네시아 포아송 크뤼(코코넛 라임 마리네)', desc: '잡은 물고기 1마리 · 🐟 식량 -6 · 💧 +8', fish: 1, food: 6, stress: 28, water: 8 },
      { id: 'breadfruit', name: '🍞 구운 브레드프루트(우무)', desc: '🐟 식량 -8 · 💧 +2', fish: 0, food: 8, stress: 18, water: 2 },
    ],
    southpacific: [
      { id: 'tahitianpoisson', name: '🐟 타히티 포아송 크뤼(코코넛 라임 마리네)', desc: '잡은 물고기 1마리 · 🐟 식량 -6 · 💧 +8', fish: 1, food: 6, stress: 28, water: 8 },
      { id: 'otaika', name: '🥥 통가 오타 이카(코코넛 밀크 생선 샐러드)', desc: '잡은 물고기 1마리 · 🐟 식량 -7 · 💧 +6', fish: 1, food: 7, stress: 28, water: 6 },
      { id: 'kokoda', name: '🍋 피지 코코다(코코넛 라임 생선 절임)', desc: '잡은 물고기 1마리 · 🐟 식량 -8 · 💧 +5', fish: 1, food: 8, stress: 30, water: 5 },
      { id: 'taro', name: '🍠 구운 타로 & 코코넛', desc: '🐟 식량 -10 · 💧 +2', fish: 0, food: 10, stress: 20, water: 2 },
    ],
    homecoming: [
      { id: 'darwinbarramundi', name: '🐟 다윈 바라문디 그릴', desc: '잡은 물고기 1마리 · 🐟 식량 -10 · 💧 +4', fish: 1, food: 10, stress: 30, water: 4 },
      { id: 'nasigoreng', name: '🍛 롬복 나시고렝', desc: '🐟 식량 -12 · 💧 +2', fish: 0, food: 12, stress: 24, water: 2 },
      { id: 'sinigang', name: '🍲 필리핀 시니강(신맛 생선 수프)', desc: '잡은 물고기 1마리 · 🐟 식량 -10 · 💧 +8', fish: 1, food: 10, stress: 30, water: 8 },
      { id: 'jeonbokjuk', name: '🥣 귀항 기념 제주 전복죽', desc: '🐟 식량 -8 · 💧 +4', fish: 0, food: 8, stress: 34, water: 4 },
    ],
  };
  const recipesFor = (region) => RECIPES_BY_REGION[region] || RECIPES_BY_REGION.jeju;

  const DAY_PHASES = ['sunset', 'night', 'day'];
  const PHASE_KO = { sunset: '노을', night: '밤', day: '낮' };
  const PHASE_ICON = { sunset: '🔥', night: '🌙', day: '☀️' };

  const GUIDE = [
    ['시선 360°', '화면을 드래그해 빙글빙글 둘러봅니다. 더블탭이나 🎯로 정면 복귀.'],
    ['타륜 조타', '타륜을 실제 핸들처럼 빙글 돌리거나 ←/→ 키를 누르면 배가 돌아요 — 시계방향(오른쪽)으로 돌리면 우회전, 반시계(왼쪽)로 돌리면 좌회전!'],
    ['T자 기어 손잡이', '오른쪽 아래 T자 손잡이를 위로 끌면 전진, 아래로 끌면 후진이에요. 만지는 동안 투명한 5단 패널(빠름·보통·정지·보통·빠름)이 떠서 지금 단이 보이고, 손을 떼면 다시 손잡이만 남아요. 패널을 직접 탭하거나 W/S(↑/↓) 키로도 한 단씩!'],
    ['닻·정박', '항구 근처에서 닻을 내리면 입항! 도장이 찍히고 지도에 영구 저장돼요.'],
    ['낚시', '🎣 낚시 → 민트 구간에서 3번 성공하면 1마리 획득. 놓쳐도 잃는 건 0!'],
    ['수영', '🏊 배 옆 푸른 바다로 다이빙 — 숨 게이지가 바닥나면 자연스럽게 배로 돌아와요.'],
    ['생활', '🧭 생활에서 항해 지도·무전기 예보·요리·사진·수면을 챙겨요.'],
    ['밤바다', '🌙 밤에는 야광 물결과 별빛, 등대 불빛이 반짝여요.'],
    ['돛 펴기·접기', '오른쪽 ⛵ 아이콘을 누르면 돛이 펴지고 접혀요. 손 올리면 말풍선으로 이름이 떠요.'],
    ['섬 상륙 산책', '항구에서 ⚓ 닻을 내리면 🏝️ 내리기 버튼이 나타나요. 내려서 빛나는 링 4곳을 체험하면 지도에 ✕ 정복 도장이 찍혀요!'],
  ];

  const STORE_KEY = 'yachtWorld3D_v1';
  const OKI_KEY = 'yachtWorld3D_oki_v1';
  const TW_KEY = 'yachtWorld3D_tw_v1';
  const SCS_KEY = 'yachtWorld3D_scs_v1';
  const INDIAN_KEY = 'yachtWorld3D_ind_v1';
  const SA_KEY = 'yachtWorld3D_za_v1';
  const SAT_KEY = 'yachtWorld3D_sa_v1';
  const CB_KEY = 'yachtWorld3D_cb_v1';
  const EPAC_KEY = 'yachtWorld3D_epac_v1';
  const SPAC_KEY = 'yachtWorld3D_spac_v1';
  const HOME_KEY = 'yachtWorld3D_home_v1';
  const keyFor = (region) => region === 'okinawa' ? OKI_KEY : (region === 'taiwan' ? TW_KEY : (region === 'southchinasea' ? SCS_KEY : (region === 'indian' ? INDIAN_KEY : (region === 'southafrica' ? SA_KEY : (region === 'southatlantic' ? SAT_KEY : (region === 'caribbean' ? CB_KEY : (region === 'eastpacific' ? EPAC_KEY : (region === 'southpacific' ? SPAC_KEY : (region === 'homecoming' ? HOME_KEY : STORE_KEY)))))))));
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
  const btnSound = $('#btnSound'), soundIcon = $('#soundIcon'), btnAnchor = $('#btnAnchor');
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
  const hudIsland = $('#hudIsland'), islandChip = $('#islandChip'), islandCoord = $('#islandCoord'), islandNear = $('#islandNear'), islandHint = $('#islandHint'), islandCine = $('#islandCine'), islandPad = $('#islandPad'), btnIslandAction = $('#btnIslandAction'), btnBackBoat = $('#btnBackBoat');
  const dockCta = $('#dockCta'), btnLand = $('#btnLand'), landLabel = $('#landLabel'), btnVictoryReport = $('#btnVictoryReport'), btnDockNow = $('#btnDockNow'), dockNowLabel = $('#dockNowLabel');
  const throttleEl = $('#throttle'), thrGrip = $('#thrGrip'), thrBase = $('#thrBase'), thrPanel = $('#thrPanel'), thrRows = $('#thrRows');
  const evChoices = $('#evChoices');
  const btnArriveLand = $('#btnArriveLand'), btnArriveVictory = $('#btnArriveVictory'), btnVictoryLand = $('#btnVictoryLand');
  const victoryEyebrow = $('#victoryEyebrow'), victoryTitle = $('#victoryTitle'), victoryLede = $('#victoryLede'), btnVictoryOki = $('#btnVictoryOki'), victoryNextNote = $('#victoryNextNote');
  const endingExtra = $('#endingExtra'), endingConfetti = $('#endingConfetti'), btnEndingJeju = $('#btnEndingJeju'), btnEndingMap = $('#btnEndingMap'), btnEndingBonus = $('#btnEndingBonus');
  const endingTrophy = $('#endingTrophy'), souvenirShelf = $('#souvenirShelf');
  const regionSwitch = $('#regionSwitch'), codexFilter = $('#codexFilter'), titleEyebrow = $('#titleEyebrow'), titleRoute = $('#titleRoute');

  /* ---------------------------------------------------------------- state */
  const S = {
    started: false, phase: 'title', region: 'jeju',
    x: TITLE.x, z: TITLE.z, heading: TITLE.heading,
    speed: 0, throttle: 0, anchor: false, sailOpen: true, rudder: 0,
    dayIdx: 0,
    water: 82, food: 64, stress: 34,
    friends: {}, specials: {}, visited: {}, visitOrder: 0, fishStock: 0, gear: 0, islandDone: {}, hints: {},
    track: [], logs: [], catches: 0, attempts: 0, swims: 0, cooked: 0, photos: 0,
    clock: 17 * 60 + 20, distanceNm: 0, muted: false,
    tourMedal: null,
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
    modalOpen: false, lifeOpen: false, bigTab: 'codex', codexRegion: null,
    lookDrag: null, wheelDragging: false, wheelMode: null, wheelCx: 0, wheelCy: 0, wheelPrevAng: 0, wheelX0: 0, wheelR0: 0, keys: { left: false, right: false },
    recenter: false, doubleTap: 0,
    hintTimer: 0, saveTimer: 0, hudAcc: 0, mapAcc: 0, trackAcc: 0,
    dockHintId: null, portDismissed: {}, landToastCd: 0,
    warnWater: false, warnFood: false, anchorHint: false, lastBoundToast: -9,
    nightGaze: 0, nightGazedToast: false, nightLogged: false, photoShown: null,
    piCine: { active: false, t: 0, soft: false },
    thr: null,
    sinceSharkCasts: 0,   // v9: 상어 예약 캐스팅 이후 지나간 캐스팅 수(쿨다운용)
    freeze: false,
    fps: 0, _fpsAcc: 0, _fpsN: 0,
  };

  const FISHING = {
    active: false, phase: 'idle', fish: null, marker: 0, dir: 1, speed: 0.8,
    zoneStart: 0.4, zoneEnd: 0.62, combo: 0, waitT: 0, t: 0, activeT: 0,
    lookYaw: 0, lookPitch: 0, dip: 0, shark: null, sharkT: 0, sharkLeave: 0, sharkTimer: 0,
    sharkWillSpawn: false,   // v9: 이번 캐스팅에 상어가 예약됐는지(캐스팅마다 18% 확률·2회 연속 금지)
  };
  const SHARK_CHANCE = 0.18;            // 캐스팅당 상어 등장 확률(예약 시)
  const SHARK_MIN_GAP_CASTS = 1;        // 상어가 예약된 캐스팅 뒤 최소 1번은 조용히 지나가야 다음 상어 가능(=연속 2회 금지)

  const SWIM = {
    t: 0, roamT: 0, ox: 100, cx: 0, cy: -1.7, cz: 0, ay: 0, yaw: 0, pitch: -0.15, roll: 0,
    ax: 0, az: 0, turtleMet: false, diving: true, wsSeeT: 0, spSeeT: 0, dgSeeT: 0, mantaSeeT: 0, orcaSeeT: 0, seaturtleSeeT: 0, hammerheadSeeT: 0, swordfishSeeT: 0, sailfishSeeT: 0, tunaSeeT: 0,
  };

  const ISLAND = {
    portId: null, x: 0, z: 0, yaw: 0, pitch: 0, bob: 0, walkT: 0, moving: 0,
    move: { f: false, b: false, l: false, r: false },
    keys: { f: false, b: false, l: false, r: false },
    heal: { active: false, t: 0, dur: 4.6, done: false, aimYaw: 0, aimPitch: 0.08, already: false },
    cineY: 0, night: false,
    nearest: null, hintT: 0,
  };

  // 섬 산책 입력 해제 안전장치 — 버튼(포인터)·키보드·전역 이벤트가 꼬여 "혼자 계속 걷는" 상태를 절대 남기지 않는다.
  function releaseIslandPad(pid, type) {
    if (!islandPad) return;
    $$('.pad-btn', islandPad).forEach(b => {
      if (b._padPid == null) { b.classList.remove('on'); return; }
      if (pid != null && b._padPid !== pid) return;
      if (pid == null && type && b._padType && b._padType !== type) return;
      b._padPid = null; b._padType = null; b.classList.remove('on');
      if (b.dataset.move) ISLAND.move[b.dataset.move] = false;
    });
  }
  function clearIslandInput() {
    ISLAND.move = { f: false, b: false, l: false, r: false };
    ISLAND.keys = { f: false, b: false, l: false, r: false };
    RT.keys.left = false; RT.keys.right = false;
    if (islandPad) $$('.pad-btn', islandPad).forEach(b => { b._padPid = null; b._padType = null; b.classList.remove('on'); });
  }

  /* ---------------------------------------------------------------- storage */
  function save() {
    try {
      const data = {
        v: 1, region: S.region, started: S.started, x: +S.x.toFixed(1), z: +S.z.toFixed(1), heading: +S.heading.toFixed(1),
        sailOpen: S.sailOpen, water: +S.water.toFixed(1), food: +S.food.toFixed(1), stress: +S.stress.toFixed(1),
        dayIdx: S.dayIdx, friends: S.friends, specials: S.specials, visited: S.visited, visitOrder: S.visitOrder,
        fishStock: S.fishStock, track: S.track.slice(-220), logs: S.logs.slice(-70), catches: S.catches, attempts: S.attempts,
        swims: S.swims, cooked: S.cooked, photos: S.photos, clock: +S.clock.toFixed(1), distanceNm: +S.distanceNm.toFixed(2),
        muted: S.muted, islandDone: S.islandDone, hints: S.hints, tourMedal: S.tourMedal || null, savedAt: Date.now(),
      };
      localStorage.setItem(keyFor(S.region), JSON.stringify(data));
      saveCodex();
    } catch (e) { /* storage may be unavailable or full */ }
  }
  function readSave(region) {
    try {
      const raw = localStorage.getItem(keyFor(region || S.region));
      if (!raw) return null;
      const d = JSON.parse(raw);
      if (!d || d.v !== 1 || !d.started) return null;
      return d;
    } catch (e) { return null; }
  }
  function applySaved(d, region) {
    if (region) S.region = region;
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
    S.islandDone = (d.islandDone && typeof d.islandDone === 'object') ? d.islandDone : {};
    S.hints = (d.hints && typeof d.hints === 'object') ? d.hints : {};
    S.clock = +d.clock || (17 * 60 + 20); S.distanceNm = +d.distanceNm || 0; S.muted = !!d.muted;
    S.tourMedal = (d.tourMedal && typeof d.tourMedal === 'object') ? d.tourMedal : (S.tourMedal || null);
    S.speed = 0; S.throttle = 0; S.gear = 0; S.anchor = false; S.rudder = 0; S.lookYaw = 0; S.lookPitch = 0;
  }
  const CODEX_KEY = 'yachtWorld3D_codex_v1';
  function readCodex() { try { const raw = localStorage.getItem(CODEX_KEY); const d = raw ? JSON.parse(raw) : null; return (d && typeof d === 'object') ? d : null; } catch (e) { return null; } }
  function saveCodex() { try { localStorage.setItem(CODEX_KEY, JSON.stringify({ friends: S.friends, specials: S.specials })); } catch (e) { /* ignore */ } }
  function mergeCodex() {
    const c = readCodex(); if (!c) return;
    for (const k in (c.friends || {})) S.friends[k] = Math.max(S.friends[k] || 0, c.friends[k] | 0);
    for (const k in (c.specials || {})) S.specials[k] = S.specials[k] || c.specials[k];
  }

  /* ---------------------------------------------------------------- region (2구간 · 오키나와 ↔ 1구간 · 제주) */
  const REGION_CHROME = {
    jeju: { eyebrow: '제주항 · 첫 출항 · 1인칭 3D 항해', route: '<span>제주항</span><i></i><span>성산포</span><i></i><span>추자도</span>' },
    okinawa: { eyebrow: '오키나와 · 2구간 출항 · 1인칭 3D 항해', route: '<span>나하항</span><i></i><span>자마미섬</span><i></i><span>이시가키섬</span>' },
    taiwan: { eyebrow: '타이완 해협 · 3구간 출항 · 1인칭 3D 항해', route: '<span>화롄항</span><i></i><span>지룽항</span><i></i><span>타이베이(단수이)</span>' },
    southchinasea: { eyebrow: '남중국해 · 4구간 출항 · 1인칭 3D 항해', route: '<span>다낭항</span><i></i><span>호이안(참섬)</span><i></i><span>리썬섬</span>' },
    indian: { eyebrow: '인도양 · 5구간 출항 · 1인칭 3D 항해', route: '<span>포트루이스</span><i></i><span>레위니옹</span><i></i><span>노시베</span>' },
    southafrica: { eyebrow: '남아프리카 · 6구간 출항 · 1인칭 3D 항해', route: '<span>리차즈베이</span><i></i><span>더반</span><i></i><span>케이프타운</span>' },
    southatlantic: { eyebrow: '남대서양 · 7구간 출항 · 1인칭 3D 항해', route: '<span>세인트헬레나</span><i></i><span>페르난두 지 노로냐</span><i></i><span>헤시피</span>' },
    caribbean: { eyebrow: '카리브해 · 8구간 출항 · 1인칭 3D 항해', route: '<span>그레나다</span><i></i><span>세인트루시아</span><i></i><span>파나마(산블라스)</span>' },
    eastpacific: { eyebrow: '동태평양 · 9구간 출항 · 1인칭 3D 항해', route: '<span>발보아(파나마운하)</span><i></i><span>갈라파고스</span><i></i><span>마르키즈(누쿠히바)</span>' },
    southpacific: { eyebrow: '남태평양 · 10구간 출항 · 1인칭 3D 항해', route: '<span>보라보라</span><i></i><span>통가(바바우)</span><i></i><span>피지(난디)</span>' },
    homecoming: { eyebrow: '귀항 항로 · 11구간 출항 · 1인칭 3D 항해', route: '<span>다윈</span><i></i><span>롬복</span><i></i><span>팔라완(필리핀)</span><i></i><span>제주 귀항</span>' },
  };
  function applyRegionChrome() {
    const r = S.region, stg = STAGE_NO[r];
    const ch = REGION_CHROME[r] || REGION_CHROME.jeju;
    if (titleEyebrow) titleEyebrow.textContent = ch.eyebrow;
    if (titleRoute) titleRoute.innerHTML = ch.route;
    if (btnVictoryReport) btnVictoryReport.textContent = `🎉 ${stg}구간 완주 보기`;
    if (btnArriveVictory) btnArriveVictory.textContent = `🎉 ${stg}구간 완주 보기`;
    if (regionSwitch) {
      regionSwitch.querySelectorAll('.rs-btn').forEach(b => {
        const on = b.dataset.region === r;
        b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
      });
    }
    if (document.body) document.body.dataset.region = r;
  }
  function applyRegionBindings(region) {
    S.region = region;
    PORTS.splice(0, PORTS.length, ...PORT_SETS[region]);
    REEFS.splice(0, REEFS.length, ...REEF_SETS[region]);
    LEGS.splice(0, LEGS.length, ...LEGS_BY_REGION[region]);
    // 남아프리카는 서늘하고 드라마틱한 '짙은 파도' — 남반구 대륙의 바람이 더 세다 (다른 해역은 기존 11kt) / 남대서양은 적도 무역풍 14kt
    RT.windBase = region === 'southafrica' ? 15 : (region === 'southatlantic' ? 14 : ((region === 'caribbean' || region === 'eastpacific' || region === 'southpacific') ? 13 : 11));
    if (YW.setRegion) YW.setRegion(region);
    if (W && W.setIslandActive) W.setIslandActive(null);
    RT.codexRegion = null;      // 해역을 바꾸면 도감 탭도 새 해역을 기본으로
    applyRegionChrome();
  }
  function resetRegionState(region) {
    const t = REGION_TITLE[region];
    S.started = false;
    S.x = t.x; S.z = t.z; S.heading = t.heading; S.speed = 0; S.throttle = 0; S.gear = 0; S.rudder = 0; S.anchor = false; S.sailOpen = true;
    S.dayIdx = REGION_DAY0[region]; S.clock = REGION_CLOCK0[region] || 17 * 60 + 20;
    S.water = 82; S.food = 64; S.stress = 34; S.lookYaw = 0; S.lookPitch = 0;
    S.visited = {}; S.visitOrder = 0; S.track = [[t.x, t.z]]; S.distanceNm = 0;
    S.islandDone = {}; S.fishStock = 0;
    S.catches = 0; S.attempts = 0; S.swims = 0; S.cooked = 0; S.photos = 0;
    S.logs = []; S.hints = {};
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
    water() {
      for (let i = 0; i < 4; i++) tone({ f: 520 + i * 140, f2: 880 + i * 120, t: i * 0.08, d: 0.22, type: 'sine', g: 0.06 });
      noise({ d: 0.5, g: 0.08, freq: 900, type: 'bandpass', q: 0.7 });
    },
    foodChime() {
      [523.25, 659.25, 880].forEach((f, i) => tone({ f, t: i * 0.07, d: 0.28, type: 'triangle', g: 0.09 }));
      noise({ t: 0.05, d: 0.16, g: 0.05, freq: 2400, type: 'highpass' });
    },
    campfire() {
      noise({ d: 1.6, g: 0.08, freq: 1600, type: 'bandpass', q: 0.4 });
      tone({ f: 146.8, d: 1.8, type: 'sine', g: 0.05 });
      tone({ f: 220, t: 0.3, d: 1.6, type: 'sine', g: 0.04 });
    },
    healSound(portId) {
      for (let i = 0; i < 3; i++) noise({ t: i * 1.4, d: 1.3, g: 0.06 + i * 0.01, freq: 520 + i * 120, type: 'lowpass', q: 0.5 });
      if (portId === 'chuja') {
        for (let i = 0; i < 12; i++) noise({ t: 0.1 + i * 0.34, d: 0.08, g: 0.05 + (i % 3) * 0.02, freq: 1500 + (i % 4) * 400, type: 'bandpass', q: 0.6 });
        [196, 261.63, 329.63].forEach((f, i) => tone({ f, t: 0.4 + i * 0.35, d: 2.6, type: 'sine', g: 0.045 }));
      } else {
        [261.63, 329.63, 392].forEach((f, i) => tone({ f, t: i * 0.5, d: 2.8, type: 'sine', g: 0.045 }));
      }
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
    if (f.kind === 'whaleshark') {
      // 고래상어 전용 SVG — 넓고 납작한 머리 + 흰 물방울 무늬 + 연한 격자무늬가 한눈에 보이게
      return `${open}
        <defs><clipPath id="${id}"><path d="M14 20 C17 12 27 7.6 38 8 C48 8.4 58 11.4 61.6 16.4 C62.8 18 62.8 21 61.6 23 C58 28.6 48 31.4 38 31.6 C27 32 17 28 14 20 Z"/></clipPath></defs>
        <path d="M15 20 C9 15 6 8.4 3.4 2.8 C6.4 9 8.4 15 11.6 19.2 C8.4 22.6 6.4 29.4 3.4 36.4 C6 30 9 24.4 15 21.4 Z" fill="${fi}"/>
        <path d="M31 9.2 Q36.5 1.2 42.5 8.6 Q37 7.4 31 9.2 Z" fill="${fi}"/>
        <path d="M44 25.5 C50 30.4 56 32.2 62 30.6 C56.6 34.4 47 31.6 41 26 Z" fill="${fi}" opacity=".9"/>
        <path d="M14 20 C17 12 27 7.6 38 8 C48 8.4 58 11.4 61.6 16.4 C62.8 18 62.8 21 61.6 23 C58 28.6 48 31.4 38 31.6 C27 32 17 28 14 20 Z" fill="${b}"/>
        <g clip-path="url(#${id})">
          <ellipse cx="39" cy="29.4" rx="23" ry="9.2" fill="${be}"/>
          <g stroke="#bfe8ff" stroke-width=".9" opacity=".55" fill="none">
            <path d="M23 8 V30 M31 7 V31 M39 7 V32 M47 7.4 V32 M55 9 V31"/>
            <path d="M14 17.6 Q38 13.8 62 17.4 M14 22.6 Q38 20.2 62 22.4"/>
          </g>
          <g fill="#ffffff">
            <circle cx="21" cy="14.6" r="1.3"/><circle cx="27" cy="11.8" r="1.5"/><circle cx="33.4" cy="11" r="1.3"/><circle cx="39.6" cy="11.2" r="1.5"/><circle cx="45.6" cy="12" r="1.3"/><circle cx="51.4" cy="13" r="1.5"/>
            <circle cx="24.4" cy="19.2" r="1.1"/><circle cx="31" cy="16.2" r="1.3"/><circle cx="37.2" cy="16" r="1.2"/><circle cx="43.4" cy="16.6" r="1.3"/><circle cx="49.4" cy="17.4" r="1.2"/><circle cx="55" cy="18.4" r="1.1"/>
            <circle cx="27.4" cy="23.4" r=".9"/><circle cx="34" cy="20.8" r="1.1"/><circle cx="40.4" cy="21" r="1"/><circle cx="46.4" cy="21.4" r="1.1"/>
          </g>
        </g>
        <path d="M61.8 17.2 Q63.4 19.2 62.4 21.2" fill="none" stroke="${fi}" stroke-width="1.1" opacity=".75"/>
        <path d="M62 21.2 Q57 21.8 52.4 22.8" fill="none" stroke="#0f2238" stroke-width="1.3" stroke-linecap="round" opacity=".75"/>
        ${eyeAt(56.4, 15.4, 1.8)}
      </svg>`;
    }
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
    if (f.kind === 'marlin') {
      return `${open}
        <path d="M9 31 C4 27 2 21 2.5 14 C6 19 9 22 13 25 C10 21 9.5 16 10.5 11 C14 18 16 26 9 31 Z" fill="${fi}"/>
        <path d="M22 9.5 Q30 0.5 41 8.5 Q32 7.4 24 12 Z" fill="${fi}"/>
        <path d="M8 29 C13 17 26 8.5 41 9.5 C50 10.2 55 14 57.5 19.2 L57.5 22 C55 15.8 50 12.8 42 12.8 C28 12.8 17 22 8 29 Z" fill="${b}"/>
        <path d="M20 26 C28 20.5 37 17.5 46 17 C40 22 29 27.5 20 26 Z" fill="${be}" opacity=".9"/>
        <path d="M34 21.5 Q40 28 33.5 30 Q34.5 25 31 23 Z" fill="${fi}"/>
        <path d="M56 18.8 L63.5 21.4 L56 21.6 Z" fill="${fi}"/>
        <path d="M24 9.4 Q32 6.2 40 8.8" fill="none" stroke="#fff" stroke-width="1.2" opacity=".55"/>
        ${eyeAt(51, 15.4, 1.8)}
      </svg>`;
    }
    if (f.kind === 'flying') {
      // 날치: 날개 같은 큰 가슴지느러미를 펼친 모습
      return `${open}
        <path d="M9 22 C5 18 2.5 11.5 3.2 6 C6.4 11 9.4 15 13.2 18.4 C9.6 22 6.8 27.6 4 32.6 C3 27.4 5.2 24.2 9 22 Z" fill="${fi}"/>
        <path d="M31 19.6 C22 7.4 11.4 3.6 3.6 5.2 C11.6 9.2 19.6 15.6 25.6 23.6 Z" fill="${fi}" opacity=".92"/>
        <path d="M33 20.2 C36 9 45 2.6 55 4.2 C47 8 41 13.4 37 21.4 Z" fill="${fi}" opacity=".78"/>
        <path d="M27.4 21.6 C32 12.6 41 9.8 48.6 10.6 C55 11.4 59.4 15.8 61.2 20.4 C58 25 50 26.6 42 26.2 C36 26 30.4 24.6 27.4 21.6 Z" fill="${b}"/>
        <ellipse cx="42" cy="23.4" rx="14" ry="3.4" fill="${be}" opacity=".9"/>
        <path d="M33 24.6 Q38.5 30.4 32.4 31.8 Q33.4 27.4 30.4 25.4 Z" fill="${fi}"/>
        <path d="M36 12.4 Q45 12.6 54 17" fill="none" stroke="#ffffff" stroke-width="1.1" opacity=".5"/>
        ${eyeAt(35.2, 18.6, 2)}
        <path d="M58.6 21.8 q2 1 3.4 -0.4" fill="none" stroke="#1c2a32" stroke-width=".9" stroke-linecap="round" opacity=".6"/>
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
      case 'mahima':
        pattern = `<g fill="#ffe680" opacity=".78"><rect x="${G.cx - 14}" y="2" width="3.4" height="36"/><rect x="${G.cx - 6}" y="2" width="3.4" height="36"/><rect x="${G.cx + 2}" y="2" width="3.4" height="36"/><rect x="${G.cx + 10}" y="2" width="3.4" height="36"/></g><path d="M${G.cx - 18} 16 Q${G.cx} 11 ${G.cx + 18} 16" stroke="#0f6f7a" stroke-width="1.4" opacity=".55" fill="none"/>`;
        break;
      case 'butterfly':
        pattern = `<path d="M${G.cx - 8} 4 L${G.cx} 36" stroke="#fffbe6" stroke-width="4.6" opacity=".88" fill="none"/><circle cx="${G.cx + 12}" cy="${G.cy - 2}" r="2.2" fill="#1c2a32" opacity=".55"/><circle cx="${G.cx + 12}" cy="${G.cy - 2}" r="1" fill="#fff" opacity=".85"/>`;
        break;
      case 'box':
        pattern = `<g fill="#3a5a48" opacity=".55"><circle cx="${G.cx - 10}" cy="${G.cy - 3}" r="1.3"/><circle cx="${G.cx - 2}" cy="${G.cy - 5}" r="1.3"/><circle cx="${G.cx + 6}" cy="${G.cy - 3}" r="1.3"/><circle cx="${G.cx - 6}" cy="${G.cy + 3}" r="1.2"/><circle cx="${G.cx + 2}" cy="${G.cy + 4}" r="1.2"/><circle cx="${G.cx + 10}" cy="${G.cy + 2}" r="1.1"/></g>`;
        break;
      case 'clown':
        pattern = `<path d="M${G.cx - 9} 4 L${G.cx - 5} 36 M${G.cx + 4} 4 L${G.cx + 8} 36" stroke="#fff" stroke-width="4.4" fill="none" opacity=".95"/><path d="M${G.cx - 6.5} 4 L${G.cx - 2.5} 36 M${G.cx + 6.5} 4 L${G.cx + 10.5} 36" stroke="#1c2a32" stroke-width="1" fill="none" opacity=".45"/>`;
        break;
      case 'yellowfin':
        pattern = `<g fill="#ffd23e"><path d="M${G.cx - 12} 5 l7 2.4 l-7 2.8 Z"/><path d="M${G.cx - 3} 5 l7 2.4 l-7 2.8 Z"/><path d="M${G.cx + 6} 5 l7 2.4 l-7 2.8 Z"/></g><path d="M${G.cx - 18} ${G.cy + 1.4} H${G.cx + 19}" stroke="#ffd23e" stroke-width="2.2" opacity=".9" fill="none"/><path d="M${G.cx - 16} ${G.cy - 4.4} Q${G.cx} ${G.cy - 7.4} ${G.cx + 17} ${G.cy - 4.2}" stroke="#ffffff" stroke-width="1.5" opacity=".6" fill="none"/>`;
        break;
      case 'puffer':
        pattern = `<g fill="#1c2f52" opacity=".55"><circle cx="${G.cx - 10}" cy="${G.cy - 4}" r="1.9"/><circle cx="${G.cx - 3}" cy="${G.cy - 6.6}" r="1.7"/><circle cx="${G.cx + 5}" cy="${G.cy - 5}" r="1.9"/><circle cx="${G.cx + 11}" cy="${G.cy - 1}" r="1.6"/><circle cx="${G.cx - 6}" cy="${G.cy + 1.6}" r="1.6"/><circle cx="${G.cx + 2}" cy="${G.cy + 2.6}" r="1.5"/></g><g fill="#ffffff" opacity=".7"><circle cx="${G.cx - 7}" cy="${G.cy - 1}" r="1"/><circle cx="${G.cx + 1}" cy="${G.cy - 2.6}" r="1"/><circle cx="${G.cx + 8}" cy="${G.cy + 1.6}" r="1"/></g>`;
        break;
      case 'barra':
        pattern = `<path d="M${G.cx - 20} ${G.cy - 1.5} Q${G.cx} ${G.cy - 6} ${G.cx + 20} ${G.cy - 1.5}" stroke="#ffe8a8" stroke-width="2" opacity=".85" fill="none"/><g fill="#f2c94c" opacity=".75"><circle cx="${G.cx - 8}" cy="${G.cy + 1.6}" r="1.1"/><circle cx="${G.cx}" cy="${G.cy + 2.4}" r="1.1"/><circle cx="${G.cx + 8}" cy="${G.cy + 1.6}" r="1.1"/><circle cx="${G.cx + 3}" cy="${G.cy - 2.8}" r="1"/><circle cx="${G.cx - 5}" cy="${G.cy - 2.6}" r="1"/></g>`;
        break;
      case 'grouper':
        pattern = `<g fill="#3d2e20" opacity=".62"><circle cx="${G.cx - 11}" cy="${G.cy - 2}" r="2.3"/><circle cx="${G.cx - 2}" cy="${G.cy - 5}" r="2"/><circle cx="${G.cx + 7}" cy="${G.cy - 2}" r="2.4"/><circle cx="${G.cx - 6}" cy="${G.cy + 3}" r="1.9"/><circle cx="${G.cx + 3}" cy="${G.cy + 3}" r="2.1"/><circle cx="${G.cx + 11}" cy="${G.cy + 2}" r="1.5"/></g><g fill="#f0d9a8" opacity=".6"><circle cx="${G.cx - 7}" cy="${G.cy - 4}" r="1.1"/><circle cx="${G.cx + 2}" cy="${G.cy - 1}" r="1.2"/><circle cx="${G.cx + 9}" cy="${G.cy + 4}" r=".9"/></g>`;
        break;
      case 'parrot':
        pattern = `<g fill="#ff8fb0" opacity=".68"><path d="M${G.cx - 14} ${G.cy - 10} l6 20 l4 -1 l-6 -20 Z"/><path d="M${G.cx - 4} ${G.cy - 10} l6 20 l4 -1 l-6 -20 Z"/><path d="M${G.cx + 6} ${G.cy - 10} l6 20 l4 -1 l-6 -20 Z"/></g><path d="M${G.cx - 18} ${G.cy - 3.4} Q${G.cx} ${G.cy - 7} ${G.cx + 18} ${G.cy - 3.4}" stroke="#c8fff4" stroke-width="1.6" opacity=".7" fill="none"/>`;
        break;
      case 'napoleon':
        pattern = `<g fill="none" stroke="#7ff0dc" stroke-width="1.8" opacity=".72"><path d="M${G.cx - 18} ${G.cy - 4} q5 -3 10 0 t10 0 t10 0 t8 0"/><path d="M${G.cx - 18} ${G.cy + 1} q5 -3 10 0 t10 0 t10 0 t8 0"/><path d="M${G.cx - 18} ${G.cy + 6} q5 -3 10 0 t10 0 t10 0 t8 0"/></g>`;
        break;
      case 'redsnap':
        pattern = `<path d="M${G.cx - 18} ${G.cy - 2} Q${G.cx} ${G.cy - 7} ${G.cx + 18} ${G.cy - 2}" stroke="#ffd9c8" stroke-width="1.8" opacity=".75" fill="none"/><g fill="#ffe2d2" opacity=".65"><circle cx="${G.cx - 8}" cy="${G.cy + 1}" r="1.2"/><circle cx="${G.cx}" cy="${G.cy + 2.4}" r="1.3"/><circle cx="${G.cx + 8}" cy="${G.cy + 1}" r="1.2"/><circle cx="${G.cx + 3}" cy="${G.cy - 3.4}" r="1"/></g>`;
        break;
      case 'trevally':
        // 자이언트 트레발리: 은청 등 + 등옆의 작은 금빛 비늘 + 단단한 이마
        pattern = `<path d="M${G.cx - 18} ${G.cy - 4.6} Q${G.cx} ${G.cy - 8} ${G.cx + 18} ${G.cy - 4.4}" stroke="#ffe08a" stroke-width="1.8" opacity=".72" fill="none"/><g fill="#2f4a66" opacity=".5"><circle cx="${G.cx - 6}" cy="${G.cy - 3}" r="1.1"/><circle cx="${G.cx + 1}" cy="${G.cy - 4}" r="1.1"/><circle cx="${G.cx + 8}" cy="${G.cy - 3}" r="1.1"/></g><path d="M${G.cx + 14} ${G.cy - 6} Q${G.cx + 19} ${G.cy} ${G.cx + 17} ${G.cy + 6}" stroke="#d8e6f0" stroke-width="1.4" opacity=".65" fill="none"/>`;
        break;
      case 'redbelly':
        // 붉은배 나비고기: 눈을 가로지르는 검은 띠 + 몸통 흰 점
        pattern = `<path d="M${G.cx + 4} 2 L${G.cx + 11} 38" stroke="#1c2a32" stroke-width="4.2" opacity=".72" fill="none"/><g fill="#ffffff" opacity=".8"><circle cx="${G.cx - 12}" cy="${G.cy - 2}" r="1.5"/><circle cx="${G.cx - 5}" cy="${G.cy + 4}" r="1.5"/><circle cx="${G.cx - 2}" cy="${G.cy - 5}" r="1.3"/></g>`;
        break;
      case 'cobalt':
        // 코발트블루 탕: 먹빛 팔레트 무늬 + 밝은 파랑 옆줄
        pattern = `<path d="M${G.cx - 12} ${G.cy} Q${G.cx} ${G.cy - 6} ${G.cx + 4} ${G.cy - 2} Q${G.cx + 12} ${G.cy + 3} ${G.cx + 20} ${G.cy - 1}" stroke="#0c1a44" stroke-width="5.2" opacity=".7" fill="none" stroke-linecap="round"/><path d="M${G.cx - 18} ${G.cy + 4} H${G.cx + 18}" stroke="#9fd0ff" stroke-width="1.4" opacity=".8" fill="none"/>`;
        break;
      case 'indmack':
        // 인도고등어: 등 쪽의 물결치는 검은 줄무늬
        pattern = `<g fill="none" stroke="#173a52" stroke-width="1.9" stroke-linecap="round" opacity=".68"><path d="M${G.cx - 18} ${G.cy - 4} q4 -3 8 0 t8 0 t8 0 t8 0"/><path d="M${G.cx - 16} ${G.cy - 0.5} q4 -3 8 0 t8 0 t8 0 t6 0"/></g>`;
        break;
      case 'goldbox':
        // 황금거북복: 황금빛 점박이 + 뿔 두 개
        pattern = `<g fill="#8a5a10" opacity=".6"><circle cx="${G.cx - 10}" cy="${G.cy - 3}" r="1.5"/><circle cx="${G.cx - 2}" cy="${G.cy - 5}" r="1.5"/><circle cx="${G.cx + 6}" cy="${G.cy - 3}" r="1.6"/><circle cx="${G.cx - 6}" cy="${G.cy + 3}" r="1.4"/><circle cx="${G.cx + 3}" cy="${G.cy + 4}" r="1.4"/><circle cx="${G.cx + 11}" cy="${G.cy + 2}" r="1.2"/></g><path d="M${G.cx - 8} ${G.cy - 9} l-2 -5 M${G.cx + 2} ${G.cy - 9} l2 -5" stroke="#d99a1e" stroke-width="1.8" stroke-linecap="round"/>`;
        break;
      case 'snook':
        // 스누크: 머리까지 뻗는 검은 옆줄 + 은청색 비늘
        pattern = `<path d="M${G.cx - 20} ${G.cy - 1} Q${G.cx - 4} ${G.cy - 5} ${G.cx + 20} ${G.cy - 2}" stroke="#1c2f3a" stroke-width="2.2" opacity=".78" fill="none" stroke-linecap="round"/><g fill="#d9ecf2" opacity=".7"><circle cx="${G.cx - 10}" cy="${G.cy - 4}" r="1.2"/><circle cx="${G.cx - 2}" cy="${G.cy - 5}" r="1.2"/><circle cx="${G.cx + 6}" cy="${G.cy - 4}" r="1.2"/><circle cx="${G.cx - 6}" cy="${G.cy + 3}" r="1.2"/><circle cx="${G.cx + 3}" cy="${G.cy + 3}" r="1.2"/></g>`;
        break;
      case 'yellowtailza':
        // 옐로테일: 등쪽 푸른빛 + 옆줄 따라 노란 띠 + 금빛 꼬리
        pattern = `<path d="M${G.cx - 19} ${G.cy - 5} Q${G.cx} ${G.cy - 9} ${G.cx + 19} ${G.cy - 5}" stroke="#3f6f9a" stroke-width="2.6" opacity=".55" fill="none"/><path d="M${G.cx - 18} ${G.cy + 2} Q${G.cx} ${G.cy + 1} ${G.cx + 19} ${G.cy + 1}" stroke="#ffd23e" stroke-width="2.2" opacity=".85" fill="none"/>`;
        break;
      case 'stumpnose':
        // 레드스텀프노즈: 이마가 둥글게 솟은 붉은 도미 + 연한 비늘 점
        pattern = `<path d="M${G.cx + 8} 3 Q${G.cx + 18} 10 ${G.cx + 14} 24" stroke="#b23a34" stroke-width="2.4" opacity=".55" fill="none"/><g fill="#ffb39e" opacity=".7"><circle cx="${G.cx - 10}" cy="${G.cy - 2}" r="1.4"/><circle cx="${G.cx - 2}" cy="${G.cy + 1}" r="1.4"/><circle cx="${G.cx + 6}" cy="${G.cy - 1}" r="1.4"/><circle cx="${G.cx - 6}" cy="${G.cy + 6}" r="1.2"/><circle cx="${G.cx + 3}" cy="${G.cy + 6}" r="1.2"/></g>`;
        break;
      case 'bream':
        // 케이프브림: 은빛 몸에 어두운 세로 무늬
        pattern = `<g fill="none" stroke="#5f7a92" stroke-width="2" opacity=".5"><path d="M${G.cx - 8} 4 Q${G.cx - 10} ${G.cy} ${G.cx - 8} 37"/><path d="M${G.cx} 2 Q${G.cx + 2} ${G.cy} ${G.cx} 38"/><path d="M${G.cx + 8} 5 Q${G.cx + 8} ${G.cy} ${G.cx + 6} 36"/></g>`;
        break;
      case 'kob':
        // 코볼트: 은올리브 등 + 어두운 물결 무늬
        pattern = `<path d="M${G.cx - 20} ${G.cy - 6} Q${G.cx - 8} ${G.cy - 10} ${G.cx + 8} ${G.cy - 8} Q${G.cx + 16} ${G.cy - 7} ${G.cx + 20} ${G.cy - 9}" stroke="#56663a" stroke-width="2.4" opacity=".55" fill="none"/><g fill="#c9d29a" opacity=".7"><circle cx="${G.cx - 12}" cy="${G.cy}" r="1.3"/><circle cx="${G.cx - 3}" cy="${G.cy + 2}" r="1.3"/><circle cx="${G.cx + 6}" cy="${G.cy}" r="1.3"/><circle cx="${G.cx + 13}" cy="${G.cy + 1}" r="1.2"/></g>`;
        break;
      case 'sardine':
        // 사딘(정어리): 짙은 푸른 등 + 은빛 옆구리 한 줄
        pattern = `<path d="M${G.cx - 20} ${G.cy - 3} H${G.cx + 20}" stroke="#dff0fa" stroke-width="2.4" opacity=".8"/><g fill="none" stroke="#1f4f72" stroke-width="1.4" opacity=".5"><path d="M${G.cx - 14} ${G.cy - 7} q3 -2 6 0 t6 0 t6 0 t6 0"/></g>`;
        break;
      case 'bluemarlin':
        // 블루마린: 사파이어 등 + 은빛 옆줄 + 옅은 세로 줄무늬
        pattern = `<path d="M${G.cx - 20} ${G.cy - 1} H${G.cx + 20}" stroke="#e6f4ff" stroke-width="2" opacity=".8"/><g fill="none" stroke="#7fc4ff" stroke-width="1.7" opacity=".55"><path d="M${G.cx - 12} 4 L${G.cx - 10} 36 M${G.cx - 3} 3 L${G.cx - 1} 37 M${G.cx + 6} 4 L${G.cx + 8} 36 M${G.cx + 14} 6 L${G.cx + 15} 34"/></g><path d="M${G.cx + 16} ${G.cy - 5} l4 2.4 l-4 2.2 Z" fill="#163f8c" opacity=".6"/>`;
        break;
      case 'sail':
        // 세일피시: 돛처럼 큰 등지느러미 + 점박이 물결
        pattern = `<path d="M${G.cx - 16} 11 Q${G.cx - 2} -8 ${G.cx + 20} 5 Q${G.cx + 6} 8 ${G.cx - 8} 13 Z" fill="#3f96ee" opacity=".92"/><g fill="none" stroke="#bfe4ff" stroke-width="1.3" opacity=".7"><path d="M${G.cx - 10} 9 Q${G.cx} 0 ${G.cx + 14} 5"/><path d="M${G.cx - 6} 11 Q${G.cx + 2} 4 ${G.cx + 16} 6"/></g><g fill="#e6f4ff" opacity=".75"><circle cx="${G.cx - 8}" cy="${G.cy + 1}" r="1.3"/><circle cx="${G.cx}" cy="${G.cy + 2}" r="1.3"/><circle cx="${G.cx + 8}" cy="${G.cy + 1}" r="1.3"/></g>`;
        break;
      case 'barracuda':
        // 바라쿠다: 은청색 몸에 검은 세로 무늬 + 꼬리 앞 점
        pattern = `<g fill="none" stroke="#2f4454" stroke-width="2.6" opacity=".62" stroke-linecap="round"><path d="M${G.cx - 10} 6 L${G.cx - 8} 35"/><path d="M${G.cx} 4 L${G.cx} 37"/><path d="M${G.cx + 10} 6 L${G.cx + 12} 35"/></g><g fill="#2f4454" opacity=".5"><circle cx="${G.cx - 15}" cy="${G.cy + 3}" r="1.2"/><circle cx="${G.cx - 12}" cy="${G.cy + 5}" r="1.1"/></g>`;
        break;
      case 'kingfish':
        // 킹피시: 금빛 옆줄 + 노란 기름지느러미·꼬리
        pattern = `<path d="M${G.cx - 19} ${G.cy + 1} H${G.cx + 19}" stroke="#ffd23e" stroke-width="2.6" opacity=".9"/><g fill="#ffd23e" opacity=".9"><path d="M${G.cx - 10} 6 l5 2 l-5 2 Z"/><path d="M${G.cx + 2} 6 l5 2 l-5 2 Z"/></g><circle cx="${G.cx + 14}" cy="${G.cy - 4}" r="1.2" fill="#1f4f8c" opacity=".5"/>`;
        break;
      case 'yfsnapper':
        // 옐로핀 스내퍼: 몸 가득한 노란 옆줄무늬
        pattern = `<g fill="none" stroke="#ffe27a" stroke-width="2" opacity=".9"><path d="M${G.cx - 19} ${G.cy - 4} H${G.cx + 19}"/><path d="M${G.cx - 18} ${G.cy + 2} H${G.cx + 18}"/><path d="M${G.cx - 14} ${G.cy + 7} H${G.cx + 14}"/></g><g fill="#2f7a9a" opacity=".4"><circle cx="${G.cx + 10}" cy="${G.cy - 6}" r="1.1"/><circle cx="${G.cx + 2}" cy="${G.cy - 6}" r="1.1"/></g>`;
        break;
      case 'rainbow':
        // 레인보우러너: 사파이어 등 + 금빛 옆줄 + 분홍빛 배 옆줄
        pattern = `<path d="M${G.cx - 20} ${G.cy - 5} Q${G.cx} ${G.cy - 9} ${G.cx + 20} ${G.cy - 5}" stroke="#7fd0ff" stroke-width="2" opacity=".7" fill="none"/><path d="M${G.cx - 19} ${G.cy + 1} H${G.cx + 19}" stroke="#ffd23e" stroke-width="2.4" opacity=".9"/><path d="M${G.cx - 16} ${G.cy + 6} H${G.cx + 16}" stroke="#ff8ab0" stroke-width="2" opacity=".8"/>`;
        break;
      case 'tarpon':
        // 타폰: 은빛 큰 비늘 + 크고 둥근 눈 + 길게 뻗은 꼬리
        pattern = `<g fill="#eef6fa" opacity=".85"><circle cx="${G.cx - 10}" cy="${G.cy - 2}" r="2.2"/><circle cx="${G.cx}" cy="${G.cy + 3}" r="2.0"/><circle cx="${G.cx + 10}" cy="${G.cy - 3}" r="2.2"/><circle cx="${G.cx + 14}" cy="${G.cy + 4}" r="1.7"/><circle cx="${G.cx - 16}" cy="${G.cy + 4}" r="1.6"/></g><path d="M${G.cx - 20} ${G.cy - 1} H${G.cx + 20}" stroke="#7f97a8" stroke-width="1.6" opacity=".55"/>`;
        break;
      case 'bonefish':
        // 본피시: 가늘고 긴 은청록 몸 + 옅은 세로 줄무늬
        pattern = `<path d="M${G.cx - 20} ${G.cy} H${G.cx + 20}" stroke="#d8f0ee" stroke-width="2" opacity=".8"/><g fill="none" stroke="#4f8a8c" stroke-width="1.2" opacity=".45"><path d="M${G.cx - 8} 5 L${G.cx - 6} 36 M${G.cx + 2} 4 L${G.cx + 3} 36 M${G.cx + 11} 6 L${G.cx + 12} 34"/></g>`;
        break;
      case 'frenchangel':
        // 프렌치엔젤피시: 검은 몸의 노란 세로 줄무늬 + 파란 입술
        pattern = `<g fill="none" stroke="#ffd23e" stroke-width="3.4" opacity=".95" stroke-linecap="round"><path d="M${G.cx - 4} 6 Q${G.cx - 7} 20 ${G.cx - 4} 34"/><path d="M${G.cx + 8} 7 Q${G.cx + 7} 20 ${G.cx + 9} 33"/><path d="M${G.cx + 17} 11 Q${G.cx + 16} 20 ${G.cx + 17} 29"/></g><path d="M${G.cx + 12} 30 q4 -2 7 0" stroke="#4fa8ff" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
        break;
      case 'queentrigger':
        // 퀸트리거피시: 하늘빛 몸 + 초승달 무늬 + 노란 테두리
        pattern = `<g fill="none" stroke="#ffd23e" stroke-width="1.7" opacity=".85"><path d="M${G.cx - 16} 12 Q${G.cx} 4 ${G.cx + 16} 12"/><path d="M${G.cx - 16} 30 Q${G.cx} 37 ${G.cx + 16} 30"/></g><g fill="#9fe4ff" opacity=".6"><path d="M${G.cx - 6} 15 q4 6 0 12 q-4 -6 0 -12 Z"/><path d="M${G.cx + 6} 15 q4 6 0 12 q-4 -6 0 -12 Z"/></g>`;
        break;
      case 'bluetang':
        // 블루탕: 로열 블루 몸 + 검은 팔레트 무늬 + 노란 꼬리
        pattern = `<path d="M${G.cx - 18} 16 Q${G.cx - 2} 12 ${G.cx + 17} 18 Q${G.cx + 14} 30 ${G.cx - 8} 30 Q${G.cx - 16} 26 ${G.cx - 18} 16 Z" fill="#101c44" opacity=".82"/><g fill="#ffd23e"><path d="M${G.cx + 15} 10 l6 -4 l1 5 l-5 3 Z"/><path d="M${G.cx + 15} 28 l6 4 l1 -5 l-5 -3 Z"/></g>`;
        break;
      case 'hogfish':
        // 호그피시: 코랄빛 몸 + 길게 뻗은 주둥이 + 옅은 비늘 점
        pattern = `<path d="M${G.cx + 10} ${G.cy + 2} l16 2 l-16 3 Z" fill="#fff0e8" opacity=".8"/><g fill="#ffe0d4" opacity=".7"><circle cx="${G.cx - 8}" cy="${G.cy - 2}" r="1.6"/><circle cx="${G.cx - 2}" cy="${G.cy + 3}" r="1.6"/><circle cx="${G.cx + 4}" cy="${G.cy - 3}" r="1.5"/></g><path d="M${G.cx - 20} ${G.cy - 3} Q${G.cx} ${G.cy - 6} ${G.cx + 18} ${G.cy - 2}" stroke="#e2604a" stroke-width="1.8" fill="none" opacity=".6"/>`;
        break;
      case 'galapagoshark':
        // 갈라파고스상어: 짙은 회청색 등 + 흰 배 + 아가미 주름
        pattern = `<path d="M${G.cx - 20} ${G.cy + 3} H${G.cx + 20}" stroke="#eef2f4" stroke-width="2.2" opacity=".85"/><g stroke="#3f5568" stroke-width="1.1" opacity=".7"><path d="M${G.cx + 9} 13 V27"/><path d="M${G.cx + 12} 14 V26"/><path d="M${G.cx + 15} 15 V25"/></g><path d="M${G.cx - 4} 10 L${G.cx + 2} 3 L${G.cx + 6} 10 Z" fill="#3f5568"/>`;
        break;
      case 'roosterfish':
        // 루스터피시: 등지느러미가 닭벼슬처럼 길게 솟은 은청색 몸 + 검은 세로 줄무늬
        pattern = `<path d="M${G.cx - 10} 9 Q${G.cx - 4} 0 ${G.cx + 14} 2 Q${G.cx + 10} 8 ${G.cx + 10} 14 Z" fill="#2a4a7a"/><g stroke="#2a4a7a" stroke-width="1.6" opacity=".55"><path d="M${G.cx + 6} 4 V11"/><path d="M${G.cx + 10} 4 V12"/><path d="M${G.cx + 14} 5 V13"/></g><g fill="none" stroke="#2a4a7a" stroke-width="2.2" opacity=".45"><path d="M${G.cx - 6} 12 V28"/><path d="M${G.cx + 3} 11 V29"/></g>`;
        break;
      case 'moorishidol':
        // 깃대돌돔: 노랑·흰색·검정 굵은 세로 줄무늬 + 길게 뻗은 등지느러미
        pattern = `<g fill="#1c1c22" opacity=".92"><path d="M${G.cx - 9} 8 Q${G.cx - 5} 19 ${G.cx - 9} 32 L${G.cx - 2} 32 Q${G.cx + 2} 20 ${G.cx - 1} 8 Z"/><path d="M${G.cx + 9} 10 Q${G.cx + 13} 20 ${G.cx + 9} 30 L${G.cx + 15} 28 Q${G.cx + 19} 20 ${G.cx + 15} 12 Z"/></g><g fill="none" stroke="#fff8e8" stroke-width="3" opacity=".95"><path d="M${G.cx + 3} 8 Q${G.cx + 5} 20 ${G.cx + 3} 32"/></g><path d="M${G.cx + 8} 10 Q${G.cx + 22} 2 ${G.cx + 26} 10 Q${G.cx + 18} 10 ${G.cx + 10} 15 Z" fill="#ffd23e" opacity=".9"/>`;
        break;
      case 'regal':
        // 로열엔젤피시: 노랑·흰색·검정 세로 줄무늬 + 눈을 가로지르는 파란 띠
        pattern = `<g fill="#1c2440" opacity=".9"><path d="M${G.cx - 9} 5 Q${G.cx - 6} 20 ${G.cx - 9} 36 L${G.cx - 4} 36 Q${G.cx - 1} 20 ${G.cx - 4} 5 Z"/><path d="M${G.cx + 8} 6 Q${G.cx + 11} 20 ${G.cx + 8} 35 L${G.cx + 13} 34 Q${G.cx + 16} 20 ${G.cx + 13} 6 Z"/></g><path d="M${G.cx - 14} ${G.cy + 7} H${G.cx + 15}" stroke="#2f6fd0" stroke-width="2.6" opacity=".8"/><path d="M${G.cx - 15} 13 Q${G.cx - 1} 6 ${G.cx + 16} 13" fill="none" stroke="#ffffff" stroke-width="2.2" opacity=".85"/>`;
        break;
      case 'chromis':
        // 블루그린크로미스: 전기 청록 몸 + 밝은 옆줄 + 흰 배
        pattern = `<path d="M${G.cx - 18} ${G.cy} H${G.cx + 18}" stroke="#c8fff4" stroke-width="2.4" opacity=".8"/><g fill="#9afff0" opacity=".7"><circle cx="${G.cx - 10}" cy="${G.cy - 3}" r="1.8"/><circle cx="${G.cx}" cy="${G.cy + 2}" r="1.8"/><circle cx="${G.cx + 9}" cy="${G.cy - 2}" r="1.8"/></g>`;
        break;
      case 'hawkfish':
        // 매부리고기(호크피시): 적토빛 얼룩 무늬 + 높은 등지느러미 + 옅은 가로 줄
        pattern = `<g fill="#8a3a2a" opacity=".65"><circle cx="${G.cx - 10}" cy="${G.cy - 2}" r="4"/><circle cx="${G.cx + 2}" cy="${G.cy + 2}" r="4.4"/><circle cx="${G.cx + 12}" cy="${G.cy - 3}" r="3.4"/><circle cx="${G.cx - 2}" cy="${G.cy + 8}" r="3"/></g><path d="M${G.cx - 16} ${G.cy + 5} Q${G.cx} ${G.cy + 1} ${G.cx + 16} ${G.cy + 6}" fill="none" stroke="#f6d8b8" stroke-width="1.8" opacity=".8"/>`;
        break;
      case 'cleaner':
        // 클리너놀래기: 검은 옆줄 위로 번뜩이는 파란 줄
        pattern = `<path d="M${G.cx - 21} ${G.cy + 2} H${G.cx + 21}" stroke="#101c30" stroke-width="5" opacity=".82"/><path d="M${G.cx - 21} ${G.cy - 2} H${G.cx + 21}" stroke="#5fc8ff" stroke-width="1.8" opacity=".95"/>`;
        break;
      case 'lionfish':
        // 쏠배감펭(라이언피시): 붉은·흰색 가로 줄무늬 + 부채처럼 뻗은 가시 지느러미
        pattern = `<g fill="none" stroke="#fff0e0" stroke-width="3" opacity=".9"><path d="M${G.cx - 15} 7 Q${G.cx - 12} 20 ${G.cx - 15} 34"/><path d="M${G.cx - 4} 5 Q${G.cx - 1} 20 ${G.cx - 4} 36"/><path d="M${G.cx + 7} 6 Q${G.cx + 10} 20 ${G.cx + 7} 34"/></g><g stroke="#e8a03a" stroke-width="1.6" opacity=".95"><path d="M${G.cx - 14} 9 L${G.cx - 22} 1"/><path d="M${G.cx - 4} 8 L${G.cx - 6} -1"/><path d="M${G.cx + 6} 9 L${G.cx + 12} 1"/></g>`;
        break;
      case 'coraltrout':
        // 산호송어: 붉은 몸 가득 푸른 점박이
        pattern = `<g fill="#5fd0ff" opacity=".85"><circle cx="${G.cx - 13}" cy="${G.cy - 4}" r="1.6"/><circle cx="${G.cx - 6}" cy="${G.cy + 2}" r="1.6"/><circle cx="${G.cx + 1}" cy="${G.cy - 5}" r="1.7"/><circle cx="${G.cx + 7}" cy="${G.cy + 1}" r="1.6"/><circle cx="${G.cx + 13}" cy="${G.cy - 4}" r="1.5"/><circle cx="${G.cx - 10}" cy="${G.cy + 6}" r="1.4"/><circle cx="${G.cx + 3}" cy="${G.cy + 6}" r="1.5"/><circle cx="${G.cx + 14}" cy="${G.cy + 5}" r="1.3"/></g>`;
        break;
      case 'barramundi':
        // 바라문디: 은빛 몸 + 짙은 옆줄 + 큰 비늘 점 + 반듯한 꼬리
        pattern = `<path d="M${G.cx - 20} ${G.cy - 1} H${G.cx + 20}" stroke="#4f5c3a" stroke-width="2.6" opacity=".7"/><g fill="#dfe6c0" opacity=".8"><circle cx="${G.cx - 11}" cy="${G.cy - 5}" r="1.8"/><circle cx="${G.cx - 3}" cy="${G.cy + 3}" r="1.8"/><circle cx="${G.cx + 5}" cy="${G.cy - 4}" r="1.8"/><circle cx="${G.cx + 12}" cy="${G.cy + 2}" r="1.6"/></g><path d="M${G.cx - 16} ${G.cy - 7} Q${G.cx} ${G.cy - 10} ${G.cx + 16} ${G.cy - 6}" fill="none" stroke="#3f4a2c" stroke-width="2" opacity=".6"/>`;
        break;
      case 'mangrove':
        // 망그로브 붉은도미: 붉은 몸 + 옅은 가로 줄무늬 + 밝은 배
        pattern = `<g fill="none" stroke="#ffd8c0" stroke-width="2.2" opacity=".7"><path d="M${G.cx - 15} ${G.cy - 3} Q${G.cx} ${G.cy - 6} ${G.cx + 15} ${G.cy - 2}"/><path d="M${G.cx - 15} ${G.cy + 4} Q${G.cx} ${G.cy + 1} ${G.cx + 15} ${G.cy + 5}"/></g><circle cx="${G.cx + 10}" cy="${G.cy - 7}" r="2.2" fill="#8a2a1a" opacity=".7"/>`;
        break;
      case 'lemuru':
        // 렘루루 정어리: 푸른 등 + 은빛 옆줄 + 뾰족한 배
        pattern = `<path d="M${G.cx - 20} ${G.cy} H${G.cx + 20}" stroke="#dff4ff" stroke-width="2.6" opacity=".9"/><path d="M${G.cx - 18} ${G.cy - 8} Q${G.cx} ${G.cy - 12} ${G.cx + 18} ${G.cy - 7}" fill="none" stroke="#1c4f7a" stroke-width="2.4" opacity=".7"/><circle cx="${G.cx + 2}" cy="${G.cy - 2}" r="1.6" fill="#eaf8ff" opacity=".9"/>`;
        break;
      case 'lombokgrouper':
        // 롬복 산호바리: 붉은 갈색 몸 + 옅은 점박이 + 둥근 꼬리
        pattern = `<g fill="#f8e0c0" opacity=".75"><circle cx="${G.cx - 12}" cy="${G.cy - 3}" r="1.9"/><circle cx="${G.cx - 4}" cy="${G.cy + 4}" r="1.9"/><circle cx="${G.cx + 5}" cy="${G.cy - 4}" r="1.9"/><circle cx="${G.cx + 12}" cy="${G.cy + 3}" r="1.7"/><circle cx="${G.cx}" cy="${G.cy - 8}" r="1.5"/><circle cx="${G.cx - 8}" cy="${G.cy + 8}" r="1.5"/></g><path d="M${G.cx - 16} ${G.cy - 8} Q${G.cx} ${G.cy - 12} ${G.cx + 16} ${G.cy - 8}" fill="none" stroke="#8a3e22" stroke-width="2.2" opacity=".65"/>`;
        break;
      case 'milkfish':
        // 방구스(밀크피시): 매끈한 은백색 + 가는 옆줄 + 갈라진 꼬리
        pattern = `<path d="M${G.cx - 20} ${G.cy} H${G.cx + 20}" stroke="#9fb4c4" stroke-width="1.8" opacity=".8"/><path d="M${G.cx - 14} ${G.cy - 6} Q${G.cx} ${G.cy - 9} ${G.cx + 14} ${G.cy - 5}" fill="none" stroke="#ffffff" stroke-width="2.4" opacity=".9"/><circle cx="${G.cx + 8}" cy="${G.cy - 2}" r="1.4" fill="#7f95a6" opacity=".8"/>`;
        break;
      case 'lapulapu':
        // 라풀라푸: 선명한 붉은 몸 가득 밝은 점박이 + 진한 붉은 등지느러미
        pattern = `<g fill="#ffe0c8" opacity=".88"><circle cx="${G.cx - 13}" cy="${G.cy - 3}" r="1.9"/><circle cx="${G.cx - 6}" cy="${G.cy + 4}" r="1.9"/><circle cx="${G.cx + 1}" cy="${G.cy - 5}" r="2.0"/><circle cx="${G.cx + 8}" cy="${G.cy + 2}" r="1.9"/><circle cx="${G.cx + 14}" cy="${G.cy - 4}" r="1.7"/><circle cx="${G.cx - 10}" cy="${G.cy + 8}" r="1.6"/><circle cx="${G.cx + 4}" cy="${G.cy + 7}" r="1.6"/></g><path d="M${G.cx - 15} ${G.cy - 9} Q${G.cx} ${G.cy - 13} ${G.cx + 15} ${G.cy - 9}" fill="none" stroke="#9a2426" stroke-width="2.6" opacity=".75"/>`;
        break;
      case 'corvina':
        // 코비나민어: 은빛 몸 + 반짝이는 비늘 점 + 옅은 옆줄
        pattern = `<path d="M${G.cx - 20} ${G.cy - 1} H${G.cx + 20}" stroke="#8fa2b0" stroke-width="1.8" opacity=".65"/><g fill="#ffffff" opacity=".85"><circle cx="${G.cx - 12}" cy="${G.cy - 3}" r="1.5"/><circle cx="${G.cx - 5}" cy="${G.cy + 2}" r="1.4"/><circle cx="${G.cx + 2}" cy="${G.cy - 2}" r="1.5"/><circle cx="${G.cx + 8}" cy="${G.cy + 3}" r="1.3"/><circle cx="${G.cx + 13}" cy="${G.cy - 1}" r="1.2"/></g><path d="M${G.cx - 16} ${G.cy - 6} Q${G.cx} ${G.cy - 9} ${G.cx + 16} ${G.cy - 5}" stroke="#7a8a98" stroke-width="1.4" fill="none" opacity=".5"/>`;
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
    if (s.id === 'spermwhale') {
      // 향유고래 — 거대한 사각 머리 + 작은 등혹 + 기운 분수
      return `${base}
        <path d="M6 28 C8 17 18 11 30 10 L44 9.5 C50 9 55 12 56 17 L56 22 C53 27 44 29 34 28 C24 31 12 33 6 28 Z" fill="#3b4652"/>
        <path d="M22 30 C30 27 42 26 52 27 C44 31 30 33 22 30 Z" fill="#c9d4de"/>
        <path d="M8 27 L1.5 16 Q3.5 26 1.5 34 Z" fill="#3b4652"/>
        <path d="M28 10 Q31 4 35 8 Q32 8 30 11 Z" fill="#3b4652"/>
        <path d="M40 11 q4 4 7 1 q-3 5 -8 3 Z" fill="#3b4652"/>
        <path d="M14 10 q-4 -7 -1 -9 M15 10 q3 -7 8 -7" stroke="#bfe9ff" stroke-width="2" fill="none" stroke-linecap="round"/>
        <circle cx="18" cy="20" r="1.4" fill="#0e1822"/>
        <path d="M6 29 q4 3 8 1" stroke="#0e1822" stroke-width="1" fill="none" opacity=".6"/>
      </svg>`;
    }
    if (s.id === 'dugong') {
      // 듀공(바다소) — 통통한 회색 몸 + 아래로 굽은 주둥이 + 노 같은 꼬리
      return `${base}
        <path d="M7 23 C8 15 17 11 27 11 C38 11 46 15 51 20 C55 21 58 24 57 28 C55 31 51 30 48 28 C43 31 35 32 27 31 C19 32 10 30 7 23 Z" fill="#8d9aa4"/>
        <path d="M26 31 C34 27 42 26 48 28 C41 34 31 35 26 31 Z" fill="#c8d2d8" opacity=".85"/>
        <path d="M9 24 L2 18 Q5 24 2.5 30 Q6 27 9 26 Z" fill="#8d9aa4"/>
        <ellipse cx="32" cy="29" rx="6" ry="2.8" fill="#7b8892" transform="rotate(22 32 29)"/>
        <circle cx="49" cy="19" r="1.4" fill="#1c2a32"/>
        <path d="M54 25 q2 1 3 -0.6" stroke="#1c2a32" stroke-width="1" fill="none" opacity=".6"/>
        <path d="M12 17 q4 -3 8 -1" stroke="#c8d6de" stroke-width="1.4" fill="none" opacity=".6"/>
      </svg>`;
    }
    if (s.id === 'mantaray') {
      // 만타레이(쥐가오리) — 위에서 본 넓은 삼각 날개 + 머리 앞 촉수 두 개 + 가는 꼬리
      return `${base}
        <path d="M32 20 C24 14 12 9 4 9 C8 14 14 18 22 22 C16 24 10 28 6 33 C14 31 24 28 32 24 C40 28 50 31 58 33 C54 28 48 24 42 22 C50 18 56 14 60 9 C52 9 40 14 32 20 Z" fill="#3d4c5c"/>
        <path d="M32 20 C26 17 20 15 14 15 C20 18 26 20 31 22 Z" fill="#f2f6fa" opacity=".75"/>
        <path d="M32 20 C38 17 44 15 50 15 C44 18 38 20 33 22 Z" fill="#f2f6fa" opacity=".75"/>
        <path d="M32 22 L32 38" stroke="#3d4c5c" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M26 21 q2 -4 5 -3 M38 21 q-2 -4 -5 -3" stroke="#2b3948" stroke-width="2.2" fill="none" stroke-linecap="round"/>
        <circle cx="24" cy="19" r="1.1" fill="#0f1a24"/><circle cx="40" cy="19" r="1.1" fill="#0f1a24"/>
      </svg>`;
    }
    if (s.id === 'orca') {
      // 범고래 — 검은 몸 + 흰 눈 패치 + 높은 등지느러미 + 회색 안장 무늬
      return `${base}
        <path d="M5 24 C7 15 16 10 28 10 C40 10 50 14 57 21 C51 27 40 29 30 28 C20 30 10 30 5 24 Z" fill="#16202b"/>
        <path d="M22 29 C30 26 42 25 54 24 C46 30 32 32 22 29 Z" fill="#eef3f7"/>
        <path d="M16 12 L21 1 L26 12 Z" fill="#16202b"/>
        <ellipse cx="44" cy="15" rx="3.2" ry="1.8" fill="#f4f8fb" transform="rotate(-18 44 15)"/>
        <path d="M30 12 q5 -2 10 1 q-5 2 -10 -1 Z" fill="#8fa0ad" opacity=".8"/>
        <path d="M8 26 L2 18 Q4 25 2.5 32 Z" fill="#16202b"/>
        <circle cx="49" cy="19" r="1.2" fill="#0a1218"/>
      </svg>`;
    }
    if (s.id === 'seaturtle') {
      // 푸른바다거북 — 초록빛 돔 갑각(비늘 판) + 큰 앞지느러미 + 머리
    if (s.id === 'hammerhead') {
      // 귀상어(해머헤드) — 망치 모양 머리 + 높은 등지느러미 + 은회색 몸
      return `${base}
        <path d="M22 12 C34 8 46 10 52 17 L58 12 L57 21 L52 19 C46 25 34 26 22 22 C18 19 18 15 22 12 Z" fill="#8b949c"/>
        <path d="M50 13 l12 -3 l0 4 l-10 2 Z M50 25 l12 3 l0 -4 l-10 -2 Z" fill="#6f7a84"/>
        <path d="M40 11 L44 2 L48 12 Z" fill="#5f6a74"/>
        <path d="M28 23 L34 32 L40 24 Z" fill="#6f7a84"/>
        <path d="M22 17 L8 10 L7 24 L22 20 Z" fill="#5f6a74"/>
        <path d="M52 12 L58 12 M52 24 L58 24" stroke="#8b949c" stroke-width="3" stroke-linecap="round"/>
        <circle cx="52" cy="15" r="1.6" fill="#101820"/><circle cx="52" cy="22" r="1.6" fill="#101820"/>
        <path d="M28 20 Q40 26 50 20" stroke="#b8c0c6" stroke-width="1.4" fill="none" opacity=".7"/>
      </svg>`;
    }
    if (s.id === 'swordfish') {
      // 황새치(소드피시) — 길게 뻗은 창 주둥이 + 높은 돛 같은 등지느러미 + 은청색 날렵한 몸
      return `${base}
        <path d="M26 12 C34 8 44 9 50 15 C52 19 50 23 46 26 C40 28 32 27 26 23 L8 20 L26 17 Z" fill="#5f87b8"/>
        <path d="M28 22 C34 25 42 26 48 24 C44 29 34 30 28 26 Z" fill="#eef4fa"/>
        <path d="M32 11 Q40 1 48 5 Q44 9 42 14 Z" fill="#274a7e"/>
        <path d="M30 25 L36 34 L40 26 Z" fill="#274a7e"/>
        <path d="M26 20 L2 20 L26 18 Z" fill="#3f618e"/>
        <path d="M50 17 L60 8 L60 30 Z" fill="#274a7e"/>
        <circle cx="42" cy="17" r="1.4" fill="#0e1822"/>
        <path d="M30 18 Q38 21 46 18" stroke="#b8d0e6" stroke-width="1.2" fill="none" opacity=".7"/>
      </svg>`;
    }
    if (s.id === 'sailfish') {
      // 세일피시(청새치) — 돛처럼 높이 솟은 등지느러미 + 길고 뾰족한 주둥이 + 은청색 날렵한 몸 + 점박이
      return `${base}
        <path d="M28 12 C36 9 44 10 50 16 C52 20 50 24 45 27 C38 29 31 28 26 24 L6 19 L26 17 Z" fill="#2f6fbe"/>
        <path d="M29 23 C35 26 42 27 48 25 C44 30 34 31 29 27 Z" fill="#eef6fc"/>
        <path d="M30 12 Q28 1 34 0 Q44 -2 48 6 Q42 7 40 15 Z" fill="#1f5aa6"/>
        <path d="M34 3 L33 10 M38 1 L37 11 M42 3 L41 12" stroke="#7fc4ff" stroke-width="1.1" opacity=".8"/>
        <path d="M26 19 L2 19 L26 20 Z" fill="#3f618e"/>
        <path d="M50 18 L61 8 L58 19 L61 30 Z" fill="#1f5aa6"/>
        <g fill="#bfe4ff" opacity=".85"><circle cx="33" cy="17" r="1.1"/><circle cx="38" cy="20" r="1.0"/><circle cx="43" cy="16" r="1.1"/><circle cx="36" cy="23" r="0.9"/></g>
        <circle cx="44" cy="18" r="1.4" fill="#0e1822"/>
      </svg>`;
    }
    if (s.id === 'bluefintuna') {
      // 참다랑어(블루핀튠) — 짙은 청회색 등과 은백색 배, 높은 등지느러미와 초승달 꼬리, 노란 지느러미
      return `${base}
        <path d="M26 14 C34 8 46 9 54 17 C55 21 52 26 46 28 C38 30 31 28 25 24 L10 19 L25 17 Z" fill="#2c4a78"/>
        <path d="M28 23 C35 27 43 28 50 25 C46 31 35 32 28 27 Z" fill="#eef4fa"/>
        <path d="M31 10 Q33 1 41 0 Q48 1 50 5 Q42 6 39 13 Z" fill="#1e3458"/>
        <path d="M35 2 L35 9 M39 1 L39 10 M44 3 L44 10" stroke="#5f7fae" stroke-width="1.1" opacity=".8"/>
        <path d="M54 17 L64 6 L61 18 L64 31 L54 22 Z" fill="#1e3458"/>
        <path d="M28 26 L24 32 L33 28 Z M40 28 L42 33 L46 27 Z" fill="#ffd23e"/>
        <g fill="#ffd23e" opacity=".95"><circle cx="50" cy="17" r="1.3"/><circle cx="52" cy="21" r="1.2"/><circle cx="48" cy="14" r="1.1"/></g>
        <g fill="#8fb4e0" opacity=".8"><circle cx="34" cy="15" r="1.1"/><circle cx="39" cy="19" r="1.0"/><circle cx="44" cy="15" r="1.1"/><circle cx="37" cy="22" r="0.9"/></g>
        <circle cx="46" cy="17" r="1.5" fill="#0e1822"/><circle cx="46.4" cy="16.6" r="0.5" fill="#fff"/>
      </svg>`;
    }
      return `${base}
        <ellipse cx="21" cy="13" rx="8" ry="3.6" fill="#3f8a5c" transform="rotate(-32 21 13)"/>
        <ellipse cx="22" cy="29" rx="8" ry="3.6" fill="#3f8a5c" transform="rotate(30 22 29)"/>
        <ellipse cx="44" cy="12" rx="5" ry="2.6" fill="#3f8a5c" transform="rotate(-28 44 12)"/>
        <ellipse cx="44" cy="30" rx="4.4" ry="2.4" fill="#3f8a5c" transform="rotate(28 44 30)"/>
        <path d="M50 19 L58 15 L57 24 Z" fill="#5fa06a"/>
        <circle cx="51" cy="18.4" r="5.6" fill="#7ab676"/>
        <circle cx="53.2" cy="17" r="1.3" fill="#10202a"/>
        <ellipse cx="33" cy="20.6" rx="15.4" ry="10.6" fill="#4f8f5a"/>
        <g fill="none" stroke="#2f6a44" stroke-width="1.5" opacity=".8">
          <path d="M33 10 V31 M19 20.6 H47 M24 13 L42 28 M42 13 L24 28"/>
          <ellipse cx="33" cy="20.6" rx="8" ry="5.4"/>
        </g>
        <path d="M18 25 Q33 33 48 24 Q33 32 18 25 Z" fill="#efe6c4" opacity=".75"/>
        <ellipse cx="33" cy="20.6" rx="15.4" ry="10.6" fill="none" stroke="#2f6a44" stroke-width="1.7" opacity=".85"/>
      </svg>`;
    }
    return `${base}
      <path d="M16 20 C16 9 30 5 44 9 C54 12 56 21 50 26 C42 30 22 30 16 20 Z" fill="#b98cf0" opacity=".9"/>
      <path d="M22 27 q-3 5 1 9 M30 29 q-2 5 1 8 M38 29 q2 5 -1 8 M46 27 q3 5 -1 9" stroke="#d9c2ff" stroke-width="2" fill="none" stroke-linecap="round"/>
      <circle cx="36" cy="16" r="3" fill="#fff"/><circle cx="36" cy="16" r="1.3" fill="#6a3fb0"/>
    </svg>`;
  }
  const stars = r => '★'.repeat(r) + '☆'.repeat(3 - r);
  const fishForRegion = (r) => FISH.filter(f => (f.region || 'jeju') === r);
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
  let evCb = null, evChoiceKey = null;
  function setEventBar(text, btnText, cb) {
    evChoiceKey = null;
    eventBar.classList.remove('has-choices'); evChoices.innerHTML = '';
    eventBar.hidden = false; stage.classList.add('has-event');
    evText.textContent = text;
    if (btnText) { evBtn.hidden = false; evBtn.textContent = btnText; evCb = cb || null; }
    else { evBtn.hidden = true; evCb = null; }
  }
  function setEventChoices(text, choices, key) {
    if (evChoiceKey === key && !eventBar.hidden && eventBar.classList.contains('has-choices')) return;
    evChoiceKey = key || text;
    eventBar.hidden = false; stage.classList.add('has-event');
    eventBar.classList.add('has-choices');
    evText.textContent = text; evBtn.hidden = true; evCb = null;
    evChoices.innerHTML = '';
    choices.forEach(ch => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'ev-btn ev-choice' + (ch.ghost ? ' ghost' : '');
      b.textContent = ch.label;
      b.addEventListener('click', (e) => { e.stopPropagation(); initAudio(); if (ch.cb) ch.cb(); });
      evChoices.appendChild(b);
    });
  }
  function hideEventBar() {
    eventBar.hidden = true; evCb = null; evChoiceKey = null;
    eventBar.classList.remove('has-choices'); evChoices.innerHTML = '';
    stage.classList.remove('has-event');
  }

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
    if (f.special) { registerWhaleShark('swim'); return; }
    const isNew = !S.friends[id];
    S.friends[id] = (S.friends[id] || 0) + 1;
    if (isNew) {
      logJournal('codex', `📖 도감 등록 — ${f.name} (${f.habitat})`);
      showToast(`📖 도감 등록! ${f.name}`, 'good', 2400);
    }
  }
  // 고래상어는 낚시로 잡는 어종이 아니라 ‘관찰·동행’으로 도감에 오르는 스페셜 보호종 (오키나와 전용)
  function registerWhaleShark(source) {
    if (S.region !== 'okinawa') return false;
    const isNew = !(S.friends.whaleshark > 0);
    S.friends.whaleshark = Math.max(1, S.friends.whaleshark || 0);
    if (!isNew) return false;
    logJournal('codex', source === 'sail'
      ? '📖 도감 등록 — 고래상어 (오키나와 츄라우미 해역): 수면 바로 아래를 유유히 지나갔다'
      : '📖 도감 등록 — 고래상어 (오키나와 츄라우미 해역): 에메랄드 바다에서 함께 헤엄쳤다');
    showToast('📖 도감 등록! 고래상어 — 오키나와 바다의 신사', 'good', 3200);
    SFX.whale();
    save();
    return true;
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
    const reg = RT.codexRegion || S.region;
    const list = fishForRegion(reg);
    codexGrid.innerHTML = list.map(f => {
      const c = S.friends[f.id] || 0;
      if (c > 0) {
        if (f.special) {
          return `<div class="codex-card found special" data-id="${f.id}">
          <span class="cc-icon">${fishSVG(f)}</span>
          <span class="cc-name">${f.name}</span>
          <span class="cc-stars special">✦ 스페셜 · 관찰 등록</span>
          <span class="cc-meta">${f.habitat}<br>${f.note}</span>
        </div>`;
        }
        return `<div class="codex-card found" data-id="${f.id}">
          <span class="cc-icon">${fishSVG(f)}</span>
          <span class="cc-name">${f.name}</span>
          <span class="cc-stars" aria-label="희귀도 ${f.rarity}">${stars(f.rarity)}</span>
          <span class="cc-meta">${f.habitat} · ${c}마리째<br>${f.note}</span>
        </div>`;
      }
      if (f.special) {
        return `<div class="codex-card locked" data-id="${f.id}">
          <span class="cc-icon q">?</span>
          <span class="cc-name">???</span>
          <span class="cc-stars">✦ 스페셜</span>
          <span class="cc-meta">오키나와 바다에서 만날 수 있어요</span>
        </div>`;
      }
      return `<div class="codex-card locked" data-id="${f.id}">
        <span class="cc-icon q">?</span>
        <span class="cc-name">???</span>
        <span class="cc-stars">· · ·</span>
        <span class="cc-meta">아직 만나지 못함</span>
      </div>`;
    }).join('');
    if (codexFilter) {
      codexFilter.querySelectorAll('.cf-chip').forEach(b => {
        const r = b.dataset.region, on = r === reg;
        b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on));
        const sub = b.querySelector('small'); if (sub) sub.textContent = `${FISH.filter(f => (f.region || 'jeju') === r && (S.friends[f.id] || 0) > 0).length}/${fishForRegion(r).length}종`;
      });
    }
    specialCountEl.textContent = `(${specialsFound()}/${SPECIALS.length})`;
    specialGrid.innerHTML = SPECIALS.map(s => {
      const badge = `<span class="cc-badge" data-habitat="${s.id}">📍 ${s.habitat}</span>`;
      if (S.specials[s.id]) {
        return `<div class="codex-card found" data-id="${s.id}"><span class="cc-icon">${specialSVG(s)}</span><span class="cc-name">${s.name}</span><span class="cc-stars">✦ 특별한 조우</span>${badge}<span class="cc-meta">${s.note}</span></div>`;
      }
      const hint = s.id === 'jelly' ? '밤바다 수영에서 만나요' : (s.id === 'bluefintuna' ? '귀항 항로 · 다윈~롬복~팔라완 항해·수영에서 만나요' : (s.id === 'sailfish' ? '남태평양 · 보라보라~피지 항해·수영에서 만나요' : (s.id === 'seal' ? '제주 해역 · 가을~겨울 항해에서 만나요' : (s.id === 'spermwhale' ? '타이완 · 화롄 해역 항해·수영에서 만나요' : (s.id === 'dugong' ? '남중국해 · 베트남 연안 항해·수영에서 만나요' : (s.id === 'mantaray' ? '인도양 항해·수영에서 만나요' : (s.id === 'orca' ? '남아프리카 · 희망봉 항해·수영에서 만나요' : (s.id === 'seaturtle' ? '남대서양 · 페르난두 지 노로냐 항해·수영에서 만나요' : (s.id === 'hammerhead' ? '카리브해 · 그레나다·세인트루시아 항해·수영에서 만나요' : (s.id === 'swordfish' ? '동태평양 · 파나마운하·갈라파고스·마르키즈 항해·수영에서 만나요' : '항해 중 만날 수 있어요'))))))))));
      return `<div class="codex-card locked" data-id="${s.id}"><span class="cc-icon q">?</span><span class="cc-name">???</span><span class="cc-stars">· · ·</span>${badge}<span class="cc-meta">${hint}</span></div>`;
    }).join('');
    renderSouvenirShelf();
  }

  function renderJournal() {
    if (!S.logs.length) { journalList.innerHTML = '<p class="journal-empty">아직 기록이 없어요 — 출항하면 정박·만남·사진이 이곳에 시간순으로 쌓여요.</p>'; return; }
    journalList.innerHTML = S.logs.slice().reverse().map(l => {
      const img = l.photo ? `<img src="${l.photo}" alt="항해 사진">` : '';
      return `<li><span class="je-time">${fmtLogTime(l.t)}</span><div class="je-body">${escapeHtml(l.text)}${img}</div></li>`;
    }).join('');
  }
  function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  const MAP_C = { cx: 380, cz: -360, k: 0.235, ox: 180, oy: 186 };
  const MAP_C_BY_REGION = {
    jeju: { cx: 380, cz: -360, k: 0.235, ox: 180, oy: 186 },
    okinawa: { cx: 19485, cz: 850, k: 0.14, ox: 180, oy: 225 },
    taiwan: { cx: 39250, cz: 610, k: 0.15, ox: 180, oy: 232 },
    southchinasea: { cx: 59210, cz: 710, k: 0.12, ox: 180, oy: 188 },
    indian: { cx: 79250, cz: 890, k: 0.095, ox: 180, oy: 200 },
    southafrica: { cx: 99252, cz: 1797, k: 0.07, ox: 180, oy: 212 },
    southatlantic: { cx: 119250, cz: 1400, k: 0.092, ox: 180, oy: 203.9 },
    caribbean: { cx: 138874, cz: 894, k: 0.098, ox: 186, oy: 152 },
    eastpacific: { cx: 159562, cz: 1679, k: 0.092, ox: 180, oy: 209 },
    southpacific: { cx: 179988, cz: 400, k: 0.08, ox: 180, oy: 200 },
    homecoming: { cx: 199997, cz: 2384, k: 0.060, ox: 180, oy: 225 },
  };
  const MAP_TITLE = { jeju: '제주 앞바다 항해도', okinawa: '오키나와 항해도', taiwan: '타이완 해협 항해도', southchinasea: '남중국해 항해도', indian: '인도양 항해도', southafrica: '남아프리카 항해도', southatlantic: '남대서양 항해도', caribbean: '카리브해 항해도', eastpacific: '동태평양 항해도', southpacific: '남태평양 항해도', homecoming: '귀항 항해도' };
  const MAP_SUB = { jeju: STAGE_ROUTE.jeju, okinawa: STAGE_ROUTE.okinawa, taiwan: '화롄 → 지룽 → 타이베이', southchinasea: '다낭 → 호이안(참섬) → 리썬섬', indian: '포트루이스→레위니옹→노시베', southafrica: '리차즈베이→더반→케이프타운', southatlantic: '세인트헬레나→페르난두지노로냐→헤시피', caribbean: '그레나다→세인트루시아→파나마', eastpacific: '발보아→갈라파고스→마르키즈', southpacific: '보라보라→통가(바바우)→피지(난디)', homecoming: '다윈→롬복→팔라완(필리핀)→제주 귀항' };
  const MAP_ARIA = { jeju: '제주 앞바다 빈티지 항해 지도', okinawa: '오키나와 산호 바다 빈티지 항해 지도', taiwan: '타이완 해협 빈티지 항해 지도', southchinasea: '남중국해 베트남 해안 빈티지 항해 지도', indian: '인도양 모리셔스·레위니옹·마다가스카르 빈티지 항해 지도', southafrica: '남아프리카 리차즈베이·더반·케이프타운(희망봉) 빈티지 항해 지도', southatlantic: '남대서양 세인트헬레나·페르난두 지 노로냐·헤시피(레시피) 빈티지 항해 지도', caribbean: '카리브해 그레나다·세인트루시아·파나마(산블라스) 빈티지 항해 지도', eastpacific: '동태평양 파나마운하(발보아)·갈라파고스·마르키즈(누쿠히바) 빈티지 항해 지도' , southpacific: '남태평양 보라보라·통가·피지 터콰이즈 라군 빈티지 항해 지도', homecoming: '귀항 항로 다윈(호주)·롬복(인도네시아)·팔라완(필리핀)·제주 귀항 빈티지 항해 지도' };
  function mapPt(x, z) { return [MAP_C.ox + (x - MAP_C.cx) * MAP_C.k, MAP_C.oy + (z - MAP_C.cz) * MAP_C.k]; }
  const ISLAND_BADGES = {
    jeju: { water: '💧', food: '🍊', heal: '🌅', photo: '📸' },
    seongsan: { water: '💧', food: '🐟', heal: '🌅', photo: '📸' },
    chuja: { water: '💧', food: '🐟', heal: '🔥', photo: '📸' },
    naha: { water: '🥤', food: '🍜', heal: '🏖️', photo: '📸' },
    zamami: { water: '🥤', food: '🍜', heal: '🏖️', photo: '📸' },
    ishigaki: { water: '🥤', food: '🍜', heal: '🏖️', photo: '📸' },
    hualien: { water: '🧋', food: '🍱', heal: '🌊', photo: '📸' },
    keelung: { water: '🧋', food: '🍜', heal: '🌇', photo: '📸' },
    taipei: { water: '🧋', food: '🍜', heal: '🌇', photo: '📸' },
    danang: { water: '☕', food: '🥖', heal: '🏖️', photo: '🌉' },
    hoian: { water: '🥥', food: '🍜', heal: '🏮', photo: '🪸' },
    lyson: { water: '🥤', food: '🍲', heal: '🌋', photo: '🗼' },
    mauritius: { water: '🥭', food: '🍛', heal: '🏖️', photo: '💧' },
    reunion: { water: '🧃', food: '🍲', heal: '⛰️', photo: '💦' },
    nosybe: { water: '🥤', food: '🦐', heal: '🌳', photo: '📸' },
    richardsbay: { water: '🥭', food: '🐟', heal: '🌾', photo: '📸' },
    durban: { water: '🥤', food: '🍛', heal: '🏖️', photo: '🌊' },
    capetown: { water: '🫖', food: '🍟', heal: '⛰️', photo: '🐧' },
    sthelena: { water: '☕', food: '🐟', heal: '🏞️', photo: '📸' },
    fernando: { water: '🫐', food: '🦐', heal: '🏖️', photo: '📸' },
    recife: { water: '🍹', food: '🧆', heal: '🎪', photo: '🎭' },
    grenada: { water: '🥤', food: '🍲', heal: '🏖️', photo: '📸' },
    stlucia: { water: '🥭', food: '🍲', heal: '🎉', photo: '📸' },
    panama: { water: '🍧', food: '🥗', heal: '🏖️', photo: '📸' },
    balboa: { water: '🍍', food: '🫓', heal: '💃', photo: '🚢' },
    galapagos: { water: '💧', food: '🍲', heal: '🌍', photo: '📸' },
    marquesas: { water: '🥥', food: '🍞', heal: '🔥', photo: '🗿' },
  };
  const ISLAND_BADGE_NAMES = { water: '식수', food: '식량', heal: '힐링', photo: '사진' };

  function islandDoneCount(portId) {
    const d = S.islandDone[portId]; if (!d) return 0;
    return ISLAND_KINDS.filter(k => !!d[k]).length;
  }
  function islandDone(portId) {
    if (!S.islandDone[portId]) S.islandDone[portId] = { water: false, food: false, heal: false, photo: false, conqueredAt: 0 };
    const d = S.islandDone[portId];
    if (d.conqueredAt == null) d.conqueredAt = 0;
    return d;
  }
  function conqueredCount() { return PORTS.filter(p => islandDoneCount(p.id) > 0).length; }
  function chujaDoneCount() { return islandDoneCount(PORTS[PORTS.length - 1].id); }   // regional final port (추자도 / 이시가키섬)
  function anchoredPort() {
    if (!S.anchor) return null;
    let best = null, bd = 1e9;
    for (const p of PORTS) { const d = Math.hypot(S.x - p.x, S.z - p.z); if (d < p.dockR + 12 && d < bd) { best = p; bd = d; } }
    return best;
  }
  // 정박 구역 안(닻 내리기 전 포함)에 있는 가장 가까운 항구 — 상시 '⚓ 정박하기' 버튼용
  function nearDockPort() {
    if (S.phase !== 'sail') return null;
    let best = null, bd = 1e9;
    for (const p of PORTS) { const d = Math.hypot(S.x - p.x, S.z - p.z); if (d < p.dockR && d < bd) { best = p; bd = d; } }
    return best;
  }
  function dockSpotFor(port) {
    const tgt = PORTS.find(p => !S.visited[p.id] && p.id !== port.id) || PORTS.find(p => p.id !== port.id) || port;
    let dx = tgt.x - port.x, dz = tgt.z - port.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const r = port.R + 16;
    return { x: port.x + dx * r, z: port.z + dz * r, heading: (Math.atan2(dx, -dz) / DEG + 360) % 360 };
  }

  function starRose(cx, cy, r) {
    let out = `<g transform="translate(${cx},${cy})">`;
    out += `<circle r="${r}" fill="rgba(248,238,211,.55)" stroke="#7b5528" stroke-width="1.2"/>`;
    out += `<circle r="${r * 0.8}" fill="none" stroke="#7b5528" stroke-width=".7" stroke-dasharray="2 2.8"/>`;
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8;
      const long = i % 4 === 0, mid = i % 2 === 0;
      const len = long ? r * 0.94 : (mid ? r * 0.62 : r * 0.38);
      const w = long ? 0.15 : 0.1;
      const x1 = Math.sin(a) * len, y1 = -Math.cos(a) * len;
      const wlen = long ? 5.2 : 3.7;
      const xa = Math.sin(a - w) * wlen, ya = -Math.cos(a - w) * wlen;
      const xb = Math.sin(a + w) * wlen, yb = -Math.cos(a + w) * wlen;
      out += `<path d="M0 0 L${xa.toFixed(1)} ${ya.toFixed(1)} L${x1.toFixed(1)} ${y1.toFixed(1)} L${xb.toFixed(1)} ${yb.toFixed(1)} Z" fill="${i === 0 ? '#b5422a' : (long ? '#5e3d1c' : (mid ? '#8a6332' : '#c0a274'))}" opacity="${long ? '.92' : '.72'}"/>`;
    }
    out += `<circle r="3.2" fill="#f8eed3" stroke="#5e3d1c" stroke-width="1.2"/>`;
    out += `<text x="0" y="${(-r - 3).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="800" fill="#8e2f1c">N</text>`;
    out += `</g>`;
    return out;
  }

  function renderMap() {
    const VW = 360, VH = 514, CHART_H = 382;
    Object.assign(MAP_C, MAP_C_BY_REGION[S.region]);
    const OKI = S.region === 'okinawa';
    const TW = S.region === 'taiwan';
    const SCS = S.region === 'southchinasea';
    const IND = S.region === 'indian';
    const ZA = S.region === 'southafrica';
    const SAT = S.region === 'southatlantic';
    const CB = S.region === 'caribbean';
    const EP = S.region === 'eastpacific';
    const SP = S.region === 'southpacific';
    const HM = S.region === 'homecoming';
    const BIGISLE = OKI || TW || SCS || IND || ZA || SAT || CB || EP || SP || HM;
    const STG = STAGE_NO[S.region];
    const RNAME = REGION_NAME[S.region] || '제주';
    applyRegionChrome();
    // a tiny visual nudge so the Chuja Island silhouette clears the title cartouche (the X mark, card and route follow it)
    const MAP_NUDGE = { chuja: [14, 8] };
    const portPt = (p) => { const q = mapPt(p.x, p.z); const n = MAP_NUDGE[p.id]; return n ? [q[0] + n[0], q[1] + n[1]] : q; };
    const shipCards = [];
    const path = S.track.map(p => { const q = mapPt(p[0], p[1]); return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' ');
    let svg = `<svg viewBox="0 0 ${VW} ${VH}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${MAP_ARIA[S.region] || MAP_ARIA.jeju}">`;
    svg += `<defs>
      <radialGradient id="pgrad" cx="46%" cy="34%" r="88%">
        <stop offset="0" stop-color="#fbf2da"/><stop offset=".55" stop-color="#f0e0bc"/><stop offset=".86" stop-color="#e2cb9f"/><stop offset="1" stop-color="#c9ab77"/>
      </radialGradient>
      <linearGradient id="edgeShade" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#9a7644" stop-opacity=".36"/><stop offset=".22" stop-color="#9a7644" stop-opacity="0"/><stop offset=".78" stop-color="#9a7644" stop-opacity="0"/><stop offset="1" stop-color="#7e5c30" stop-opacity=".42"/>
      </linearGradient>
      <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(39)">
        <line x1="0" y1="0" x2="0" y2="6" stroke="#8a6a3e" stroke-width=".9" stroke-opacity=".34"/>
      </pattern>
      <filter id="paperGrain" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="11" result="n"/>
        <feColorMatrix in="n" type="matrix" values="0 0 0 0 .46  0 0 0 0 .35  0 0 0 0 .2  0 0 0 .09 0"/>
      </filter>
      <filter id="inkX" x="-40%" y="-40%" width="180%" height="180%">
        <feGaussianBlur stdDeviation=".45" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
    </defs>`;
    svg += `<rect x="0" y="0" width="${VW}" height="${VH}" rx="14" fill="url(#pgrad)"/>`;
    // thin lat/lon grid on the chart area
    for (let gx = 36; gx < VW; gx += 36) svg += `<line x1="${gx}" y1="4" x2="${gx}" y2="${CHART_H}" stroke="#7a5a32" stroke-width=".8" stroke-opacity=".15"/>`;
    for (let gy = 24; gy < CHART_H; gy += 32) svg += `<line x1="4" y1="${gy}" x2="${VW - 4}" y2="${gy}" stroke="#7a5a32" stroke-width=".8" stroke-opacity=".15"/>`;
    for (let i = 0; i <= 4; i++) {
      const y = 24 + i * 78;
      if (HM) {
        // 귀항 항해도 — 위도 격자 (팔라완 9.83°N ~ 롬복 8.58°S ~ 다윈 12.46°S) — 적도 아래로 내려가는 귀항 길
        const lbl = ['20°N', '12°N', '4°N', '4°S', '12°S'][i];
        svg += `<text x="7" y="${y - 3}" font-size="6.5" font-weight="700" fill="#8a6a41" opacity=".9">${lbl}</text>`;
      } else if (SP) {
        // 남태평양 항해도 — 남위(°S) 격자 (보라보라 16.50°S ~ 피지 17.78°S ~ 통가 18.65°S)
        const lat = -(16.0 + i * 1.0);
        svg += `<text x="7" y="${y - 3}" font-size="6.5" font-weight="700" fill="#8a6a41" opacity=".9">${Math.abs(lat).toFixed(1)}°S</text>`;
      } else if (EP) {
        // 동태평양 항해도 — 위도 격자 (발보아 8.95°N ~ 갈라파고스 0.75°S ~ 마르키즈 8.91°S) — 가운데 줄이 적도(0°)
        const lat = 8.9 - i * 4.45;
        const eq = i === 2;
        const t = eq ? '0.0° 적도' : `${Math.abs(lat).toFixed(1)}°${lat >= 0 ? 'N' : 'S'}`;
        svg += `<text x="7" y="${y - 3}" font-size="6.5" font-weight="${eq ? 800 : 700}" fill="${eq ? '#b5422a' : '#8a6a41'}" opacity=".9">${t}</text>`;
      } else if (CB) {
        // 카리브해 항해도 — 북위(°N) 격자 (파나마 9.36°N ~ 세인트루시아 13.91°N)
        const lat = 8.5 + i * 1.5;
        svg += i === 0 ? `<text x="348" y="${y + 9}" text-anchor="end" font-size="6.5" font-weight="700" fill="#8a6a41" opacity=".85">${lat.toFixed(1)}°N</text>`
          : `<text x="7" y="${y - 3}" font-size="6.5" font-weight="700" fill="#8a6a41" opacity=".85">${lat.toFixed(1)}°N</text>`;
      } else if (SAT) {
        // 남대서양 항해도 — 남위(°S) 격자 (세인트헬레나 15.97°S ~ 페르난두 3.85°S)
        const lat = -(0.5 + i * 5.15);
        // 맨 위(0.5°S) 격자 라벨은 제목 카트리지와 겹치지 않게 오른쪽 끝에, 나머지는 왼쪽 위에
        svg += i === 0 ? `<text x="348" y="${y + 9}" text-anchor="end" font-size="6.5" font-weight="700" fill="#8a6a41" opacity=".85">${Math.abs(lat).toFixed(1)}°S</text>`
          : `<text x="7" y="${y - 3}" font-size="6.5" font-weight="700" fill="#8a6a41" opacity=".85">${Math.abs(lat).toFixed(1)}°S</text>`;
      } else if (ZA) {
        const lat = -(26.0 + i * 2.23);
        svg += `<text x="7" y="${y - 3}" font-size="6.5" font-weight="700" fill="#8a6a41" opacity=".85">${Math.abs(lat).toFixed(1)}°S</text>`;
      } else if (IND) {
        const lat = -(9.7 + i * 3.28);
        svg += `<text x="7" y="${y - 3}" font-size="6.5" font-weight="700" fill="#8a6a41" opacity=".85">${Math.abs(lat).toFixed(1)}°S</text>`;
      } else {
        const lat = OKI ? 26.6 - i * 0.6 : (TW ? 25.5 - i * 0.42 : (SCS ? 16.5 - i * 0.36 : 34.2 - i * 0.3));
        svg += `<text x="7" y="${y - 3}" font-size="6.5" font-weight="700" fill="#8a6a41" opacity=".85">${lat.toFixed(1)}°N</text>`;
      }
    }
    for (let i = 0; i <= 4; i++) {
      const x = 36 + i * 72;
      if (HM) {
        // 귀항 항해도 — 경도 격자 (110°E ~ 137°E: 인도네시아·호주 북부에서 필리핀까지)
        const lbl = ['110°E', '117°E', '123°E', '130°E', '137°E'][i];
        svg += `<text x="${x}" y="12" font-size="6.5" font-weight="700" fill="#8a6a41" opacity=".85" text-anchor="middle">${lbl}</text>`;
        continue;
      }
      if (SP) {
        // 남태평양 항해도 — 경도 격자 (150°W ~ 178°E, 날짜변경선을 넘어감)
        const lbl = i < 4 ? `${150 + i * 8}°W` : '178°E';
        svg += `<text x="${x}" y="12" font-size="6.5" font-weight="700" fill="#8a6a41" opacity=".85" text-anchor="middle">${lbl}</text>`;
        continue;
      }
      if (EP) {
        // 동태평양 항해도 — 서경(°W) 격자 (80°W ~ 140°W)
        const lon = -(80.0 + i * 15.0);
        svg += `<text x="${x}" y="12" font-size="6.5" font-weight="700" fill="#8a6a41" opacity=".85" text-anchor="middle">${Math.abs(lon).toFixed(0)}°W</text>`;
        continue;
      }
      if (CB) {
        // 카리브해 항해도 — 서경(°W) 격자 (84°W ~ 64°W)
        const lon = -(84.0 - i * 5.0);
        svg += `<text x="${x}" y="12" font-size="6.5" font-weight="700" fill="#8a6a41" opacity=".85" text-anchor="middle">${Math.abs(lon).toFixed(1)}°W</text>`;
        continue;
      }
      if (SAT) {
        // 남대서양 항해도 — 서경(°W) 격자 (39.9°W ~ 0.8°W)
        const lon = -(39.94 - i * 9.78);
        svg += `<text x="${x}" y="12" font-size="6.5" font-weight="700" fill="#8a6a41" opacity=".85" text-anchor="middle">${Math.abs(lon).toFixed(2)}°W</text>`;
        continue;
      }
      const lon = ZA ? (11.95 + i * 6.63) : (IND ? (47.1 + i * 2.915) : (OKI ? 124.0 + i * 0.95 : (TW ? 120.9 + i * 0.42 : (SCS ? 107.95 + i * 0.36 : 125.9 + i * 0.35))));
      svg += `<text x="${x}" y="12" font-size="6.5" font-weight="700" fill="#8a6a41" opacity=".85" text-anchor="middle">${lon.toFixed(2)}°E</text>`;
    }
    // title cartouche (v20270102-3) — sits below the top longitude row and right of the left latitude scale so no degree label is ever hidden; wide padding keeps long subtitles clear of the border
    svg += `<g transform="translate(36,17)">
      <rect x="0" y="0" width="240" height="44" rx="9" fill="rgba(250,242,222,.90)" stroke="#8a6332" stroke-width="1.3"/>
      <rect x="3" y="3" width="234" height="38" rx="7" fill="none" stroke="#c2a26d" stroke-width=".7"/>
      <text x="11" y="20" font-size="13.2" font-weight="800" fill="#563516" font-family="'Jua','Pretendard',sans-serif" letter-spacing=".2">${HM ? '귀항 항해도' : (SP ? '남태평양 항해도' : (EP ? '동태평양 항해도' : (CB ? '카리브해 항해도' : (SAT ? '남대서양 항해도' : (ZA ? '남아프리카 항해도' : (IND ? '인도양 항해도' : (SCS ? '남중국해 항해도' : (TW ? '타이완 항해도' : (OKI ? '오키나와 항해도' : '제주 앞바다 항해도')))))))))}</text>
      <text x="11" y="36" font-size="7.4" font-weight="700" fill="#8a6332">${STG}구간 · ${MAP_SUB[S.region]}</text>
    </g>`;
    svg += starRose(314, 68, 27);

    // actual sailed track (v20270102-3) — deep teal ink line drawn below islands & labels, clearly different from the orange dotted next-target guide
    if (S.track.length > 1) {
      const p0 = mapPt(S.track[0][0], S.track[0][1]);
      svg += `<polyline points="${path}" fill="none" stroke="rgba(255,248,226,.62)" stroke-width="4.6" stroke-linejoin="round" stroke-linecap="round"/>`;
      svg += `<polyline points="${path}" fill="none" stroke="#176c85" stroke-width="2.0" stroke-linejoin="round" stroke-linecap="round" opacity=".92"/>`;
      svg += `<circle cx="${p0[0].toFixed(1)}" cy="${p0[1].toFixed(1)}" r="2.2" fill="#176c85" opacity=".85"/>`;
    }
    // parchment hatched island silhouettes
    const portTilt = (id) => (id === 'darwin' ? 10 : id === 'lombok' ? -12 : id === 'philippines' ? 8 : id === 'borabora' ? -10 : id === 'tonga' ? 12 : id === 'fiji' ? -8 : id === 'seongsan' ? -14 : id === 'chuja' ? 12 : id === 'ishigaki' ? -10 : id === 'zamami' ? 14 : id === 'hualien' ? 10 : id === 'keelung' ? -12 : id === 'taipei' ? 8 : id === 'danang' ? 10 : id === 'hoian' ? -12 : id === 'lyson' ? 8 : id === 'mauritius' ? 10 : id === 'reunion' ? -12 : id === 'nosybe' ? 8 : id === 'richardsbay' ? 8 : id === 'durban' ? -10 : id === 'capetown' ? 6 : id === 'sthelena' ? -8 : id === 'fernando' ? 10 : id === 'recife' ? -6 : id === 'grenada' ? 8 : id === 'stlucia' ? -10 : id === 'panama' ? 6 : id === 'balboa' ? 6 : id === 'galapagos' ? -8 : id === 'marquesas' ? 8 : -8);
    for (const p of PORTS) {
      const [px, py] = portPt(p); const rr = p.R * MAP_C.k * (BIGISLE ? 1.9 : 1.62); const v = S.visited[p.id]; const cq = islandDoneCount(p.id) > 0;
      const rot = portTilt(p.id);
      const rx = (rr * 1.12).toFixed(1), ry = (rr * 0.72).toFixed(1);
      svg += `<g transform="translate(${px.toFixed(1)},${py.toFixed(1)}) rotate(${rot})">
        <ellipse rx="${rx}" ry="${ry}" fill="#e8d3a7"/>
        <ellipse rx="${rx}" ry="${ry}" fill="url(#hatch)"/>
        <ellipse rx="${rx}" ry="${ry}" fill="none" stroke="${cq ? '#6e4720' : (v ? '#7a5730' : '#9b7c50')}" stroke-width="${cq ? 1.9 : 1.3}" stroke-dasharray="${v ? '' : '4 3.2'}" opacity="${v ? '.95' : '.72'}"/>
        <ellipse rx="${(rr * 0.7).toFixed(1)}" ry="${(rr * 0.42).toFixed(1)}" fill="none" stroke="#9b7c50" stroke-width=".7" stroke-dasharray="2.5 3" opacity=".6"/>
      </g>`;
    }
    // dotted guide to next target
    const tgt = currentTarget();
    if (tgt) {
      const [tx, ty] = portPt(tgt); const [bx, by] = mapPt(S.x, S.z);
      svg += `<line x1="${bx.toFixed(1)}" y1="${by.toFixed(1)}" x2="${tx.toFixed(1)}" y2="${ty.toFixed(1)}" stroke="#a3502a" stroke-width="1.7" stroke-dasharray="5 5.5" stroke-linecap="round" opacity=".62"/>`;
    }
    // port marks + coordinate cartouches
    const labelPos = { jeju: [-62, 22], seongsan: [-100, 22], chuja: [-26, 22], naha: [-144, 60], zamami: [-150, 22], ishigaki: [0, 40], hualien: [-134, 44], keelung: [-150, -80], taipei: [-13, 60], danang: [-150, 36], hoian: [-120, -80], lyson: [-30, 62], mauritius: [-116, -100], reunion: [-150, 28], nosybe: [60, 8], richardsbay: [-146, -46], durban: [-73, 18], capetown: [18, -38], sthelena: [-110, 10], fernando: [-40, 22], recife: [-20, 26], grenada: [-62, 24], stlucia: [-66, 24], panama: [14, 28], balboa: [18, 16], galapagos: [16, 17], marquesas: [-170, -8], borabora: [40, 240], tonga: [196, 300], fiji: [196, 110], darwin: [210, 248], lombok: [34, 320], philippines: [170, 78] };
    for (const p of PORTS) {
      const [px, py] = portPt(p); const v = S.visited[p.id];
      const dd = S.islandDone[p.id] || {}; const cnt = islandDoneCount(p.id); const cq = cnt > 0;
      const ic = ISLAND_BADGES[p.id] || { water: '💧', food: '🐟', heal: '🌅', photo: '📸' };
      const coord = fmtCoord(p);
      let [lx, ly] = labelPos[p.id];
      // 카리브해(8구간) — 세 섬이 가까워 이름표/카드를 오른쪽 섬들은 왼쪽 빈 바다에(오른쪽 끝 272), 파나마는 오른쪽 아래에 놓아 섬·제목·서로 겹침 0 (v20270102-3)
      const cbLxLy = (w, h) => {
        if (!CB) return [lx, ly];
        if (p.id === 'stlucia') return [(272 - w) - px, 72 - py];
        if (p.id === 'grenada') return [(272 - w) - px, (72 + h + 6) - py];
        return [16, 20];   // panama
      };
      // 남태평양(10구간) — 세 섬이 넓게 흩어져 있어 카드 자리를 고정 좌표로: 보라보라(40,240)·통가(196,300)·피지(196,110) (v20270102-5)
      const spLxLy = (w, h) => {
        if (!SP && !HM) return [lx, ly];
        if (HM) {
          // 귀항(11구간) — 세 항구 카드 자리를 고정 좌표로: 다윈(210,248)·롬복(34,320)·팔라완(170,78) (v20270102-6)
          if (p.id === 'darwin') return [210 - px, 248 - py];
          if (p.id === 'lombok') return [34 - px, 320 - py];
          return [170 - px, 78 - py];   // philippines
        }
        if (p.id === 'borabora') return [40 - px, 240 - py];
        if (p.id === 'tonga') return [196 - px, 300 - py];
        return [196 - px, 110 - py];   // fiji
      };
      if (cq) {
        [lx, ly] = (SP || HM) ? spLxLy(146, 50) : cbLxLy(146, 50);
        shipCards.push([px + lx, py + ly, 146, 50]);
        svg += `<g transform="translate(${px.toFixed(1)},${py.toFixed(1)})" filter="url(#inkX)">
          <path d="M -11 -13 C -5 -7 4 5 12 13" fill="none" stroke="#b5422a" stroke-width="5" stroke-linecap="round"/>
          <path d="M 12 -12 C 5 -5 -3 4 -12 13" fill="none" stroke="#b5422a" stroke-width="5" stroke-linecap="round"/>
          <path d="M -12 -13 C -4 -8 4 6 12 12 M 13 -12 C 6 -4 -2 6 -12 12" fill="none" stroke="#842b18" stroke-width="1.5" stroke-linecap="round" opacity=".8"/>
        </g>`;
        const bw = 146, bh = 50;
        svg += `<g transform="translate(${(px + lx).toFixed(1)},${(py + ly).toFixed(1)})">
          <rect x="0" y="0" width="${bw}" height="${bh}" rx="8" fill="rgba(252,244,224,.95)" stroke="#8a6332" stroke-width="1.2"/>
          <line x1="${(-lx).toFixed(1)}" y1="${(-ly).toFixed(1)}" x2="12" y2="10" stroke="#a1642f" stroke-width="1" stroke-dasharray="2 2.5" opacity=".8"/>
          <text x="9" y="16" font-size="12.5" font-weight="800" fill="#4a2c10">${p.name}</text>
          <text x="9" y="29" font-size="8.2" font-weight="700" fill="#7a5730">${coord}</text>
          <text x="9" y="43" font-size="11.5" letter-spacing="2">${ISLAND_KINDS.map(k => `<tspan opacity="${dd[k] ? '1' : '.26'}">${ic[k]}</tspan>`).join(' ')}</text>
          <text x="${bw - 9}" y="43" text-anchor="end" font-size="7.6" font-weight="800" fill="#a83c22">✕ 정복 ${cnt}/4</text>
        </g>`;
      } else if (v) {
        // 정박 카드 폭을 항구 이름 길이에 맞춰 넓힌다 — '발보아(파나마 운하) · 정박'처럼 긴 이름이 테두리에 닿지 않도록 (v20270102-5)
        const vEst = [...(p.name + ' · 정박')].reduce((s2, ch) => s2 + (ch.codePointAt(0) >= 0x2E80 ? 10.0 : 5.3), 0);
        const vw = vEst > 128 ? Math.min(184, Math.ceil((vEst + 22) / 2) * 2) : 120;   // 128 이하는 기존 120 폭 그대로(1~9구간 보존), 128 초과(발보아 등)만 넓힌다
        if (SP || HM) [lx, ly] = spLxLy(vw, 34); else if (CB || EP) [lx, ly] = cbLxLy(vw, 34);
        svg += `<g transform="translate(${px.toFixed(1)},${py.toFixed(1)})">
          <circle r="12" fill="rgba(238,122,60,.16)" stroke="#b7712f" stroke-width="1.6"/>
          <text x="0" y="4.5" text-anchor="middle" font-size="13" fill="#8a4a1c">⚓</text>
        </g>`;
        const vx = px + ((CB || EP || SP || HM) ? lx : lx * 0.7), vy = py + ly;
        shipCards.push([vx, vy, vw, 34]);
        svg += `<g transform="translate(${vx.toFixed(1)},${vy.toFixed(1)})"${(CB || EP || SP || HM) ? ` filter="url(#inkX)"` : ''}>
          <rect x="0" y="0" width="${vw}" height="34" rx="8" fill="rgba(252,244,224,.92)" stroke="#9b7c50" stroke-width="1"/>
          <text x="8" y="14" font-size="10.5" font-weight="800" fill="#563516">${p.name} · 정박</text>
          <text x="8" y="26" font-size="7.6" font-weight="700" fill="#8a6332">${coord}</text>
        </g>`;
      } else {
        // 오키나와·타이완·남중국해 미정박 섬 라벨은 기울어진 섬 타원 아래 바깥으로 여백 있게 (v20270101-1)
        let labelDy = 19;
        if (BIGISLE) {
          const rr0 = p.R * MAP_C.k * 1.9; const rx0 = rr0 * 1.12, ry0 = rr0 * 0.72;
          const tl = Math.abs(portTilt(p.id)) * DEG;
          labelDy = Math.sqrt(Math.pow(rx0 * Math.sin(tl), 2) + Math.pow(ry0 * Math.cos(tl), 2)) + 11.5;
        }
        if (SP || HM) {
          // 남태평양·귀항 세 섬 — 카드는 고정 좌표, 점선 원·지시선은 카드 안에 (v20270102-5/6)
          [lx, ly] = spLxLy(92, 32);
          const crx = px + lx, cry = py + ly;
          shipCards.push([crx, cry, 92, 32]);
          svg += `<g transform="translate(${crx.toFixed(1)},${cry.toFixed(1)})">
            <line x1="46" y1="5" x2="${(px - crx).toFixed(1)}" y2="${(py - cry).toFixed(1)}" stroke="#8a6332" stroke-width="1" stroke-dasharray="2 2.4" opacity=".85"/>
            <circle cx="46" cy="5" r="6" fill="none" stroke="#8a6332" stroke-width="1.4" stroke-dasharray="3 3" opacity=".8"/>
            <circle cx="46" cy="5" r="1.7" fill="#8a6332" opacity=".7"/>
            <text x="46" y="21.0" text-anchor="middle" font-size="8.5" font-weight="700" fill="#7a5730">${p.name}</text>
            <text x="46" y="31.4" text-anchor="middle" font-size="6.4" font-weight="700" fill="#9b7c50">미정박</text>
          </g>`;
        } else if (CB) {
          // 카리브해 세 섬 — 세인트루시아·그레나다는 왼쪽 빈 바다에 위아래로(오른쪽 끝 272), 파나마는 오른쪽 아래 — 점선 원·이름·'미정박' 겹침 0 (v20270102-3)
          [lx, ly] = cbLxLy(92, 32);
          const crx = px + lx, cry = py + ly;
          shipCards.push([crx, cry, 92, 32]);
          svg += `<g transform="translate(${crx.toFixed(1)},${cry.toFixed(1)})">
            <line x1="46" y1="5" x2="${(px - crx).toFixed(1)}" y2="${(py - cry).toFixed(1)}" stroke="#8a6332" stroke-width="1" stroke-dasharray="2 2.4" opacity=".85"/>
            <circle cx="46" cy="5" r="6" fill="none" stroke="#8a6332" stroke-width="1.4" stroke-dasharray="3 3" opacity=".8"/>
            <circle cx="46" cy="5" r="1.7" fill="#8a6332" opacity=".7"/>
            <text x="46" y="21.0" text-anchor="middle" font-size="8.5" font-weight="700" fill="#7a5730">${p.name}</text>
            <text x="46" y="31.4" text-anchor="middle" font-size="6.4" font-weight="700" fill="#9b7c50">미정박</text>
          </g>`;
        } else if (SAT) {
          // 남대서양 세 섬 — 섬 이름과 '미정박'을 두 줄로 나눠 깔끔하게
          shipCards.push([px - 46, py + labelDy - 11, 92, 27]);
          svg += `<g transform="translate(${px.toFixed(1)},${py.toFixed(1)})">
            <circle r="8" fill="none" stroke="#8a6332" stroke-width="1.4" stroke-dasharray="3 3" opacity=".8"/>
            <circle r="2" fill="#8a6332" opacity=".7"/>
            <text x="0" y="${labelDy.toFixed(1)}" text-anchor="middle" font-size="8.5" font-weight="700" fill="#7a5730">${p.name}</text>
            <text x="0" y="${(labelDy + 9.8).toFixed(1)}" text-anchor="middle" font-size="6.4" font-weight="700" fill="#9b7c50">미정박</text>
          </g>`;
        } else if (ZA) {
          // 남아프리카 세 항구는 해안선을 따라 이어져 — 이름표를 섬 바깥쪽으로 비켜 두어 섬·이름 겹침 0 (v20270101-8)
          let ax = 0, ay = labelDy, anchor = 'middle';
          if (p.id === 'richardsbay') { ax = -24; ay = 2; anchor = 'end'; }
          else if (p.id === 'durban') { ax = 24; ay = 3; anchor = 'start'; }
          if (p.id === 'richardsbay') shipCards.push([px - 100, py - 10, 80, 15]);
          else if (p.id === 'durban') shipCards.push([px + 22, py - 10, 70, 16]);
          else shipCards.push([px - 38, py + labelDy - 11, 76, 16]);
          svg += `<g transform="translate(${px.toFixed(1)},${py.toFixed(1)})">
            <circle r="8" fill="none" stroke="#8a6332" stroke-width="1.4" stroke-dasharray="3 3" opacity=".8"/>
            <circle r="2" fill="#8a6332" opacity=".7"/>
            <text x="${ax}" y="${ay.toFixed(1)}" text-anchor="${anchor}" font-size="8.5" font-weight="700" fill="#7a5730">${p.name} · 미정박</text>
          </g>`;
        } else if (IND) {
          // 인도양 세 섬은 서로 가까워 — 섬 이름과 '미정박'을 두 줄로 나눠 깔끔하게 놓는다 (v20270101-7)
          shipCards.push([px - 30, py + labelDy - 11, 60, 27]);
          svg += `<g transform="translate(${px.toFixed(1)},${py.toFixed(1)})">
            <circle r="8" fill="none" stroke="#8a6332" stroke-width="1.4" stroke-dasharray="3 3" opacity=".8"/>
            <circle r="2" fill="#8a6332" opacity=".7"/>
            <text x="0" y="${labelDy.toFixed(1)}" text-anchor="middle" font-size="8.5" font-weight="700" fill="#7a5730">${p.name}</text>
            <text x="0" y="${(labelDy + 9.8).toFixed(1)}" text-anchor="middle" font-size="6.4" font-weight="700" fill="#9b7c50">미정박</text>
          </g>`;
        } else {
          shipCards.push([px - 38, py + labelDy - 11, 76, 16]);
          svg += `<g transform="translate(${px.toFixed(1)},${py.toFixed(1)})">
            <circle r="8" fill="none" stroke="#8a6332" stroke-width="1.4" stroke-dasharray="3 3" opacity=".8"/>
            <circle r="2" fill="#8a6332" opacity=".7"/>
            <text x="0" y="${labelDy.toFixed(1)}" text-anchor="middle" font-size="8.5" font-weight="700" fill="#7a5730">${p.name} · 미정박</text>
          </g>`;
        }
      }
    }
    // ship marker — nudged clear of any port card so it never prints over a name/coordinate
    const [bx2, by2] = mapPt(S.x, S.z);
    let sx2 = bx2, sy2 = by2;
    {
      const M = 12;
      for (const c of shipCards) {
        if (sx2 > c[0] - M && sx2 < c[0] + c[2] + M && sy2 > c[1] - M && sy2 < c[1] + c[3] + M) {
          const up = sy2 - (c[1] - M), down = (c[1] + c[3] + M) - sy2, left = sx2 - (c[0] - M), right = (c[0] + c[2] + M) - sx2;
          const mn = Math.min(up, down, left, right);
          if (mn === up) sy2 = c[1] - M; else if (mn === down) sy2 = c[1] + c[3] + M; else if (mn === left) sx2 = c[0] - M; else sx2 = c[0] + c[2] + M;
        }
      }
      sx2 = Math.max(12, Math.min(VW - 12, sx2)); sy2 = Math.max(12, Math.min(CHART_H - 6, sy2));
    }
    if (Math.hypot(sx2 - bx2, sy2 - by2) > 0.5) {
      svg += `<line x1="${bx2.toFixed(1)}" y1="${by2.toFixed(1)}" x2="${sx2.toFixed(1)}" y2="${sy2.toFixed(1)}" stroke="#b5422a" stroke-width="1.1" stroke-dasharray="2 2.2" opacity=".7"/>`;
    }
    svg += `<g transform="translate(${sx2.toFixed(1)},${sy2.toFixed(1)}) rotate(${S.heading.toFixed(1)})">
      <circle r="9" fill="rgba(181,66,42,.16)"/>
      <path d="M0 -8 L5 6 L0 3 L-5 6 Z" fill="#b5422a" stroke="#fff4e0" stroke-width="1.2"/>
    </g>`;
    // legend & scale bar — dedicated footer row between the chart and the world-tour inset (never over the port cards)
    svg += `<g transform="translate(10,404)" font-size="7.0" font-weight="700" fill="#6b4a26">
      <g transform="translate(0,0)"><path d="M-3.4 -3.4 L3.4 3.4 M3.4 -3.4 L-3.4 3.4" stroke="#b5422a" stroke-width="2.2" stroke-linecap="round"/><text x="7" y="2.6">정복지(✕)</text></g>
      <g transform="translate(48,0)"><circle r="3.6" fill="rgba(238,122,60,.2)" stroke="#b7712f" stroke-width="1.2"/><text x="7" y="2.6">정박</text></g>
      <g transform="translate(76,0)"><line x1="-4" y1="0" x2="5" y2="0" stroke="#a3502a" stroke-width="1.7" stroke-dasharray="3.4 3.2" stroke-linecap="round"/><text x="8" y="2.6">다음 목적지</text></g>
      <g transform="translate(130,0)"><line x1="-4" y1="0" x2="5" y2="0" stroke="#176c85" stroke-width="2"/><text x="7" y="2.6" fill="#145a70">실제 항적</text></g>
      <g transform="translate(174,0)"><circle r="3.2" fill="none" stroke="#8a6332" stroke-width="1.2" stroke-dasharray="2 2"/><text x="7" y="2.6">미정박</text></g>
    </g>`;
    const sb = 10 * NM_UNITS * MAP_C.k;
    svg += `<g transform="translate(${(VW - 14 - sb).toFixed(1)},404)"><line x1="0" y1="0" x2="${sb.toFixed(1)}" y2="0" stroke="#5e3d1c" stroke-width="2"/><line x1="0" y1="-4" x2="0" y2="4" stroke="#5e3d1c" stroke-width="2"/><line x1="${sb.toFixed(1)}" y1="-4" x2="${sb.toFixed(1)}" y2="4" stroke="#5e3d1c" stroke-width="2"/><text x="4" y="-6" font-size="7.6" font-weight="700" fill="#6b4a26">10 해리</text></g>`;

    // ---- world tour dotted preview inset ----
    const IY = 424;
    const wl = (t, x, y, extra) => `<text x="${x}" y="${y}" font-size="6.2" font-weight="700" fill="#7a5730" paint-order="stroke" stroke="#efe1c0" stroke-width="2.2" stroke-linejoin="round"${extra || ''}>${t}</text>`;
    const stageAllDone = visitedCount() >= PORTS.length && chujaDoneCount() >= 1;
    const jejuStageDone = (S.region !== 'jeju') || stageAllDone;
    const okiStageDone = TW || (OKI && stageAllDone);
    const txA = (x, y, col, t) => `<text x="${x}" y="${y}" font-size="6.6" font-weight="800" fill="${col}" paint-order="stroke" stroke="#efe1c0" stroke-width="2.4" stroke-linejoin="round">${t}</text>`;
    const X_MARK = (x, y, r, col, a) => `<g transform="translate(${x},${y})"><circle r="${r}" fill="rgba(181,66,42,${a})"/><path d="M ${-r * 0.8} ${-r * 0.84} L ${r * 0.84} ${r * 0.84} M ${r * 0.84} ${-r * 0.84} L ${-r * 0.8} ${r * 0.84}" stroke="${col}" stroke-width="2.2" stroke-linecap="round"/></g>`;
    const insetDone = (x, y) => `<g transform="translate(${x},${y})"><circle r="3.6" fill="rgba(125,201,140,.28)"/><path d="M -2.8 0 L -0.8 2.4 L 3.2 -2.8" fill="none" stroke="#2c8a56" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></g>`;
    const insetMarker = HM
      ? `${insetDone(242, 33)}${insetDone(232, 44)}${X_MARK(140, 62, 4.6, '#b5422a', '.22')}${txA(250, 29, '#2c7a50', '1~11구간 완주 ✓')}<text x="300" y="69" text-anchor="end" font-size="6.2" font-weight="800" fill="#a83c22" paint-order="stroke" stroke="#efe1c0" stroke-width="2.4" stroke-linejoin="round">🌍 세계일주 완주!</text>`
      : SP
      ? `${insetDone(242, 33)}${insetDone(232, 44)}${X_MARK(140, 62, 4.6, '#b5422a', '.22')}${txA(250, 29, '#2c7a50', '1·2·3·4·5·6·7·8·9구간 완료 ✓')}<text x="300" y="69" text-anchor="end" font-size="6.2" font-weight="800" fill="#a83c22" paint-order="stroke" stroke="#efe1c0" stroke-width="2.4" stroke-linejoin="round">지금 여기 · 10구간</text>`
      : EP
      ? `${insetDone(242, 33)}${insetDone(232, 44)}${X_MARK(140, 62, 4.6, '#b5422a', '.22')}${txA(250, 29, '#2c7a50', '1·2·3·4·5·6·7·8구간 완료 ✓')}<text x="300" y="63" text-anchor="end" font-size="6.6" font-weight="800" fill="#a83c22" paint-order="stroke" stroke="#efe1c0" stroke-width="2.4" stroke-linejoin="round">지금 여기 · 9구간</text>`
      : CB
      ? `${insetDone(242, 33)}${insetDone(232, 44)}${X_MARK(140, 62, 4.6, '#b5422a', '.22')}${txA(250, 29, '#2c7a50', '1·2·3·4·5·6·7구간 완료 ✓')}<text x="300" y="63" text-anchor="end" font-size="6.6" font-weight="800" fill="#a83c22" paint-order="stroke" stroke="#efe1c0" stroke-width="2.4" stroke-linejoin="round">지금 여기 · 8구간</text>`
      : SAT
      ? `${insetDone(242, 33)}${insetDone(232, 44)}${X_MARK(140, 62, 4.6, '#b5422a', '.22')}${txA(250, 29, '#2c7a50', '1·2·3·4·5·6구간 완료 ✓')}<text x="300" y="63" text-anchor="end" font-size="6.6" font-weight="800" fill="#a83c22" paint-order="stroke" stroke="#efe1c0" stroke-width="2.4" stroke-linejoin="round">지금 여기 · 7구간</text>`
      : ZA
      ? `${insetDone(242, 33)}${insetDone(232, 44)}${X_MARK(150, 62, 4.6, '#b5422a', '.22')}${txA(250, 29, '#2c7a50', '1·2·3·4·5구간 완료 ✓')}<text x="300" y="63" text-anchor="end" font-size="6.6" font-weight="800" fill="#a83c22" paint-order="stroke" stroke="#efe1c0" stroke-width="2.4" stroke-linejoin="round">지금 여기 · 6구간</text>`
      : IND
      ? `${insetDone(242, 33)}${insetDone(232, 44)}${X_MARK(156, 62, 4.6, '#b5422a', '.22')}${txA(250, 29, '#2c7a50', '1·2·3·4구간 완료 ✓')}<text x="300" y="63" text-anchor="end" font-size="6.6" font-weight="800" fill="#a83c22" paint-order="stroke" stroke="#efe1c0" stroke-width="2.4" stroke-linejoin="round">지금 여기 · 5구간</text>`
      : SCS
      ? `${insetDone(242, 33)}${insetDone(232, 44)}${X_MARK(176, 62, 4.6, '#b5422a', '.22')}${txA(250, 29, '#2c7a50', '1·2·3구간 완료 ✓')}<text x="300" y="63" text-anchor="end" font-size="6.6" font-weight="800" fill="#a83c22" paint-order="stroke" stroke="#efe1c0" stroke-width="2.4" stroke-linejoin="round">지금 여기 · 4구간</text>`
      : TW
      ? `${X_MARK(232, 44, 4.6, '#b5422a', '.22')}${txA(250, 29, '#2c7a50', '1·2구간 완료 ✓')}${txA(240, 40, '#a83c22', '지금 여기 · 3구간 타이완')}`
      : OKI
        ? `${insetDone(242, 33)}${X_MARK(232, 44, 4.6, '#b5422a', '.22')}${txA(240, 40, '#a83c22', '지금 여기 · 2구간 오키나와')}`
        : jejuStageDone
          ? `${insetDone(242, 33)}
           <path d="M242 33 Q 239 38 234 42" fill="none" stroke="#7a4a22" stroke-width="1.5" stroke-dasharray="1.3 3.6" stroke-linecap="round"/>
           <g transform="translate(232,44)"><circle r="4.2" fill="none" stroke="#a83c22" stroke-width="1.8" stroke-dasharray="2.2 2.2"/><circle r="1.5" fill="#a83c22"/></g>
           ${txA(250, 29, '#2c7a50', '1구간 완료 ✓')}${txA(240, 40, '#a83c22', '다음 · 2구간 오키나와')}`
          : `${X_MARK(242, 33, 4.6, '#b5422a', '.22')}${txA(250, 29, '#a83c22', '지금 여기 · 1구간')}`;
    const okiLabel = (okiStageDone || OKI || jejuStageDone) ? '' : wl('오키나와', 232, 46);
    svg += `<g transform="translate(10,${IY})">
      <rect x="0" y="0" width="340" height="78" rx="10" fill="rgba(233,214,176,.94)" stroke="#8a6332" stroke-width="1.3"/>
      <rect x="3" y="3" width="334" height="72" rx="8" fill="none" stroke="#c2a26d" stroke-width=".7"/>
      <text x="10" y="13" font-size="8.7" font-weight="800" fill="#563516">🌏 세계 여행 미리보기</text>
      <text x="332" y="13" text-anchor="end" font-size="6.4" font-weight="700" fill="#8a6332">내 배로 세계 곳곳에 ✕ · ${STG}구간 ${RNAME} → 11구간 제주 귀항</text>
      <g fill="#cdb488" stroke="#8a6332" stroke-width=".7" opacity=".92">
        <path d="M6 38 q10 -8 22 -5 q9 2 8 9 q -3 8 -14 11 q -12 2 -17 -5 q -4 -6 1 -10 Z"/>
        <path d="M26 58 q7 -4 11 0 q5 7 2 12 q -3 4 -7 4 q -5 -5 -7 -10 q -2 -5 1 -6 Z"/>
        <path d="M136 32 q8 -3 15 0 q5 3 1 7 q -6 3 -12 1 q -6 -1 -4 -8 Z"/>
        <path d="M138 46 q10 -3 16 2 q5 7 0 14 q -4 5 -9 5 q -7 -5 -9 -12 q -1 -6 2 -9 Z"/>
        <path d="M162 28 q22 -5 46 -2 q24 3 42 11 q8 4 4 11 q -8 6 -23 6 q -18 0 -31 -3 q -15 -2 -27 -7 q -10 -4 -11 -16 Z"/>
        <path d="M208 52 q7 2 8 9 q2 6 -3 7 q -7 -3 -8 -9 q -1 -4 3 -7 Z"/>
        <path d="M258 58 q12 -3 19 2 q4 4 -1 8 q -9 4 -16 0 q -6 -4 -2 -10 Z"/>
      </g>
      <path d="M242 33 Q 258 38 268 44 Q 260 50 246 54 Q 228 58 214 62 Q 200 67 188 66 Q 168 64 156 56 Q 146 48 138 40 Q 122 36 104 34 Q 84 32 62 35 Q 44 39 28 42" fill="none" stroke="#7a4a22" stroke-width="1.7" stroke-dasharray="1.3 4.3" stroke-linecap="round"/>
      <path d="M28 42 l8 -3 M28 42 l7 3.4" fill="none" stroke="#7a4a22" stroke-width="1.5" stroke-linecap="round"/>
      ${insetMarker}
      ${wl('쓰시마', 262, 55)}${okiLabel}${wl('타이베이', 205, 75)}${SCS ? '' : wl('다낭', 176, 62)}${wl('싱가포르', 148, 73)}${wl('스리랑카', 112, 45)}${wl('지중해', 86, 26)}${wl('대서양', 40, 25)}${wl('아메리카 →', 30, 68)}
    </g>`;
    // aged-paper vignette + grain + border
    svg += `<rect x="0" y="0" width="${VW}" height="${VH}" rx="14" fill="url(#edgeShade)"/>`;
    svg += `<rect x="0" y="0" width="${VW}" height="${VH}" rx="14" filter="url(#paperGrain)" opacity=".75"/>`;
    svg += `<rect x="4" y="4" width="${VW - 8}" height="${VH - 8}" rx="11" fill="none" stroke="#8a6332" stroke-width="1.4" opacity=".5"/>`;
    svg += `</svg>`;
    mapSvg.innerHTML = svg;

    const totalAct = ISLAND_KINDS.reduce((a, k) => a + PORTS.filter(p => S.islandDone[p.id] && S.islandDone[p.id][k]).length, 0);
    mapStats.innerHTML = `<span>🧭 총 항해 ${S.distanceNm.toFixed(1)}해리</span><span>⚓ 정박 ${visitedCount()}/3</span><span>✕ 정복지 ${conqueredCount()}/3</span><span>🏝️ 섬 활동 ${totalAct}/12</span><span>📖 도감 ${foundCount()}/${FISH.length}</span><span>📸 사진 ${S.photos}장</span>`;

    stampList.innerHTML = PORTS.map(p => {
      const v = S.visited[p.id];
      const dd = S.islandDone[p.id] || {}; const cnt = islandDoneCount(p.id); const cq = cnt > 0;
      const ic = ISLAND_BADGES[p.id] || { water: '💧', food: '🐟', heal: '🌅', photo: '📸' };
      if (v) {
        const d = new Date(v.at);
        const tm = `${pad2(d.getMonth() + 1)}.${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
        const badges = ISLAND_KINDS.map(k => `<span class="sr-badge ${dd[k] ? 'on' : ''}">${ic[k]} ${ISLAND_BADGE_NAMES[k]}</span>`).join('');
        const vic = cq && p.id === PORTS[PORTS.length - 1].id && visitedCount() >= PORTS.length;
        return `<div class="stamp-row ${cq ? 'conquered' : ''}">
          <div class="mini-stamp ${cq ? 'x' : ''}">${cq ? '✕' : p.name}<small>${cq ? `${cnt}/4` : '정박'}</small></div>
          <div class="sr-body">
            <div class="sr-head"><b>${p.name}</b><span class="sr-coord">${fmtCoord(p)}</span></div>
            <span>${v.order}번째 정박 · ${tm} — ${escapeHtml(v.note || '')}</span>
            <div class="sr-badges">${badges}</div>
            <div class="sr-actions">
              <button type="button" data-act="land" data-port="${p.id}">🏝️ 다시 내리기</button>
              ${vic ? `<button type="button" class="ghost" data-act="victory">🎉 ${STG}구간 완주 보기</button>` : `<button type="button" class="ghost" data-act="depart" data-port="${p.id}">🧭 다음 항로 출발</button>`}
            </div>
          </div>
          <span class="sr-order">${cq ? `✕ ${cnt}/4` : v.order + '번째'}</span>
        </div>`;
      }
      return `<div class="stamp-row unvisited"><div class="mini-stamp">미정박<small>· · ·</small></div><div class="sr-body"><div class="sr-head"><b>${p.name}</b><span class="sr-coord">${fmtCoord(p)}</span></div><span>아직 정박 전 — 항구 근처에서 ⚓ 닻을 내리면 도장이 찍혀요</span></div><span class="sr-order">—</span></div>`;
    }).join('');

    const RORDER = ['jeju', 'okinawa', 'taiwan', 'southchinasea', 'indian', 'southafrica', 'southatlantic', 'caribbean', 'eastpacific', 'southpacific', 'homecoming'];
    const rrank = Math.max(0, RORDER.indexOf(S.region));
    milkRun.innerHTML = MILK_RUN.map(m => {
      let cls = '', label = '예정';
      if (m.no <= 11) {
        if (m.no <= rrank) { cls = ' done'; label = '완주 ✓'; }
        else if (m.no === rrank + 1) {
          if (stageAllDone) { cls = ' done'; label = '완주 ✓'; }
          else { cls = ' here'; label = '지금 항해 중'; }
        } else if (m.no === rrank + 2) { cls = ' next'; label = '다음 구간'; }
      }
      return `<div class="mr-node${cls}"><i>${m.no}구간</i><b>${m.name}</b><span>${m.sub}</span><i>${label}</i></div>`;
    }).join('');
  }

  /* ---------------------------------------------------------------- minimap (내 배 = 늘 정중앙 레이더) */
  function drawMinimap() {
    const c = minimap, Wc = c.width, Hc = c.height, cx = Wc / 2, cy = Hc / 2;
    const R = Hc * 0.47;                       // 원 패널 반지름
    const VIEW = 235;                          // 가장자리까지의 월드 거리(≈5.2해리)
    const k = R / VIEW;
    const hR = S.heading * DEG, hc = Math.cos(hR), hs = Math.sin(hR);
    // 내 배는 언제나 (cx, cy) — 선수 방향이 위. 섬·암초·항적·목표가 배 기준으로 돌아간다.
    const pt = (x, z) => {
      const dx = x - S.x, dz = z - S.z;
      return [cx + (dx * hc + dz * hs) * k, cy + (-dx * hs + dz * hc) * k];
    };
    const tgt = currentTarget();
    let aligned = false;
    let tgtInfo = null;
    if (tgt) {
      const bearing = (Math.atan2(tgt.x - S.x, -(tgt.z - S.z)) / DEG + 360) % 360;
      const errDeg = angWrap((bearing - S.heading) * DEG) / DEG;
      aligned = Math.abs(errDeg) <= 15;
      tgtInfo = { id: tgt.id, name: tgt.name, nm: +(Math.hypot(tgt.x - S.x, tgt.z - S.z) / NM_UNITS).toFixed(2), bearing: +bearing.toFixed(1), onRim: false };
    }
    mm.clearRect(0, 0, Wc, Hc);
    mm.save();
    mm.beginPath(); mm.arc(cx, cy, R + 1, 0, Math.PI * 2); mm.clip();
    // 바다
    const g = mm.createRadialGradient(cx - R * .3, cy - R * .38, 3, cx, cy, R * 1.15);
    g.addColorStop(0, '#1e6274'); g.addColorStop(1, '#07222e');
    mm.fillStyle = g; mm.fillRect(0, 0, Wc, Hc);
    // 거리 링(내 배基準)
    for (const f of [0.34, 0.68]) {
      mm.beginPath(); mm.arc(cx, cy, R * f, 0, Math.PI * 2);
      mm.strokeStyle = 'rgba(255,255,255,.12)'; mm.lineWidth = 1; mm.stroke();
    }
    // 항적
    if (S.track.length > 1) {
      mm.beginPath();
      let started = false;
      for (const p of S.track) {
        const [px, py] = pt(p[0], p[1]);
        if (Math.hypot(px - cx, py - cy) > R * 2.6) { started = false; continue; }
        if (!started) { mm.moveTo(px, py); started = true; } else mm.lineTo(px, py);
      }
      mm.strokeStyle = 'rgba(255,176,102,.92)'; mm.lineWidth = 2.6; mm.lineJoin = 'round'; mm.lineCap = 'round';
      mm.shadowColor = 'rgba(255,150,70,.9)'; mm.shadowBlur = 5; mm.stroke(); mm.shadowBlur = 0;
    }
    // 섬
    for (const p of PORTS) {
      const [px, py] = pt(p.x, p.z);
      if (Math.hypot(px - cx, py - cy) > R + p.R * k * 1.6) continue;
      const v = S.visited[p.id];
      mm.beginPath(); mm.ellipse(px, py, p.R * k * 1.5, p.R * k * 1.05, -hR, 0, Math.PI * 2);
      mm.fillStyle = v ? 'rgba(125,227,194,.34)' : 'rgba(125,227,194,.15)';
      mm.fill();
      mm.strokeStyle = v ? 'rgba(125,227,194,.85)' : 'rgba(125,227,194,.42)';
      mm.lineWidth = 1.5; mm.stroke();
    }
    // 암초
    for (const r of REEFS) {
      const [px, py] = pt(r.x, r.z);
      if (Math.hypot(px - cx, py - cy) > R - 3) continue;
      mm.beginPath(); mm.arc(px, py, Math.max(2.1, r.r * k * 1.5), 0, Math.PI * 2);
      mm.fillStyle = 'rgba(255,122,92,.55)'; mm.fill();
    }
    // 목표 항구: 반경 안이면 점선+핀, 밖이면 테두리에 방향 마커 + 거리
    if (tgt) {
      const [tx, ty] = pt(tgt.x, tgt.z);
      const d = Math.hypot(tx - cx, ty - cy);
      if (d <= R - 13) {
        mm.beginPath(); mm.moveTo(cx, cy); mm.lineTo(tx, ty);
        if (aligned) {
          mm.strokeStyle = '#7dffd8'; mm.lineWidth = 2.6; mm.setLineDash([7, 4]);
          mm.shadowColor = 'rgba(71,214,190,.95)'; mm.shadowBlur = 8;
        } else {
          mm.strokeStyle = '#ff6b57'; mm.lineWidth = 2.4; mm.setLineDash([5, 5]);
          mm.shadowColor = 'rgba(255,80,60,.55)'; mm.shadowBlur = 4;
        }
        mm.stroke(); mm.setLineDash([]); mm.shadowBlur = 0;
        const v = S.visited[tgt.id];
        if (v) {
          mm.beginPath(); mm.arc(tx, ty, 8, 0, Math.PI * 2);
          mm.fillStyle = '#ff8a3d'; mm.fill();
          mm.strokeStyle = '#fff4e4'; mm.lineWidth = 2; mm.stroke();
          mm.font = '700 11px system-ui, sans-serif'; mm.textAlign = 'center'; mm.textBaseline = 'middle';
          mm.fillStyle = '#fff'; mm.fillText('⚓', tx, ty + 0.5);
        } else {
          mm.beginPath(); mm.arc(tx, ty, 6.5, 0, Math.PI * 2);
          mm.strokeStyle = 'rgba(255,255,255,.78)'; mm.lineWidth = 1.8; mm.setLineDash([3, 3]); mm.stroke(); mm.setLineDash([]);
          mm.beginPath(); mm.arc(tx, ty, 2, 0, Math.PI * 2); mm.fillStyle = '#fff4e4'; mm.fill();
        }
        mm.font = '800 9.5px system-ui, sans-serif'; mm.textAlign = 'center'; mm.textBaseline = 'middle';
        mm.lineWidth = 3; mm.strokeStyle = 'rgba(8,28,38,.85)';
        mm.strokeText(tgt.name, tx, ty + 17); mm.fillStyle = '#fff4e4'; mm.fillText(tgt.name, tx, ty + 17);
      } else {
        // 반경 밖 — 테두리 방향 마커로만 안내 (귀퉁이로 사라지지 않음)
        tgtInfo.onRim = true;
        const a = Math.atan2(ty - cy, tx - cx);
        const ex = cx + Math.cos(a) * (R - 9), ey = cy + Math.sin(a) * (R - 9);
        mm.save(); mm.translate(ex, ey); mm.rotate(a + Math.PI / 2);
        mm.beginPath(); mm.moveTo(0, -7.5); mm.lineTo(5.6, 5.2); mm.lineTo(0, 2.2); mm.lineTo(-5.6, 5.2); mm.closePath();
        mm.fillStyle = aligned ? '#7dffd8' : '#ff9a64'; mm.fill();
        mm.strokeStyle = 'rgba(8,28,38,.72)'; mm.lineWidth = 1.2; mm.stroke();
        mm.restore();
        const lx = cx + Math.cos(a) * (R - 30) + Math.cos(a + Math.PI / 2) * 15;
        const ly = cy + Math.sin(a) * (R - 30) + Math.sin(a + Math.PI / 2) * 15 - 2;
        const txt = tgtInfo.nm.toFixed(0) + '해리';
        mm.font = '800 9.5px system-ui, sans-serif'; mm.textAlign = 'center'; mm.textBaseline = 'middle';
        mm.lineWidth = 3; mm.strokeStyle = 'rgba(8,28,38,.85)';
        mm.strokeText(txt, lx, ly); mm.fillStyle = '#ffe4c2'; mm.fillText(txt, lx, ly);
      }
    }
    // 선수 방향선(늘 위쪽)
    {
      const len = R * 0.52, ey = cy - len;
      mm.beginPath(); mm.moveTo(cx, cy - 9); mm.lineTo(cx, ey);
      mm.strokeStyle = aligned ? '#b9fff0' : '#47d6be'; mm.lineWidth = 2.8; mm.lineCap = 'round';
      mm.shadowColor = 'rgba(71,214,190,.9)'; mm.shadowBlur = aligned ? 9 : 5; mm.stroke(); mm.shadowBlur = 0;
      mm.beginPath(); mm.moveTo(cx, ey - 7); mm.lineTo(cx + 5, ey + 2); mm.lineTo(cx, ey - 0.5); mm.lineTo(cx - 5, ey + 2); mm.closePath();
      mm.fillStyle = '#ffffff'; mm.fill();
      mm.strokeStyle = 'rgba(8,40,48,.55)'; mm.lineWidth = 1; mm.stroke();
    }
    // 내 배 — 항상 정중앙, 선수는 위
    mm.save(); mm.translate(cx, cy);
    mm.beginPath(); mm.arc(0, 0, 10.5, 0, Math.PI * 2);
    mm.fillStyle = 'rgba(6,40,50,.45)'; mm.fill();
    mm.beginPath(); mm.moveTo(0, -9.5); mm.lineTo(6, 7.4); mm.lineTo(0, 4.2); mm.lineTo(-6, 7.4); mm.closePath();
    mm.fillStyle = '#ffffff'; mm.fill(); mm.strokeStyle = '#173c45'; mm.lineWidth = 1.9; mm.stroke();
    mm.restore();
    // 회전하는 N 마커 (나침반과 같은 방향)
    {
      const nx = cx - Math.sin(hR) * R * 0.86, ny = cy - Math.cos(hR) * R * 0.86;
      mm.beginPath(); mm.arc(nx, ny, 9, 0, Math.PI * 2); mm.fillStyle = 'rgba(8,34,44,.82)'; mm.fill();
      mm.strokeStyle = 'rgba(255,255,255,.62)'; mm.lineWidth = 1.3; mm.stroke();
      mm.font = '800 11px system-ui, sans-serif'; mm.textAlign = 'center'; mm.textBaseline = 'middle';
      mm.fillStyle = '#ffd9a8'; mm.fillText('N', nx, ny + 0.5);
    }
    // 목적지 정렬 시 테두리 민트 링
    if (aligned) {
      mm.beginPath(); mm.arc(cx, cy, R * 0.96, 0, Math.PI * 2);
      mm.strokeStyle = 'rgba(125,255,216,.85)'; mm.lineWidth = 3;
      mm.shadowColor = 'rgba(71,214,190,.9)'; mm.shadowBlur = 7; mm.stroke(); mm.shadowBlur = 0;
    }
    mm.restore();
    // 테두리
    mm.beginPath(); mm.arc(cx, cy, R, 0, Math.PI * 2);
    mm.strokeStyle = 'rgba(255,255,255,.26)'; mm.lineWidth = 2; mm.stroke();
    // QA 훅
    RT.mm = { w: Wc, h: Hc, cx, cy, r: R, view: VIEW, boat: [cx, cy], heading: +S.heading.toFixed(1), target: tgtInfo };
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
    if (S.phase === 'island' && ISLAND.portId) {
      const port = PORTS.find(p => p.id === ISLAND.portId);
      const cnt = islandDoneCount(ISLAND.portId);
      if (port) {
        routeFrom.textContent = port.name; routeTo.textContent = `섬 탐험 ${cnt}/4`;
        routeFill.style.width = (cnt / 4 * 100).toFixed(1) + '%';
        routeDot.style.left = (cnt / 4 * 100).toFixed(1) + '%';
        chipDist.textContent = '섬 산책';
      }
      cpNeedle.setAttribute('transform', 'rotate(0 50 50)');
      if (courseHint) courseHint.hidden = true;
      instruments.classList.remove('aligned');
    } else if (tgt) {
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
      const lastP = PORTS[PORTS.length - 1];
      routeFrom.textContent = lastP ? lastP.name : '도착'; routeTo.textContent = '완주'; routeFill.style.width = '100%'; routeDot.style.left = '100%';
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
    btnAnchor.classList.toggle('on', S.anchor); btnAnchor.setAttribute('aria-pressed', String(S.anchor));
    btnSail.classList.toggle('on', S.sailOpen); btnSail.setAttribute('aria-pressed', String(S.sailOpen));
    sailLabel.textContent = '돛';
    renderThrottle();
    timeIcon.textContent = PHASE_ICON[DAY_PHASES[S.dayIdx]];
    timeLabel.textContent = PHASE_KO[DAY_PHASES[S.dayIdx]];
    btnSwim.classList.toggle('accent', false);

    const near = S.phase === 'sail' && (Math.abs(angWrap(S.lookYaw)) > 0.25 || Math.abs(S.lookPitch) > 0.25);
    btnRecenter.hidden = !near;

    // dock CTA (🏝️ 내리기) — appears whenever anchored inside a port
    const ap = anchoredPort();
    const canLand = !!ap && S.anchor && (S.phase === 'sail' || S.phase === 'arrival' || S.phase === 'victory');
    // 상시 정박 버튼: 정박 구역 안에서 아직 닻을 내리지 않았어도 이벤트 유무와 무관하게 항상 보인다
    const dp = (!S.anchor && S.phase === 'sail') ? nearDockPort() : null;
    const canDockNow = !!dp && !S.anchor && evChoiceKey == null;   // 선택지 바가 떠 있을 때는 바 안의 '⚓ 닻 내리기'가 그 역할을 하므로 버튼을 겹쳐 띄우지 않는다
    const canVic = S.phase === 'sail' && visitedCount() >= PORTS.length && chujaDoneCount() >= 1;
    dockCta.hidden = !(canLand || canVic || canDockNow);
    btnDockNow.hidden = !canDockNow;
    if (canDockNow) dockNowLabel.textContent = `${dp.name} 정박하기`;
    btnLand.hidden = !canLand;
    if (canLand) landLabel.textContent = `${ap.name} 내리기`;
    btnVictoryReport.hidden = !canVic;

    lifeMapSub.textContent = `정박 ${visitedCount()}/3 · 정복 ${conqueredCount()}/3`;
    lifeRadioSub.textContent = `바람 ${Math.round(RT.windSpeed)}kt · ${RT.gust ? (RT.gust.kind === 'gust' ? '돌풍' : '무풍') : '잔잔'}`;
    lifeCookSub.textContent = `물고기 ${S.fishStock}마리 · 식량 ${Math.round(S.food)}%`;
    lifeSleepSub.textContent = `휴식 · 지금 ${PHASE_KO[DAY_PHASES[S.dayIdx]]}`;
    lifeJournalSub.textContent = `기록 ${S.logs.length}건`;
    drawMinimap();
  }

  /* ---------------------------------------------------------------- sail menu drawer (collapsible HUD) */
  let drawerOpen = false;
  function setDrawer(open) {
    if (open) clearIslandInput();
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
    if (phase !== 'island') clearIslandInput();
    S.phase = phase; stage.dataset.phase = phase;
    hudSail.hidden = phase !== 'sail' && phase !== 'arrival' && phase !== 'victory' && phase !== 'coast';
    hudFishing.hidden = phase !== 'fishing';
    hudSwim.hidden = phase !== 'swim';
    hudIsland.hidden = phase !== 'island';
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

  /* ---------------------------------------------------------------- gears (T자 손잡이 + 투명 5단 가상 패널) */
  const GEAR_TRAVEL = 24;      // 손잡이를 24px 끌 때마다 한 단
  const GEAR_VIS_STEP = 0.115; // styles.css --lev-k 기본값과 같은 비율(드래그 추종 클램프 계산용, pointerdown 에서 --lev-k 를 읽어 실제 값 사용)
  const PANEL_HOLD = 900;      // 손을 뗀 뒤 패널이 남아 있는 시간(요청: 약 0.9초)
  const PANEL_FLASH = 980;     // 닻·조우·항구 선택지로 기어가 바뀔 때 짧게 보여 주는 시간
  let panelTimer = 0;

  function isPanelLive() { return !!(throttleEl && throttleEl.classList.contains('live')); }
  function showGearPanel(holdMs) {
    if (!throttleEl) return;
    throttleEl.classList.add('live');
    if (panelTimer) { clearTimeout(panelTimer); panelTimer = 0; }
    if (holdMs > 0) panelTimer = setTimeout(() => { panelTimer = 0; throttleEl.classList.remove('live'); }, holdMs);
  }
  function hideGearPanel() {
    if (panelTimer) { clearTimeout(panelTimer); panelTimer = 0; }
    if (throttleEl) throttleEl.classList.remove('live');
  }

  function renderThrottle() {
    if (!throttleEl) return;
    const prev = throttleEl.dataset.gear;
    if (prev !== String(S.gear)) throttleEl.dataset.gear = String(S.gear);
    $$('.thr-notch', thrRows).forEach(b => {
      const on = +b.dataset.gear === S.gear;
      if (b.classList.contains('on') !== on) b.classList.toggle('on', on);
      const ac = String(on);
      if (b.getAttribute('aria-checked') !== ac) b.setAttribute('aria-checked', ac);
    });
    $$('.tt-tick').forEach(t => {
      const on = +t.dataset.gear === S.gear;
      if (t.classList.contains('on') !== on) t.classList.toggle('on', on);
    });
    const label = GEAR_LABEL[String(S.gear)] || '';
    const aria = `기어 레버 — 현재 ${label}`;
    if (throttleEl.getAttribute('aria-label') !== aria) throttleEl.setAttribute('aria-label', aria);
    if (thrGrip) {
      const ga = `T자 기어 손잡이 — 현재 ${label}. 위로 끌면 전진, 아래로 끌면 후진, 탭하면 5단 패널`;
      if (thrGrip.getAttribute('aria-label') !== ga) thrGrip.setAttribute('aria-label', ga);
    }
    // 기어가 실제로 바뀌면(드래그 중이 아닐 때) 반투명 패널을 짧게 띄워 현재 단을 보여 줌
    if (prev !== undefined && prev !== null && prev !== String(S.gear) && !RT.thr) showGearPanel(PANEL_FLASH);
  }

  function commitGear() {
    // 손잡이를 0이 아닌 단으로 올리면 내려져 있던 닻을 자동으로 올리고 출항
    if (S.anchor && S.gear !== 0 && S.phase === 'sail') {
      S.anchor = false;
      SFX.anchor(); SFX.tick();
      showToast(`⚓ 닻을 올리고 출항 — ${GEAR_TOAST[S.gear]}`, 'good', 1900);
    } else {
      SFX.tick();
      showToast(GEAR_TOAST[S.gear] || '', '', 1100);
    }
    showGearPanel(PANEL_HOLD);
  }
  function setGear(g, silent) {
    g = clamp(Math.round(g), GEAR_MIN, GEAR_MAX);
    if (g === S.gear) return false;
    S.gear = g;
    if (!silent) commitGear();
    else if (S.anchor && g !== 0 && S.phase === 'sail') S.anchor = false;
    renderHud();
    return true;
  }
  function gearStep(delta) {
    if (S.phase !== 'sail') return;
    initAudio();
    setGear(clamp(S.gear + delta, GEAR_MIN, GEAR_MAX));
    showGearPanel(PANEL_HOLD);
  }
  function bindThrottle() {
    if (!throttleEl || !thrGrip) return;
    const clearDragY = () => { if (thrGrip) thrGrip.style.removeProperty('--drag-y'); };
    const thrEnd = (e, cancelled) => {
      const T = RT.thr; if (!T || e.pointerId !== T.pid) return;
      RT.thr = null;
      throttleEl.classList.remove('drag');
      clearDragY();
      if (T.moved) {
        if (S.gear !== T.gear0) { if (!cancelled) commitGear(); else renderHud(); }
        else SFX.tick();
      } else {
        SFX.tick();
      }
      renderHud();
      showGearPanel(PANEL_HOLD);
    };
    throttleEl.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.target && e.target.closest && e.target.closest('.thr-panel')) return; // 5단 패널은 자체 탭 처리
      if (S.phase !== 'sail' || RT.paused) return;
      e.stopPropagation(); e.preventDefault();
      initAudio();
      const h = throttleEl.getBoundingClientRect().height || 1;
      const levK = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--lev-k')) || GEAR_VIS_STEP;
      const stepPx = h * levK;
      RT.thr = { pid: e.pointerId, y0: e.clientY, gear0: S.gear, moved: false, step: stepPx, max: stepPx * 2 };
      throttleEl.classList.add('drag');
      thrGrip.style.setProperty('--drag-y', '0px');
      showGearPanel(0);                       // 만지는 순간 패널 페이드인(손 떼기 전까지 유지)
      try { throttleEl.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });
    throttleEl.addEventListener('pointermove', e => {
      const T = RT.thr; if (!T || e.pointerId !== T.pid) return;
      const dy = e.clientY - T.y0;
      if (!T.moved) {
        if (Math.abs(dy) < 7) return;
        T.moved = true;
      }
      // 놓칠 때까지 손가락을 그대로 따라오는 실시간 위치(px, 음수=위) — 슬롯 끝에서 클램프
      const off0 = -T.gear0 * T.step;
      const pos = clamp(off0 + dy, -T.max, T.max);
      const g = clamp(T.gear0 + Math.round(-dy / GEAR_TRAVEL), GEAR_MIN, GEAR_MAX);
      if (g !== S.gear) { S.gear = g; SFX.tick(); renderThrottle(); }
      // CSS 노치(--lev-dy = -g*step)는 이미 새 단으로 점프하므로, 남는 차이만 --drag-y 로 보정해 합을 연속으로
      const dragY = pos + g * T.step;
      thrGrip.style.setProperty('--drag-y', dragY.toFixed(2) + 'px');
    });
    throttleEl.addEventListener('pointerup', e => thrEnd(e, false));
    throttleEl.addEventListener('pointercancel', e => thrEnd(e, true));
    throttleEl.addEventListener('lostpointercapture', e => { if (RT.thr && e.pointerId === RT.thr.pid) thrEnd(e, true); });
    // 패널의 5단 라벨 직접 탭 — 탭 후 0.9초 뒤 자동 숨김
    $$('.thr-notch', thrRows).forEach(b => {
      b.addEventListener('pointerdown', e => e.stopPropagation());
      b.addEventListener('click', e => {
        e.stopPropagation();
        if (S.phase !== 'sail' || RT.paused) return;
        initAudio();
        const g = +b.dataset.gear;
        showGearPanel(PANEL_HOLD);
        if (g === S.gear) { SFX.tick(); renderHud(); } else setGear(g);
      });
    });
  }

  /* ---------------------------------------------------------------- voyage flow */
  function startVoyage(fresh) {
    initAudio();
    if (fresh) {
      const st0 = REGION_START[S.region];
      S.x = st0.x; S.z = st0.z; S.heading = st0.heading; S.speed = 0; S.throttle = 0; S.gear = 0; S.rudder = 0; S.anchor = false; S.sailOpen = true;
      S.visited = {}; S.visitOrder = 0; S.track = [[S.x, S.z]]; S.distanceNm = 0;
      S.dayIdx = REGION_DAY0[S.region]; S.clock = REGION_CLOCK0[S.region] || 17 * 60 + 20;
      S.water = 82; S.food = 64; S.stress = 34; S.lookYaw = 0; S.lookPitch = 0;
      S.islandDone = {};
      RT.enc = null; RT.coast = null; RT.gust = null; RT.wake = []; hideEventBar();
      RT.eventNextAt = RT.simTime + 22; RT.gustNextAt = RT.simTime + 14; RT.nextGustKind = 'gust';
      RT.nightGaze = 0; RT.nightGazedToast = false; RT.anchorHint = false;
      if (W.setPalette) W.setPalette(DAY_PHASES[S.dayIdx], true);
    }
    S.started = true;
    const firstPort = PORTS[0];
    if (firstPort && !S.visited[firstPort.id]) {
      S.visited[firstPort.id] = { order: ++S.visitOrder, at: Date.now(), note: firstPort.note };
      logJournal('arrive', S.region === 'okinawa' ? '⚓ 나하항 출항 — 2구간 오키나와 에메랄드 항해의 시작' : (S.region === 'taiwan' ? '⚓ 화롄항 출항 — 3구간 타이완 해협 사파이어 항해의 시작' : (S.region === 'southchinasea' ? '⚓ 다낭항 출항 — 4구간 남중국해 베트남 해안 항해의 시작' : (S.region === 'indian' ? '⚓ 포트루이스 출항 — 5구간 인도양 에메랄드 라군 항해의 시작' : (S.region === 'southafrica' ? '⚓ 리차즈베이 출항 — 6구간 남아프리카 코발트 항해의 시작' : (S.region === 'southatlantic' ? '⚓ 세인트헬레나 출항 — 7구간 남대서양 사파이어·터콰이즈 항해의 시작' : (S.region === 'caribbean' ? '⚓ 그레나다 출항 — 8구간 카리브해 크리스탈 아쿠아 항해의 시작' : (S.region === 'eastpacific' ? '⚓ 발보아(파나마 운하) 출항 — 9구간 동태평양 사파이어 항해의 시작' : (S.region === 'southpacific' ? '⚓ 보라보라 출항 — 10구간 남태평양 터콰이즈 라군 항해의 시작' : (S.region === 'homecoming' ? '⚓ 다윈 출항 — 11구간 귀항 항로(다윈 → 롬복 → 팔라완 → 제주) 항해의 시작' : '⚓ 제주항 출항 — 1인칭 360° 항해의 시작'))))))))));
    }
    if (!S.track.length) S.track = [[S.x, S.z]];
    sheetTitle.hidden = true; sheetArrival.hidden = true; sheetVictory.hidden = true;
    RT.camMode = 'sail'; W.setIslandActive(null); W.setCamMode('sail', 0.01);
    setPhase('sail');
    W.blendCam(fresh ? 1.3 : 0.7);
    hint.classList.remove('off'); RT.hintTimer = 0;
    const tgt = currentTarget();
    if (tgt) { const nm = (Math.hypot(S.x - tgt.x, S.z - tgt.z) / NM_UNITS).toFixed(1); showToast(`⛵ 출항! ${tgt.name}까지 ${nm}해리`, 'good', 2600); }
    SFX.sail(); SFX.click();
    save(); renderHud();
    // island pack (mint.gg CC0 PBR props, lazy) starts downloading in the background so landing is instant later
    setTimeout(() => { try { if (W.prefetchShore) W.prefetchShore(); } catch (e) { /* ignore */ } }, 700);
  }

  function arrivalLedeText(port) {
    if (port.id === 'seongsan') return '일출봉 아래 하얀 등대에 닻을 내렸어요. 섬에 내려 보급·힐링·사진을 즐기고 추자도로 이어서 항해해요.';
    if (port.id === 'chuja') return '여울과 바위 절벽의 섬, 추자도에 닿았어요. 모닥불 곁에서 별밤을 보며 힐링해요!';
    if (port.id === 'naha') return '에메랄드빛 나하항에 닻을 내렸어요. 시콰사 주스와 오키나와 소바, 에메랄드 해변을 둘러보세요.';
    if (port.id === 'zamami') return '산호초가 반짝이는 자마미섬에 닿았어요. 에메랄드 해변에서 힐링하고 이시가키로 이어서 항해해요.';
    if (port.id === 'ishigaki') return '2구간의 마지막 섬, 이시가키섬에 닿았어요! 등대 전망대와 에메랄드 해변을 즐겨요!';
    if (port.id === 'hualien') return '태평양 절벽이 병풍처럼 솟은 화롄항에 닻을 내렸어요. 우롱 밀크티와 루로우판, 절벽 파도 전망을 즐겨 보세요.';
    if (port.id === 'keelung') return '야시장 불빛이 반짝이는 지룽항에 닿았어요. 버블티와 야시장 만두, 항구 노을을 즐기고 타이베이로 이어서 항해해요.';
    if (port.id === 'taipei') return '3구간의 마지막 항구, 타이베이(단수이)에 닿았어요! 붉은 등대와 강변 노을, 타이베이 101 원경을 즐겨요!';
    if (port.id === 'danang') return '미케 해변과 용다리가 반기는 다낭항에 닻을 내렸어요. 카페 쓰어다와 반미·쌀국수, 해변 산책과 용다리 전망을 즐겨 보세요.';
    if (port.id === 'hoian') return '노란 회벽과 색색 등불이 반짝이는 호이안(참섬)에 닿았어요. 코코넛 주스와 까오라우, 등불 거리와 산호초 전망을 즐기고 리썬섬으로 이어서 항해해요.';
    if (port.id === 'lyson') return '4구간의 마지막 섬, 리썬섬에 닿았어요! 현무암 절벽과 푸른 분화구, 등대 완주 도장을 즐겨요!';
    if (port.id === 'mauritius') return '하얀 산호 백사장과 에메랄드 라군이 반기는 모리셔스 포트루이스에 닻을 내렸어요. 망고 라씨와 피시 커리, 라군 해변 산책과 수중폭포 전망을 즐겨 보세요.';
    if (port.id === 'reunion') return '푸른 화산 봉우리와 폭포가 솟은 레위니옹에 닿았어요. 사탕수수 주스와 크레올 카리, 화산 봉우리 산책과 폭포 전망을 즐기고 노시베로 이어서 항해해요.';
    if (port.id === 'nosybe') return '5구간의 마지막 섬, 마다가스카르 노시베에 닿았어요! 바오밥나무 그늘과 붉은 흙, 바오밥 거리 포토 완주 도장을 즐겨요!';
    if (port.id === 'richardsbay') return '에메랄드 아열대 하구와 황금 모래 언덕이 반기는 리차즈베이에 닻을 내렸어요. 열대 주스와 브레이 생선 구이, 황금 사구 산책과 에메랄드 하구 전망을 즐겨 보세요.';
    if (port.id === 'durban') return '골든 마일 긴 해변과 서핑 파도가 넘실대는 더반에 닿았어요. 사탕수수 주스와 버니차우, 골든 마일 해변 산책과 서핑 파도 전망을 즐기고 케이프타운으로 이어서 항해해요.';
    if (port.id === 'capetown') return '6구간의 마지막 항구, 케이프타운(희망봉)에 닿았어요! 테이블 마운틴과 희망봉 등대, 루이보스 아이스티와 케이프 피시앤칩스, 볼더스 비치 펭귄 군락 완주 도장을 즐겨요!';
    if (port.id === 'sthelena') return '검은 현무암 협곡과 야곱의 사다리가 솟은 세인트헬레나에 닿았어요! 7구간 출항 — 제임스타운 광장과 석조 시계탑, 세인트헬레나 커피와 피시케이크·플로를 즐겨 보세요.';
    if (port.id === 'fernando') return '바다거북 보호 캠프와 모로 두 피쿠가 반기는 페르난두 지 노로냐에 닿았어요! 아사이 볼과 모케카 해물 스튜, 터콰이즈 바이아 두 산슈를 둘러보고 헤시피로 이어서 항해해요.';
    if (port.id === 'recife') return '7구간의 마지막 항구, 헤시피(올린다)에 닿았어요! 카니발 아치와 프레보 우산 거리, 콘페티가 흘날리는 축제 광장에서 카이피리냐와 아카라제를 즐겨요!';
    if (port.id === 'grenada') return '향신료의 섬 그레나다에 닿았어요! 8구간 출항 — 파스텔 언덕 마을과 세인트조지스 향신료 시장, 라임 주스·소렐 티와 오일다운 스튜, 그랜드 안스 해변을 즐겨 보세요.';
    if (port.id === 'stlucia') return '쌍둥이 피통 산이 우뚝 솟은 세인트루시아에 닿았어요! 스틸드럼이 울려 퍼지는 ST. LUCIA CARNIVAL 광장과 망고 스무디, 그린피그 & 솔트피시를 즐겨 보세요.';
    if (port.id === 'panama') return '8구간의 마지막 항구, 파나마(산블라스)에 닿았어요! 쿠나 몰라 천막과 파나마 운하 관문, 라스파도 빙수와 세비체, 산블라스 백사장을 즐겨요!'
    if (port.id === 'balboa') return '파나마 운하의 태평양 출구, 발보아에 닿았어요! 9구간 동태평양 출항 — 미터 게이트 갑문과 관제 타워, 폴레라 축제 광장과 열대 시장, 파인애플 주스와 엠파나다를 즐겨 보세요.'
    if (port.id === 'galapagos') return '적도 0°의 갈라파고스에 닿았어요! 0° 기념비와 다윈 연구소 데크, 현무암 해안의 바다이구아나·바다사자·땅거북, 갈라파고스 세비체를 즐겨 보세요.'
    if (port.id === 'marquesas') return '9구간의 마지막 항구, 마르키즈(누쿠히바)에 닿았어요! 뾰족한 에메랄드 화산 봉우리와 티키 조각상, 꽃 화환과 불춤 축제 광장, 코코넛 워터와 구운 브레드프루트를 즐겨요!'
    if (port.id === 'borabora') return '10구간 남태평양 출항! 뾰족한 오테마누산과 터콰이즈 라군 위 수상 방갈로, 꽃 목걸이·우쿨렐레 시장이 반기는 보라보라에 닿았어요. 코코넛 워터와 타히티 포아송 크뤼를 즐겨 보세요.'
    if (port.id === 'tonga') return '석회암 절벽과 타파 천 아치, 라칼라카 전통 북·춤 축제가 열리는 통가(바바우)에 닿았어요! 바바우 샘물과 통가 오타 이카, 폴리네시아 목조 카누를 즐겨 보세요.'
    if (port.id === 'fiji') return '10구간의 마지막 항구, 피지(난디)에 닿았어요! BULA! 환영 아치와 히비스커스 꽃, 카바 세리머니 오두막과 남태평양 비치 마켓에서 피지 코코넛 워터와 구운 타로&코코넛을 즐겨요!'
    if (port.id === 'darwin') return '11구간 귀항 출항! 붉은 사암 절벽과 민딜 비치 선셋 마켓, 원주민 도트 패턴 토템이 반기는 호주 다윈에 닿았어요. 빌라봉 식수와 다윈 바라문디 그릴, 노을 벤치를 즐겨 보세요.'
    if (port.id === 'lombok') return '린자니 화산과 찬디 벤타르 석문, 바틱 천막과 대나무 가제보, 꽃 공양과 가믈란이 어우러진 롬복에 닿았어요! 린자니 샘물과 롬복 나시고렝을 즐겨 보세요.'
    if (port.id === 'philippines') return '11구간의 마지막 항구, 팔라완(필리핀)에 닿았어요! 에메랄드 카르스트 첨탑과 SINULOG·PAHIYAS 축제 아치, 방카 보트와 열대 과일 노점에서 부코 코코넛 워터와 시니강을 즐긴 뒤 — 제주 귀항 완주 리포트를 열어 보세요!'
    return '제주항에 닻을 내렸어요. 섬에 내려 우물·감귤 가게·노을 벤치를 둘러보세요.';
  }

  function showArrivalSheet(port, revisit, order) {
    const allDone = visitedCount() >= PORTS.length;
    const nt = currentTarget();
    const dd = islandDone(port.id);
    const cnt = islandDoneCount(port.id);
    RT.arrivalPort = port.id;
    hideEventBar();
    setPhase('arrival');
    stampName.textContent = port.name;
    arriveEyebrow.textContent = revisit ? `${port.name} · 다시 정박` : `${order}번째 정박 · ${port.name}`;
    arriveTitle.textContent = revisit ? `⚓ ${port.name}에 다시 정박!` : `🏝️ ${port.name} 도착!`;
    arriveLede.textContent = arrivalLedeText(port);
    if (revisit) {
      arriveChips.innerHTML = `<span>🏝️ 섬 탐험 ${cnt}/4</span>${cnt ? '<span>✕ 지도에 정복 도장</span>' : '<span>빛나는 링 4곳을 찾아보세요</span>'}`;
    } else {
      arriveChips.innerHTML = '<span>💧 식수 +18</span><span>🐟 식량 +14</span><span>😌 스트레스 -14</span><span>⚓ 도장 +1</span>';
    }
    if (nt) {
      const nm = (Math.hypot(nt.x - port.x, nt.z - port.z) / NM_UNITS).toFixed(0);
      nextLeg.textContent = `다음 항로 · ${port.name} → ${nt.name} · ${nm}해리 · 섬 활동 ${cnt}/4`;
      btnNextLeg.textContent = `${nt.name}로 출항`;
      btnNextLeg.hidden = false;
    } else {
      nextLeg.textContent = `최종 항구 도착 · 섬 활동 ${cnt}/4 — 섬 활동을 1개 마치면 🎉 ${STAGE_NO[S.region]}구간 완주 리포트가 열려요`;
      btnNextLeg.textContent = '⛵ 배로 돌아가 계속 항해';
      btnNextLeg.hidden = false;
    }
    btnArriveLand.textContent = revisit ? `🏝️ ${port.name} 다시 내리기` : '🏝️ 섬에 내려 둘러보기';
    btnArriveVictory.hidden = !(allDone && cnt >= 1);
    btnArriveVictory.textContent = `🎉 ${STAGE_NO[S.region]}구간 완주 보기`;
    stampBadge.classList.remove('landing'); void stampBadge.offsetWidth; stampBadge.classList.add('landing');
    sheetArrival.hidden = false;
    renderHud();
  }

  function doArrival(port) {
    const order = ++S.visitOrder;
    S.visited[port.id] = { order, at: Date.now(), note: port.note };
    S.stress = clamp(S.stress - 14, 0, 100);
    S.water = clamp(S.water + 18, 0, 100); S.food = clamp(S.food + 14, 0, 100);
    S.speed = 0; S.throttle = 0; S.gear = 0; S.rudder = 0; S.anchor = true;
    logJournal('arrive', `🏝️ ${port.name} 정박 (${order}번째 항구) — 💧+18 🐟+14 😌-14`);
    SFX.arrive(); buzz([30, 40, 30]);
    hideEventBar();
    showArrivalSheet(port, false, order);
    save(); renderHud();
  }

  const VICTORY_TEXT = {
    jeju: { title: '🎉 추자도 도착!', lede: '제주항 → 성산포 → 추자도, 42해리를 1인칭으로 항해했습니다.', land: '🏝️ 추자도 다시 내리기', next: '다음은 🌺 2구간 · 오키나와 산호 바다가 기다리고 있어요!', btn: '🌺 2구간 · 오키나와 출항', log: '🎉 1구간 완주 리포트 — 제주항·성산포·추자도 정복지 지도 완성' },
    okinawa: { title: '🎉 이시가키섬 도착!', lede: '나하항 → 자마미섬 → 이시가키섬, 에메랄드 산호 바다를 1인칭으로 항해했습니다.', land: '🏝️ 이시가키섬 다시 내리기', next: '다음은 🌏 3구간 · 타이완 해협이 기다리고 있어요!', btn: '🌏 3구간 · 타이완 해협 출항', log: '🎉 2구간 완주 리포트 — 나하항·자마미섬·이시가키섬 정복지 지도 완성' },
    taiwan: { title: '🎉 타이베이(단수이) 도착!', lede: '화롄항 → 지룽항 → 타이베이(단수이), 타이완 해협을 1인칭으로 항해했습니다.', land: '🏝️ 타이베이 다시 내리기', next: '다음은 🇻🇳 4구간 · 남중국해가 기다리고 있어요!', btn: '🇻🇳 4구간 · 남중국해 출항', log: '🎉 3구간 완주 리포트 — 화롄항·지룽항·타이베이 정복지 지도 완성' },
    southchinasea: { title: '🎉 리썬섬 도착!', lede: '다낭항 → 호이안(참섬) → 리썬섬, 남중국해 베트남 해안을 1인칭으로 항해했습니다.', land: '🏝️ 리썬섬 다시 내리기', next: '다음은 🌊 5구간 · 인도양이 기다리고 있어요!', btn: '🌊 5구간 · 인도양 출항', log: '🎉 4구간 완주 리포트 — 다낭항·호이안(참섬)·리썬섬 정복지 지도 완성' },
    indian: { title: '🎉 노시베 도착!', lede: '포트루이스(모리셔스) → 레위니옹 → 노시베(마다가스카르), 인도양 에메랄드 라군과 화산섬을 1인칭으로 항해했습니다.', land: '🏝️ 노시베 다시 내리기', next: '다음은 🇿🇦 6구간 · 남아프리카(리차즈베이 → 더반 → 케이프타운) 항로가 기다리고 있어요!', btn: '🇿🇦 6구간 · 남아프리카 출항', log: '🎉 5구간 완주 리포트 — 포트루이스·레위니옹·노시베 정복지 지도 완성' },
    southafrica: { title: '🎉 케이프타운(희망봉) 도착!', lede: '리차즈베이 → 더반 → 케이프타운(희망봉), 남아프리카 해안을 1인칭으로 항해했습니다.', land: '🏝️ 케이프타운 다시 내리기', next: '다음은 🇧🇷 7구간 · 남대서양(세인트헬레나 → 페르난두지노로냐 → 헤시피) 항로가 기다리고 있어요!', btn: '🇧🇷 7구간 · 남대서양 출항', log: '🎉 6구간 완주 리포트 — 리차즈베이·더반·케이프타운 정복지 지도 완성' },
    southatlantic: { title: '🎉 헤시피(올린다) 도착!', lede: '세인트헬레나 → 페르난두 지 노로냐 → 헤시피(올린다), 남대서양 사파이어·터콰이즈 바다를 1인칭으로 항해했습니다.', land: '🏝️ 헤시피 다시 내리기', next: '다음은 🇱🇨 8구간 · 카리브해 항로가 기다리고 있어요!', btn: '🇱🇨 8구간 · 카리브해 출항', log: '🎉 7구간 완주 리포트 — 세인트헬레나·페르난두 지 노로냐·헤시피 정복지 지도 완성' },
    caribbean: { title: '🎉 파나마(산블라스) 도착!', lede: '그레나다 → 세인트루시아 → 파나마(산블라스), 카리브해 크리스탈 아쿠아 바다를 1인칭으로 항해했습니다.', land: '🏝️ 파나마 산블라스 다시 내리기', next: '다음은 🇪🇨 9구간 · 동태평양(발보아 파나마운하 → 갈라파고스 → 마르키즈) 항로가 기다리고 있어요!', btn: '🇪🇨 9구간 · 동태평양 출항', log: '🎉 8구간 완주 리포트 — 그레나다·세인트루시아·파나마(산블라스) 정복지 지도 완성' },
    eastpacific: { title: '🎉 마르키즈(누쿠히바) 도착!', lede: '발보아(파나마 운하) → 갈라파고스 → 마르키즈(누쿠히바), 동태평양 사파이어 바다를 1인칭으로 항해했습니다.', land: '🏝️ 마르키즈 누쿠히바 다시 내리기', next: '다음은 🌺 10구간 · 남태평양(보라보라 → 통가 → 피지) 항로가 기다리고 있어요!', btn: '🌺 10구간 · 남태평양 출항', log: '🎉 9구간 완주 리포트 — 발보아·갈라파고스·마르키즈(누쿠히바) 정복지 지도 완성' },
    southpacific: { title: '🎉 피지(난디) 도착!', lede: '보라보라 → 통가(바바우) → 피지(난디), 남태평양 터콰이즈 라군을 1인칭으로 항해했습니다.', land: '🏝️ 피지 난디 다시 내리기', next: '다음은 🏠 11구간 · 귀항 엔딩(다윈 → 롬복 → 팔라완 → 제주) 항로가 기다리고 있어요!', btn: '🏠 11구간 · 귀항 엔딩 출항', log: '🎉 10구간 완주 리포트 — 보라보라·통가(바바우)·피지(난디) 정복지 지도 완성' },
    homecoming: { title: '🌍 세계일주 완주! 제주 귀항', lede: '다윈 → 롬복 → 팔라완, 그리고 마침내 제주 — 11구간 세계일주 대장정을 완주했습니다!', land: '🏝️ 팔라완 다시 내리기', next: '열한 바다를 건넌 항해자, 마침내 제주 앞바다에 닿았어요. 세계일주 완주를 축하해요!', btn: '', log: '🌍 11구간 귀항 완주 — 세계일주 완주! 다윈·롬복·팔라완(필리핀) → 제주 귀항' },
  };
  const NEXT_REGION = { jeju: 'okinawa', okinawa: 'taiwan', taiwan: 'southchinasea', southchinasea: 'indian', indian: 'southafrica', southafrica: 'southatlantic', southatlantic: 'caribbean', caribbean: 'eastpacific', eastpacific: 'southpacific', southpacific: 'homecoming', homecoming: null };
  const REGION_ORDER = ['jeju', 'okinawa', 'taiwan', 'southchinasea', 'indian', 'southafrica', 'southatlantic', 'caribbean', 'eastpacific', 'southpacific', 'homecoming'];
  // 세계일주 완주 리포트 — 11개 해역 세이브를 모두 합산한다 (정박 항구·총 항해 거리·사진)
  function worldTourTotals() {
    let ports = 0, portsTotal = 0, dist = 0, photos = 0;
    for (const r of REGION_ORDER) {
      const all = PORT_SETS[r] || [];
      portsTotal += all.length;
      let d = null;
      if (r === S.region) d = { visited: S.visited, distanceNm: S.distanceNm, photos: S.photos };
      else d = readSave(r);
      if (!d) continue;
      const vis = d.visited || {};
      for (const p of all) if (vis[p.id]) ports++;
      dist += +d.distanceNm || 0; photos += d.photos | 0;
    }
    return { ports, portsTotal, dist, photos };
  }
  // 🎁 세계일주 귀향 전리품 — 11개 구간 나라별 기념품 진열장 + 황금 완주 훈장 (v20270102-6 · 순수 UI/CSS, 새 GLSL 0)
  const SOUVENIRS = [
    { region: 'jeju', stage: 1, icon: '🗿', name: '돌하르방 미니어처', sub: '제주' },
    { region: 'okinawa', stage: 2, icon: '🦁', name: '붉은 시사 인형', sub: '오키나와' },
    { region: 'taiwan', stage: 3, icon: '🏮', name: '핑시 미니 천등', sub: '타이완' },
    { region: 'southchinasea', stage: 4, icon: '🏮', name: '호이안 비단 등불', sub: '남중국해' },
    { region: 'indian', stage: 5, icon: '🌺', name: '바닐라 향신료 병', sub: '인도양' },
    { region: 'southafrica', stage: 6, icon: '🐧', name: '볼더스 펭귄 배지', sub: '남아프리카' },
    { region: 'southatlantic', stage: 7, icon: '☂️', name: '프레보 카니발 우산', sub: '남대서양' },
    { region: 'caribbean', stage: 8, icon: '🧵', name: '파나마 몰라 자수 패치', sub: '카리브해' },
    { region: 'eastpacific', stage: 9, icon: '🌍', name: '적도 0° 황동 배지', sub: '동태평양' },
    { region: 'southpacific', stage: 10, icon: '🌺', name: '보라보라 레이 & 우쿨렐레', sub: '남태평양' },
    { region: 'homecoming', stage: 11, icon: '🐚', name: '진주 나전 조개 껍데기', sub: '귀항' },
  ];
  // 그 구간의 항구 3곳을 모두 정박했으면 완주로 본다 (현재 해역은 진행 중인 S.visited, 나머지는 그 해역 세이브).
  function regionStageDone(r) {
    const all = PORT_SETS[r] || [];
    if (!all.length) return false;
    let v = null;
    if (r === S.region) v = S.visited;
    else { const d = readSave(r); v = (d && d.visited) ? d.visited : null; }
    if (!v) return false;
    for (const p of all) if (!v[p.id]) return false;
    return true;
  }
  function souvenirDoneCount() { return SOUVENIRS.filter(sv => regionStageDone(sv.region)).length; }
  function souvenirGridHTML(compact) {
    return SOUVENIRS.map(sv => {
      const on = regionStageDone(sv.region);
      return `<div class="sv-item${on ? ' on' : ' locked'}" data-region="${sv.region}" title="${sv.name}${on ? '' : ' — 아직 미획득'}"><span class="sv-ic">${sv.icon}</span><span class="sv-tx"><b>${sv.name}</b><i>${sv.stage}구간 ${sv.sub}${on ? ' ✓' : ' · 미획득'}</i></span></div>`;
    }).join('');
  }
  function medalSummaryHTML(m) {
    return `총 항해 ${(+m.dist || 0).toFixed(1)}해리 · 정박 ${m.ports | 0}곳 · 도감 ${m.codex | 0}/${FISH.length}종 · 특별한 조우 ${m.specials | 0}/${SPECIALS.length}종`;
  }
  // 도감 탭 기념 진열장 — 완주 훈장과 11개 전리품을 언제든 다시 볼 수 있다
  function renderSouvenirShelf() {
    if (!souvenirShelf) return;
    const m = S.tourMedal, done = souvenirDoneCount();
    souvenirShelf.innerHTML = `<div class="sv-head">🎁 세계일주 귀향 전리품 진열장 <small>${done}/${SOUVENIRS.length}</small></div>
      <div class="sv-medal${m ? ' on' : ' locked'}"><span class="sv-medal-ic">🏆</span><span class="sv-tx"><b>황금 닻 · 세계일주 항해사 훈장</b><i>${m ? `11/11 구간 완주 수여 · ${medalSummaryHTML(m)}` : '11/11 구간을 완주하면 자동으로 수여돼요 — 미획득'}</i></span></div>
      <div class="sv-grid">${souvenirGridHTML(false)}</div>`;
  }
  function spawnEndingConfetti() {
    if (!endingConfetti) return;
    endingConfetti.innerHTML = '';
    const cols = ['#ffd23e', '#e23c3c', '#2f9ae0', '#2fb06a', '#ff7a2e', '#a04fd0', '#ffffff', '#3fa0a0'];
    for (let i = 0; i < 64; i++) {
      const p = document.createElement('i');
      p.style.left = (Math.random() * 100).toFixed(2) + '%';
      p.style.background = cols[i % cols.length];
      p.style.animationDelay = (Math.random() * 2.4).toFixed(2) + 's';
      p.style.animationDuration = (2.6 + Math.random() * 2.4).toFixed(2) + 's';
      p.style.setProperty('--rot', (Math.random() * 720 - 360).toFixed(0) + 'deg');
      p.style.width = (5 + Math.random() * 6).toFixed(1) + 'px';
      p.style.height = (8 + Math.random() * 8).toFixed(1) + 'px';
      endingConfetti.appendChild(p);
    }
  }
  function openVictoryReport() {
    const VT = VICTORY_TEXT[S.region] || VICTORY_TEXT.jeju;
    const STG = STAGE_NO[S.region];
    const port = PORTS[PORTS.length - 1];
    const ENDING = S.region === 'homecoming';
    setPhase('victory');
    victoryStamp.querySelector('span').textContent = ENDING ? '제주 귀항' : port.name;
    victoryStamp.querySelector('small').textContent = ENDING ? '세계일주 완주' : `${STG}구간 완주`;
    victoryStamp.classList.remove('landing'); void victoryStamp.offsetWidth; victoryStamp.classList.add('landing');
    if (victoryEyebrow) victoryEyebrow.textContent = ENDING ? '🌍 세계일주 완주 · 11/11 구간' : `${STG}구간 완주`;
    if (victoryTitle) victoryTitle.textContent = VT.title;
    if (victoryLede) victoryLede.textContent = VT.lede;
    if (btnVictoryOki) {
      // 7구간(남대서양)은 8구간 카리브해가 다음 업데이트 예정이라 예고 버튼을 남기고 클릭하면 안내 토스트 / 6구간은 7구간으로 실제 진입
      btnVictoryOki.hidden = !(NEXT_REGION[S.region] || S.region === 'southatlantic' || S.region === 'caribbean' || S.region === 'eastpacific' || S.region === 'southpacific');
      btnVictoryOki.textContent = VT.btn || '';
      btnVictoryOki.dataset.soon = (S.region === 'homecoming') ? '1' : '';
    }
    if (btnVictoryLand) btnVictoryLand.textContent = VT.land;
    if (victoryNextNote) victoryNextNote.textContent = VT.next;
    const totalAct = ISLAND_KINDS.reduce((a, k) => a + PORTS.filter(p => S.islandDone[p.id] && S.islandDone[p.id][k]).length, 0);
    const cardEl = sheetVictory.querySelector('.arrival-card');
    if (ENDING) {
      const tot = worldTourTotals();
      const codexPct = Math.round(foundCount() / Math.max(1, FISH.length) * 100);
      const invited = worldTourTotals().portsTotal;
      // 🏆 황금 닻 · 세계일주 항해사 훈장 — 11/11 완주 시 자동 수여, 세이브에 영구 보관 (최고 기록 유지)
      const prevM = S.tourMedal || {};
      S.tourMedal = { at: prevM.at || Date.now(), dist: Math.max(+prevM.dist || 0, +tot.dist.toFixed(1)), ports: Math.max(prevM.ports | 0, tot.ports), codex: Math.max(prevM.codex | 0, foundCount()), specials: Math.max(prevM.specials | 0, specialsFound()) };
      if (endingTrophy) {
        const m = S.tourMedal; const md = new Date(m.at);
        const mdStr = `${md.getFullYear()}.${pad2(md.getMonth() + 1)}.${pad2(md.getDate())}`;
        endingTrophy.innerHTML = `<div class="end-medal"><span class="em-ic">🏆</span><span class="em-tx"><b>황금 닻 · 세계일주 항해사 훈장</b><i>11/11 구간 완주 · ${mdStr} 수여</i><em>${medalSummaryHTML(m)}</em></span></div>
          <div class="end-shelf-title">🎁 세계일주 귀향 전리품 진열장 <small>${souvenirDoneCount()}/${SOUVENIRS.length}</small></div>
          <div class="end-shelf">${souvenirGridHTML(true)}</div>`;
      }
      victoryStats.innerHTML = `
        <div class="end-hero">🌍 <b>11/11 구간 · 세계일주 완주!</b><span>총 항해 ${tot.dist.toFixed(1)} 해리 · 마침내 제주 앞바다에 닿았어요</span></div>
        <div>총 완주 구간<b>11 / 11</b></div>
        <div>총 정박 항구<b>${tot.ports} / ${invited}곳</b></div>
        <div>통합 도감 달성률<b>${foundCount()} / ${FISH.length}종 · ${codexPct}%</b></div>
        <div>특별한 조우<b>${specialsFound()} / ${SPECIALS.length}종</b></div>
        <div>총 항해 거리<b>${tot.dist.toFixed(1)} 해리</b></div>
        <div>사진<b>${tot.photos}장</b></div>`;
    } else {
      victoryStats.innerHTML = `
      <div>총 항해 거리<b>${S.distanceNm.toFixed(1)} 해리</b></div>
      <div>정박 항구<b>${visitedCount()}/3</b></div>
      <div>✕ 정복지 (섬 활동)<b>${conqueredCount()}/3 · ${totalAct}/12</b></div>
      <div>만난 친구<b>${foundCount()}/${FISH.length}</b></div>
      <div>특별한 조우<b>${specialsFound()}/${SPECIALS.length}</b></div>
      <div>수영·요리·사진<b>${S.swims}·${S.cooked}·${S.photos}</b></div>`;
    }
    if (cardEl) cardEl.classList.toggle('ending', ENDING);
    if (endingExtra) endingExtra.hidden = !ENDING;
    if (endingTrophy) endingTrophy.hidden = !ENDING;
    if (btnSailAgain) btnSailAgain.hidden = ENDING;
    if (btnVictoryLand) btnVictoryLand.hidden = ENDING;
    if (btnVictoryMap) btnVictoryMap.hidden = ENDING;
    if (ENDING) spawnEndingConfetti();
    sheetVictory.hidden = false;
    SFX.arrive();
    logJournal('victory', VT.log);
    save(); renderHud();
  }

  function closeVictory() {
    sheetVictory.hidden = true;
    if (S.phase === 'victory') { setPhase('sail'); W.setCamMode('sail', 0.01); W.blendCam(0.6); }
  }

  function goNextLeg() {
    sheetArrival.hidden = true;
    const nt = currentTarget();
    if (!nt) {
      // all ports visited — tuck the card away and stay anchored at the island
      S.anchor = true; S.throttle = 0; S.gear = 0;
      setPhase('sail'); W.setCamMode('sail', 0.01); W.blendCam(0.6);
      showToast('⛵ 배로 돌아왔어요 — 🏝️ 내리기로 섬에 다시 갈 수 있어요', '', 2200);
      save(); renderHud();
      return;
    }
    S.phase = 'sail'; stage.dataset.phase = 'sail';
    S.anchor = false; S.throttle = 0; S.gear = 0; S.sailOpen = true; S.rudder = 0;
    setPhase('sail'); W.setCamMode('sail', 0.01); W.blendCam(0.6);
    const nm = (Math.hypot(S.x - nt.x, S.z - nt.z) / NM_UNITS).toFixed(0);
    showToast(`⛵ ${nt.name}로 출항! ${nm}해리`, 'good', 2400);
    logJournal('depart', `⛵ ${nt.name}로 출항 — ${nm}해리 항로`);
    SFX.sail(); save(); renderHud();
  }

  function departFromPort(id) {
    const port = PORTS.find(p => p.id === id); if (!port) return;
    const dk = dockSpotFor(port);
    S.x = dk.x; S.z = dk.z; S.heading = dk.heading;
    S.speed = 0; S.throttle = 0; S.gear = 0; S.anchor = false; S.sailOpen = true; S.rudder = 0;
    RT.wake = []; hideEventBar();
    sheetArrival.hidden = true; sheetVictory.hidden = true;
    RT.camMode = 'sail'; W.setIslandActive(null); W.setCamMode('sail', 0.8); W.blendCam(0.8);
    setPhase('sail');
    const nt = currentTarget();
    showToast(nt ? `⛵ ${port.name}에서 출항 — ${nt.name}까지 ${(Math.hypot(S.x - nt.x, S.z - nt.z) / NM_UNITS).toFixed(0)}해리` : `⛵ ${port.name}에서 출항합니다`, 'good', 2600);
    logJournal('depart', `⛵ ${port.name}에서 출항`);
    SFX.sail(); save(); renderHud();
  }

  function sailAgain() {
    sheetVictory.hidden = true;
    const st0 = REGION_START[S.region];
    S.x = st0.x; S.z = st0.z; S.heading = st0.heading; S.speed = 0; S.throttle = 0; S.gear = 0; S.rudder = 0; S.anchor = false; S.sailOpen = true;
    S.visited = {}; S.visitOrder = 0; S.track = [[S.x, S.z]]; S.water = 82; S.food = 64; S.stress = 34;
    S.dayIdx = REGION_DAY0[S.region]; S.clock = REGION_CLOCK0[S.region] || 17 * 60 + 20;
    S.lookYaw = 0; S.lookPitch = 0; S.distanceNm = 0; S.islandDone = {};
    RT.enc = null; RT.coast = null; RT.gust = null; RT.wake = []; hideEventBar();
    RT.eventNextAt = RT.simTime + 24; RT.gustNextAt = RT.simTime + 14;
    S.visited[PORTS[0].id] = { order: ++S.visitOrder, at: Date.now(), note: PORTS[0].note };
    logJournal('arrive', S.region === 'okinawa' ? '⚓ 나하항에서 다시 출항 — 에메랄드 항해의 시작' : (S.region === 'taiwan' ? '⚓ 화롄항에서 다시 출항 — 타이완 해협 항해의 시작' : (S.region === 'southchinasea' ? '⚓ 다낭항에서 다시 출항 — 남중국해 항해의 시작' : (S.region === 'indian' ? '⚓ 포트루이스에서 다시 출항 — 인도양 항해의 시작' : (S.region === 'southafrica' ? '⚓ 리차즈베이에서 다시 출항 — 남아프리카 항해의 시작' : (S.region === 'southatlantic' ? '⚓ 세인트헬레나에서 다시 출항 — 남대서양 항해의 시작' : (S.region === 'caribbean' ? '⚓ 그레나다에서 다시 출항 — 카리브해 항해의 시작' : (S.region === 'eastpacific' ? '⚓ 발보아에서 다시 출항 — 동태평양 항해의 시작' : (S.region === 'southpacific' ? '⚓ 보라보라에서 다시 출항 — 남태평양 항해의 시작' : (S.region === 'homecoming' ? '⚓ 다윈에서 다시 출항 — 귀항 항로 항해의 시작' : '⚓ 제주항에서 다시 출항 — 새 항해의 시작'))))))))));
    W.setPalette(DAY_PHASES[S.dayIdx], false, 2.0);
    W.setIslandActive(null);
    setPhase('sail'); W.setCamMode('sail', 0.01); W.blendCam(0.9);
    showToast(`⛵ 다시 출항합니다 — ${STAGE_ROUTE[S.region]}`, 'good', 2400);
    save(); renderHud();
  }

  /* ---------------------------------------------------------------- region travel (1구간 ↔ 2구간 ↔ 3구간 ↔ 4구간) */
  const REGION_TOAST = {
    jeju: { back: '🏝️ 1구간 · 제주로 돌아왔어요', go: '🏝️ 1구간 · 제주 출항! 제주항 → 성산포 → 추자도', dep: '🏝️ 1구간 · 제주 출항!' },
    okinawa: { back: '🌺 2구간 · 오키나와로 돌아왔어요', go: '🌺 2구간 · 오키나와 출항! 나하항 → 자마미섬 → 이시가키섬', dep: '🌺 2구간 · 오키나와 출항!' },
    taiwan: { back: '🌏 3구간 · 타이완 해협으로 돌아왔어요', go: '🌏 3구간 · 타이완 해협 출항! 화롄항 → 지룽항 → 타이베이(단수이)', dep: '🌏 3구간 · 타이완 해협 출항!' },
    southchinasea: { back: '🇻🇳 4구간 · 남중국해로 돌아왔어요', go: '🇻🇳 4구간 · 남중국해 출항! 다낭항 → 호이안(참섬) → 리썬섬', dep: '🇻🇳 4구간 · 남중국해 출항!' },
    indian: { back: '🌊 5구간 · 인도양으로 돌아왔어요', go: '🌊 5구간 · 인도양 출항! 포트루이스 → 레위니옹 → 노시베', dep: '🌊 5구간 · 인도양 출항!' },
    southafrica: { back: '🇿🇦 6구간 · 남아프리카로 돌아왔어요', go: '🇿🇦 6구간 · 남아프리카 출항! 리차즈베이 → 더반 → 케이프타운', dep: '🇿🇦 6구간 · 남아프리카 출항!' },
    southatlantic: { back: '🇧🇷 7구간 · 남대서양으로 돌아왔어요', go: '🇧🇷 7구간 · 남대서양 출항! 세인트헬레나 → 페르난두 지 노로냐 → 헤시피', dep: '🇧🇷 7구간 · 남대서양 출항!' },
    caribbean: { back: '🇱🇨 8구간 · 카리브해로 돌아왔어요', go: '🇱🇨 8구간 · 카리브해 출항! 그레나다 → 세인트루시아 → 파나마', dep: '🇱🇨 8구간 · 카리브해 출항!' },
    eastpacific: { back: '🐢 9구간 · 동태평양으로 돌아왔어요', go: '🐢 9구간 · 동태평양 출항! 발보아(파나마운하) → 갈라파고스 → 마르키즈', dep: '🐢 9구간 · 동태평양 출항!' },
    southpacific: { back: '🌺 10구간 · 남태평양으로 돌아왔어요', go: '🌺 10구간 · 남태평양 출항! 보라보라 → 통가(바바우) → 피지(난디)', dep: '🌺 10구간 · 남태평양 출항!' },
    homecoming: { back: '🏠 11구간 · 귀항 항로로 돌아왔어요', go: '🏠 11구간 · 귀항 출항! 다윈 → 롬복 → 팔라완(필리핀) → 제주 귀항', dep: '🏠 11구간 · 귀항 출항!' },
  };
  function enterRegion(region, opts) {
    opts = opts || {};
    if (region !== 'okinawa' && region !== 'jeju' && region !== 'taiwan' && region !== 'southchinasea' && region !== 'indian' && region !== 'southafrica' && region !== 'southatlantic' && region !== 'caribbean' && region !== 'eastpacific' && region !== 'southpacific' && region !== 'homecoming') region = 'jeju';
    if (S.region === region && !opts.force) return false;
    if (RT.ready && S.started) { try { save(); } catch (e) { /* ignore */ } }
    // leave any active mode safely
    FISHING.active = false; FISHING.phase = 'idle'; FISHING.shark = null; sharkWarn.hidden = true;
    RT.enc = null; RT.coast = null; RT.coastOpen = false; sheetCoast.hidden = true; RT.gust = null; RT.piCine.active = false; RT.wake = []; RT.reefAt = null; RT.under = false;
    W.setUnderwater(false);
    hideEventBar();
    if (RT.lifeOpen) closeLife();
    if (RT.modalOpen) closeBig();
    if (drawerOpen) setDrawer(false);
    sheetArrival.hidden = true; sheetVictory.hidden = true;
    ISLAND.heal.active = false; islandCine.hidden = true; btnIslandAction.hidden = true; islandNear.hidden = true;
    clearIslandInput();
    applyRegionBindings(region);
    const d = opts.fresh ? null : readSave(region);
    if (d) {
      applySaved(d, region); mergeCodex();
      W.setPalette(DAY_PHASES[S.dayIdx], true);
      startVoyage(false);
      showToast(REGION_TOAST[region].back, 'good', 2400);
    } else {
      resetRegionState(region); mergeCodex();
      startVoyage(true);
      logJournal('depart', REGION_TOAST[region].dep);
      showToast(REGION_TOAST[region].go, 'good', 3000);
    }
    save(); renderHud();
    return true;
  }

  /* ---------------------------------------------------------------- 1st-person island walk */
  function refreshIslandHud() {
    const port = PORTS.find(p => p.id === ISLAND.portId); if (!port) return;
    islandChip.textContent = `🏝️ ${port.name} 탐험 ${islandDoneCount(port.id)}/4`;
    islandCoord.textContent = fmtCoord(port);
  }

  function markConquered(port, dd) {
    if (!dd.conqueredAt) { dd.conqueredAt = Date.now(); }
  }

  function enterIsland(portId) {
    const port = PORTS.find(p => p.id === portId); if (!port) return;
    if (S.phase === 'island' || S.phase === 'title') return;
    const info = W.getIslandInfo(portId); if (!info) { showToast('섬 정보를 불러오지 못했어요', 'warn', 1800); return; }
    initAudio(); SFX.click();
    if (Math.hypot(S.x - port.x, S.z - port.z) > port.dockR - 8) {
      const dk = dockSpotFor(port); S.x = dk.x; S.z = dk.z; S.heading = dk.heading; RT.wake = [];
      if (!S.visited[port.id]) S.visited[port.id] = { order: ++S.visitOrder, at: Date.now(), note: port.note };
    }
    S.speed = 0; S.throttle = 0; S.gear = 0; S.rudder = 0; S.anchor = true;
    sheetArrival.hidden = true; sheetVictory.hidden = true; closeBig(); closeLife(); closeDrawer(); hideEventBar();
    islandDone(portId);
    ISLAND.portId = portId;
    ISLAND.x = info.start.x; ISLAND.z = info.start.z; ISLAND.yaw = info.start.yaw || 0; ISLAND.pitch = -0.04;
    ISLAND.bob = 0; ISLAND.walkT = 0; ISLAND.cineY = 0; ISLAND.night = false; ISLAND.nearest = null; ISLAND.moving = 0;
    ISLAND.hintT = 0;
    ISLAND.heal = { active: false, t: 0, dur: 4.6, done: false, aimYaw: 0, aimPitch: 0.08, already: false };
    clearIslandInput();
    islandNear.hidden = true; islandCine.hidden = true; btnIslandAction.hidden = true;
    const th = ISLAND_THEME[portId] || {};
    W.setIslandActive(portId);
    RT.camMode = 'island'; W.setCamMode('island', 0.55); W.setPalette(th.pal || 'sunset', false, 2.0); W.blendCam(0.55);
    setPhase('island');
    refreshIslandHud();
    islandHint.classList.remove('off');
    hint.classList.add('off');
    logJournal('island', `🏝️ ${port.name} 상륙 — 1인칭 360° 섬 산책`);
    showToast(`🏝️ ${port.name} 상륙! 빛나는 링 4곳을 찾아가 보세요`, 'good', 2800);
    if (W.prefetchShore) W.prefetchShore();
    if (W.isShoreReady && !W.isShoreReady()) {
      showToast('🏝️ 섬 풍경 준비 중...', '', 2400);
      W.whenShoreReady().then(() => { if (S.phase === 'island') showToast('🏝️ 섬 풍경 도착! 천천히 둘러보세요', 'good', 1900); });
    }
    SFX.splash(); buzz(20);
    save(); renderHud();
  }

  function exitIsland() {
    if (S.phase !== 'island') return;
    const portId = ISLAND.portId; const port = PORTS.find(p => p.id === portId);
    ISLAND.heal.active = false; islandCine.hidden = true; btnIslandAction.hidden = true; islandNear.hidden = true;
    clearIslandInput();
    W.setIslandActive(null); W.setCamMode('sail', 0.55); RT.camMode = 'sail';
    S.anchor = true; S.throttle = 0; S.gear = 0; S.speed = 0;
    setPhase('sail');
    W.blendCam(0.55);
    onTimeChange(true);   // restore the sailing day/night palette
    logJournal('island', `⛵ ${port ? port.name : ''}에서 배로 돌아왔다`);
    SFX.click();
    if (port && visitedCount() >= PORTS.length && chujaDoneCount() >= 1) {
      showArrivalSheet(port, true, (S.visited[port.id] && S.visited[port.id].order) || 1);
    } else {
      showToast('⛵ 배로 돌아왔어요 — 🏝️ 내리기로 다시 갈 수 있어요', 'good', 2400);
    }
    save(); renderHud();
  }

  function finishIslandSpot(port, dd, id, already) {
    const cnt = islandDoneCount(port.id);
    ISLAND.nearest = null; btnIslandAction.hidden = true;
    refreshIslandHud();
    if (!already) {
      if (cnt >= 4) {
        SFX.catch();
        showToast(`🏆 ${port.name} 4/4 완전 정복! 지도에 ✕ 정복 도장이 찍혔어요`, 'good', 3200);
        logJournal('island', `🏆 ${port.name} 4/4 정복 완료 — 빈티지 지도에 ✕ 정복 도장`);
        buzz([20, 30, 20]);
      } else if (cnt === 1) {
        showToast(`✕ ${port.name} 정복지 등록! 지도에 ✕가 찍혔어요`, 'good', 2600);
        logJournal('island', `✕ ${port.name} 정복지 등록 — 빈티지 지도에 ✕ 표시 (${cnt}/4)`);
      }
    }
    save(); renderHud();
  }

  function islandSpotUse() {
    if (S.phase !== 'island' || ISLAND.heal.active) return;
    const info = W.getIslandInfo(ISLAND.portId); if (!info) return;
    const id = ISLAND.nearest; if (!id) return;
    const sp = info.spots.find(s => s.id === id); if (!sp) return;
    const port = PORTS.find(p => p.id === ISLAND.portId); if (!port) return;
    const dd = islandDone(ISLAND.portId);
    const already = !!dd[id];
    initAudio();
    if (id === 'water') {
      W.islandBurst(ISLAND.portId, 'water');
      if (!already) { S.water = clamp(S.water + 35, 0, 100); dd.water = true; markConquered(port, dd); }
      SFX.water();
      showToast(already ? '💧 시원한 물 — 이미 보급을 마쳤어요!' : `💧 식수 +35 — ${sp.short} 물 한 모금!`, already ? '' : 'good', 2300);
      logJournal('island', already ? `💧 ${port.name} ${sp.label} — 한 모금 더` : `💧 ${port.name} ${sp.label} — 식수 +35`);
      finishIslandSpot(port, dd, id, already);
    } else if (id === 'food') {
      W.islandBurst(ISLAND.portId, 'food');
      if (!already) { S.food = clamp(S.food + 35, 0, 100); dd.food = true; markConquered(port, dd); }
      SFX.foodChime();
      showToast(already ? `${sp.icon} ${sp.short} — 이미 든든하게 먹었어요!` : `${sp.icon} 특산 식량 +35 — ${sp.short} 든든!`, already ? '' : 'good', 2300);
      logJournal('island', already ? `${sp.icon} ${port.name} ${sp.label} — 구경 한 번 더` : `${sp.icon} ${port.name} ${sp.label} — 식량 +35`);
      finishIslandSpot(port, dd, id, already);
    } else if (id === 'heal') {
      ISLAND.heal = { active: true, t: 0, dur: 4.6, done: already, aimYaw: sp.aimYaw != null ? sp.aimYaw : ISLAND.yaw, aimPitch: sp.aimPitch != null ? sp.aimPitch : 0.08, already };
      const th = ISLAND_THEME[ISLAND.portId] || {};
      islandCine.hidden = false; islandCine.textContent = th.cine || '🌅 멍때리기…';
      btnIslandAction.hidden = true; islandNear.hidden = true;
      clearIslandInput();
      W.islandBurst(ISLAND.portId, 'heal');
      if (SFX.healSound) SFX.healSound(ISLAND.portId);
      if (ISLAND.portId === 'chuja') { W.setPalette('night', false, 2.6); ISLAND.night = true; }
      buzz(15);
      save();
    } else if (id === 'photo') {
      let url = null;
      try { url = W.capture(480, null, 0.78); } catch (e) { url = null; }
      S.photos++;
      if (!already) { dd.photo = true; markConquered(port, dd); }
      flash.classList.add('go'); setTimeout(() => flash.classList.remove('go'), 90);
      SFX.shutter();
      W.islandBurst(ISLAND.portId, 'photo');
      logJournal('photo', `📸 ${port.name} 명소 사진 — ${sp.label}`, url);
      showToast(already ? '📸 오늘의 명소를 한 장 더 남겼어요' : '📸 명소 사진을 항해 일지에 담았어요!', 'good', 2400);
      finishIslandSpot(port, dd, id, already);
    }
  }

  function updateIsland(dt) {
    if (S.phase !== 'island') return;
    ISLAND.hintT += dt;
    if (ISLAND.hintT > 8 && !islandHint.classList.contains('off')) islandHint.classList.add('off');
    const info = W.getIslandInfo(ISLAND.portId); if (!info) return;

    if (ISLAND.heal.active) {
      const H = ISLAND.heal;
      H.t += dt;
      const k = 1 - Math.exp(-dt * 2.2);
      ISLAND.yaw = angWrap(ISLAND.yaw + angWrap(H.aimYaw - ISLAND.yaw) * k);
      ISLAND.pitch += (H.aimPitch - ISLAND.pitch) * k;
      const kk = smooth(0, 1, Math.min(1, H.t / 1.5));
      const up = H.t > H.dur - 1.1 ? clamp((H.dur - H.t) / 1.1, 0, 1) : 1;
      ISLAND.cineY = -0.42 * kk * up;
      ISLAND.bob = 0;
      if (H.t >= H.dur) {
        H.active = false; ISLAND.cineY = 0; islandCine.hidden = true;
        const port = PORTS.find(p => p.id === ISLAND.portId);
        const dd = islandDone(ISLAND.portId);
        const already = H.already;
        const th = ISLAND_THEME[ISLAND.portId] || {};
        if (!already) { S.stress = clamp(S.stress - 30, 0, 100); dd.heal = true; markConquered(port, dd); }
        SFX.chime();
        showToast(already ? `${th.cineShort || '🌅'} — 마음이 차분해졌어요` : `${th.healToast || '🌅 힐링 휴식 😌 -30'}`, 'good', 2900);
        logJournal('island', already ? `${th.cineShort || '🌅'} ${port.name} ${th.healName || '힐링'} — 한 번 더` : `${th.cineShort || '🌅'} ${port.name} ${th.healName || '힐링'} — 😌 -30`);
        if (port) finishIslandSpot(port, dd, 'heal', already);
      }
      return;
    }

    // walk (pad buttons + WASD / arrows)
    const kL = ISLAND.keys.l || RT.keys.left, kR = ISLAND.keys.r || RT.keys.right;
    const f = ((ISLAND.keys.f || ISLAND.move.f) ? 1 : 0) - ((ISLAND.keys.b || ISLAND.move.b) ? 1 : 0);
    const s = ((ISLAND.keys.r || ISLAND.move.r || kR) ? 1 : 0) - ((ISLAND.keys.l || ISLAND.move.l || kL) ? 1 : 0);
    if (f || s) {
      const sy = Math.sin(ISLAND.yaw), cy = Math.cos(ISLAND.yaw);
      let dx = -sy * f + cy * s, dz = -cy * f - sy * s;
      const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
      const spd = 4.7;
      let nx = ISLAND.x + dx * spd * dt, nz = ISLAND.z + dz * spd * dt;
      const rr = Math.hypot(nx, nz);
      if (rr > info.radius) { nx = nx / rr * info.radius; nz = nz / rr * info.radius; }
      // v20270101-3 (Bug B): solid props (cottage · lighthouse · well · wall · palm trunk · big rocks) block the walker
      // with circle/capsule push-out so the player slides along the wall instead of walking through buildings.
      const res = W.resolveIslandMove ? W.resolveIslandMove(ISLAND.portId, ISLAND.x, ISLAND.z, nx, nz, info.playerR || 0.72) : null;
      if (res) { nx = res.x; nz = res.z; }
      ISLAND.x = nx; ISLAND.z = nz;
      ISLAND.walkT += dt * 6.2;
      ISLAND.moving = Math.min(1, (ISLAND.moving || 0) + dt * 5);
    } else {
      ISLAND.moving = Math.max(0, (ISLAND.moving || 0) - dt * 4);
    }
    ISLAND.bob = Math.abs(Math.sin(ISLAND.walkT)) * 0.055 * (ISLAND.moving || 0);

    // nearest spot
    let near = null, nd = 1e9;
    for (const sp of info.spots) { const d = Math.hypot(ISLAND.x - sp.x, ISLAND.z - sp.z); if (d < sp.r + 0.7 && d < nd) { near = sp; nd = d; } }
    const nid = near ? near.id : null;
    if (nid !== ISLAND.nearest) {
      ISLAND.nearest = nid;
      if (near) {
        const dd = islandDone(ISLAND.portId);
        btnIslandAction.hidden = false;
        btnIslandAction.textContent = `${near.icon} ${near.label}${dd[near.id] ? ' · 완료' : ''}`;
      } else btnIslandAction.hidden = true;
    }
    if (ISLAND.nearest) {
      islandNear.hidden = true;
    } else {
      let close = null, cd = 1e9;
      for (const sp of info.spots) { const d = Math.hypot(ISLAND.x - sp.x, ISLAND.z - sp.z); if (d < 16 && d < cd) { close = sp; cd = d; } }
      if (close) {
        const dd = islandDone(ISLAND.portId);
        islandNear.hidden = false;
        islandNear.textContent = `${close.icon} ${close.label}${dd[close.id] ? ' ✓' : ''} · ${cd.toFixed(1)}m`;
      } else islandNear.hidden = true;
    }
    // 🐧 볼더스 비치 아프리카 펭귄 군락 — 케이프타운 모래사장에서 펭귄들에게 가까이 다가가면 관찰 기록 (한 번만 안내)
    if (ISLAND.portId === 'capetown' && !S.hints.penguins && info.penguins && info.penguins.length) {
      for (const pg of info.penguins) {
        if (Math.hypot(ISLAND.x - pg.x, ISLAND.z - pg.z) < 4.2) {
          S.hints.penguins = 1;
          logJournal('island', '🐧 볼더스 비치 아프리카 펭귄 군락 — 아장아장 걸어 다니는 펭귄 가족을 가까이서 보았다');
          showToast('🐧 볼더스 비치 아프리카 펭귄 군락! 아장아장 귀여워요', 'good', 3000);
          SFX.dolphin();
          save(); renderHud();
          break;
        }
      }
    }
    // 🐢 페르난두 지 노로냐 — 깃발 울타리 안 바다거북 보호 둥지를 가까이서 둘러보면 관찰 토스트 + 일지 기록 (둥지마다 첫 관찰 1회)
    if (ISLAND.portId === 'fernando' && info.nests && info.nests.length) {
      const seen = S.hints.turtleNests || {};
      for (let i = 0; i < info.nests.length; i++) {
        const ns = info.nests[i];
        if (seen[i]) continue;
        if (Math.hypot(ISLAND.x - ns.x, ISLAND.z - ns.z) < 3.4) {
          seen[i] = 1; S.hints.turtleNests = seen;
          const cnt = Object.keys(seen).length, tot = info.nests.length;
          logJournal('island', `🐢 페르난두 지 노로냐 바다거북 보호 둥지 ${i + 1}번 발견 (${cnt}/${tot}) — 깃발 울타리 안 모래 둥지에서 새끼들이 부화하길 기다린다`);
          showToast(`🐢 바다거북 보호 둥지 ${i + 1}번 발견! (${cnt}/${tot}) 깃발 울타리 안 모래 둥지`, 'good', 3200);
          SFX.dolphin();
          save(); renderHud();
          break;
        }
      }
    }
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
    // 항구 육지에 부딪혔을 때 — 헤매지 않도록 정박 버튼·안내를 즉시 띄운다 (3초 쿨다운)
    if (kind === '육지' && S.phase === 'sail' && !S.anchor && RT.landToastCd <= 0) {
      let np = null, nd = 1e9;
      for (const p of PORTS) { const d = Math.hypot(S.x - p.x, S.z - p.z); if (d < p.dockR + 18 && d < nd) { np = p; nd = d; } }
      if (np) {
        RT.landToastCd = 3.0; RT.portDismissed[np.id] = false;
        showToast(`🏝️ ${np.name} 정박지예요! 아래 ⚓ ${np.name} 정박하기 버튼을 누르면 입항!`, 'good', 3200);
        renderHud();
      }
    }
  }

  function toggleAnchor() {
    if (S.phase !== 'sail') return;
    if (!S.anchor) {
      S.anchor = true; S.throttle = 0; S.gear = 0; SFX.anchor(); buzz(30);
      const first = !S.hints.anchor; if (first) S.hints.anchor = true;
      let near = null, nd = 1e9;
      for (const p of PORTS) { const d = Math.hypot(S.x - p.x, S.z - p.z); if (d < p.dockR && d < nd) { near = p; nd = d; } }
      if (near) {
        if (!S.visited[near.id]) {
          doArrival(near);
          if (first) arriveLede.textContent = '⚓ 닻을 내렸어요 — 배가 멈추고 항구에선 정박해요! ' + arriveLede.textContent;
        } else {
          S.stress = clamp(S.stress - 6, 0, 100);
          logJournal('rest', `⚓ ${near.name}에 다시 정박 — 바람을 식혔다`);
          showArrivalSheet(near, true, S.visited[near.id].order || 1);
          if (first) arriveLede.textContent = '⚓ 닻을 내렸어요 — 배가 멈추고 항구에선 정박해요! ' + arriveLede.textContent;
        }
      } else {
        S.stress = clamp(S.stress - 4, 0, 100);
        showToast(first ? '닻을 내렸어요 — 배가 멈추고 항구에선 정박해요!' : '⚓ 닻을 내렸어요 — 잠시 쉬어가요 😌 -4', '', first ? 2800 : 2000);
      }
    } else {
      S.anchor = false; SFX.anchor(); showToast('⚓ 닻을 올렸어요', '', 1400);
    }
    save(); renderHud();
  }

  function toggleSail() {
    if (S.phase !== 'sail') return;
    initAudio();
    S.sailOpen = !S.sailOpen; SFX.sail(); SFX.click();
    if (!S.hints.sail) {
      S.hints.sail = true;
      showToast(S.sailOpen ? '돛을 펼쳤어요 — 바람을 타고 더 빨라져요!' : '돛을 접었어요 — 다시 누르면 바람을 타고 더 빨라져요!', 'good', 2900);
    } else {
      showToast(S.sailOpen ? '⛵ 돛을 폈습니다 — 바람을 받아요' : '⛵ 돛을 접었습니다', '', 1500);
    }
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
    // 원산지·계절·해역별 야생동물 — 나라마다 대표 특수동물이 겹치지 않는다 (specialAllowed 표와 같은 규칙)
    //   · 🇰🇷 제주: 가을·겨울 혹등고래·점박이물개(찬바다) / 봄·여름 남방큰돌고래 중심
    //   · 🇯🇵 오키나와: 고래상어 (남방큰돌고래·점박이물개 없음)
    //   · 🇹🇼 타이완: 향유고래 (남방큰돌고래·점박이물개·고래상어 없음)
    //   · 🇻🇳 남중국해(베트남): 듀공(바다소) (남방큰돌고래·점박이물개·고래상어·향유고래 없음)
    const season = (W.getSeason && W.getSeason()) || 'winter';
    const coldSea = season === 'autumn' || season === 'winter';
    const reg = S.region;
    const POOLS = {
      jeju: coldSea ? ['whale', 'whale', 'dolphin', 'seal', 'coast'] : ['dolphin', 'dolphin', 'dolphin', 'whale', 'coast'],
      okinawa: coldSea ? ['whaleshark', 'whaleshark', 'whale', 'whale', 'coast'] : ['whaleshark', 'whaleshark', 'whale', 'coast', 'whale'],
      taiwan: coldSea ? ['spermwhale', 'spermwhale', 'whale', 'whale', 'coast'] : ['spermwhale', 'spermwhale', 'whale', 'coast', 'whale'],
      southchinasea: coldSea ? ['dugong', 'dugong', 'whale', 'whale', 'coast'] : ['dugong', 'dugong', 'whale', 'coast', 'whale'],
      indian: coldSea ? ['mantaray', 'mantaray', 'whale', 'whale', 'coast'] : ['mantaray', 'mantaray', 'whale', 'coast', 'whale'],
      southafrica: coldSea ? ['orca', 'orca', 'whale', 'whale', 'coast'] : ['orca', 'orca', 'whale', 'coast', 'whale'],
      southatlantic: coldSea ? ['seaturtle', 'seaturtle', 'whale', 'whale', 'coast'] : ['seaturtle', 'seaturtle', 'whale', 'coast', 'whale'],
      caribbean: coldSea ? ['hammerhead', 'hammerhead', 'whale', 'whale', 'coast'] : ['hammerhead', 'hammerhead', 'whale', 'coast', 'whale'],
      eastpacific: coldSea ? ['swordfish', 'swordfish', 'whale', 'whale', 'coast'] : ['swordfish', 'swordfish', 'whale', 'coast', 'whale'],
      southpacific: coldSea ? ['sailfish', 'sailfish', 'whale', 'whale', 'coast'] : ['sailfish', 'sailfish', 'whale', 'coast', 'whale'],
      homecoming: coldSea ? ['bluefintuna', 'bluefintuna', 'whale', 'whale', 'coast'] : ['bluefintuna', 'bluefintuna', 'whale', 'coast', 'whale'],
    };
    const pool = (POOLS[reg] || POOLS.jeju).filter(t => specialAllowed(t, reg, season));
    let pick = pool[randi(pool.length)];
    if (pick === RT.lastEncType) pick = pool[randi(pool.length)];
    if (pick === RT.lastEncType && pool.length > 1) pick = pool.find(x => x !== pick) || pick;
    RT.lastEncType = pick;
    if (pick === 'dolphin' || pick === 'seal') {
      const name = pick === 'dolphin' ? '남방큰돌고래 떼' : '점박이물개 떼';
      const em = pick === 'dolphin' ? '🐬' : '🦭';
      RT.enc = { type: pick, stage: 'meet', t: 0, calmT: 0, accT: 0, t0: RT.time, choiceMode: true };
      logJournal(pick, `${em} ${name}와 만났다`);
      showToast(`${em} ${name}가 다가왔어요!`, 'good', 3000);
      SFX.dolphin();
    } else if (pick === 'whale') {
      RT.enc = { type: 'whale', stage: 'meet', t: 0, watchT: 0, done: false, t0: RT.time, choiceMode: true };
      logJournal('whale', '🐋 혹등고래가 수면으로 올라왔다');
      showToast('🐋 혹등고래가 다가왔어요!', 'good', 3000);
      SFX.whale();
    } else if (pick === 'whaleshark') {
      RT.enc = { type: 'whaleshark', stage: 'meet', t: 0, watchT: 0, done: false, t0: RT.time, choiceMode: true };
      logJournal('whaleshark', '🐋 오키나와 바다의 신사, 고래상어가 수면 아래로 미끄러져 왔다');
      showToast('🐋 오키나와 바다의 신사, 고래상어예요!', 'good', 3200);
      SFX.whale();
    } else if (pick === 'spermwhale') {
      RT.enc = { type: 'spermwhale', stage: 'meet', t: 0, watchT: 0, done: false, t0: RT.time, choiceMode: true };
      logJournal('spermwhale', '🐳 타이완 · 화롄의 향유고래가 수면으로 떠올랐다');
      showToast('🐳 타이완 · 화롄의 향유고래가 다가와요!', 'good', 3200);
      SFX.whale();
    } else if (pick === 'dugong') {
      RT.enc = { type: 'dugong', stage: 'meet', t: 0, watchT: 0, done: false, t0: RT.time, choiceMode: true };
      logJournal('dugong', '🌿 남중국해의 듀공(바다소)이 수면 가까이로 헤엄쳐 왔다');
      showToast('🌿 듀공(바다소)이 다가와요!', 'good', 3200);
      SFX.dolphin();
    } else if (pick === 'mantaray') {
      RT.enc = { type: 'mantaray', stage: 'meet', t: 0, watchT: 0, done: false, t0: RT.time, choiceMode: true };
      logJournal('mantaray', '🐠 인도양의 만타레이가 넓은 날개로 유영해 왔다');
      showToast('🐠 인도양의 만타레이가 우아하게 다가와요!', 'good', 3200);
      SFX.dolphin();
    } else if (pick === 'orca') {
      RT.enc = { type: 'orca', stage: 'meet', t: 0, watchT: 0, done: false, t0: RT.time, choiceMode: true };
      logJournal('orca', '🐋 남아프리카의 범고래가 높은 등지느러미로 물결을 가르며 다가왔다');
      showToast('🐋 범고래(오르카)가 배 곁으로 다가와요!', 'good', 3200);
      SFX.whale();
    } else if (pick === 'seaturtle') {
      RT.enc = { type: 'seaturtle', stage: 'meet', t: 0, watchT: 0, done: false, t0: RT.time, choiceMode: true };
      logJournal('seaturtle', '🐢 남대서양의 푸른바다거북이 둥근 갑각을 내밀며 물결을 가로질러 왔다');
      showToast('🐢 푸른바다거북이 배 곁으로 헤엄쳐 와요!', 'good', 3200);
      SFX.dolphin();
    } else if (pick === 'hammerhead') {
      RT.enc = { type: 'hammerhead', stage: 'meet', t: 0, watchT: 0, done: false, t0: RT.time, choiceMode: true };
      logJournal('hammerhead', '🦈 카리브해의 귀상어가 망치 머리를 좌우로 흔들며 물결을 가르고 왔다');
      showToast('🦈 귀상어(해머헤드)가 배 곁으로 헤엄쳐 와요!', 'good', 3200);
      SFX.whale();
    } else if (pick === 'swordfish') {
      RT.enc = { type: 'swordfish', stage: 'meet', t: 0, watchT: 0, done: false, t0: RT.time, choiceMode: true };
      logJournal('swordfish', '🗡️ 동태평양의 황새치가 긴 창 주둥이와 높은 등지느러미로 물결을 가르고 왔다');
      showToast('🗡️ 황새치(소드피시)가 배 곁으로 헤엄쳐 와요!', 'good', 3200);
      SFX.whale();
    } else if (pick === 'sailfish') {
      RT.enc = { type: 'sailfish', stage: 'meet', t: 0, watchT: 0, done: false, t0: RT.time, choiceMode: true };
      logJournal('sailfish', '🐟 남태평양의 세일피시가 돛처럼 높은 등지느러미로 터콰이즈 물결을 가르고 왔다');
      showToast('🐟 세일피시(청새치)가 배 곁으로 헤엄쳐 와요!', 'good', 3200);
      SFX.whale();
    } else if (pick === 'bluefintuna') {
      RT.enc = { type: 'bluefintuna', stage: 'meet', t: 0, watchT: 0, done: false, t0: RT.time, choiceMode: true };
      logJournal('bluefintuna', '🐟 귀항 항로의 참다랑어가 짙은 청회색 등으로 황금 물결을 가르고 왔다');
      showToast('🐟 참다랑어(블루핀튠)가 배 곁으로 헤엄쳐 와요!', 'good', 3200);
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

  function encMsg(type) {
    if (type === 'dolphin') return '🐬 남방큰돌고래 떼가 다가왔어요! 가까이서 구경할까요?';
    if (type === 'seal') return '🦭 점박이물개 떼가 다가왔어요! 가까이서 구경할까요?';
    if (type === 'whale') return '🐋 혹등고래가 다가왔어요! 가까이서 구경할까요?';
    if (type === 'whaleshark') return '🐋 오키나와 바다의 신사, 고래상어예요! 가까이서 구경할까요?';
    if (type === 'spermwhale') return '🐳 타이완 · 화롄의 향유고래가 수면으로 올라와요! 가까이서 구경할까요?';
    if (type === 'dugong') return '🌿 남중국해의 듀공(바다소)이 다가와요! 가까이서 구경할까요?';
    if (type === 'mantaray') return '🐠 인도양의 만타레이가 날개를 펄럭이며 다가와요! 멈추고 바라볼까요?';
    if (type === 'orca') return '🐋 범고래(오르카)가 높은 등지느러미로 물결을 가르며 다가와요! 멈추고 바라볼까요?';
    if (type === 'seaturtle') return '🐢 푸른바다거북이 갑각을 물결 위로 내밀며 다가와요! 배를 멈추고 바라볼까요?';
    if (type === 'hammerhead') return '🦈 귀상어가 높은 등지느러미로 물결을 가르며 다가와요! 배를 멈추고 바라볼까요?';
    if (type === 'swordfish') return '🗡️ 황새치가 긴 창 주둥이와 높은 등지느러미로 물결을 가르며 다가와요! 배를 멈추고 바라볼까요?';
    if (type === 'sailfish') return '🐟 세일피시가 돛처럼 높은 등지느러미를 세우고 터콰이즈 물결을 가르며 다가와요! 배를 멈추고 바라볼까요?';
    if (type === 'bluefintuna') return '🐟 참다랑어가 짙은 청회색 등과 은백색 배를 번뜩이며 황금 물결을 가르고 다가와요! 배를 멈추고 바라볼까요?';
    return '바다 친구가 다가왔어요! 가까이서 구경할까요?';
  }
  function encFoldSail() {
    const E = RT.enc; if (!E) return;
    S.sailOpen = false;
    S.gear = 0;
    SFX.sail();
    showToast('⛵ 돛을 걷었어요 — 바람을 덜 받아 속도가 줄어요', '', 2500);
    evChoiceKey = null;
    save(); renderHud();
  }
  function encDropAnchor() {
    const E = RT.enc; if (!E) return;
    S.anchor = true; S.throttle = 0; S.gear = 0; S.sailOpen = false;
    E.choiceMode = false; E.calmT = 0;
    SFX.anchor(); buzz(30);
    showToast('⚓ 닻을 내렸어요 — 배가 멈추고 천천히 바라봐요!', 'good', 2700);
    hideEventBar();
    save(); renderHud();
  }
  function encPass() {
    const E = RT.enc; if (!E) return;
    const em = E.type === 'dolphin' ? '🐬' : E.type === 'seal' ? '🦭' : E.type === 'spermwhale' ? '🐳' : E.type === 'dugong' ? '🌿' : E.type === 'mantaray' ? '🐠' : E.type === 'seaturtle' ? '🐢' : E.type === 'hammerhead' ? '🦈' : E.type === 'swordfish' ? '🗡️' : E.type === 'sailfish' ? '🐟' : E.type === 'bluefintuna' ? '🐟' : '🐋';
    SFX.click();
    if (E.type === 'whaleshark') endEncounter('🐋 고래상어에게 손을 흔들며 지나갔어요');
    else endEncounter(`${em} 바다 친구에게 손을 흔들며 지나갔어요`);
  }
  function encChoiceList() {
    const choices = [];
    if (S.sailOpen) choices.push({ label: '⛵ 돛 걷기(속도 줄이기)', cb: encFoldSail });
    choices.push({ label: '⚓ 닻 내리기(배 멈추기)', cb: encDropAnchor });
    choices.push({ label: '➡️ 지나가기', cb: encPass, ghost: true });
    return choices;
  }

  function updateEncounters(dt) {
    if (RT.enc) {
      const E = RT.enc; E.t += dt;
      if (E.type === 'dolphin' || E.type === 'seal') {
        const name = E.type === 'dolphin' ? '남방큰돌고래 떼' : '점박이물개 떼';
        const em = E.type === 'dolphin' ? '🐬' : '🦭';
        if (E.stage === 'meet') {
          if (E.choiceMode && S.speed < 2.2) E.choiceMode = false;
          if (E.choiceMode) {
            if (E.t > 46) endEncounter(`${em} ${name}가 먼 바다로 돌아갔어요`);
            else {
              const key = `enc-${E.type}-${E.t0.toFixed(1)}-${S.sailOpen ? 's' : 'f'}-${S.anchor ? 'a' : 'n'}`;
              setEventChoices(encMsg(E.type), encChoiceList(), key);
            }
          } else {
            if (S.speed < 2.2) E.calmT += dt;
            if (E.calmT > 0.7 && S.fishStock > 0) {
              setEventBar(`${em} ${name}가 곁을 맴돌아요 — 잡은 물고기 ${S.fishStock}마리를 나눠 주면 신뢰가 쌓여요`, '🐟 물고기 나눠 주기', feedEncounter);
            } else if (E.calmT > 0.7) {
              setEventBar(`${em} ${name}가 곁을 맴돌아요 — 🎣 낚시로 물고기를 잡아 나눠 주면 신뢰가 쌓여요`, null);
            } else {
              setEventBar(`${em} ${name}가 곁을 맴돌아요 — 천천히 머물러 보세요 (${Math.max(0, Math.ceil(46 - E.t))}초)`, null);
            }
            if (E.t > 46) endEncounter(`${em} ${name}가 먼 바다로 돌아갔어요`);
          }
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
        if (E.choiceMode && S.speed < 1.4) E.choiceMode = false;
        if (S.speed < 1.4 && looking) E.watchT += dt; else E.watchT = Math.max(0, E.watchT - dt * 0.4);
        if (!E.done && E.watchT > 3.0) {
          E.done = true;
          registerSpecial('whale');
          S.stress = clamp(S.stress - 12, 0, 100);
          logJournal('whale', '🐋 혹등고래의 분수를 바라보았다 — 😌 -12');
          showToast('🐋 혹등고래와 눈을 마주했어요! 😌 -12', 'good', 3200); SFX.whale();
          save(); renderHud();
        }
        if (E.choiceMode && !E.done) {
          const key = `enc-whale-${E.t0.toFixed(1)}-${S.sailOpen ? 's' : 'f'}-${S.anchor ? 'a' : 'n'}`;
          setEventChoices(encMsg('whale'), encChoiceList(), key);
        } else if (!E.done) setEventBar('🐋 고래가 수면으로 올라와요 — 배를 멈추고 바라보세요', null);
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
      } else if (E.type === 'whaleshark') {
        // 고래상어: 수면 바로 아래를 지나는 상어를 천천히 바라보면 ‘관찰·동행’으로 도감에 오른다
        const sp = W.CRE.whaleSharkPos;
        const toW = _t1.set(sp.x - W.camera.position.x, 0, sp.z - W.camera.position.z);
        if (toW.lengthSq() > 0.01) toW.normalize();
        const fwd = W.cameraFwd(_t2); fwd.y = 0; if (fwd.lengthSq() > 0.0001) fwd.normalize();
        const looking = toW.dot(fwd) > 0.25;
        if (E.choiceMode && S.speed < 1.4) E.choiceMode = false;
        if (S.speed < 1.4 && looking) E.watchT += dt; else E.watchT = Math.max(0, E.watchT - dt * 0.4);
        if (!E.done && E.watchT > 2.6) {
          E.done = true;
          registerWhaleShark('sail');
          S.stress = clamp(S.stress - 12, 0, 100);
          logJournal('whaleshark', '🐋 고래상어를 수면 바로 아래에서 바라보았다 — 😌 -12');
          showToast('🐋 고래상어와 눈을 마주했어요! 😌 -12', 'good', 3200);
          SFX.chime();
          save(); renderHud();
        }
        if (E.choiceMode && !E.done) {
          const key = `enc-whaleshark-${E.t0.toFixed(1)}-${S.sailOpen ? 's' : 'f'}-${S.anchor ? 'a' : 'n'}`;
          setEventChoices(encMsg('whaleshark'), encChoiceList(), key);
        } else if (!E.done) setEventBar('🐋 고래상어가 수면 바로 아래를 유유히 지나가요 — 배를 멈추고 바라보세요', null);
        else setEventBar('🐋 고래상어가 곁을 천천히 유영해요 — 🏊 수영으로 내려가 함께 헤엄쳐 보세요!', null);
        if (E.t > 42) endEncounter(E.done ? '🐋 고래상어가 깊은 바다로 유유히 사라졌어요' : '🐋 고래상어가 멀어졌어요 — 다음에 또 만나요');
      } else if (E.type === 'spermwhale') {
        // 향유고래(타이완 전용): 거대한 사각 머리와 등이 수면을 가르고 분수를 뿜는다 — 배를 멈추고 바라보면 관찰 등록
        const sp = W.CRE.spermWhalePos;
        const toW = _t1.set(sp.x - W.camera.position.x, 0, sp.z - W.camera.position.z);
        if (toW.lengthSq() > 0.01) toW.normalize();
        const fwd = W.cameraFwd(_t2); fwd.y = 0; if (fwd.lengthSq() > 0.0001) fwd.normalize();
        const looking = toW.dot(fwd) > 0.3;
        if (E.choiceMode && S.speed < 1.4) E.choiceMode = false;
        if (S.speed < 1.4 && looking) E.watchT += dt; else E.watchT = Math.max(0, E.watchT - dt * 0.4);
        if (!E.done && E.watchT > 3.0) {
          E.done = true;
          registerSpecial('spermwhale');
          S.stress = clamp(S.stress - 12, 0, 100);
          logJournal('spermwhale', '🐳 향유고래의 거대한 머리와 분수를 바라보았다 — 😌 -12');
          showToast('🐳 향유고래와 눈을 마주했어요! 😌 -12', 'good', 3200); SFX.whale();
          save(); renderHud();
        }
        if (E.choiceMode && !E.done) {
          const key = `enc-spermwhale-${E.t0.toFixed(1)}-${S.sailOpen ? 's' : 'f'}-${S.anchor ? 'a' : 'n'}`;
          setEventChoices(encMsg('spermwhale'), encChoiceList(), key);
        } else if (!E.done) setEventBar('🐳 향유고래가 수면에 떠올라 분수를 뿜어요 — 배를 멈추고 바라보세요', null);
        else setEventBar('🐳 향유고래가 곁을 유영해요 — 🏊 수영으로 내려가 함께 헤엄쳐 보세요!', null);
        if (E.t > 42) endEncounter(E.done ? '🐳 향유고래가 깊은 바다로 유유히 사라졌어요' : '🐳 향유고래가 멀어졌어요 — 다음에 또 만나요');
      } else if (E.type === 'dugong') {
        // 듀공(남중국해 전용): 수면 가까이서 느긋하게 헤엄친다 — 배를 멈추고 바라보면 관찰 등록
        const dp = W.CRE.dugongPos;
        const toW = _t1.set(dp.x - W.camera.position.x, 0, dp.z - W.camera.position.z);
        if (toW.lengthSq() > 0.01) toW.normalize();
        const fwd = W.cameraFwd(_t2); fwd.y = 0; if (fwd.lengthSq() > 0.0001) fwd.normalize();
        const looking = toW.dot(fwd) > 0.25;
        if (E.choiceMode && S.speed < 1.4) E.choiceMode = false;
        if (S.speed < 1.4 && looking) E.watchT += dt; else E.watchT = Math.max(0, E.watchT - dt * 0.4);
        if (!E.done && E.watchT > 2.6) {
          E.done = true;
          registerSpecial('dugong');
          S.stress = clamp(S.stress - 12, 0, 100);
          logJournal('dugong', '🌿 듀공(바다소)을 수면 가까이에서 바라보았다 — 😌 -12');
          showToast('🌿 듀공(바다소)과 눈을 마주했어요! 😌 -12', 'good', 3200); SFX.chime();
          save(); renderHud();
        }
        if (E.choiceMode && !E.done) {
          const key = `enc-dugong-${E.t0.toFixed(1)}-${S.sailOpen ? 's' : 'f'}-${S.anchor ? 'a' : 'n'}`;
          setEventChoices(encMsg('dugong'), encChoiceList(), key);
        } else if (!E.done) setEventBar('🌿 듀공이 수면 가까이서 유유히 헤엄쳐요 — 배를 멈추고 바라보세요', null);
        else setEventBar('🌿 듀공이 곁을 맴돌아요 — 🏊 수영으로 내려가 함께 헤엄쳐 보세요!', null);
        if (E.t > 42) endEncounter(E.done ? '🌿 듀공이 푸른 바다로 천천히 사라졌어요' : '🌿 듀공이 멀어졌어요 — 다음에 또 만나요');
      } else if (E.type === 'mantaray') {
        // 만타레이(인도양 전용): 넓은 날개를 펄럭이며 수면 가까이를 우아하게 유영 — 배를 멈추고 바라보면 관찰 등록
        const mp = W.CRE.mantarayPos;
        const toW = _t1.set(mp.x - W.camera.position.x, 0, mp.z - W.camera.position.z);
        if (toW.lengthSq() > 0.01) toW.normalize();
        const fwd = W.cameraFwd(_t2); fwd.y = 0; if (fwd.lengthSq() > 0.0001) fwd.normalize();
        const looking = toW.dot(fwd) > 0.25;
        if (E.choiceMode && S.speed < 1.4) E.choiceMode = false;
        if (S.speed < 1.4 && looking) E.watchT += dt; else E.watchT = Math.max(0, E.watchT - dt * 0.4);
        if (!E.done && E.watchT > 2.8) {
          E.done = true;
          registerSpecial('mantaray');
          S.stress = clamp(S.stress - 12, 0, 100);
          logJournal('mantaray', '🐠 인도양의 만타레이가 날개를 펄럭이며 지나가는 모습을 바라보았다 — 😌 -12');
          showToast('🐠 만타레이와 눈을 마주했어요! 😌 -12', 'good', 3200); SFX.chime();
          save(); renderHud();
        }
        if (E.choiceMode && !E.done) {
          const key = `enc-mantaray-${E.t0.toFixed(1)}-${S.sailOpen ? 's' : 'f'}-${S.anchor ? 'a' : 'n'}`;
          setEventChoices(encMsg('mantaray'), encChoiceList(), key);
        } else if (!E.done) setEventBar('🐠 만타레이가 넓은 날개를 펄럭이며 유영해요 — 배를 멈추고 바라보세요', null);
        else setEventBar('🐠 만타레이가 곁을 맴돌아요 — 🏊 수영으로 내려가 함께 헤엄쳐 보세요!', null);
        if (E.t > 42) endEncounter(E.done ? '🐠 만타레이가 짙은 인디고 바다로 우아하게 사라졌어요' : '🐠 만타레이가 멀어졌어요 — 다음에 또 만나요');
      } else if (E.type === 'orca') {
        // 범고래(남아프리카 전용): 높은 등지느러미와 흰 눈 패치가 물결 위로 드러나며 배 곁을 유유히 유영 — 배를 멈추고 바라보면 관찰 등록
        const op = W.CRE.orcaPos;
        const toW = _t1.set(op.x - W.camera.position.x, 0, op.z - W.camera.position.z);
        if (toW.lengthSq() > 0.01) toW.normalize();
        const fwd = W.cameraFwd(_t2); fwd.y = 0; if (fwd.lengthSq() > 0.0001) fwd.normalize();
        const looking = toW.dot(fwd) > 0.25;
        if (E.choiceMode && S.speed < 1.4) E.choiceMode = false;
        if (S.speed < 1.4 && looking) E.watchT += dt; else E.watchT = Math.max(0, E.watchT - dt * 0.4);
        if (!E.done && E.watchT > 2.8) {
          E.done = true;
          registerSpecial('orca');
          S.stress = clamp(S.stress - 12, 0, 100);
          logJournal('orca', '🐋 남아프리카의 범고래가 높은 등지느러미로 물결을 가르며 지나가는 모습을 바라보았다 — 😌 -12');
          showToast('🐋 범고래와 눈을 마주했어요! 😌 -12', 'good', 3200); SFX.whale();
          save(); renderHud();
        }
        if (E.choiceMode && !E.done) {
          const key = `enc-orca-${E.t0.toFixed(1)}-${S.sailOpen ? 's' : 'f'}-${S.anchor ? 'a' : 'n'}`;
          setEventChoices(encMsg('orca'), encChoiceList(), key);
        } else if (!E.done) setEventBar('🐋 범고래가 높은 등지느러미로 물결을 가르며 유영해요 — 배를 멈추고 바라보세요', null);
        else setEventBar('🐋 범고래가 곁을 맴돌아요 — 🏊 수영으로 내려가 함께 헤엄쳐 보세요!', null);
        if (E.t > 42) endEncounter(E.done ? '🐋 범고래가 서늘한 코발트 바다로 유유히 사라졌어요' : '🐋 범고래가 멀어졌어요 — 다음에 또 만나요');
      } else if (E.type === 'seaturtle') {
        // 푸른바다거북(남대서양 전용): 둥근 갑각과 앞지느러미가 물결 위로 드러나며 배 곁을 천천히 헤엄 — 배를 멈추고 바라보면 관찰 등록
        const tp = W.CRE.seaturtlePos;
        const toW = _t1.set(tp.x - W.camera.position.x, 0, tp.z - W.camera.position.z);
        if (toW.lengthSq() > 0.01) toW.normalize();
        const fwd = W.cameraFwd(_t2); fwd.y = 0; if (fwd.lengthSq() > 0.0001) fwd.normalize();
        const looking = toW.dot(fwd) > 0.25;
        if (E.choiceMode && S.speed < 1.4) E.choiceMode = false;
        if (S.speed < 1.4 && looking) E.watchT += dt; else E.watchT = Math.max(0, E.watchT - dt * 0.4);
        if (!E.done && E.watchT > 2.6) {
          E.done = true;
          registerSpecial('seaturtle');
          S.stress = clamp(S.stress - 12, 0, 100);
          logJournal('seaturtle', '🐢 남대서양의 푸른바다거북이 갑각을 물결 위로 내밀고 헤엄쳐 가는 모습을 바라보았다 — 😌 -12');
          showToast('🐢 푸른바다거북과 눈을 마주했어요! 😌 -12', 'good', 3200); SFX.dolphin();
          save(); renderHud();
        }
        if (E.choiceMode && !E.done) {
          const key = `enc-seaturtle-${E.t0.toFixed(1)}-${S.sailOpen ? 's' : 'f'}-${S.anchor ? 'a' : 'n'}`;
          setEventChoices(encMsg('seaturtle'), encChoiceList(), key);
        } else if (!E.done) setEventBar('🐢 푸른바다거북이 물결을 가로질러 헤엄쳐요 — 배를 멈추고 바라보세요', null);
        else setEventBar('🐢 푸른바다거북이 곁을 맴돌아요 — 🏊 수영으로 내려가 함께 헤엄쳐 보세요!', null);
        if (E.t > 42) endEncounter(E.done ? '🐢 푸른바다거북이 터콰이즈 바다로 유유히 사라졌어요' : '🐢 푸른바다거북이 멀어졌어요 — 다음에 또 만나요');
      } else if (E.type === 'hammerhead') {
        // 귀상어(카리브해 전용): 망치 머리와 높은 등지느러미가 물결 위로 드러나며 배 곁을 헤엄 — 배를 멈추고 바라보면 관찰 등록
        const hp = W.CRE.hammerheadPos;
        const toW = _t1.set(hp.x - W.camera.position.x, 0, hp.z - W.camera.position.z);
        if (toW.lengthSq() > 0.01) toW.normalize();
        const fwd = W.cameraFwd(_t2); fwd.y = 0; if (fwd.lengthSq() > 0.0001) fwd.normalize();
        const looking = toW.dot(fwd) > 0.25;
        if (E.choiceMode && S.speed < 1.4) E.choiceMode = false;
        if (S.speed < 1.4 && looking) E.watchT += dt; else E.watchT = Math.max(0, E.watchT - dt * 0.4);
        if (!E.done && E.watchT > 2.6) {
          E.done = true;
          registerSpecial('hammerhead');
          S.stress = clamp(S.stress - 12, 0, 100);
          logJournal('hammerhead', '🦈 카리브해의 귀상어가 망치 머리로 물결을 가르며 헤엄쳐 가는 모습을 바라보았다 — 😌 -12');
          showToast('🦈 귀상어와 눈을 마주했어요! 😌 -12', 'good', 3200); SFX.whale();
          save(); renderHud();
        }
        if (E.choiceMode && !E.done) {
          const key = `enc-hammerhead-${E.t0.toFixed(1)}-${S.sailOpen ? 's' : 'f'}-${S.anchor ? 'a' : 'n'}`;
          setEventChoices(encMsg('hammerhead'), encChoiceList(), key);
        } else if (!E.done) setEventBar('🦈 귀상어가 망치 머리로 물결을 가르며 헤엄쳐요 — 배를 멈추고 바라보세요', null);
        else setEventBar('🦈 귀상어가 곁을 맴돌아요 — 🏊 수영으로 내려가 함께 헤엄쳐 보세요!', null);
        if (E.t > 42) endEncounter(E.done ? '🦈 귀상어가 크리스탈 아쿠아 바다로 유유히 사라졌어요' : '🦈 귀상어가 멀어졌어요 — 다음에 또 만나요');
      } else if (E.type === 'swordfish') {
        // 황새치(동태평양 전용): 긴 창 주둥이와 높은 등지느러미가 물결 위로 드러나며 배 곁을 헤엄 — 배를 멈추고 바라보면 관찰 등록
        const sp = W.CRE.swordfishPos;
        const toW = _t1.set(sp.x - W.camera.position.x, 0, sp.z - W.camera.position.z);
        if (toW.lengthSq() > 0.01) toW.normalize();
        const fwd = W.cameraFwd(_t2); fwd.y = 0; if (fwd.lengthSq() > 0.0001) fwd.normalize();
        const looking = toW.dot(fwd) > 0.25;
        if (E.choiceMode && S.speed < 1.4) E.choiceMode = false;
        if (S.speed < 1.4 && looking) E.watchT += dt; else E.watchT = Math.max(0, E.watchT - dt * 0.4);
        if (!E.done && E.watchT > 2.6) {
          E.done = true;
          registerSpecial('swordfish');
          S.stress = clamp(S.stress - 12, 0, 100);
          logJournal('swordfish', '🗡️ 동태평양의 황새치가 긴 창 주둥이와 높은 등지느러미로 물결을 가르며 헤엄쳐 가는 모습을 바라보았다 — 😌 -12');
          showToast('🗡️ 황새치와 눈을 마주했어요! 😌 -12', 'good', 3200); SFX.whale();
          save(); renderHud();
        }
        if (E.choiceMode && !E.done) {
          const key = `enc-swordfish-${E.t0.toFixed(1)}-${S.sailOpen ? 's' : 'f'}-${S.anchor ? 'a' : 'n'}`;
          setEventChoices(encMsg('swordfish'), encChoiceList(), key);
        } else if (!E.done) setEventBar('🗡️ 황새치가 창 주둥이로 물결을 가르며 헤엄쳐요 — 배를 멈추고 바라보세요', null);
        else setEventBar('🗡️ 황새치가 곁을 맴돌아요 — 🏊 수영으로 내려가 함께 헤엄쳐 보세요!', null);
        if (E.t > 42) endEncounter(E.done ? '🗡️ 황새치가 사파이어 대양으로 유유히 사라졌어요' : '🗡️ 황새치가 먼 바다로 헤엄쳐 갔어요 — 다음에 또 만나요');
      } else if (E.type === 'sailfish') {
        // 세일피시(남태평양 전용): 돛처럼 높은 등지느러미와 긴 주둥이가 물결 위로 드러나며 배 곁을 헤엄 — 배를 멈추고 바라보면 관찰 등록
        const sfp = W.CRE.sailfishPos;
        const toW = _t1.set(sfp.x - W.camera.position.x, 0, sfp.z - W.camera.position.z);
        if (toW.lengthSq() > 0.01) toW.normalize();
        const fwd = W.cameraFwd(_t2); fwd.y = 0; if (fwd.lengthSq() > 0.0001) fwd.normalize();
        const looking = toW.dot(fwd) > 0.25;
        if (E.choiceMode && S.speed < 1.4) E.choiceMode = false;
        if (S.speed < 1.4 && looking) E.watchT += dt; else E.watchT = Math.max(0, E.watchT - dt * 0.4);
        if (!E.done && E.watchT > 2.6) {
          E.done = true;
          registerSpecial('sailfish');
          S.stress = clamp(S.stress - 12, 0, 100);
          logJournal('sailfish', '🐟 남태평양의 세일피시가 돛처럼 높은 등지느러미를 세우고 터콰이즈 물결을 가르며 헤엄쳐 가는 모습을 바라보았다 — 😌 -12');
          showToast('🐟 세일피시와 눈을 마주했어요! 😌 -12', 'good', 3200); SFX.whale();
          save(); renderHud();
        }
        if (E.choiceMode && !E.done) {
          const key = `enc-sailfish-${E.t0.toFixed(1)}-${S.sailOpen ? 's' : 'f'}-${S.anchor ? 'a' : 'n'}`;
          setEventChoices(encMsg('sailfish'), encChoiceList(), key);
        } else if (!E.done) setEventBar('🐟 세일피시가 높은 돛 등지느러미로 물결을 가르며 헤엄쳐요 — 배를 멈추고 바라보세요', null);
        else setEventBar('🐟 세일피시가 곁을 맴돌아요 — 🏊 수영으로 내려가 함께 헤엄쳐 보세요!', null);
        if (E.t > 42) endEncounter(E.done ? '🐟 세일피시가 터콰이즈 대양으로 유유히 사라졌어요' : '🐟 세일피시가 멀어졌어요 — 다음에 또 만나요');
      } else if (E.type === 'bluefintuna') {
        // 참다랑어(귀항 전용): 짙은 청회색 등과 높은 등지느러미·노란 지느러미가 황금 물결 위로 드러나며 배 곁을 헤엄 — 배를 멈추고 바라보면 관찰 등록
        const tnp = W.CRE.tunaPos;
        const toW = _t1.set(tnp.x - W.camera.position.x, 0, tnp.z - W.camera.position.z);
        if (toW.lengthSq() > 0.01) toW.normalize();
        const fwd = W.cameraFwd(_t2); fwd.y = 0; if (fwd.lengthSq() > 0.0001) fwd.normalize();
        const looking = toW.dot(fwd) > 0.25;
        if (E.choiceMode && S.speed < 1.4) E.choiceMode = false;
        if (S.speed < 1.4 && looking) E.watchT += dt; else E.watchT = Math.max(0, E.watchT - dt * 0.4);
        if (!E.done && E.watchT > 2.6) {
          E.done = true;
          registerSpecial('bluefintuna');
          S.stress = clamp(S.stress - 12, 0, 100);
          logJournal('bluefintuna', '🐟 귀항 항로의 참다랑어가 짙은 청회색 등으로 황금 물결을 빠르게 가르며 헤엄쳐 가는 모습을 바라보았다 — 😌 -12');
          showToast('🐟 참다랑어와 눈을 마주했어요! 😌 -12', 'good', 3200); SFX.whale();
          save(); renderHud();
        }
        if (E.choiceMode && !E.done) {
          const key = `enc-bluefintuna-${E.t0.toFixed(1)}-${S.sailOpen ? 's' : 'f'}-${S.anchor ? 'a' : 'n'}`;
          setEventChoices(encMsg('bluefintuna'), encChoiceList(), key);
        } else if (!E.done) setEventBar('🐟 참다랑어가 청회색 등으로 황금 물결을 가르며 헤엄쳐요 — 배를 멈추고 바라보세요', null);
        else setEventBar('🐟 참다랑어가 곁을 맴돌아요 — 🏊 수영으로 내려가 함께 헤엄쳐 보세요!', null);
        if (E.t > 42) endEncounter(E.done ? '🐟 참다랑어가 황금빛 귀항 바다로 유유히 사라졌어요' : '🐟 참다랑어가 멀어졌어요 — 다음에 또 만나요');
      }
    }
    // coast guard approach
    if (RT.coast) {
      const c = RT.coast;
      if (c.phase === 'approach') {
        c.t += dt / 6;
        if (c.t >= 1) {
          c.phase = 'halt'; c.t = 0;
          S.speed = 0; S.throttle = 0; S.gear = 0; RT.coastOpen = true;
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
    const leg = tgt ? (LEGS.find(l => l.to === tgt.id) || LEGS[0]) : LEGS[LEGS.length - 1];
    const boosts = (leg && leg.boosts) || [];
    const list = fishForRegion(S.region).filter(f => !f.special);   // 고래상어는 잡는 어종에서 제외 (관찰·동행 등록)
    const pool = list.map(f => {
      const boost = boosts.some(b => f.habitat.includes(b)) ? 1.7 : 1;
      return { f, w: RARITY_WEIGHT[f.rarity] * boost };
    });
    let total = pool.reduce((s, x) => s + x.w, 0), r = Math.random() * total;
    for (const x of pool) { r -= x.w; if (r <= 0) return x.f; }
    return list[0];
  }
  function currentSpot() {
    const tgt = currentTarget();
    if (!tgt) return S.region === 'okinawa' ? '에메랄드 산호초 · 이시가키 앞바다' : (S.region === 'taiwan' ? '타이완 해협 · 단수이 앞바다' : (S.region === 'southchinasea' ? '남중국해 산호초 · 리썬섬 앞바다' : (S.region === 'indian' ? '인도양 라군 · 노시베 앞바다' : (S.region === 'southafrica' ? '희망봉 여울 · 케이프타운 앞바다' : (S.region === 'southatlantic' ? '남대서양 산호 여울 · 페르난두 지 노로냐 앞바다' : (S.region === 'caribbean' ? '카리브해 산호 여울 · 세인트루시아 피통 산 앞바다' : (S.region === 'eastpacific' ? '동태평양 사파이어 여울 · 갈라파고스 앞바다' : (S.region === 'southpacific' ? '남태평양 터콰이즈 라군 · 보라보라 앞바다' : (S.region === 'homecoming' ? '황금 귀항 항로 · 팔라완 앞바다' : '여울 낚시터 · 추자도')))))))));
    return legFor(tgt).spot;
  }

  function enterFishing() {
    if (S.phase !== 'sail') return;
    initAudio(); SFX.click();
    setPhase('fishing');
    RT.camMode = 'fishing'; W.setCamMode('fishing', 0.9);
    RT.reefAt = { x: S.x, z: S.z, heading: S.heading };
    S.throttle = 0; S.gear = 0; S.anchor = false; S.rudder = 0;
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
    FISHING.shark = null; FISHING.sharkT = 0; FISHING.sharkLeave = 0; FISHING.sharkTimer = rand(2.2, 4.5);
    // v9: 상어는 캐스팅당 18% 확률 — 직전 캐스팅이 상어 예약이었으면 바로 다음 캐스팅은 절대 나오지 않는다(연속 2회 금지)
    if (FISHING.sharkWillSpawn) RT.sinceSharkCasts = 0;                 // 지난 캐스팅이 상어 예약이었음 → 쿨다운 시작
    else RT.sinceSharkCasts = Math.min((RT.sinceSharkCasts || 0) + 1, 99);
    FISHING.sharkWillSpawn = RT.sinceSharkCasts >= SHARK_MIN_GAP_CASTS && Math.random() < SHARK_CHANCE;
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
    FISHING.sharkWillSpawn = false; RT.sinceSharkCasts = 0;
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
      // shark interference — v9: 이번 캐스팅이 상어 예약(sharkWillSpawn)이고 콤보 2 이상일 때만 카운트다운
      if (!FISHING.shark && FISHING.sharkWillSpawn && FISHING.combo >= 2) {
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
    S.throttle = 0; S.gear = 0; S.anchor = false; S.rudder = 0;
    const h = S.heading * DEG;
    const Fx = Math.sin(h), Fz = -Math.cos(h), Rx = Math.cos(h), Rz = Math.sin(h);
    SWIM.ax = S.x + Rx * 5.0 + Fx * 1.5; SWIM.az = S.z + Rz * 5.0 + Fz * 1.5;
    SWIM.cx = SWIM.ax; SWIM.cz = SWIM.az; SWIM.cy = -1.7;
    SWIM.yaw = -h; SWIM.pitch = -0.14; SWIM.roll = 0;
    SWIM.t = 0; SWIM.roamT = 0; SWIM.ox = 100; SWIM.turtleMet = false; SWIM.wsSeeT = 0; SWIM.spSeeT = 0; SWIM.dgSeeT = 0; SWIM.mantaSeeT = 0; SWIM.orcaSeeT = 0; SWIM.seaturtleSeeT = 0; SWIM.hammerheadSeeT = 0; SWIM.swordfishSeeT = 0; SWIM.sailfishSeeT = 0; SWIM.tunaSeeT = 0;
    swimChip.textContent = `🏊 수영 중 · ${currentSpot().split(' · ')[1] || (S.region === 'okinawa' ? '오키나와 산호 바다' : (S.region === 'taiwan' ? '타이완 해협 사파이어 바다' : (S.region === 'southchinasea' ? '남중국해 터쿼이즈 바다' : (S.region === 'indian' ? '인도양 에메랄드 라군' : (S.region === 'southafrica' ? '남아프리카 코발트 바다' : (S.region === 'southatlantic' ? '남대서양 사파이어·터콰이즈 바다' : (S.region === 'caribbean' ? '카리브해 크리스탈 아쿠아 바다' : (S.region === 'eastpacific' ? '동태평양 사파이어 바다' : (S.region === 'southpacific' ? '남태평양 터콰이즈 라군' : (S.region === 'homecoming' ? '귀항 황금빛 바다' : '제주 앞바다')))))))))) }`;
    swimHint.textContent = '화면을 드래그해 둘러보기 · 천천히 앞으로 헤엄쳐요';
    oxVal.textContent = '100%'; oxBar.style.width = '100%'; oxBar.classList.remove('ox-low');
    hint.classList.add('off');
    // 수영에 뛰어들면서 해수면 조우는 마무리 — 물속에서는 고래상어가 바로 눈앞을 지나간다
    const wasWS = !!(RT.enc && RT.enc.type === 'whaleshark');
    if (RT.enc) { RT.enc = null; scheduleNextEvent(); }
    if (wasWS) showToast('🏊 고래상어와 함께 헤엄쳐요!', 'good', 2200);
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
    // whale shark — okinawa only: 수영 중 시야 안에 들어오면 도감에 자동 등록 (잡지 않고 관찰·동행 등록)
    if (S.region === 'okinawa' && W.CRE.whaleSharkOn && W.CRE.whaleSharkMode === 'swim') {
      const dx = W.CRE.whaleSharkPos.x - SWIM.cx, dy = W.CRE.whaleSharkPos.y - SWIM.cy, dz = W.CRE.whaleSharkPos.z - SWIM.cz;
      const dist = Math.hypot(dx, dy, dz) || 1;
      const cps = Math.cos(SWIM.pitch);
      const sfx = -Math.sin(SWIM.yaw) * cps, sfy = Math.sin(SWIM.pitch), sfz = -Math.cos(SWIM.yaw) * cps;
      const look = (dx * sfx + dy * sfy + dz * sfz) / dist;
      if (dist < 34 && look > 0.35) SWIM.wsSeeT += dt; else SWIM.wsSeeT = Math.max(0, SWIM.wsSeeT - dt * 0.5);
      if (SWIM.wsSeeT > 0.8 && !(S.friends.whaleshark > 0)) {
        registerWhaleShark('swim');
        renderHud();
      }
    }
    // 향유고래 — 타이완 전용: 수영 중 시야에 들어오면 자동 관찰 등록
    if (S.region === 'taiwan' && W.CRE.spermWhaleOn && W.CRE.spermWhaleMode === 'swim') {
      const dx = W.CRE.spermWhalePos.x - SWIM.cx, dy = W.CRE.spermWhalePos.y - SWIM.cy, dz = W.CRE.spermWhalePos.z - SWIM.cz;
      const dist = Math.hypot(dx, dy, dz) || 1;
      const cps = Math.cos(SWIM.pitch);
      const sfx = -Math.sin(SWIM.yaw) * cps, sfy = Math.sin(SWIM.pitch), sfz = -Math.cos(SWIM.yaw) * cps;
      const look = (dx * sfx + dy * sfy + dz * sfz) / dist;
      if (dist < 40 && look > 0.3) SWIM.spSeeT += dt; else SWIM.spSeeT = Math.max(0, SWIM.spSeeT - dt * 0.5);
      if (SWIM.spSeeT > 0.8 && !S.specials.spermwhale) { registerSpecial('spermwhale'); renderHud(); }
    }
    // 듀공 — 남중국해 전용: 수영 중 시야에 들어오면 자동 관찰 등록
    if (S.region === 'southchinasea' && W.CRE.dugongOn && W.CRE.dugongMode === 'swim') {
      const dx = W.CRE.dugongPos.x - SWIM.cx, dy = W.CRE.dugongPos.y - SWIM.cy, dz = W.CRE.dugongPos.z - SWIM.cz;
      const dist = Math.hypot(dx, dy, dz) || 1;
      const cps = Math.cos(SWIM.pitch);
      const sfx = -Math.sin(SWIM.yaw) * cps, sfy = Math.sin(SWIM.pitch), sfz = -Math.cos(SWIM.yaw) * cps;
      const look = (dx * sfx + dy * sfy + dz * sfz) / dist;
      if (dist < 20 && look > 0.25) SWIM.dgSeeT += dt; else SWIM.dgSeeT = Math.max(0, SWIM.dgSeeT - dt * 0.5);
      if (SWIM.dgSeeT > 0.8 && !S.specials.dugong) { registerSpecial('dugong'); renderHud(); }
    }
    // 만타레이 — 인도양 전용: 수영 중 시야에 들어오면 자동 관찰 등록
    if (S.region === 'indian' && W.CRE.mantarayOn && W.CRE.mantarayMode === 'swim') {
      const dx = W.CRE.mantarayPos.x - SWIM.cx, dy = W.CRE.mantarayPos.y - SWIM.cy, dz = W.CRE.mantarayPos.z - SWIM.cz;
      const dist = Math.hypot(dx, dy, dz) || 1;
      const cps = Math.cos(SWIM.pitch);
      const sfx = -Math.sin(SWIM.yaw) * cps, sfy = Math.sin(SWIM.pitch), sfz = -Math.cos(SWIM.yaw) * cps;
      const look = (dx * sfx + dy * sfy + dz * sfz) / dist;
      if (dist < 32 && look > 0.25) SWIM.mantaSeeT += dt; else SWIM.mantaSeeT = Math.max(0, SWIM.mantaSeeT - dt * 0.5);
      if (SWIM.mantaSeeT > 0.8 && !S.specials.mantaray) { registerSpecial('mantaray'); renderHud(); }
    }
    // 범고래 — 남아프리카 전용: 수영 중 시야에 들어오면 자동 관찰 등록
    if (S.region === 'southafrica' && W.CRE.orcaOn && W.CRE.orcaMode === 'swim') {
      const dx = W.CRE.orcaPos.x - SWIM.cx, dy = W.CRE.orcaPos.y - SWIM.cy, dz = W.CRE.orcaPos.z - SWIM.cz;
      const dist = Math.hypot(dx, dy, dz) || 1;
      const cps = Math.cos(SWIM.pitch);
      const sfx = -Math.sin(SWIM.yaw) * cps, sfy = Math.sin(SWIM.pitch), sfz = -Math.cos(SWIM.yaw) * cps;
      const look = (dx * sfx + dy * sfy + dz * sfz) / dist;
      if (dist < 40 && look > 0.25) SWIM.orcaSeeT += dt; else SWIM.orcaSeeT = Math.max(0, SWIM.orcaSeeT - dt * 0.5);
      if (SWIM.orcaSeeT > 0.8 && !S.specials.orca) { registerSpecial('orca'); renderHud(); }
    }
    // 푸른바다거북 — 남대서양 전용: 수영 중 시야에 들어오면 자동 관찰 등록
    if (S.region === 'southatlantic' && W.CRE.seaturtleOn && W.CRE.seaturtleMode === 'swim') {
      const dx = W.CRE.seaturtlePos.x - SWIM.cx, dy = W.CRE.seaturtlePos.y - SWIM.cy, dz = W.CRE.seaturtlePos.z - SWIM.cz;
      const dist = Math.hypot(dx, dy, dz) || 1;
      const cps = Math.cos(SWIM.pitch);
      const sfx = -Math.sin(SWIM.yaw) * cps, sfy = Math.sin(SWIM.pitch), sfz = -Math.cos(SWIM.yaw) * cps;
      const look = (dx * sfx + dy * sfy + dz * sfz) / dist;
      if (dist < 26 && look > 0.25) SWIM.seaturtleSeeT += dt; else SWIM.seaturtleSeeT = Math.max(0, SWIM.seaturtleSeeT - dt * 0.5);
      if (SWIM.seaturtleSeeT > 0.8 && !S.specials.seaturtle) { registerSpecial('seaturtle'); renderHud(); }
    }
    // 귀상어 — 카리브해 전용: 수영 중 시야에 들어오면 자동 관찰 등록
    if (S.region === 'caribbean' && W.CRE.hammerheadOn && W.CRE.hammerheadMode === 'swim') {
      const dx = W.CRE.hammerheadPos.x - SWIM.cx, dy = W.CRE.hammerheadPos.y - SWIM.cy, dz = W.CRE.hammerheadPos.z - SWIM.cz;
      const dist = Math.hypot(dx, dy, dz) || 1;
      const cps = Math.cos(SWIM.pitch);
      const sfx = -Math.sin(SWIM.yaw) * cps, sfy = Math.sin(SWIM.pitch), sfz = -Math.cos(SWIM.yaw) * cps;
      const look = (dx * sfx + dy * sfy + dz * sfz) / dist;
      if (dist < 28 && look > 0.25) SWIM.hammerheadSeeT += dt; else SWIM.hammerheadSeeT = Math.max(0, SWIM.hammerheadSeeT - dt * 0.5);
      if (SWIM.hammerheadSeeT > 0.8 && !S.specials.hammerhead) { registerSpecial('hammerhead'); renderHud(); }
    }
    // 황새치 — 동태평양 전용: 수영 중 시야에 들어오면 자동 관찰 등록
    if (S.region === 'eastpacific' && W.CRE.swordfishOn && W.CRE.swordfishMode === 'swim') {
      const dx = W.CRE.swordfishPos.x - SWIM.cx, dy = W.CRE.swordfishPos.y - SWIM.cy, dz = W.CRE.swordfishPos.z - SWIM.cz;
      const dist = Math.hypot(dx, dy, dz) || 1;
      const cps = Math.cos(SWIM.pitch);
      const sfx = -Math.sin(SWIM.yaw) * cps, sfy = Math.sin(SWIM.pitch), sfz = -Math.cos(SWIM.yaw) * cps;
      const look = (dx * sfx + dy * sfy + dz * sfz) / dist;
      if (dist < 28 && look > 0.25) SWIM.swordfishSeeT += dt; else SWIM.swordfishSeeT = Math.max(0, SWIM.swordfishSeeT - dt * 0.5);
      if (SWIM.swordfishSeeT > 0.8 && !S.specials.swordfish) { registerSpecial('swordfish'); renderHud(); }
    }
    // 세일피시 — 남태평양 전용: 수영 중 시야에 들어오면 자동 관찰 등록
    if (S.region === 'southpacific' && W.CRE.sailfishOn && W.CRE.sailfishMode === 'swim') {
      const dx = W.CRE.sailfishPos.x - SWIM.cx, dy = W.CRE.sailfishPos.y - SWIM.cy, dz = W.CRE.sailfishPos.z - SWIM.cz;
      const dist = Math.hypot(dx, dy, dz) || 1;
      const cps = Math.cos(SWIM.pitch);
      const sfx = -Math.sin(SWIM.yaw) * cps, sfy = Math.sin(SWIM.pitch), sfz = -Math.cos(SWIM.yaw) * cps;
      const look = (dx * sfx + dy * sfy + dz * sfz) / dist;
      if (dist < 28 && look > 0.25) SWIM.sailfishSeeT += dt; else SWIM.sailfishSeeT = Math.max(0, SWIM.sailfishSeeT - dt * 0.5);
      if (SWIM.sailfishSeeT > 0.8 && !S.specials.sailfish) { registerSpecial('sailfish'); renderHud(); }
    }
    // 참다랑어 — 귀항 전용: 수영 중 시야에 들어오면 자동 관찰 등록
    if (S.region === 'homecoming' && W.CRE.tunaOn && W.CRE.tunaMode === 'swim') {
      const dx = W.CRE.tunaPos.x - SWIM.cx, dy = W.CRE.tunaPos.y - SWIM.cy, dz = W.CRE.tunaPos.z - SWIM.cz;
      const dist = Math.hypot(dx, dy, dz) || 1;
      const cps = Math.cos(SWIM.pitch);
      const sfx = -Math.sin(SWIM.yaw) * cps, sfy = Math.sin(SWIM.pitch), sfz = -Math.cos(SWIM.yaw) * cps;
      const look = (dx * sfx + dy * sfy + dz * sfz) / dist;
      if (dist < 28 && look > 0.25) SWIM.tunaSeeT += dt; else SWIM.tunaSeeT = Math.max(0, SWIM.tunaSeeT - dt * 0.5);
      if (SWIM.tunaSeeT > 0.8 && !S.specials.bluefintuna) { registerSpecial('bluefintuna'); renderHud(); }
    }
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
    clearIslandInput();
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
      const rows = recipesFor(S.region).map(r => {
        const ok = S.fishStock >= r.fish && S.food >= r.food;
        return `<div class="cook-row"><div><b>${r.name}</b><small>${r.desc} → 😌 스트레스 -${r.stress}</small></div><button type="button" data-act="cook" data-id="${r.id}" ${ok ? '' : 'disabled'}>${ok ? '요리하기' : '재료 부족'}</button></div>`;
      }).join('');
      lifePanel.innerHTML = `<h4>🍲 요리 — ${REGION_NAME[S.region]} 현지 한 끼</h4>${rows}<div class="life-note">보유: 물고기 ${S.fishStock}마리 · 식량 ${Math.round(S.food)}% · 스트레스 ${Math.round(S.stress)}</div>`;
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
    const r = recipesFor(S.region).find(x => x.id === id); if (!r) { showToast('이 해역에서는 만들 수 없는 요리예요', 'warn', 1500); return; }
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
    clearIslandInput();
    RT.modalOpen = true; bigModal.hidden = false; bigModal.setAttribute('aria-hidden', 'false');
    // 도감을 열면 지금 항해 중인 해역 탭이 기본 선택 (오키나와에서 열면 🌺 오키나와 탭)
    if (tab == null || tab === 'codex') RT.codexRegion = S.region;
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
    bigEyebrow.textContent = tab === 'codex' ? `만난 친구 ${foundCount()}/${FISH.length}` : tab === 'journal' ? `기록 ${S.logs.length}건` : `정박 ${visitedCount()}/3 · 지도가 곧 세이브 파일`;
    if (tab === 'codex') { if (!RT.codexRegion) RT.codexRegion = S.region; renderCodex(); }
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
    const camMode = S.phase === 'island' ? 'island' : (S.phase === 'swim' ? 'swim' : (S.phase === 'fishing' ? 'fishing' : ((RT.camMode === 'swim' || RT.camMode === 'island') ? 'sail' : RT.camMode)));
    return {
      time: RT.time, simTime: RT.simTime, phase: S.phase, camMode,
      boat: { x: S.x, z: S.z, headingRad: S.heading * DEG, speedKt: S.speed, rudder: S.rudder },
      lookYaw: S.lookYaw, lookPitch: S.lookPitch,
      jibOpen: RT.jibOpen, windSpeed: RT.windSpeed, amp: RT.amp, windFactor: clamp((RT.windSpeed - 2) / 16, 0.15, 1),
      oceanClear: RT.oceanClear, wake: RT.wakeOut, reefAt: RT.reefAt,
      fish: { active: S.phase === 'fishing', lookYaw: FISHING.lookYaw, lookPitch: FISHING.lookPitch, dip: FISHING.dip, shark: FISHING.shark, sharkPos: RT.fishSharkPos, sharkT: FISHING.sharkT, sharkLeave: FISHING.sharkLeave },
      swim: { x: SWIM.cx, y: SWIM.cy, z: SWIM.cz, yaw: SWIM.yaw, pitch: SWIM.pitch, roll: SWIM.roll },
      island: (S.phase === 'island' && ISLAND.portId) ? {
        portId: ISLAND.portId, x: ISLAND.x, z: ISLAND.z, yaw: ISLAND.yaw, pitch: ISLAND.pitch,
        bob: ISLAND.bob, cineY: ISLAND.cineY, near: ISLAND.nearest, done: S.islandDone[ISLAND.portId] || {},
      } : null,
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
    if (RT.landToastCd > 0) RT.landToastCd -= dt;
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

    // smooth throttle toward the chosen gear (후진 빠름 ↔ 후진 보통 ↔ 정지 ↔ 전진 보통 ↔ 전진 빠름)
    {
      const gp = GEAR_POWER[S.gear] != null ? GEAR_POWER[S.gear] : 0;
      S.throttle += clamp(gp - S.throttle, -dt * 1.9, dt * 1.9);
    }

    // coast guard approach
    if (RT.coast && RT.coast.phase === 'approach') {
      RT.coast.t += dt / 6;
      if (RT.coast.t >= 1) {
        RT.coast.phase = 'halt'; RT.coast.t = 0;
        S.speed = 0; S.throttle = 0; S.gear = 0; RT.coastOpen = true;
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
    // speed — 레버가 가운데 0(정지)이면 엔진·돛 추진을 끊어 미끄러지듯 멈춥니다 (자동차 기어처럼)
    const driving = S.gear !== 0;
    const sailPower = (S.sailOpen && driving) ? RT.windSpeed * 0.5 : 0;
    const enginePower = S.throttle * 3.3;
    const weak = (S.water <= 0.5 || S.food <= 0.5) ? 0.72 : 1;
    let targetSpeed = (S.anchor || !driving) ? 0 : (S.throttle < 0 ? S.throttle * 4.2 : (sailPower + enginePower)) * weak;
    const resp = S.anchor ? 2.4 : ((!driving) ? 1.35 : (S.throttle < 0 ? 1.6 : (targetSpeed * S.speed < 0 ? 1.2 : 0.6)));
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
    // soft world boundary (region-specific)
    {
      const B = (YW.REGION_BOUND && YW.REGION_BOUND[S.region]) || { x: 372, z: -386, r: 1150 };
      const bx = S.x - B.x, bz = S.z - B.z, bd = Math.hypot(bx, bz);
      if (bd > B.r) {
        S.x = B.x + bx / bd * B.r; S.z = B.z + bz / bd * B.r;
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
    // actual sailed track (v20270102-3): while sailing, append a point every ≥ 28 m so the real wandering path is kept on the chart (capped at 220 points)
    RT.trackAcc += dt;
    if (RT.trackAcc > 0.25 && S.phase === 'sail' && !S.anchor) {
      const last = S.track[S.track.length - 1];
      if (!last || Math.hypot(S.x - last[0], S.z - last[1]) >= 28) {
        S.track.push([+S.x.toFixed(1), +S.z.toFixed(1)]);
        while (S.track.length > 220) S.track.shift();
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
    // port approach hint → natural-choice bar (⚓ 닻 내리기 / ⛵ 돛 걷기 / 지나가기) — works for any port you enter
    let nearP = null, nearPD = 1e9;
    for (const p of PORTS) { const dd = Math.hypot(S.x - p.x, S.z - p.z); if (dd < p.dockR && dd < nearPD) { nearP = p; nearPD = dd; } }
    if (nearP) {
      RT.anchorHint = true;
      if (RT.dockHintId !== nearP.id) {
        RT.dockHintId = nearP.id;
        SFX.tick();
        showToast(`⚓ ${nearP.name} 정박지예요 — 닻을 내리면 입항!`, 'good', 2600);
      }
      // 이벤트(조우·해안·브리칭)가 끝나거나 '지나가기' 뒤에도, 아직 닻을 내리지 않았으면 정박 선택지를 다시 띄운다
      if (!RT.enc && !RT.coast && !RT.piCine.active && !S.anchor && S.phase === 'sail' && !RT.portDismissed[nearP.id]) {
        setEventChoices(`🏝️ ${nearP.name} 정박지예요! 닻을 내리고 섬에 내려 볼까요?`, [
          { label: '⚓ 닻 내리기(정박하기)', cb: () => toggleAnchor() },
          { label: '⛵ 돛 걷기(천천히 접근)', cb: () => {
            S.sailOpen = false; S.gear = 0; SFX.sail();
            showToast('⛵ 돛을 걷었어요 — 천천히 미끄러지듯 접근해요', '', 2200);
            evChoiceKey = null; save(); renderHud();
          } },
          { label: '➡️ 지나가기', cb: () => { RT.portDismissed[nearP.id] = true; hideEventBar(); }, ghost: true },
        ], 'port-' + nearP.id);
      }
    } else {
      RT.dockHintId = null; RT.anchorHint = false; RT.portDismissed = {};
      if (evChoiceKey && evChoiceKey.indexOf('port-') === 0) hideEventBar();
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
      if (!['sail', 'fishing', 'swim', 'island'].includes(S.phase)) return;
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
      } else if (S.phase === 'island') {
        if (!ISLAND.heal.active) {
          ISLAND.yaw = angWrap(ISLAND.yaw + dx * 0.0052);
          ISLAND.pitch = clamp(ISLAND.pitch + dy * 0.0044, -1.05, 0.9);
        }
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

  const WHEEL_LOCK_DEG = 135;   // 타륜을 135° 돌리면 조타 ±1 — 화면 속 타륜 회전각(rudder×135°)과 손가락이 1:1
  const WHEEL_TRAVEL = 110;     // 중심 허브를 잡았을 때: 좌우로 110px 끌면 조타 ±1
  const WHEEL_HUB_R = 22;       // 허브(중심) 반지름 px — 이 안을 잡으면 원형 각도 대신 좌우 dx로 부드럽게 조타
  function bindWheel() {
    const stopWheel = () => { RT.wheelDragging = false; RT.wheelPid = null; RT.wheelMode = null; wheelEl.classList.remove('drag'); };
    wheelEl.addEventListener('pointerdown', e => {
      if (S.phase !== 'sail') return;
      e.preventDefault(); initAudio();
      RT.wheelDragging = true; RT.wheelPid = e.pointerId;
      RT.wheelX0 = e.clientX; RT.wheelR0 = S.rudder;
      const r = wheelEl.getBoundingClientRect();
      RT.wheelCx = r.left + r.width / 2; RT.wheelCy = r.top + r.height / 2;
      const dx0 = e.clientX - RT.wheelCx, dy0 = e.clientY - RT.wheelCy;
      if (Math.hypot(dx0, dy0) < WHEEL_HUB_R) {
        RT.wheelMode = 'hub';    // 중심 허브: 각도가 불안정하니 좌우 dx 폴백
      } else {
        RT.wheelMode = 'ring';   // 림(핸들 살): 실제 원형 회전 — 이전 각도에서 최단 각도 차를 누적
        RT.wheelPrevAng = Math.atan2(dy0, dx0);
      }
      try { wheelEl.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      wheelEl.classList.add('drag'); SFX.tick();
    });
    wheelEl.addEventListener('pointermove', e => {
      if (!RT.wheelDragging || e.pointerId !== RT.wheelPid) return;
      if (RT.wheelMode === 'hub') {
        // 허브 폴백: 오른쪽(+)으로 끌면 시계방향 우회전, 왼쪽(-)으로 끌면 반시계 좌회전
        S.rudder = clamp(RT.wheelR0 + (e.clientX - RT.wheelX0) / WHEEL_TRAVEL, -1, 1);
        return;
      }
      // 화면 y는 아래로 증가 → atan2 각도가 커지는 방향 = 시계방향 = 우회전(rudder +)
      const dx = e.clientX - RT.wheelCx, dy = e.clientY - RT.wheelCy;
      if (dx * dx + dy * dy < 9) return;   // 중심을 딱 지날 때 각도가 180° 튀는 것 방지
      const curAng = Math.atan2(dy, dx);
      const dAng = angWrap(curAng - RT.wheelPrevAng);   // 최단 각도 차 (-π..π)
      RT.wheelPrevAng = curAng;
      S.rudder = clamp(S.rudder + dAng / (WHEEL_LOCK_DEG * DEG), -1, 1);
    });
    const end = e => { if (e.pointerId !== RT.wheelPid) return; stopWheel(); };
    wheelEl.addEventListener('pointerup', end);
    wheelEl.addEventListener('pointercancel', end);
    wheelEl.addEventListener('lostpointercapture', e => { if (e.pointerId === RT.wheelPid) stopWheel(); });
    wheelEl.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') { S.rudder = clamp(S.rudder - 0.25, -1, 1); e.preventDefault(); }
      if (e.key === 'ArrowRight') { S.rudder = clamp(S.rudder + 0.25, -1, 1); e.preventDefault(); }
    });
  }

  // 물리 키 코드(e.code) 기준 — 한국어 IME(한글 입력) 상태에서 e.key가 'ㅈ·ㄴ·ㅁ·ㅇ'로 와도
  // WASD/방향키가 똑같이 눌리고, keyup이 어긋나 키가 눌린 채 굳는 일이 없다.
  const KEY_CODE_FALLBACK = { w: 'KeyW', a: 'KeyA', s: 'KeyS', d: 'KeyD', arrowup: 'ArrowUp', arrowdown: 'ArrowDown', arrowleft: 'ArrowLeft', arrowright: 'ArrowRight' };
  const KEY_DIR_CODE = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
  function keyCodeOf(e) {
    if (e.code && KEY_DIR_CODE[e.code]) return e.code;
    const k = (e.key || '').toLowerCase();
    return KEY_CODE_FALLBACK[k] || e.code || '';
  }
  function bindKeys() {
    window.addEventListener('keydown', e => {
      if (e.key === 'Escape' || e.code === 'Escape') {
        if (RT.modalOpen) closeBig(); else if (RT.lifeOpen) closeLife(); else if (RT.coastOpen && !btnCgClose.hidden) coastClose(); else if (drawerOpen) setDrawer(false);
        return;
      }
      const code = keyCodeOf(e);
      const dir = KEY_DIR_CODE[code];
      if (dir) {
        if (S.phase === 'island') {
          ISLAND.keys[dir] = true; e.preventDefault(); return;
        }
        if (S.phase === 'sail') {
          if (dir === 'l') { RT.keys.left = true; e.preventDefault(); }
          else if (dir === 'r') { RT.keys.right = true; e.preventDefault(); }
          else if (!e.repeat) { gearStep(dir === 'f' ? 1 : -1); e.preventDefault(); }
        }
        return;
      }
      if (code === 'Space' || e.key === ' ') {
        if (S.phase === 'fishing') { e.preventDefault(); if (!e.repeat) fishHit(); }
        else if (S.phase === 'island') { e.preventDefault(); if (!e.repeat) islandSpotUse(); }
        else if (S.phase === 'sail') e.preventDefault();
      }
    });
    window.addEventListener('keyup', e => {
      const code = keyCodeOf(e);
      const dir = KEY_DIR_CODE[code];
      if (!dir) return;
      ISLAND.keys[dir] = false;
      if (dir === 'l') RT.keys.left = false;
      if (dir === 'r') RT.keys.right = false;
    });
    window.addEventListener('blur', clearIslandInput);
  }

  function bindButtons() {
    btnStart.addEventListener('click', () => { initAudio(); SFX.click(); startVoyage(true); });
    btnContinue.addEventListener('click', () => { initAudio(); SFX.click(); startVoyage(false); });
    btnSound.addEventListener('click', toggleSound);
    btnAnchor.addEventListener('click', toggleAnchor);
    btnMenu.addEventListener('click', () => { initAudio(); SFX.click(); setDrawer(!drawerOpen); });
    // 아이콘 버튼: 손 올리면(터치·포커스 포함) 말풍선 라벨이 살짝 뜸
    $$('.icbtn').forEach(b => {
      b.addEventListener('pointerdown', () => {
        b.classList.add('show-tip');
        clearTimeout(b._tipT);
        b._tipT = setTimeout(() => b.classList.remove('show-tip'), 1400);
      });
      b.addEventListener('blur', () => b.classList.remove('show-tip'));
    });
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
    btnVictoryMap.addEventListener('click', () => {
      closeVictory();
      openBig('map');
    });
    btnArriveLand.addEventListener('click', () => { if (RT.arrivalPort) enterIsland(RT.arrivalPort); });
    btnArriveVictory.addEventListener('click', () => { sheetArrival.hidden = true; openVictoryReport(); });
    btnVictoryLand.addEventListener('click', () => { sheetVictory.hidden = true; enterIsland(PORTS[PORTS.length - 1].id); });
    if (btnVictoryOki) btnVictoryOki.addEventListener('click', () => { initAudio(); SFX.click(); const nr = NEXT_REGION[S.region]; if (!nr) { showToast('🌌 보너스 12구간 · 북극 오로라 탐험은 다음 업데이트에서 출항해요!', '', 3000); return; } sheetVictory.hidden = true; enterRegion(nr); });
    if (btnEndingJeju) btnEndingJeju.addEventListener('click', () => { initAudio(); SFX.click(); sheetVictory.hidden = true; enterRegion('jeju'); showToast('🏝️ 제주 앞바다로 돌아왔어요 — 세계일주를 다시 둘러보세요!', 'good', 3200); });
    if (btnEndingMap) btnEndingMap.addEventListener('click', () => { initAudio(); SFX.click(); sheetVictory.hidden = true; openBig('map'); });
    if (btnEndingBonus) btnEndingBonus.addEventListener('click', () => { initAudio(); SFX.click(); showToast('🌌 보너스 12구간 · 북극 오로라 탐험은 다음 업데이트에서 출항해요!', '', 3200); });
    if (regionSwitch) regionSwitch.addEventListener('click', e => {
      const b = e.target.closest('.rs-btn'); if (!b) return;
      const r = b.dataset.region; if (!r || r === S.region) return;
      initAudio(); SFX.click();
      enterRegion(r);
    });
    if (codexFilter) codexFilter.addEventListener('click', e => {
      const b = e.target.closest('.cf-chip'); if (!b) return;
      SFX.tick(); RT.codexRegion = b.dataset.region || S.region; renderCodex();
    });
    btnDockNow.addEventListener('click', () => { initAudio(); if (S.phase === 'sail' && !S.anchor) toggleAnchor(); });
    btnLand.addEventListener('click', () => { const ap = anchoredPort(); if (ap) enterIsland(ap.id); });
    btnVictoryReport.addEventListener('click', () => { openVictoryReport(); });
    btnBackBoat.addEventListener('click', () => { exitIsland(); });
    btnIslandAction.addEventListener('click', () => { islandSpotUse(); });

    // island walk pad (press & hold) — 버튼마다 그 포인터(pointerId)만 추적해 확실히 해제
    $$('.pad-btn', islandPad).forEach(b => {
      const dir = b.dataset.move;
      const release = e => {
        if (e && e.pointerId != null && b._padPid != null && e.pointerId !== b._padPid) return;
        b._padPid = null; b._padType = null; b.classList.remove('on');
        ISLAND.move[dir] = false;
      };
      b.addEventListener('pointerdown', e => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;   // 우클릭·가운데 클릭 무시
        if (b._padPid != null) return;                              // 이미 다른 손가락이 누르고 있으면 무시
        e.preventDefault(); initAudio();
        b._padPid = e.pointerId; b._padType = e.pointerType || 'mouse';
        ISLAND.move[dir] = true; b.classList.add('on');
        try { b.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      });
      b.addEventListener('pointerup', release);
      b.addEventListener('pointercancel', release);
      b.addEventListener('lostpointercapture', release);
      b.addEventListener('mouseleave', release);                    // 캡처가 안 걸린 브라우저에서도 버튼을 벗어나면 즉시 정지
      b.addEventListener('contextmenu', e => { e.preventDefault(); release(e); });
      b.addEventListener('dragstart', e => { e.preventDefault(); release(e); });
    });
    // 전역 해제 안전장치 — 어디서 손을 떼든·창을 벗어나든·탭을 바꾸든 섬 이동 입력을 모두 0으로
    window.addEventListener('pointerup', e => releaseIslandPad(e.pointerId), true);
    window.addEventListener('pointercancel', e => releaseIslandPad(e.pointerId), true);
    window.addEventListener('mouseup', () => releaseIslandPad(null, 'mouse'), true);
    window.addEventListener('touchend', e => { if (!e.touches || e.touches.length === 0) clearIslandInput(); }, true);
    window.addEventListener('touchcancel', () => clearIslandInput(), true);
    window.addEventListener('contextmenu', () => { if (S.phase === 'island') clearIslandInput(); });
    window.addEventListener('pagehide', clearIslandInput);
    document.addEventListener('visibilitychange', () => { if (document.hidden) clearIslandInput(); });

    // map stamp list actions
    stampList.addEventListener('click', e => {
      const b = e.target.closest('button[data-act]'); if (!b) return;
      const act = b.dataset.act, id = b.dataset.port;
      initAudio(); SFX.click();
      if (act === 'land') { closeBig(); enterIsland(id); }
      else if (act === 'victory') { closeBig(); openVictoryReport(); }
      else if (act === 'depart') { closeBig(); departFromPort(id); }
    });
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
    updateIsland(dt);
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
    // 구간 바로 진입: ?stage=2|3|4|5|6 또는 ?region=okinawa|taiwan|southchinasea|indian|southafrica
    let bootRegion = 'jeju';
    try {
      const qp = new URLSearchParams(location.search);
      const st = (qp.get('stage') || qp.get('region') || '').toLowerCase();
      if (st === '2' || st === 'okinawa') bootRegion = 'okinawa';
      else if (st === '3' || st === 'taiwan') bootRegion = 'taiwan';
      else if (st === '4' || st === 'southchinasea' || st === 'scs' || st === 'vietnam') bootRegion = 'southchinasea';
      else if (st === '5' || st === 'indian' || st === 'indianocean' || st === 'mauritius' || st === 'io') bootRegion = 'indian';
      else if (st === '6' || st === 'southafrica' || st === 'za' || st === 'capetown' || st === 'safrica') bootRegion = 'southafrica';
      else if (st === '7' || st === 'southatlantic' || st === 'sa' || st === 'sat' || st === 'sthelena' || st === 'atlantic') bootRegion = 'southatlantic';
      else if (st === '8' || st === 'caribbean' || st === 'cb' || st === 'carib' || st === 'grenada' || st === 'stlucia' || st === 'panama') bootRegion = 'caribbean';
      else if (st === '9' || st === 'eastpacific' || st === 'epac' || st === 'pac' || st === 'balboa' || st === 'galapagos' || st === 'marquesas') bootRegion = 'eastpacific';
      else if (st === '10' || st === 'southpacific' || st === 'spac' || st === 'borabora' || st === 'tonga' || st === 'fiji') bootRegion = 'southpacific';
      else if (st === '11' || st === 'homecoming' || st === 'home' || st === 'darwin' || st === 'lombok' || st === 'philippines') bootRegion = 'homecoming';
    } catch (e) { /* ignore */ }
    applyRegionBindings(bootRegion);
    // saved?
    const saved = readSave(bootRegion);
    if (saved) {
      applySaved(saved, bootRegion); mergeCodex();
      btnContinue.hidden = false;
      const tgt = currentTarget();
      saveNote.textContent = `이 기기에 저장됨 · ${tgt ? tgt.name + '까지 ' + (Math.hypot(S.x - tgt.x, S.z - tgt.z) / NM_UNITS).toFixed(1) + '해리' : '완주'} · 친구 ${foundCount()}/${FISH.length} · 정박 ${visitedCount()}/3`;
    } else {
      resetRegionState(bootRegion); mergeCodex();
      btnContinue.hidden = true;
      saveNote.textContent = `이 기기에 자동 저장 · 🐟 해양친구 ${FISH.length}종 도감 · 🗺️ 정박 지도 · 📔 항해 일지`;
    }
    applyMute();
    // title pose
    S.phase = 'title'; stage.dataset.phase = 'title';
    const ttl = REGION_TITLE[bootRegion];
    S.x = ttl.x; S.z = ttl.z; S.heading = ttl.heading; S.lookYaw = 0; S.lookPitch = 0;
    S.dayIdx = REGION_DAY0[bootRegion];
    W.setPalette(DAY_PHASES[S.dayIdx], true);
    RT.windSpeed = RT.windBase;
    setPhase('title');
    hudSail.hidden = true; hudFishing.hidden = true; hudSwim.hidden = true;
    sheetTitle.hidden = false; sheetArrival.hidden = true; sheetVictory.hidden = true; sheetCoast.hidden = true; sheetLife.hidden = true; bigModal.hidden = true;
    renderHud();

    bindLook(); bindWheel(); bindThrottle(); bindKeys(); bindButtons();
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
      x: +S.x.toFixed(2), z: +S.z.toFixed(2), heading: +S.heading.toFixed(2), speed: +S.speed.toFixed(2), throttle: +S.throttle.toFixed(2), gear: S.gear, gearLabel: GEAR_LABEL[String(S.gear)] || '', anchor: S.anchor, sailOpen: S.sailOpen, rudder: +S.rudder.toFixed(3),
      islandDone: JSON.parse(JSON.stringify(S.islandDone)), conquered: conqueredCount(), hints: Object.assign({}, S.hints),
      island: S.phase === 'island' && ISLAND.portId ? {
        portId: ISLAND.portId, x: +ISLAND.x.toFixed(2), z: +ISLAND.z.toFixed(2), yaw: +ISLAND.yaw.toFixed(3), pitch: +ISLAND.pitch.toFixed(3),
        nearest: ISLAND.nearest, heal: ISLAND.heal.active, healT: +ISLAND.heal.t.toFixed(2), cineY: +ISLAND.cineY.toFixed(2), night: ISLAND.night,
        spots: (W.getIslandInfo(ISLAND.portId) || { spots: [] }).spots.map(sp => ({ id: sp.id, x: sp.x, z: sp.z, r: sp.r, label: sp.label })),
      } : null,
      water: +S.water.toFixed(1), food: +S.food.toFixed(1), stress: +S.stress.toFixed(1), fishStock: S.fishStock,
      dayPhase: DAY_PHASES[S.dayIdx], nightW: +W.cur.night.toFixed(3),
      season: W.getSeason ? W.getSeason() : null, region: W.getRegion ? W.getRegion() : null,
      stage: STAGE_NO[S.region], gameRegion: S.region, portIds: PORTS.map(p => p.id), ports: PORTS.map(p => ({ id: p.id, name: p.name, x: p.x, z: p.z, R: p.R, lat: p.lat, lon: p.lon })),
      ocean: { deep: '#' + W.cur.oceanDeep.getHexString(), shallow: '#' + W.cur.oceanShallow.getHexString(), uwFog: '#' + W.cur.uwFog.getHexString() },
      target: tgt ? tgt.id : null, targetDist: tgt ? +Math.hypot(S.x - tgt.x, S.z - tgt.z).toFixed(1) : 0, nm: tgt ? +(Math.hypot(S.x - tgt.x, S.z - tgt.z) / NM_UNITS).toFixed(2) : 0,
      visited: JSON.parse(JSON.stringify(S.visited)), visitOrder: S.visitOrder,
      trackLen: S.track.length, trackHead: S.track.length ? S.track[S.track.length - 1] : null,
      friends: Object.assign({}, S.friends), specials: Object.assign({}, S.specials), logs: S.logs.length, photos: S.photos,
      lookYaw: +S.lookYaw.toFixed(3), lookPitch: +S.lookPitch.toFixed(3),
      fishing: { active: FISHING.active, phase: FISHING.phase, marker: +FISHING.marker.toFixed(3), zoneStart: +FISHING.zoneStart.toFixed(3), zoneEnd: +FISHING.zoneEnd.toFixed(3), combo: FISHING.combo, fishId: FISHING.fish ? FISHING.fish.id : null, shark: !!FISHING.shark, sharkWillSpawn: !!FISHING.sharkWillSpawn, sinceSharkCasts: RT.sinceSharkCasts },
      swim: { t: +SWIM.t.toFixed(2), cx: +SWIM.cx.toFixed(2), cy: +SWIM.cy.toFixed(2), cz: +SWIM.cz.toFixed(2), yaw: +SWIM.yaw.toFixed(3), pitch: +SWIM.pitch.toFixed(3), ox: +SWIM.ox.toFixed(1), turtleMet: SWIM.turtleMet, wsSeeT: +SWIM.wsSeeT.toFixed(2), spSeeT: +(SWIM.spSeeT || 0).toFixed(2), dgSeeT: +(SWIM.dgSeeT || 0).toFixed(2), mantaSeeT: +(SWIM.mantaSeeT || 0).toFixed(2), orcaSeeT: +(SWIM.orcaSeeT || 0).toFixed(2), seaturtleSeeT: +(SWIM.seaturtleSeeT || 0).toFixed(2), hammerheadSeeT: +(SWIM.hammerheadSeeT || 0).toFixed(2), swordfishSeeT: +(SWIM.swordfishSeeT || 0).toFixed(2) },
      cam: { x: +W.camera.position.x.toFixed(2), y: +W.camera.position.y.toFixed(2), z: +W.camera.position.z.toFixed(2) },
      modal: RT.modalOpen, bigTab: RT.bigTab, lifeOpen: RT.lifeOpen, paused: RT.paused,
      piCine: RT.piCine.active, breach: W.breachInfo ? W.breachInfo() : null,
      enc: RT.enc ? { type: RT.enc.type, stage: RT.enc.stage, t: +RT.enc.t.toFixed(1) } : null,
      whaleShark: { ready: !!(W.whaleSharkInfo && W.whaleSharkInfo().ready), on: W.CRE.whaleSharkOn, mode: W.CRE.whaleSharkMode, x: +W.CRE.whaleSharkPos.x.toFixed(2), y: +W.CRE.whaleSharkPos.y.toFixed(2), z: +W.CRE.whaleSharkPos.z.toFixed(2), swimT: +W.CRE.whaleSharkSwimT.toFixed(2) },
      spermWhale: { ready: !!(W.spermWhaleInfo && W.spermWhaleInfo().ready), on: W.CRE.spermWhaleOn, mode: W.CRE.spermWhaleMode, x: +W.CRE.spermWhalePos.x.toFixed(2), y: +W.CRE.spermWhalePos.y.toFixed(2), z: +W.CRE.spermWhalePos.z.toFixed(2), swimT: +W.CRE.spermSwimT.toFixed(2) },
      dugong: { ready: !!(W.dugongInfo && W.dugongInfo().ready), on: W.CRE.dugongOn, mode: W.CRE.dugongMode, x: +W.CRE.dugongPos.x.toFixed(2), y: +W.CRE.dugongPos.y.toFixed(2), z: +W.CRE.dugongPos.z.toFixed(2), swimT: +W.CRE.dugongSwimT.toFixed(2) },
      mantaray: { ready: !!(W.mantaRayInfo && W.mantaRayInfo().ready), on: W.CRE.mantarayOn, mode: W.CRE.mantarayMode, x: +W.CRE.mantarayPos.x.toFixed(2), y: +W.CRE.mantarayPos.y.toFixed(2), z: +W.CRE.mantarayPos.z.toFixed(2), swimT: +(W.CRE.mantaSwimT || 0).toFixed(2) },
      orca: { ready: !!(W.orcaInfo && W.orcaInfo().ready), on: W.CRE.orcaOn, mode: W.CRE.orcaMode, x: +W.CRE.orcaPos.x.toFixed(2), y: +W.CRE.orcaPos.y.toFixed(2), z: +W.CRE.orcaPos.z.toFixed(2), swimT: +(W.CRE.orcaSwimT || 0).toFixed(2) },
      seaturtle: { ready: !!(W.seaTurtleInfo && W.seaTurtleInfo().ready), on: W.CRE.seaturtleOn, mode: W.CRE.seaturtleMode, x: +W.CRE.seaturtlePos.x.toFixed(2), y: +W.CRE.seaturtlePos.y.toFixed(2), z: +W.CRE.seaturtlePos.z.toFixed(2), swimT: +(W.CRE.seaturtleSwimT || 0).toFixed(2) },
      hammerhead: { ready: !!(W.hammerheadInfo && W.hammerheadInfo().ready), on: W.CRE.hammerheadOn, mode: W.CRE.hammerheadMode, x: +W.CRE.hammerheadPos.x.toFixed(2), y: +W.CRE.hammerheadPos.y.toFixed(2), z: +W.CRE.hammerheadPos.z.toFixed(2), swimT: +(W.CRE.hammerheadSwimT || 0).toFixed(2) },
      swordfish: { ready: !!(W.swordfishInfo && W.swordfishInfo().ready), on: W.CRE.swordfishOn, mode: W.CRE.swordfishMode, x: +W.CRE.swordfishPos.x.toFixed(2), y: +W.CRE.swordfishPos.y.toFixed(2), z: +W.CRE.swordfishPos.z.toFixed(2), swimT: +(W.CRE.swordfishSwimT || 0).toFixed(2) },
      sailfish: { ready: !!(W.sailfishInfo && W.sailfishInfo().ready), on: W.CRE.sailfishOn, mode: W.CRE.sailfishMode, x: +W.CRE.sailfishPos.x.toFixed(2), y: +W.CRE.sailfishPos.y.toFixed(2), z: +W.CRE.sailfishPos.z.toFixed(2), swimT: +(W.CRE.sailfishSwimT || 0).toFixed(2) },
      tuna: { ready: !!(W.tunaInfo && W.tunaInfo().ready), on: W.CRE.tunaOn, mode: W.CRE.tunaMode, x: +W.CRE.tunaPos.x.toFixed(2), y: +W.CRE.tunaPos.y.toFixed(2), z: +W.CRE.tunaPos.z.toFixed(2), swimT: +(W.CRE.tunaSwimT || 0).toFixed(2) },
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
      anchor: toggleAnchor, gearUp() { gearStep(1); }, gearDown() { gearStep(-1); }, sail: toggleSail,
      throttleUi() {
        const pcs = thrPanel ? getComputedStyle(thrPanel) : null;
        const gcs = thrGrip ? getComputedStyle(thrGrip) : null;
        let tilt = 0, scale = 1;
        if (gcs) { const m = new DOMMatrixReadOnly(gcs.transform); tilt = +(Math.atan2(m.b, m.a) / DEG).toFixed(2); scale = +Math.hypot(m.a, m.b).toFixed(3); }
        const rect = el => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1), right: +r.right.toFixed(1), bottom: +r.bottom.toFixed(1) }; };
        const tcs = throttleEl ? getComputedStyle(throttleEl) : null;
        const gRect = rect(thrGrip);
        const clipEl = thrGrip ? thrGrip.parentElement : null;
        const cRect = rect(clipEl);
        const gVis = (gRect && cRect) ? { x: +Math.max(gRect.x, cRect.x).toFixed(1), y: +Math.max(gRect.y, cRect.y).toFixed(1), right: +Math.min(gRect.right, cRect.right).toFixed(1), bottom: +Math.min(gRect.bottom, cRect.bottom).toFixed(1) } : null;
        const tr = gcs ? new DOMMatrixReadOnly(gcs.transform) : null;
        return {
          gear: S.gear, label: GEAR_LABEL[String(S.gear)] || '',
          live: isPanelLive(), panelOpacity: pcs ? +pcs.opacity : 0, panelVisibility: pcs ? pcs.visibility : '',
          panelRect: rect(thrPanel), gripRect: gRect, gripVisible: gVis, clipRect: cRect,
          tbarRect: rect(thrGrip ? thrGrip.querySelector('svg rect') : null),
          baseRect: rect(thrBase ? thrBase.querySelector('svg ellipse:nth-of-type(2)') : null),
          trackRect: rect($('.thr-track')),
          tickRects: $$('.tt-tick').map(e => ({ gear: +e.dataset.gear, on: e.classList.contains('on'), ...rect(e) })),
          wheelRect: rect(wheelEl),
          gripTilt: tilt, gripScale: scale,
          gripTranslateY: tr ? +tr.f.toFixed(2) : 0, gripTranslateX: tr ? +tr.e.toFixed(2) : 0,
          dragYVar: gcs ? gcs.getPropertyValue('--drag-y').trim() : '',
          levDyVar: tcs ? tcs.getPropertyValue('--lev-dy').trim() : '',
          thrH: throttleEl ? +throttleEl.getBoundingClientRect().height.toFixed(1) : 0,
          acc: throttleEl ? getComputedStyle(throttleEl).getPropertyValue('--acc').trim() : '',
          dataGear: throttleEl.dataset.gear,
          notches: $$('.thr-notch', thrRows).map(b => ({ gear: +b.dataset.gear, on: b.classList.contains('on'), checked: b.getAttribute('aria-checked'), text: b.textContent.trim() })),
        };
      },
      minimap() { return RT.mm || null; },
      panel(showMs) { if (showMs === 0) hideGearPanel(); else showGearPanel(showMs || PANEL_HOLD); return isPanelLive(); },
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
      setSwimLook(yaw, pitch) { SWIM.yaw = yaw; if (pitch != null) SWIM.pitch = pitch; },
      setOx(v) { SWIM.ox = clamp(v, 0, 100); },
      cook: doCook, sleep: doSleep, photo: takePhoto,
      forceEvent(type) {
        RT.enc = null; RT.coast = null; hideEventBar();
        const seasonNow = (W.getSeason && W.getSeason()) || 'winter';
        // 해역 전용 배타 규칙 — 제주: 돌고래·물개, 오키나와: 고래상어, 타이완: 향유고래, 남중국해: 듀공, 인도양: 만타레이, 남아프리카: 범고래, 남대서양: 푸른바다거북
        if (['dolphin', 'seal', 'whaleshark', 'spermwhale', 'dugong', 'mantaray', 'orca', 'seaturtle', 'hammerhead', 'swordfish', 'sailfish', 'bluefintuna'].includes(type) && !specialAllowed(type, S.region, seasonNow)) return false;
        if (type === 'dolphin' || type === 'seal') { RT.enc = { type, stage: 'meet', t: 0, calmT: 0, accT: 0, t0: RT.time, choiceMode: true }; }
        else if (type === 'whale') { RT.enc = { type: 'whale', stage: 'meet', t: 0, watchT: 0, done: false, t0: RT.time, choiceMode: true }; }
        else if (type === 'whaleshark') { RT.enc = { type: 'whaleshark', stage: 'meet', t: 0, watchT: 0, done: false, t0: RT.time, choiceMode: true }; }
        else if (type === 'spermwhale') { RT.enc = { type: 'spermwhale', stage: 'meet', t: 0, watchT: 0, done: false, t0: RT.time, choiceMode: true }; }
        else if (type === 'dugong') { RT.enc = { type: 'dugong', stage: 'meet', t: 0, watchT: 0, done: false, t0: RT.time, choiceMode: true }; }
        else if (type === 'mantaray') { RT.enc = { type: 'mantaray', stage: 'meet', t: 0, watchT: 0, done: false, t0: RT.time, choiceMode: true }; }
        else if (type === 'orca') { RT.enc = { type: 'orca', stage: 'meet', t: 0, watchT: 0, done: false, t0: RT.time, choiceMode: true }; }
        else if (type === 'seaturtle') { RT.enc = { type: 'seaturtle', stage: 'meet', t: 0, watchT: 0, done: false, t0: RT.time, choiceMode: true }; }
        else if (type === 'hammerhead') { RT.enc = { type: 'hammerhead', stage: 'meet', t: 0, watchT: 0, done: false, t0: RT.time, choiceMode: true }; }
        else if (type === 'swordfish') { RT.enc = { type: 'swordfish', stage: 'meet', t: 0, watchT: 0, done: false, t0: RT.time, choiceMode: true }; }
        else if (type === 'sailfish') { RT.enc = { type: 'sailfish', stage: 'meet', t: 0, watchT: 0, done: false, t0: RT.time, choiceMode: true }; }
        else if (type === 'bluefintuna') { RT.enc = { type: 'bluefintuna', stage: 'meet', t: 0, watchT: 0, done: false, t0: RT.time, choiceMode: true }; }
        else if (type === 'coast') { RT.coast = { phase: 'approach', t: 0 }; }
        else if (type === 'gust') { RT.nextGustKind = 'gust'; startGust(); }
        else if (type === 'calm') { RT.nextGustKind = 'calm'; startGust(); }
        return true;
      },
      feed: feedEncounter,
      // QA: 현재 해역의 랜덤 조우 풀에서 한 번 뽑는다 (조우 타입 반환). 오키나와에만 고래상어가 나오는지 검증용
      randomEvent() {
        RT.enc = null; RT.coast = null; RT.lastEncType = null; hideEventBar();
        startRandomEncounter();
        return RT.enc ? RT.enc.type : (RT.coast ? 'coast' : null);
      },
      addFriend, setStress(v) { S.stress = clamp(v, 0, 100); },
      quiet(v) { RT.quiet = !!v; },
      addFish(n = 1) { S.fishStock += n; },
      spawnShark() { if (S.phase === 'fishing' && FISHING.phase === 'active') spawnShark(); },
      setGear(g, silent) { setGear(g, silent); },
      setThrottle(v) { S.throttle = clamp(v, -1, 1.6); },
      island: enterIsland, islandExit: exitIsland, islandUse: islandSpotUse,
      islandInfo(id) { return W.getIslandInfo(id); },
      shoreDef(id) { return W.shoreDef ? W.shoreDef(id) : null; },
      islandTeleport(x, z, yaw) { ISLAND.x = x; ISLAND.z = z; if (yaw != null) ISLAND.yaw = yaw; },
      islandLook(yaw, pitch) { ISLAND.yaw = yaw; if (pitch != null) ISLAND.pitch = pitch; },
      islandMove(dir, on) { ISLAND.move[dir] = !!on; },
      islandInput() { return { move: Object.assign({}, ISLAND.move), keys: Object.assign({}, ISLAND.keys), rtKeys: Object.assign({}, RT.keys), padOn: islandPad ? $$('.pad-btn.on', islandPad).map(b => b.dataset.move) : [] }; },
      islandSkipHeal() { if (ISLAND.heal.active) ISLAND.heal.t = ISLAND.heal.dur - 0.02; },
      showArrival(id, revisit) { const port = PORTS.find(x => x.id === id); if (port) showArrivalSheet(port, !!revisit, (S.visited[id] && S.visited[id].order) || 1); },
      victoryReport: openVictoryReport,
      closeVictory,
      departurePort: departFromPort,
      enterRegion(region, opts) { return enterRegion(region, opts); },
      region: () => S.region,
      codexRegion(r) { RT.codexRegion = r || null; renderCodex(); },
      encChoice(act) { if (act === 'fold') encFoldSail(); else if (act === 'anchor') encDropAnchor(); else if (act === 'pass') encPass(); },
      evKey: () => evChoiceKey,
      snapshot,
      palette: () => W.cur,
    },
  };

  window.YW_BREACH = (opts) => triggerPiWhale(opts);
  window.YW_BREACH_INFO = () => (W.breachInfo ? W.breachInfo() : null);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
