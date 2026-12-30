// スーパー ポポ パズル (しさく) の 音。WebAudio で その場で つくる (すべて オリジナル)
(function () {
  "use strict";
  let ctx = null, master = null, bgmGain = null, muted = false;
  let bgmTimer = null, bgmNext = 0, bgmStep = 0;

  try { muted = localStorage.getItem("popo3-mute") === "1"; } catch (e) { /* つかえない ときは きにしない */ }

  function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ctx.destination);
      bgmGain = ctx.createGain();
      bgmGain.gain.value = 0.32;
      bgmGain.connect(master);
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
  }

  function hz(n) { return 440 * Math.pow(2, (n - 69) / 12); } // MIDI ばんごう → ヘルツ

  function tone(type, f0, f1, t0, dur, vol, dest) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t0);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(dest || master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function noise(t0, dur, vol, from, to) {
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.setValueAtTime(from, t0);
    f.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    f.Q.value = 1.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0); src.stop(t0 + dur);
  }

  const SFX = {
    step(t) { tone("square", 330, 300, t, 0.04, 0.05); },
    bump(t) { tone("square", 140, 110, t, 0.07, 0.06); },
    rotate(t, cw) {
      tone("triangle", cw ? 330 : 520, cw ? 520 : 330, t, 0.26, 0.18);
      noise(t, 0.28, 0.12, cw ? 600 : 2400, cw ? 2400 : 600);
    },
    land(t) { tone("sine", 150, 55, t, 0.12, 0.35); noise(t, 0.06, 0.08, 300, 120); },
    berry(t) { [84, 88, 93].forEach((n, i) => tone("triangle", hz(n), 0, t + i * 0.05, 0.12, 0.16)); },
    squash(t) { tone("square", 520, 90, t, 0.16, 0.12); noise(t, 0.12, 0.2, 1800, 300); },
    key(t) { [79, 83, 86, 91].forEach((n, i) => tone("square", hz(n), 0, t + i * 0.06, 0.1, 0.07)); noise(t + 0.25, 0.1, 0.12, 900, 300); },
    fuse(t) { tone("sawtooth", 110, 660, t, 0.4, 0.1); noise(t, 0.4, 0.14, 300, 3000); [64, 70, 76].forEach((n) => tone("square", hz(n), 0, t + 0.4, 0.3, 0.05)); },
    tick(t, n) { tone("square", n === 1 ? 880 : 587, 0, t, 0.06, 0.05); },
    spin(t, cw) { tone("sawtooth", cw ? 160 : 480, cw ? 480 : 160, t, 0.5, 0.09); noise(t, 0.5, 0.18, cw ? 400 : 2600, cw ? 2600 : 400); },
    boom(t) { noise(t, 0.6, 0.5, 900, 60); tone("sine", 160, 35, t, 0.5, 0.5); tone("square", 90, 40, t, 0.25, 0.12); },
    wake(t) { [76, 83].forEach((n, i) => tone("square", hz(n), 0, t + i * 0.09, 0.09, 0.09)); },
    pop(t) { tone("sine", 900, 200, t, 0.09, 0.25); noise(t, 0.08, 0.3, 3000, 900); },
    chase(t) { tone("sine", 190, 150, t, 0.05, 0.12); },
    miss(t) {
      [74, 73, 71, 67].forEach((n, i) => tone("triangle", hz(n), hz(n - 1), t + i * 0.11, 0.12, 0.18));
      tone("sine", 200, 60, t + 0.45, 0.35, 0.25);
    },
    clear(t) {
      const mel = [72, 74, 76, 79, 81, 84];
      mel.forEach((n, i) => tone("square", hz(n), 0, t + i * 0.08, 0.1, 0.08));
      [72, 76, 79, 84].forEach((n) => tone("triangle", hz(n), 0, t + 0.55, 0.7, 0.1));
    },
    start(t) { [67, 72, 79].forEach((n, i) => tone("triangle", hz(n), 0, t + i * 0.07, 0.12, 0.14)); },
  };

  function play(name, arg) {
    if (!ctx || muted) return;
    try { SFX[name](ctx.currentTime + 0.005, arg); } catch (e) { /* 音が でなくても ゲームは つづける */ }
  }

  // BGM: のんびりした オリジナルの 曲 (ヘ長調の 5音で 作曲)。8分音符 × 32
  const MEL = [65, 0, 69, 72, 74, 0, 72, 69, 67, 0, 69, 0, 65, 0, 0, 0,
               69, 0, 72, 74, 77, 0, 74, 72, 74, 0, 72, 69, 67, 0, 0, 0,
               65, 0, 69, 72, 74, 0, 77, 79, 77, 0, 74, 72, 69, 0, 72, 0,
               74, 72, 69, 67, 65, 0, 67, 69, 65, 0, 0, 0, 0, 0, 0, 0];
  const BASS = [41, 48, 46, 48, 41, 48, 43, 50];
  const STEP = 0.2;

  function bgmTick() {
    if (!ctx) return;
    while (bgmNext < ctx.currentTime + 0.3) {
      const i = bgmStep % MEL.length;
      if (MEL[i]) tone("triangle", hz(MEL[i]), 0, bgmNext, STEP * 1.6, 0.12, bgmGain);
      if (i % 8 === 0) tone("sine", hz(BASS[(i / 8) % BASS.length]), 0, bgmNext, STEP * 3.5, 0.18, bgmGain);
      if (i % 8 === 4) tone("sine", hz(BASS[(i / 8 | 0) % BASS.length] + 7), 0, bgmNext, STEP * 2, 0.1, bgmGain);
      bgmNext += STEP;
      bgmStep++;
    }
  }
  function bgmStart() {
    if (!ctx || bgmTimer) return;
    bgmNext = ctx.currentTime + 0.1;
    bgmStep = 0;
    bgmTimer = setInterval(bgmTick, 80);
  }
  function bgmStop() { clearInterval(bgmTimer); bgmTimer = null; }

  function setMuted(m) {
    muted = m;
    try { localStorage.setItem("popo3-mute", m ? "1" : "0"); } catch (e) { /* なし */ }
    if (master) master.gain.value = m ? 0 : 0.5;
  }

  window.POPO3_AUDIO = { unlock, play, bgmStart, bgmStop, setMuted, isMuted: () => muted };
})();
