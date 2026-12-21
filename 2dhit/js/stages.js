// 21개 스테이지 데이터 (기획서 2026-12-20 기준). 대사 수정은 이 파일만 고치면 됩니다.
const WEAPONS = [
  { id: 'hand', name: '손바닥', icon: '✋', after: 0, dmg: 100 / 20, cd: 0.16, radius: 0, long: false, power: 1.0, stop: 0.035, flash: 0, ko: 0, thrown: false, word: ['짝!', '찰싹!'] },
  { id: 'foot', name: '발차기', icon: '🦶', after: 0, dmg: 100 / 12, cd: 0.4, radius: 0, long: false, power: 1.6, stop: 0.07, flash: 0, ko: 0, thrown: false, word: ['퍽!', '빡!'] },
  { id: 'swatter', name: '파리채', icon: '🏸', after: 0, dmg: 100 / 18, cd: 0.13, radius: 0, long: false, power: 0.8, stop: 0.025, flash: 0, ko: 0, thrown: false, word: ['착!', '파닥!'] },
  { id: 'pan', name: '후라이팬', icon: '<svg viewBox="0 0 24 36" width=".8em" height="1.1em" style="vertical-align:-.15em"><rect x="10.3" y="21" width="3.4" height="4" fill="#363641"/><rect x="9" y="23.5" width="6" height="12" rx="3" fill="#f04c38"/><circle cx="12" cy="32.6" r="1.4" fill="#fff"/><circle cx="12" cy="12" r="11.5" fill="#53525e"/><circle cx="12" cy="12" r="10.4" fill="#363641"/><circle cx="12" cy="12" r="8.4" fill="#55535f"/></svg>', after: 1, dmg: 100 / 8, cd: 0.42, radius: 0, long: false, power: 2.2, stop: 0.11, flash: 0.14, ko: 0.12, thrown: false, word: ['깡!!', '터엉!'] },
  { id: 'hanger', name: '옷걸이', icon: '🧥', after: 2, dmg: 100 / 13, cd: 0.22, radius: 0, long: false, power: 1.1, stop: 0.045, flash: 0, ko: 0, thrown: false, word: ['챙!', '찰그랑!'] },
  { id: 'broom', name: '빗자루', icon: '🧹', after: 3, dmg: 100 / 10, cd: 0.3, radius: 110, long: false, power: 1.3, stop: 0.05, flash: 0, ko: 0, thrown: false, word: ['쓱싹!', '촤악!'] },
  { id: 'rod', name: '회초리', icon: '🥢', after: 4, dmg: 100 / 10, cd: 0.24, radius: 0, long: false, power: 1.2, stop: 0.06, flash: 0, ko: 0, thrown: false, word: ['찰싹!!', '착!'] },
  { id: 'belt', name: '허리띠', icon: '➿', after: 5, dmg: 100 / 9, cd: 0.34, radius: 0, long: true, power: 1.5, stop: 0.065, flash: 0, ko: 0, thrown: false, word: ['철썩!!', '촤락!'] },
  { id: 'kimchi', name: '포기김치', icon: '<svg viewBox="0 0 36 28" width="1.3em" height="1em" style="vertical-align:-.15em"><path d="M2 19C10 16 16 7 23 5Q27 1 29 6Q35 6 32 11Q36 15 31 17Q33 24 26 23Q22 27 19 24C13 25 7 24 3 25Z" fill="#c25833" stroke="#7a2f1c" stroke-width="1"/><path d="M3 20C10 17 16 10 23 9L22 19C15 23 9 23 4 24Z" fill="#eeb478"/><path d="M4 21L22 11M5 22L24 17M5 23L19 22" stroke="#f8d7a6" stroke-width="1.4" fill="none"/><path d="M25 9q4 1 3 5M19 20q3 3 6 1" stroke="#4fae63" stroke-width="1.8" fill="none"/></svg>', after: 5, dmg: 100 / 8, cd: 0.45, radius: 0, long: false, power: 1.5, stop: 0.09, flash: 0, ko: 0.08, thrown: false, word: ['철퍽!!', '촤아악!'] },
  { id: 'bat', name: '야구방망이', icon: '🏏', after: 5, dmg: 100 / 5, cd: 0.8, radius: 75, long: false, power: 2.8, stop: 0.17, flash: 0.28, ko: 0.25, thrown: false, word: ['퍼어억!!', '까앙!!'] },
  { id: 'whip', name: '채찍', icon: '➰', after: 5, dmg: 100 / 9, cd: 0.3, radius: 0, long: true, power: 1.4, stop: 0.045, flash: 0, ko: 0, thrown: false, word: ['휘리릭!', '짜악!'] },
  { id: 'hammer', name: '망치', icon: '🔨', after: 5, dmg: 100 / 3, cd: 1.15, radius: 150, long: false, power: 3.6, stop: 0.24, flash: 0.5, ko: 0.5, thrown: false, word: ['콰아앙!!', '쿠우웅!!'] },
  { id: 'leek', name: '대파', icon: '🌿', after: 5, dmg: 100 / 11, cd: 0.26, radius: 0, long: false, power: 1.2, stop: 0.05, flash: 0, ko: 0, thrown: false, word: ['파악!', '철썩!'] },
  { id: 'yeontan', name: '연탄 던지기', icon: '⚫', after: 5, dmg: 100 / 6, cd: 0.75, radius: 75, long: false, power: 2.4, stop: 0.12, flash: 0, ko: 0.15, thrown: true, word: ['퍼석!!', '와장창!'] },
  { id: 'saeujeot', name: '새우젓 던지기', icon: '🦐', after: 5, dmg: 100 / 7, cd: 0.6, radius: 75, long: false, power: 1.7, stop: 0.08, flash: 0, ko: 0.1, thrown: true, word: ['촤아악!', '철푸덕!'] }
];

const PARTS = { 1: '1부 · 1인 순한 생활 빌런', 6: '2부 · 뻔뻔한 중급 빌런 & 멀티 첫 등장', 11: '3부 · 악질 민폐·갑질·영업방해', 16: '4부 · 신체 위협·범죄·최종 보스전' };

