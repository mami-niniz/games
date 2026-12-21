// 모든 효과음·BGM은 WebAudio로 직접 합성 (외부 음원 파일 없음 → 저작권·용량 걱정 0)
const SFX = (() => {
  let ac = null, master, noiseBuf, muted = false, bgmTimer = null, step = 0, nextT = 0;

  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = muted ? 0 : 0.8;
    const comp = ac.createDynamicsCompressor();
    master.connect(comp); comp.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  function tone(f0, f1, dur, vol, type = 'sine', at = 0) {
    if (!ac) return;
    const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function noise(dur, vol, freq, type = 'lowpass', at = 0, f1 = null) {
    if (!ac) return;
    const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t, Math.random() * 0.4); s.stop(t + dur + 0.02);
  }

  const hits = {
    hand()  { noise(.07, .9, 2600, 'bandpass'); tone(220, 70, .09, .6); },               // 짝!
    foot()  { tone(160, 38, .2, 1); noise(.1, .6, 700); },                                // 퍽!
    broom() { noise(.14, .7, 900, 'bandpass', 0, 4200); tone(150, 70, .08, .4); },        // 쓱싹
    rod()   { noise(.05, 1, 3800, 'highpass'); tone(520, 120, .07, .45, 'triangle'); },   // 찰싹
    bat()   { tone(1400, 600, .07, .45, 'square'); noise(.05, 1, 3500, 'highpass'); tone(130, 24, .45, 1); noise(.18, .9, 900); }, // 깡-퍼억
    whip()  { noise(.09, 1, 1200, 'highpass', 0, 8000); tone(1800, 200, .05, .25, 'sawtooth'); },
    hammer(){ tone(95, 18, .8, 1); tone(55, 20, .75, 1, 'triangle'); noise(.45, 1, 380); tone(180, 40, .2, .8, 'square'); noise(.12, .7, 3000, 'bandpass'); }, // 쿠웅!!
    leek()  { noise(.09, .9, 2200, 'bandpass'); tone(220, 70, .12, .6, 'triangle'); },          // 파악
    yeontan(){ tone(110, 30, .3, 1); noise(.3, 1, 700); noise(.22, .6, 2600, 'bandpass', .05); }, // 퍼석
    saeujeot(){ noise(.3, 1, 1600, 'lowpass', 0, 250); tone(160, 50, .15, .7); noise(.16, .6, 3200, 'bandpass', .05, 900); }, // 철푸덕
    swatter(){ noise(.035, .7, 5200, 'highpass'); tone(700, 350, .03, .2, 'triangle'); tone(215, 190, .5, .07, 'sawtooth', .05); tone(235, 260, .45, .05, 'sawtooth', .12); }, // 착 + 윙윙
    ladle() { tone(1250, 1180, .45, .35, 'sine'); tone(1870, 1800, .3, .2, 'sine'); tone(200, 90, .08, .6); }, // 땡!
    hanger(){ noise(.05, .6, 3000, 'highpass'); tone(2100, 900, .09, .2, 'square'); tone(1500, 700, .12, .15, 'square', .04); }, // 챙그랑
    belt()  { noise(.11, 1, 1800, 'bandpass'); tone(240, 60, .12, .8, 'triangle'); noise(.05, .9, 6000, 'highpass', .02); }, // 철썩
    kimchi(){ noise(.24, 1, 1100, 'lowpass', 0, 180); tone(140, 45, .18, .8); noise(.1, .5, 2400, 'bandpass', .07, 600); }  // 철퍽
  };

  function bgmTick() {
    if (!ac) return;
    const beat = 60 / 128 / 2;
    if (nextT < ac.currentTime) nextT = ac.currentTime + 0.05;
    while (nextT < ac.currentTime + 0.3) {
      const at = nextT - ac.currentTime, s = step % 32;
      const bass = [55, 55, 65.4, 55, 73.4, 73.4, 65.4, 49][Math.floor(s / 4)];
      if (s % 2 === 0) tone(bass * 2, bass * 2, beat * 1.5, .12, 'triangle', at);
      if (s % 4 === 0) tone(120, 40, .12, .22, 'sine', at);
      if (s % 8 === 4) noise(.1, .12, 1800, 'bandpass', at);
      noise(.03, .04, 8000, 'highpass', at);
      const mel = [440,0,523,0,587,523,440,0, 392,0,440,0,523,0,0,0, 440,0,523,0,659,587,523,0, 587,523,440,392,440,0,0,0][s];
      if (mel) tone(mel, mel, beat * .9, .045, 'square', at);
      nextT += beat; step++;
    }
  }

  return {
    init,
    hit(w) { (hits[w] || hits.hand)(); },
    whoosh() { noise(.12, .25, 500, 'bandpass', 0, 2500); },
    beep() { tone(1000, 1000, .45, .25, 'square'); },
    ouch(high) { const f = (high ? 420 : 210) + Math.random() * 90; tone(f, f * .6, .14, .18, 'sawtooth'); },
    pick() { tone(660, 660, .07, .25, 'square'); tone(990, 990, .1, .2, 'square', .07); },
    good() { [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .16, .25, 'triangle', i * .08)); },
    bad() { tone(220, 110, .4, .3, 'sawtooth'); },
    cheer() { for (let i = 0; i < 5; i++) noise(.5, .16, 900 + Math.random() * 900, 'bandpass', i * .07, 2200); },
    clap() { for (let i = 0; i < 40; i++) noise(.03, .35 * Math.random() + .1, 1500 + Math.random() * 2000, 'bandpass', Math.random() * 1.8); },
    // 군중 함성: 여러 목소리가 "우와~" 하고 올라가는 소리
    roar(level = 1) {
      if (!ac) return;
      for (let i = 0; i < 9; i++) {
        const t = ac.currentTime + Math.random() * .12, o = ac.createOscillator(), f = ac.createBiquadFilter(), gn = ac.createGain();
        const f0 = (i % 2 ? 230 : 140) * (.85 + Math.random() * .4), dur = .5 + Math.random() * .35;
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * 1.3, t + dur * .4); o.frequency.linearRampToValueAtTime(f0 * 1.05, t + dur);
        f.type = 'bandpass'; f.Q.value = 4; f.frequency.setValueAtTime(450, t); f.frequency.linearRampToValueAtTime(1100, t + dur * .5);
        gn.gain.setValueAtTime(.001, t); gn.gain.linearRampToValueAtTime(.09 * level, t + dur * .3); gn.gain.exponentialRampToValueAtTime(.001, t + dur);
        o.connect(f); f.connect(gn); gn.connect(master); o.start(t); o.stop(t + dur + .02);
      }
      noise(.6, .1 * level, 1400, 'bandpass', 0, 2400);
    },
    bark() { tone(600, 300, .09, .35, 'square'); tone(650, 320, .09, .35, 'square', .16); },
    honk() { tone(330, 330, .35, .2, 'square'); tone(415, 415, .35, .2, 'square'); },
    siren() { for (let i = 0; i < 4; i++) tone(i % 2 ? 650 : 880, i % 2 ? 650 : 880, .25, .15, 'triangle', i * .25); },
    bgm(on) {
      if (on && !bgmTimer) { step = 0; bgmTimer = setInterval(bgmTick, 100); }
      if (!on && bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
    },
    toggle() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.8; return muted; }
  };
})();