const STAGES = (() => {
  const A = Art;
  const P = (x, y, s, look, face, t, extra = {}) => A.person({ x, y, s, look, face, t, ...extra });
  // 엔딩 컷용: i번째 빌런을 90도 사과시키기
  const bow = (c, i, x, y, s, dir = 1, extra = {}) => P(x, y, s, c.v[i].look, 'sorry', c.t, { bow: c.ease(.2, 1.2), dir, ...extra });

  // 조연 외형
  const ELDER = { hair: '#d9d9de', style: 'short', top: '#8d7b68', bottom: '#4b4b55', acc: ['glasses'] };
  const PREGNANT = { style: 'long', hair: '#5a3825', top: '#e99ab0', bottom: '#6b6b80', acc: ['pregnant'] };
  const CLERK = { style: 'short', top: '#e9eef2', acc: ['apron'] };
  const DRIVER = { style: 'short', top: '#5a8fd0', acc: ['cap', 'tie'], capColor: '#26415f' };
  const OWNER = { style: 'bun', hair: '#8a8a93', top: '#d9704f', acc: ['apron'], apron: '#6b4a8a' };
  const KID = { style: 'spiky', top: '#ffcf3f', bottom: '#3f7fbf' };
  const WOMAN = { style: 'long', hair: '#3a2418', top: '#f2f0ea', bottom: '#7a5c8a' };
  const STUDENT = { style: 'part', top: '#2e3a59', bottom: '#2e3a59', acc: ['uniform', 'glasses'] };
  const BOSSCEO = { style: 'part', hair: '#555', top: '#333845', bottom: '#333845', acc: ['tie', 'glasses'] };
  const COP = { style: 'short', top: '#2d4f8f', bottom: '#22304f', acc: ['cap'], capColor: '#1d2c52' };
  const MAN = { style: 'short', top: '#7fa66b' };

  const list = [
  { bg: 'restaurant', title: '입 댄 젓가락 빌런', place: '식사 자리',
    situation: '같이 찌개와 반찬을 먹는데, 입에 댔던 젓가락·숟가락으로 공용 음식을 여기저기 찔러보고 뒤적거린다!',
    villains: [{ name: '뒤적 아저씨', hp: 100, hold: '🥄', look: { style: 'bald', top: '#7d9c5b', belly: true, acc: ['blush'] } }],
    talk: [{ say: '아~ 되게 예민하시네~ 가족끼리 침 좀 섞이면 어때서?', choices: [
      ['저희 가족 아니고요, 공용 국자는 폼으로 있는 게 아닙니다.', 1, '어… 국자? 그런 게 있었나?'],
      ['아, 네… 저는 그냥 밥만 먹을게요.', 0, '거봐~ 별것도 아닌 걸로!'],
      ['남의 입에 들어갈 음식을 휘저으면서 뭐가 당당하세요?', 1, '아니, 그, 휘저은 게 아니라…']] }],
    victim: [{ look: WOMAN, name: '동석한 일행' }], crowd: ['어머 저 사람 뻔뻔한 것 좀 봐…', '저 숟가락 방금 빨던 건데…'],
    props(t) { A.box(250, 420, 460, 40, '#7a4a2b', 10); A.oval(480, 418, 74, 24, '#444'); A.oval(480, 412, 62, 17, '#e2572b'); A.emoji('🍲', 480, 385, 40); A.emoji('🥗', 340, 405, 38); A.emoji('🍚', 620, 405, 38); },
    endText: '90도 사과! 새 찌개를 다시 주문해 계산하고, 공용 국자와 앞접시를 두 손으로 공손히 집어 든다.',
    end(c) { bow(c, 0, 420, 470, 1); P(170, 470, .9, WOMAN, 'happy', c.t, { thumbs: true, armR: 2.2 });
      A.box(520, 410, 380, 34, '#7a4a2b', 8); A.emoji('🍲', 640, 385, 62); A.emoji('🥄', 740, 398, 44); A.emoji('🍽️', 815, 398, 44); A.emoji('🧾', 560, 395, 36); A.say('새로 시켰습니다… 계산도 제가…', 500, 130); } },

  { bg: 'busstop', title: '버스 줄 새치기', place: '정류장',
    situation: '줄 서서 버스를 기다리는데, 이어폰을 낀 누군가가 뻔뻔하게 새치기를 한다!',
    villains: [{ name: '새치기남', hp: 120, look: { style: 'spiky', hair: '#7a4a1f', top: '#c95a3a', acc: ['earphones'] } }],
    talk: [{ say: '(이어폰 한쪽만 빼며) 네? 뭐요? 줄이 있었어요?', choices: [
      ['뒤에 열 명 서 있는 거, 눈에는 이어폰 안 끼셨죠?', 1, '아… 눈은… 안 꼈는데…'],
      ['혹시 급하시면 먼저 타셔도…', 0, '아 그럼 땡큐~'],
      ['말로 할 때 뒤로 가시죠. 맨 뒤요.', 1, '아 진짜, 한 명쯤 먼저 타면 큰일 나요?']] }],
    victim: [{ look: ELDER, name: '어르신' }, { look: MAN, name: '직장인' }], crowd: ['저 사람 새치기하네…', '30분 기다렸는데!'],
    endText: '터덜터덜 줄 맨 끝(꼴찌)으로 밀려나고, 시민들이 박수를 친다.',
    end(c) { A.bus(140, 440, 1); P(330, 470, .75, ELDER, 'happy', c.t, { armL: 2.4, armR: 2.4 }); P(440, 470, .75, MAN, 'happy', c.t + 1, { armL: 2.2 + Math.sin(c.t * 14) * .3, armR: 2.2 + Math.sin(c.t * 14) * .3 }); P(550, 470, .75, WOMAN, 'happy', c.t, { thumbs: true, armR: 2 });
      const x = 520 + c.ease(0, 2.6) * 340; P(x, 480, .85, c.v[0].look, 'sorry', c.t, { bow: c.ease(2.6, 3.4) * .6, run: c.t < 2.6 ? c.t * 6 : 0 }); A.text('⬅ 줄 맨 끝', 855, 140, 26, '#fff', INK); A.emoji('👏', 390, 190 - Math.abs(Math.sin(c.t * 9)) * 20, 40); } },

  { bg: 'park', title: '배변 안 치우는 견주', place: '산책길',
    situation: '산책길에서 강아지 배변을 치우지 않고, 모른 척 도망가려 한다!',
    villains: [{ name: '모른척 견주', hp: 140, look: { style: 'perm', hair: '#4a2f22', top: '#8a6fc4', acc: ['shades'] } }],
    talk: [{ say: '어머, 이거 우리 애 거 아닌데요? 그리고 거름 되고 좋잖아요~', choices: [
      ['방금 눈 마주치고 도망가신 분이 누구시더라?', 1, '누, 눈은 누가 마주쳤다고!'],
      ['그럼 제가 치울게요…', 0, '호호, 착하기도 해라~'],
      ['거름이면 댁 현관 앞에 가져다 드릴까요?', 1, '이 @#%! 그건 싫지!']] }],
    victim: [{ look: KID, name: '어린이', small: true }], crowd: ['아이고 냄새…', '애들 뛰어노는 데서!'],
    props(t) { A.emoji('💩', 300, 455, 46); A.dog(680, 470, .9, 'side', t); },
    endText: '땀을 뻘뻘 흘리며 배변봉투로 직접 치운다. 자기 강아지조차 한심하게 쳐다본다.',
    end(c) { const k = c.ease(.2, 1); P(400, 470, 1, c.v[0].look, 'sorry', c.t, { bow: k * .85, dir: -1, armL: .9, armR: .9, sit: k }); A.emoji('🛍️', 275, 440, 52); if (c.t < 1.8) A.emoji('💩', 275, 462, 36);
      A.dog(680, 470, 1.35, 'side', c.t); A.say('(…한심)', 690, 320, 18); A.emoji('💦', 480, 210 + Math.sin(c.t * 8) * 8, 40); P(130, 470, .7, KID, 'happy', c.t, { thumbs: true, armR: 2.2 }); } },

  { bg: 'playground', title: '놀이터 흡연 아저씨', place: '밤 놀이터',
    situation: '아이들이 노는 놀이터에서, 밤에 몰래 담배를 피우고 있다!',
    villains: [{ name: '연기 아저씨', hp: 165, look: { style: 'part', top: '#5b6470', belly: true, acc: ['cig', 'beard'] } }],
    talk: [{ say: '밖에서 피우는데 뭐가 문제야? 바람 불면 다 날아가!', choices: [
      ['그 바람이 저 아이들 콧속으로 갑니다.', 1, '흠… 콧속까지는…'],
      ['아… 조금만 피우고 가세요.', 0, '그래, 이거 한 갑만 더 피우고.'],
      ['놀이터는 재떨이가 아닙니다. 당장 꺼요.', 1, '이 @#%가 어른한테!']] }],
    victim: [{ look: KID, name: '어린이', small: true }, { look: { ...KID, style: 'long', top: '#ff8fa8' }, name: '어린이', small: true }], crowd: ['콜록콜록…', '여기 금연구역인데!'],
    endText: '담배를 끄고 꽁초까지 주머니에 챙겨, 사과하며 나간다.',
    end(c) { const look = { ...c.v[0].look, acc: ['beard'] }; if (c.t < 2.4) P(520, 470, 1, look, 'sorry', c.t, { bow: c.ease(.2, 1.2), dir: -1 }); else P(520 + (c.t - 2.4) * 110, 470, 1, look, 'sorry', c.t, { run: c.t * 7, bow: .25 });
      P(180, 470, .7, KID, 'happy', c.t, { thumbs: true, armR: 2.2 }); P(280, 470, .7, { ...KID, style: 'long', top: '#ff8fa8' }, 'happy', c.t, { armL: 2.6, armR: 2.6 }); A.say('꽁초도 제가 챙겨 갑니다…', 560, 130); A.emoji('🚭', 800, 200, 70); } },

  { bg: 'cinema', title: '영화관 발차기 & 폰 불빛', place: '영화관',
    situation: '어두운 영화관에서 앞좌석을 툭툭 차고, 화면 밝기를 최대로 한 채 카톡을 본다!',
    villains: [{ name: '반딧불이', hp: 190, hold: '📱', look: { style: 'part', hair: '#a87b2d', top: '#3f6fb5', acc: ['cap'] } }],
    talk: [{ say: '카톡 하나 보는 게 뭐요? 영화 소리는 안 가렸잖아요~', choices: [
      ['그 밝기면 등대 취업하셔도 되겠는데요.', 1, '등, 등대는 좀…'],
      ['앞좌석은 페달이 아니고, 여기는 댁 안방이 아닙니다.', 1, '아 발 좀 닿을 수도 있지!'],
      ['제가 다른 자리로 옮길게요.', 0, '그러시든가~']] }],
    victim: [{ look: MAN, name: '앞자리 관객' }], crowd: ['아 눈부셔…', '자꾸 뒤에서 차…'],
    props(t) { A.oval(470, 200, 180, 130, `rgba(180,220,255,${.07 + Math.sin(t * 5) * .03})`, 0); },
    endText: '폰을 끄고 다리를 얌전히 모은 채, 조용히 영화만 본다.',
    end(c) { P(480, 440, 1, c.v[0].look, 'sorry', c.t, { sit: 1, fold: true }); A.box(380, 400, 200, 120, '#8e2430', 26); A.emoji('📴', 640, 420, 46); A.say('…(쥐 죽은 듯 관람 중)', 480, 130); P(170, 500, .8, MAN, 'happy', c.t, { thumbs: true, armR: 2.2 }); P(800, 500, .8, WOMAN, 'happy', c.t); } },

  { bg: 'bus', title: '좌석버스 3단 민폐', place: '좌석버스',
    situation: '앞좌석에 다리를 올리고, 뒷좌석으로 긴 머리를 늘어뜨린 채 등받이까지 확 젖혔다!',
    villains: [{ name: '3단 민폐녀', hp: 220, look: { style: 'long', hair: '#7b2f52', top: '#e06a8c', acc: ['earphones', 'shades'] } }],
    talk: [{ say: '내 돈 내고 탄 자리인데 내가 어떻게 앉든 무슨 상관?', choices: [
      ['내 돈 낸 자리는 딱 거기 한 칸이에요. 앞뒤는 아니고요.', 1, '아니, 조금 넘어간 거 가지고…'],
      ['머리카락, 다리, 등받이. 세 자리 요금 내셨어요?', 1, '요, 요금 얘기가 왜 나와!'],
      ['불편하지만 참을게요…', 0, '참을 수 있으면 참아~']] }],
    victim: [{ look: MAN, name: '뒷자리 승객' }], crowd: ['머리카락이 무릎까지…', '등받이 실화야?'],
    endText: '등받이는 90도 직각, 머리는 단정히 묶고, 두 발을 모으고 앉는다.',
    end(c) { A.box(400, 230, 160, 230, '#35508f', 14); P(480, 450, 1, { ...c.v[0].look, style: 'bun', acc: [] }, 'sorry', c.t, { sit: 1, fold: true }); A.text('📐 90°', 640, 260, 40, '#fff', INK); A.say('머리 묶었습니다… 발도 모았어요…', 480, 110); P(170, 500, .85, MAN, 'happy', c.t, { thumbs: true, armR: 2.2 }); } },

  { bg: 'plane', title: '창가 자리 양보 강요', place: '비행기',
    situation: '추가 요금까지 내고 예매한 창가 좌석. 아이 핑계로 바꿔 달라더니, 거절하자 난리법석이다!',
    villains: [{ name: '좌석 내놔', hp: 240, look: { style: 'perm', hair: '#5a3018', top: '#d98a2b', acc: ['necklace'] } }],
    talk: [{ say: '애가 창밖 좀 보겠다는데! 어른이 그것도 양보 못 해요?!', choices: [
      ['돈 내고 예매하신 건 저인데요?', 1, '…어? (깨갱)'],
      ['그럼 바꿔 드릴게요…', 0, '진작 그럴 것이지!'],
      ['아이 핑계 대지 말고, 다음엔 창가로 예매하세요.', 1, '추가 요금이 아깝잖아!']] }],
    victim: [{ look: { ...CLERK, style: 'bun', acc: [], top: '#2d6f8f' }, name: '승무원' }], crowd: ['저분 자리 맞잖아요…', '비행기 안 뜨겠네'],
    endText: '“돈 내고 예매하신 건 저인데요?” 한 방에 깨갱. 자기 자리로 가서 안전벨트를 맨다.',
    end(c) { A.box(520, 240, 150, 220, '#2e4a9e', 30); P(595, 450, .95, c.v[0].look, 'sorry', c.t, { sit: 1, fold: true }); A.box(540, 370, 110, 16, '#333', 4); A.box(580, 366, 30, 24, '#c9ced8', 3); A.emoji('🔒', 690, 380, 34); A.say('딸깍… 제 자리에 앉겠습니다…', 600, 120); P(230, 500, .9, WOMAN, 'happy', c.t, { thumbs: true, armR: 2.2 }); A.text('내 창가 ✈️', 230, 160, 30, '#fff', INK); } },

  { bg: 'parking', title: '인간 알박기', place: '주차장',
    situation: '빈 주차 자리에 차를 대려는데, 아줌마가 서서 “남편 차 온다”며 우기고 전화를 건다!',
    villains: [{ name: '알박기 여사', hp: 265, hold: '📱', look: { style: 'perm', hair: '#2b1c14', top: '#b0428a', belly: true, acc: ['shades'] } }],
    talk: [{ say: '여보~ 빨리 와! …자리는 내가 맡았으니까 딴 데 가요. 그쪽이 비키면 되잖아요?', choices: [
      ['주차장은 사람이 아니라 차가 맡는 겁니다.', 1, '법에 그렇게 써 있어?!'],
      ['네… 다른 층 가볼게요.', 0, '그래야지, 호호.'],
      ['남편분 차가 올 때까지 여기 주차선 그리고 계실 거예요?', 1, '이 @#%가 진짜!']] }],
    victim: [{ look: MAN, name: '뒤차 운전자' }], crowd: ['빵빵! 뒤에 밀려요!', '사람이 주차를 하네…'],
    endText: '옆으로 싹 비켜서고, 주인공 차가 주차칸에 깔끔하게 쏙!',
    end(c) { const k = c.ease(.3, 2); A.car(480, 300 + k * 190, .65 + k * .55, '#3b82d9', '참 0001'); P(480 + c.ease(0, .7) * 300, 490, .9, c.v[0].look, 'sorry', c.t, { bow: c.ease(1, 1.8), dir: -1 }); P(150, 490, .8, MAN, 'happy', c.t, { thumbs: true, armR: 2.2 }); if (c.t > 2) A.text('쏙-! ✨', 480, 180, 54, '#ffd23f', INK); } },

  { bg: 'store', title: '알바생에게 반말·돈 던지기', place: '편의점',
    situation: '계산하며 알바생에게 반말을 찍찍 하더니, 카운터에 돈을 휙 던진다!',
    villains: [{ name: '돈 던지남', hp: 290, look: { style: 'bald', top: '#2e2e38', sleeve: '#2e2e38', wide: 1.1, acc: ['necklace', 'shades'] } }],
    talk: [{ say: '야, 손님이 왕이야! 주워서 계산해. 뭘 봐?', choices: [
      ['왕이시면 신하 예절부터 지키셔야죠. 두 손으로 주우세요.', 1, '뭐, 뭐야 넌!'],
      ['알바생 손은 재떨이가 아니고, 돈은 표창이 아닙니다.', 1, '이 @#%! 내 돈 내 맘대로야!'],
      ['손님, 화 푸세요…', 0, '그래, 말 통하네. 야, 담배!']] }],
    victim: [{ look: CLERK, name: '알바생' }], crowd: ['알바생 어떡해…', '요즘도 저런 사람이…'],
    props(t) { A.box(30, 395, 260, 90, '#8a6242', 8); A.emoji('💵', 320, 470, 36); A.emoji('🪙', 370, 488, 26); },
    endText: '바닥에 떨어진 돈을 두 손으로 쩔쩔매며 주워 공손히 건네고, 알바생이 웃는다.',
    end(c) { P(280, 450, .9, CLERK, 'happy', c.t); A.box(160, 400, 250, 110, '#8a6242', 8); bow(c, 0, 620, 480, 1, -1, { armL: 1.5, armR: 1.5 }); A.emoji('💵', 505, 385 - c.ease(.4, 1.4) * 10, 50); A.say('여, 여기 있습니다… 감사합니다…', 620, 120); A.emoji('😊', 280, 160, 44); } },

  { bg: 'subway', title: '지하철 한 칸 대청소', place: '지하철 (중간 보스)', boss: true,
    situation: '조용한 지하철 한 칸에 시끄러운 통화 빌런, 쩍벌남, 가방 자리 차지 빌런이 한꺼번에 등장!',
    villains: [
      { name: '고성 통화', hp: 170, hold: '📱', look: { style: 'part', top: '#c94040', acc: ['tie'] } },
      { name: '쩍벌남', hp: 190, look: { style: 'bald', top: '#3f7f5f', spread: 1, wide: 1.15, belly: true } },
      { name: '가방 점령', hp: 170, hold: '👜', look: { style: 'long', hair: '#c9933b', top: '#7a5cc4', acc: ['earphones'] } }],
    talk: [{ say: '통화: "어~ 지하철인데~!!" 쩍벌: "원래 남자는 벌어져~" 가방: "얘도 자리가 필요해요~"', choices: [
      ['이 칸, 지금부터 대청소 들어갑니다.', 1, '뭐야, 셋이 한 명 못 이길까 봐?'],
      ['남한테 피해 주고 살면 되겠니?', 1, '누가 피해를 줬다 그래!'],
      ['(이어폰 끼고 참는다)', 0, '하하하! 더 크게 떠들자!']] }],
    victim: [{ look: ELDER, name: '어르신' }, { look: PREGNANT, name: '임산부' }], crowd: ['앉을 자리가 없네…', '통화 소리 너무 커…'],
    endText: '셋 다 입을 꾹 닫고 무릎과 가방을 공손히 모으자, 어르신과 임산부가 웃으며 앉는다.',
    end(c) { c.v.forEach((v, i) => P(120 + i * 150, 470, .8, { ...v.look, spread: 0 }, 'sorry', c.t + i, { sit: 1, fold: true, hold: i === 2 ? '👜' : null })); P(660, 450, .9, ELDER, 'happy', c.t, { sit: 1 }); P(820, 450, .9, PREGNANT, 'happy', c.t, { sit: 1 }); A.say('편하게 앉으세요…!', 270, 150, 18); A.emoji('🥰', 740, 160, 46); } },

  { bg: 'alley', title: '골목 흡연 중학생 무리', place: '골목',
    situation: '골목에서 뭉쳐 담배를 피우며, 지나가는 사람을 째려보는 중학생 3인조!',
    villains: [0, 1, 2].map(i => ({ name: ['짱', '부짱', '막내'][i], hp: [210, 180, 160][i], s: .82, high: true, look: { style: ['spiky', 'part', 'short'][i], hair: ['#c9a227', '#2b2320', '#6b3b1f'][i], top: '#39405c', bottom: '#39405c', acc: ['uniform', 'cig'] } })),
    talk: [{ say: '뭘 봐요? 아저씨가 우리 담뱃값 보태줬어요?', choices: [
      ['보태주긴. 끄는 값을 알려주러 왔다.', 1, '아 뭐래~ 셋 대 하나거든요?'],
      ['말로 할 때 당장 꺼. 교복이 부끄럽지도 않냐.', 1, '이 @#%! 꼰대다!'],
      ['(못 본 척 지나간다)', 0, '풉, 쫄았네 쫄았어!']] }],
    victim: [{ look: ELDER, name: '동네 어르신' }], crowd: ['아이고 요놈들…', '눈빛 봐라…'],
    endText: '90도 인사하며 “다신 안 피울게요!” 하고 도망간다.',
    end(c) { const run = c.t > 2.6 ? (c.t - 2.6) * 220 : 0; c.v.forEach((v, i) => P(330 + i * 160 + run, 470, .82, { ...v.look, acc: [] }, 'sorry', c.t + i, { bow: run ? .2 : c.ease(.2, 1.1), dir: -1, run: run ? c.t * 9 + i : 0 })); P(130, 470, .9, ELDER, 'happy', c.t, { thumbs: true, armR: 2.2 }); A.say('다신 안 피울게요!!!', 520, 120, 24); A.emoji('🚭', 860, 120, 60); } },

  { bg: 'bus', title: '버스 취객 난동', place: '시내버스',
    situation: '술 취한 덩치 큰 아저씨가 타더니, 운행 중인 버스 기사님께 시비를 걸고 행패를 부린다!',
    villains: [{ name: '만취 덩치', hp: 560, s: 1.2, hold: '🍾', look: { style: 'short', top: '#8c5a3c', wide: 1.3, belly: true, acc: ['blush', 'beard'] } }],
    talk: [{ say: '꺼억~ 내가 누군 줄 알아! 기사 양반, 차 똑바로 몰아!', choices: [
      ['누군지는 모르겠고, 민폐인 건 알겠네요.', 1, '뭐어~? 이 @#%!'],
      ['기사님 건드리면 여기 모두가 위험해집니다. 손 떼세요.', 1, '니가 뭔데 끼어들어!'],
      ['아저씨, 한 잔 더 하실래요?', 0, '크으~ 뭘 아는 친구네!']] }],
    victim: [{ look: DRIVER, name: '기사님' }], crowd: ['기사님 위험해요!', '술 냄새…'],
    endText: '기사님께 공손히 사과하고, 조용히 버스에서 내린다.',
    end(c) { P(160, 470, .95, DRIVER, 'happy', c.t); const look = { ...c.v[0].look, acc: ['beard'] }; if (c.t < 2.5) P(520, 480, 1.05, look, 'sorry', c.t, { bow: c.ease(.2, 1.2), dir: -1 }); else P(520 + (c.t - 2.5) * 130, 480, 1.05, look, 'sorry', c.t, { run: c.t * 5, bow: .3 }); A.box(820, 90, 120, 320, '#46505e', 8); A.text('하차 문', 880, 130, 22, '#fff'); A.say('기사님, 죄송합니다…', 440, 130); A.emoji('👏', 300, 190, 46); } },

  { bg: 'bedroom', title: '악플 키보드 워리어', place: '방구석',
    situation: '익명 뒤에 숨어 낄낄거리며 악플을 달던 키보드 워리어 무리, 현실에서 딱 걸렸다!',
    keys: true,
    villains: [0, 1, 2].map(i => ({ name: ['ㅋㅋ장인', '방구석 평론가', '좌표요정'][i], hp: [260, 240, 220][i], s: .9, hold: '⌨️', look: { style: ['part', 'perm', 'spiky'][i], top: ['#666f80', '#4f6b58', '#705a7a'][i], acc: i === 1 ? ['headband'] : ['glasses'] } })),
    talk: [{ say: 'ㅋㅋ 표현의 자유 모름? 댓글 좀 단 걸로 왜 현실에서 이러세요?', choices: [
      ['화면 밖에서도 똑같이 말해 봐. 지금.', 1, '어… 그, 그게… 온라인이라…'],
      ['자유에는 책임이 따라. 네 댓글, 전부 캡처해 뒀어.', 1, '캡처?! 삭제했는데!'],
      ['좋아요 누르고 간다.', 0, 'ㅋㅋㅋ 우리 편이네!']] }],
    victim: [{ look: WOMAN, name: '악플 피해자' }], crowd: ['저 사람들이 범인?', '실물은 조용하네…'],
    endText: '눈물을 흘리며 “선처해 주세요 ㅠㅠ” 반성문을 쓴다.',
    end(c) { c.v.forEach((v, i) => { P(320 + i * 200, 450, .85, v.look, 'cry', c.t + i, { sit: 1, bow: c.ease(.2, 1) * .35, armL: .9, armR: .9 }); A.box(270 + i * 200, 420, 110, 80, '#fff', 4); A.text('반 성 문', 325 + i * 200, 438, 16); for (let k = 0; k < Math.min(4, c.t * 2 - i * .3); k++) A.line([282 + i * 200, 454 + k * 11, 368 + i * 200, 454 + k * 11], '#999', 2); }); P(110, 480, .85, WOMAN, 'happy', c.t, { fold: true }); A.say('선처해 주세요 ㅠㅠ', 520, 110, 24); } },

  { bg: 'shopfront', title: '연락처 없는 불법주차', place: '가게 앞', prep: true,
    situation: '남의 가게 앞에 전화번호도 없이 몇 시간씩 차를 대놓고 사라져 영업을 방해한다!',
    prepText: '눈에는 눈! 표시된 앞 · 옆 · 뒤 3곳을 눌러 차로 가둬 버리세요.',
    villains: [{ name: '잠수 차주', hp: 640, s: 1.05, hold: '🔑', look: { style: 'part', top: '#27566b', wide: 1.1, acc: ['shades', 'necklace'] } }],
    talk: [{ say: '아니 누가 내 차를 막아놨어?! 당장 안 빼? 잠깐 세운 거 가지고!', choices: [
      ['잠깐이 다섯 시간입니까? 사장님 장사는 누가 책임져요?', 1, '그, 그건…'],
      ['연락처 남기셨으면 연락드렸죠. 아, 안 남기셨구나?', 1, '이 @#%가 진짜!'],
      ['아, 죄송해요. 바로 빼 드릴게요.', 0, '진작 그래야지! 쯧.']] }],
    victim: [{ look: OWNER, name: '가게 사장님' }], crowd: ['사장님 손님 다 놓쳤대…', '번호도 안 남기고!'],
    props() { A.car(730, 440, .75, '#222831', '연락처 없음'); },
    endText: '사장님께 사과하고, 차에 대문짝만하게 연락처를 붙인 뒤 땀 흘리며 차를 뺀다.',
    end(c) { const out = c.t > 2.8 ? (c.t - 2.8) * 190 : 0; P(120, 470, .9, OWNER, 'happy', c.t, { thumbs: true, armR: 2.2 }); bow(c, 0, 360, 470, .9, -1); A.car(700 + out, 470, 1.15, '#222831', ''); if (c.t > 1.4) { A.box(610 + out, 375, 180, 52, '#fff', 4); A.text('010-XXXX-XXXX', 700 + out, 401, 20, '#c2302b'); } A.say('사장님 죄송합니다… 바로 뺄게요…', 430, 110); A.emoji('💦', 440, 220 + Math.sin(c.t * 8) * 8, 38); } },

  { bg: 'office', title: '공 가로채는 부장 & 대리', place: '회사',
    situation: '야근을 시키고 남의 프로젝트를 가로채는 무능 부장과, 옆에서 아부하며 편드는 얌체 대리!',
    villains: [
      { name: '무능 부장', hp: 560, s: 1.05, look: { style: 'bald', top: '#4a4f63', bottom: '#4a4f63', belly: true, acc: ['tie', 'glasses'] } },
      { name: '얌체 대리', hp: 320, s: .92, look: { style: 'part', top: '#77808f', acc: ['tie'] } }],
    talk: [{ say: '부장: "팀의 성과는 곧 내 성과야~" 대리: "역시 부장님! 말씀이 명언이십니다!"', choices: [
      ['그 프로젝트 파일, 작성자 이름부터 확인하시죠.', 1, '어… 파일에 이름이 남나?'],
      ['야근은 제가, 발표는 부장님이. 그건 도둑질입니다.', 1, '이 @#%! 감히 상사에게!'],
      ['부장님 덕분입니다…', 0, '그치? 오늘도 야근하게!']] }],
    victim: [{ look: MAN, name: '팀원' }], crowd: ['또 뺏겼대…', '대리님 아부 좀 봐'],
    endText: '부장이 대표님 앞에서 “사실 팀원이 다 했습니다!” 이실직고. 주인공은 6시 땡 칼퇴!',
    end(c) { P(140, 470, .95, BOSSCEO, 'neutral', c.t, { fold: true }); A.text('대표님', 140, 140, 20, '#fff', INK); bow(c, 0, 380, 470, 1, -1); bow(c, 1, 560, 470, .9, -1); const k = c.ease(2, 3.6); P(720 + k * 190, 480, .9, MAN, 'happy', c.t, { run: k > 0 && k < 1 ? c.t * 8 : 0, hold: '👜', armR: .6 }); A.say('사실 팀원이 다 했습니다!!', 420, 100, 22); A.box(760, 60, 140, 66, '#111', 10); A.text('18:00', 830, 94, 36, '#4dff88'); A.text('칼퇴!', 830, 160, 30, '#ffd23f', INK); } },

  { bg: 'nightstreet', title: '어깨빵 빌런', place: '야간 번화가',
    situation: '밤 번화가 인파 속, 약한 여성의 어깨를 일부러 세게 치고 지나가며 뻔뻔하게 군다!',
    villains: [{ name: '어깨빵', hp: 800, s: 1.2, look: { style: 'spiky', top: '#1f1f27', sleeve: '#c99a78', wide: 1.4, acc: ['necklace'] } }],
    talk: [{ say: '길이 좁은데 어쩌라고~ 지가 와서 부딪혔구만. 내가 뭘 잘못했는데?', choices: [
      ['일부러 어깨 틀어서 박는 거, 다 봤습니다.', 1, '보, 봤어? …그래서 뭐!'],
      ['나한테도 그 어깨 한번 써 보시지.', 1, '이 @#%가 겁도 없이!'],
      ['좋게 좋게 가시죠…', 0, '그래, 조심하고 다녀라~']] }],
    victim: [{ look: WOMAN, name: '피해자' }], crowd: ['일부러 친 거야…', 'CCTV 다 있는데'],
    endText: '피해자분께 90도 사과하고, 고개를 푹 숙인 채 도망간다.',
    end(c) { P(220, 470, .9, WOMAN, 'happy', c.t); const run = c.t > 2.6; P(520 + (run ? (c.t - 2.6) * 220 : 0), 480, 1.1, c.v[0].look, 'sorry', c.t, { bow: run ? .45 : c.ease(.2, 1.2), dir: run ? 1 : -1, run: run ? c.t * 9 : 0 }); A.say('정말 죄송합니다!!', 470, 110, 22); A.emoji('💗', 220, 150 - Math.sin(c.t * 3) * 10, 44); } },

  { bg: 'road', title: '위협운전 하차 빌런', place: '도로',
    situation: '급끼어들기와 경적 위협을 하더니, 신호에 걸리자 성질내며 차에서 내려 시비를 건다!',
    villains: [{ name: '칼치기', hp: 880, s: 1.15, hold: '😡', look: { style: 'short', top: '#a83232', wide: 1.25, acc: ['shades', 'beard'] } }],
    talk: [{ say: '야!! 창문 내려! 운전 그따위로 할래?! (본인이 끼어듦)', choices: [
      ['블랙박스가 처음부터 끝까지 다 봤습니다.', 1, '블, 블랙박스…?'],
      ['핸들 잡으면 왕인 줄 아나 본데, 내리셨으니 이제 보행자네요.', 1, '이 @#%!! 말 다 했어?!'],
      ['제가 잘못한 것 같아요…', 0, '알면 무릎 꿇어!']] }],
    victim: [{ look: MAN, name: '시민' }], crowd: ['저 차 아까부터 난폭하더라', '신고해요!'],
    props() { A.car(790, 420, .8, '#c2302b', '99허 9999'); },
    endText: '자기 차 뒤에 ‘안전운전 · 반성 중’ 딱지를 스스로 붙이고, 조용히 차에 탄다.',
    end(c) { A.car(640, 460, 1.3, '#c2302b', '99허 9999'); if (c.t < 3) bow(c, 0, 350, 480, 1, 1, { hold: '📄' }); if (c.t > 1.5) { A.box(550, 320, 180, 56, '#ffe14d', 6); A.text('안전운전 · 반성 중', 640, 349, 19); } if (c.t >= 3) P(640, 380, .55, c.v[0].look, 'sorry', c.t, { shadow: false, sit: 1 }); P(120, 470, .85, MAN, 'happy', c.t, { thumbs: true, armR: 2.2 }); A.say('방어운전 하겠습니다…', 350, 110); } },

  { bg: 'village', title: '강아지 괴롭히는 악동들', place: '동네 길',
    situation: '악동 3명이 길에서 불쌍한 강아지를 회초리로 때리고 있다! 회초리를 빼앗아 혼내 주자.',
    forceWeapon: 'rod',
    villains: [0, 1, 2].map(i => ({ name: ['악동 대장', '악동 2', '악동 3'][i], hp: [330, 280, 260][i], s: .78, high: true, hold: i === 0 ? null : '🪨', look: { style: ['spiky', 'short', 'perm'][i], top: ['#d9534f', '#5bc0de', '#8cb85c'][i], acc: i === 0 ? ['cap'] : [] } })),
    talk: [{ say: '그냥 장난인데요? 주인도 없는 개잖아요~', choices: [
      ['그 회초리 이리 내. 맞는 게 장난인지 알려줄게.', 1, '아, 안 줄 건데요!'],
      ['말 못 하는 생명이라고 아프지 않은 게 아니야.', 1, '어른이 왜 참견이에요!'],
      ['적당히 놀다 가라~', 0, '네~ 더 놀아야지!']] }],
    victim: [{ dog: true, name: '강아지' }], crowd: ['강아지 불쌍해…', '저 녀석들이!'],
    endText: '혼쭐난 악동들이 사과하고, 강아지가 꼬리를 흔들며 달려와 하트 뿅!',
    end(c) { c.v.forEach((v, i) => P(560 + i * 140, 460, .72, v.look, 'cry', c.t + i, { bow: c.ease(.2, 1.1), dir: -1 })); const k = c.ease(1, 2.8); A.dog(120 + k * 250, 490 - Math.abs(Math.sin(k * 14)) * 30, 1.25, 'happy', c.t, 1); for (let i = 0; i < 7; i++) { const p = (c.t * .5 + i / 7) % 1; if (c.t > 2.4) A.emoji('💖', 370 + Math.sin(i * 9 + c.t) * 90, 360 - p * 230, 26 + i % 3 * 8); } A.say('다신 안 그럴게요!!', 690, 130, 20); } },

  { bg: 'crosswalk', title: '횡단보도 소매치기', place: '횡단보도 · 타임어택', timeLimit: 30,
    situation: '신호 대기 중 앞사람 가방에 손을 넣는 소매치기와, 옆에서 망보는 공범! 초록불이 되기 전에 제압하라!',
    villains: [
      { name: '소매치기', hp: 420, hold: '👛', look: { style: 'short', top: '#2f2f38', acc: ['cap'], capColor: '#222' } },
      { name: '망꾼', hp: 320, look: { style: 'part', top: '#6b6252', acc: ['shades'] } }],
    talk: [{ say: '뭐요? 지갑이 지 발로 내 손에 들어온 건데? 증거 있어?', choices: [
      ['손에 들고 있는 그게 증거입니다.', 1, '앗… 튀어!!'],
      ['초록불 전에 끝내 주지.', 1, '웃기시네! 망 잘 봐!'],
      ['제가 잘못 본 건가…', 0, '그래, 눈 검사나 받아!']] }],
    victim: [{ look: WOMAN, name: '지갑 주인' }], crowd: ['소매치기야!', '신호 바뀌면 놓쳐!'],
    endText: '지갑은 주인에게 돌아가고, 둘 다 경찰에 인계!',
    end(c) { c.v.forEach((v, i) => P(520 + i * 160, 470, .9, v.look, 'cry', c.t + i, { bow: c.ease(.2, 1) * .5, fold: true })); P(850, 470, 1, COP, 'neutral', c.t); P(180, 470, .9, WOMAN, 'happy', c.t, { hold: '👛', armR: 1.6 }); A.emoji('🚓', 780, 110 , 70); A.say('감사합니다! 제 지갑!', 230, 110); if (Math.floor(c.t * 4) % 2) A.emoji('🚨', 860, 90, 40); } },

  { bg: 'classroom', title: '학교폭력 가해 무리', place: '캠퍼스 · 최종 보스', boss: true, minionsFirst: true,
    situation: '쉬는 시간, 대장과 쫄병 3명이 한 학생을 둘러싸고 괴롭히고 있다. 쫄병부터 차례로 눕히고 대장을 박살 내라!',
    villains: [
      { name: '대장', hp: 1100, s: 1.02, boss: true, look: { style: 'spiky', hair: '#d9b12e', top: '#2b2b33', bottom: '#2b2b33', wide: 1.3, acc: ['uniform', 'necklace'] } },
      ...[0, 1, 2].map(i => ({ name: '쫄병 ' + (i + 1), hp: 270, s: .8, high: true, look: { style: ['short', 'part', 'perm'][i], top: '#39405c', bottom: '#39405c', acc: ['uniform'] } }))],
    talk: [
      { say: '대장: "친구끼리 장난친 건데? 쟤도 웃었어. 그치? (눈 부라림)"', choices: [
        ['웃은 게 아니라 버틴 거야.', 1, '…뭐라고 했냐?'],
        ['당하는 사람이 장난이 아니면, 그건 폭력이다.', 1, '선생 흉내 내고 있네!'],
        ['친구끼리면 뭐…', 0, '거봐! 신경 끄고 가!']] },
      { say: '대장: "우리 아빠가 누군 줄 알아? 너 가만 안 둬!"', choices: [
        ['아빠 말고, 네가 한 짓부터 책임져.', 1, '이 @#%가!!!'],
        ['마침 잘됐네. 학폭위에서 아버님도 뵙자.', 1, '하, 학폭위?!'],
        ['앗, 죄송합니다…', 0, '크크, 쫄았냐?']] }],
    victim: [{ look: STUDENT, name: '피해 학생' }], crowd: ['드디어 누가 나섰어…', '선생님 불러!'],
    endText: '가해 무리의 90도 사과. 피해 학생의 어깨를 두드려 주며 20단계 피날레!',
    end(c) { c.v.forEach((v, i) => P([520, 650, 760, 870][i], 470, i ? .72 : .95, v.look, 'cry', c.t + i, { bow: c.ease(.2, 1.3), dir: -1 })); P(230, 480, .95, { ...STUDENT, acc: ['glasses'] }, 'happy', c.t); P(105, 480, 1.05, { style: 'short', top: '#33415c', bottom: '#2f3b57' }, 'happy', c.t, { armR: 1.75 + Math.sin(c.t * 5) * .12 }); A.say('이제 괜찮아. 네 잘못 아니야.', 230, 120, 19); A.say('죄송합니다!!!!', 690, 130, 22); } },

  { bg: 'marathon', title: '도로 통제 마라톤 무리', place: '스페셜 보너스', wave: 36, bonus: true,
    situation: '주말 한복판, 도로를 통째로 통제해 버스도 차도 꽉 막혔다! 줄줄이 달려오는 마라토너 무리를 콤보로 쓸어버려라!',
    villains: [{ name: '마라토너', hp: 14, look: { style: 'short', top: '#ff7043', acc: ['bib', 'headband'] } }],
    talk: [{ say: '선두 주자: "비켜요 비켜! 오늘 이 도로는 우리 거예요!"', choices: [
      ['버스에 갇힌 사람들 시간은 누구 겁니까?', 1, '기록이 더 중요해요!'],
      ['도로 전세 냈어요? 7종 세트로 정리해 드리죠.', 1, '뛰어!! 밀어붙여!!'],
      ['화이팅~', 0, '땡큐! 더 천천히 뛰어야지~']] }],
    victim: [{ look: DRIVER, name: '버스 기사님' }], crowd: ['30분째 서 있어요!', '병원 가야 하는데!'],
    endText: '바리케이드가 치워지고, 막혀 있던 차와 버스가 뻥 뚫려 시원하게 달린다!',
    end(c) { const t = c.t; for (const [x, dir] of [[300, -1], [660, 1]]) { const k = c.ease(0, 1); A.box(x - 70 + dir * k * 430, 330, 140, 30, '#ffd23f', 6); } if (t > 1) { const d = t - 1; A.bus(480, 300 + d * d * 50, .4 + d * .3); A.car(250 - d * 40, 280 + d * d * 80, .35 + d * .35, '#e4574f'); A.car(710 + d * 40, 270 + d * d * 65, .35 + d * .3, '#4a90d9'); } A.text('🎉 도로 개통! 뻥~ 🎉', 480, 190, 48, '#ffd23f', INK); if (Math.floor(t * 3) % 3 === 0) A.text('빵빵!', 800, 120, 30, '#fff', INK); } }
  ];
  // 11·18·20단계 빌런은 성인 (3D판과 같은 설정)
  const ADULT = {"11": {"title": "골목 흡연 불량배 3인조", "place": "골목", "situation": "골목에서 뭉쳐 담배를 피우며, 지나가는 사람을 째려보는 성인 불량배 3인조!", "talk": [{"say": "뭘 봐요? 아저씨가 우리 담뱃값 보태줬어요?", "choices": [["보태주긴. 끄는 값을 알려주러 왔다.", 1, "아 뭐래~ 셋 대 하나거든요?"], ["말로 할 때 당장 꺼. 나잇값 좀 하시지.", 1, "이 @#%! 꼰대다!"], ["(못 본 척 지나간다)", 0, "풉, 쫄았네 쫄았어!"]]}], "crowd": ["아이고 요놈들…", "눈빛 봐라…"], "endText": "90도 인사하며 “다신 안 피울게요!” 하고 도망간다.", "names": ["짱", "부짱", "막내"]}, "18": {"title": "강아지 괴롭히는 건달들", "place": "동네 길", "situation": "건달 3명이 길에서 불쌍한 강아지를 회초리로 때리고 있다! 회초리를 빼앗아 혼내 주자.", "talk": [{"say": "그냥 장난인데? 주인도 없는 개잖아~", "choices": [["그 회초리 이리 내. 맞는 게 장난인지 알려줄게.", 1, "안, 안 줄 건데?!"], ["말 못 하는 생명이라고 아프지 않은 게 아니야.", 1, "당신이 뭔데 참견이야!"], ["적당히 놀다 가라~", 0, "그래~ 더 놀아야지!"]]}], "crowd": ["강아지 불쌍해…", "저 녀석들이!"], "endText": "혼쭐난 건달들이 사과하고, 강아지가 꼬리를 흔들며 달려와 하트 뿅!", "names": ["건달 두목", "건달 2", "건달 3"]}, "20": {"title": "캠퍼스 군기 갑질 무리", "place": "캠퍼스 · 최종 보스", "situation": "대학 캠퍼스, 선배랍시고 대장과 쫄병 3명이 후배 한 명을 둘러싸고 괴롭히고 있다. 쫄병부터 차례로 눕히고 대장을 박살 내라!", "talk": [{"say": "대장: \"선후배끼리 장난친 건데? 쟤도 웃었어. 그치? (눈 부라림)\"", "choices": [["웃은 게 아니라 버틴 거야.", 1, "…뭐라고 했냐?"], ["당하는 사람이 장난이 아니면, 그건 폭력이다.", 1, "교수 흉내 내고 있네!"], ["선후배끼리면 뭐…", 0, "거봐! 신경 끄고 가!"]]}, {"say": "대장: \"우리 아빠가 누군 줄 알아? 너 가만 안 둬!\"", "choices": [["아빠 말고, 네가 한 짓부터 책임져.", 1, "이 @#%가!!!"], ["마침 잘됐네. 징계위원회에서 아버님도 뵙자.", 1, "징, 징계위?!"], ["앗, 죄송합니다…", 0, "크크, 쫄았냐?"]]}], "crowd": ["드디어 누가 나섰어…", "교직원 불러요!"], "endText": "갑질 무리의 90도 사과. 피해 후배의 어깨를 두드려 주며 20단계 피날레!", "names": ["대장", "쫄병 1", "쫄병 2", "쫄병 3"]}};
  Object.entries(ADULT).forEach(([no, o]) => {
    const s = list[no - 1], { names, ...text } = o;
    Object.assign(s, text);
    s.villains.forEach((v, i) => { v.name = names[i]; delete v.high; if (v.s < 1) v.s = .95; v.look = { ...v.look, acc: (v.look.acc || []).filter(a => a !== 'uniform') }; });
  });
  list[19].victim = [{ look: { ...STUDENT, acc: ['glasses'] }, name: '피해 후배' }];
  // 체력 100 = 손바닥 20대 = 야구방망이 5대 = 망치 3대 (3D판과 동일)
  list.forEach((s, i) => {
    const n = s.villains.length;
    s.villains.forEach(v => { v.hp = s.wave ? 10 : n > 1 ? 80 : [11, 15, 16].includes(i) ? 140 : 100; });
    if (i === 19) s.villains.forEach((v, k) => { v.hp = k ? 60 : 220; });
  });
  list.forEach((s, i) => { s.no = i + 1; });
  return list;
})();
