// ポポランド3 フュージョン (しさく) ほんたい: 入力・アニメ・描画・画面の きりかえ
(function () {
  "use strict";
  const L = window.PopoLogic;
  const ART = window.POPO3_ART;
  const AU = window.POPO3_AUDIO;
  const STAGES = window.POPO3_STAGES;
  const T = 32; // 1 マスの 大きさ (ドット)

  const $ = (id) => document.getElementById(id);
  const cv = $("cv");
  const ctx = cv.getContext("2d");

  // ---------------- 入力 (キーボード / タッチ / マウス)
  const held = { L: false, R: false };
  const touchHeld = { L: false, R: false };
  let buffered = null; // 押した しゅんかんの 入力を 1 つ だけ おぼえる

  const KEYS = {
    ArrowLeft: "L", KeyA: "L", ArrowRight: "R", KeyD: "R",
    KeyZ: "<", KeyQ: "<", KeyX: ">", KeyE: ">",
    ArrowDown: "W", KeyS: "W", KeyC: "W", KeyH: "hint",
    Backspace: "undo", KeyU: "undo", KeyR: "retry",
    Enter: "ok", Space: "ok", KeyM: "mute",
  };
  window.addEventListener("keydown", (e) => {
    const k = KEYS[e.code];
    if (!k) return;
    e.preventDefault();
    AU.unlock();
    if (k === "L" || k === "R") { held[k] = true; if (!e.repeat) press(k); return; }
    if (e.repeat) return;
    press(k);
  });
  window.addEventListener("keyup", (e) => {
    const k = KEYS[e.code];
    if (k === "L" || k === "R") held[k] = false;
  });
  window.addEventListener("blur", () => { held.L = held.R = false; touchHeld.L = touchHeld.R = false; });

  // タッチ: iPhone では 指を はなした しらせが こないことが あるので、
  // いま さわっている 指の 一覧 (e.touches) から 毎回 つくりなおす
  const pad = $("pad");
  function btnAt(x, y) {
    const el = document.elementFromPoint(x, y);
    const b = el && el.closest ? el.closest("[data-btn]") : null;
    return b && pad.contains(b) ? b.dataset.btn : null;
  }
  let lastTouchSet = new Set();
  function onTouches(e) {
    e.preventDefault();
    AU.unlock();
    const now = new Set();
    for (const t of e.touches) { const b = btnAt(t.clientX, t.clientY); if (b) now.add(b); }
    for (const b of now) if (!lastTouchSet.has(b)) press(b);
    touchHeld.L = now.has("L");
    touchHeld.R = now.has("R");
    pad.querySelectorAll("[data-btn]").forEach((el) => el.classList.toggle("on", now.has(el.dataset.btn)));
    lastTouchSet = now;
  }
  ["touchstart", "touchmove", "touchend", "touchcancel"].forEach((n) => pad.addEventListener(n, onTouches, { passive: false }));
  // マウス (パソコン)
  pad.addEventListener("mousedown", (e) => {
    const b = e.target.closest("[data-btn]");
    if (!b) return;
    AU.unlock();
    press(b.dataset.btn);
    if (b.dataset.btn === "L" || b.dataset.btn === "R") touchHeld[b.dataset.btn] = true;
  });
  window.addEventListener("mouseup", () => { if (!lastTouchSet.size) touchHeld.L = touchHeld.R = false; });

  function press(k) {
    if (k === "mute") { toggleMute(); return; }
    if (mode === "title") { if (k === "ok") startStage(firstOpen()); return; }
    if (mode === "clear") { if (k === "ok") nextStage(); else if (k === "retry") startStage(stageIdx); return; }
    if (mode === "ending") { if (k === "ok") showTitle(); return; }
    if (mode !== "play") return;
    if (k === "undo") { undo(); return; }
    if (k === "retry") { startStage(stageIdx); return; }
    if (k === "hint") { showHint(); return; }
    if (k === "L" || k === "R" || k === "<" || k === ">" || k === "W" || k === "ok") buffered = k === "ok" ? "W" : k;
  }

  // ---------------- しんこう状況 (この ブラウザだけに のこる)
  let progress = { stars: [] }; // ビット: 1 クリア / 2 ベリー ぜんぶ / 4 てかず
  try { const p = JSON.parse(localStorage.getItem("popo3-fusion-progress") || "null"); if (p && Array.isArray(p.stars)) progress = p; } catch (e) { /* なし */ }
  function saveProgress() { try { localStorage.setItem("popo3-fusion-progress", JSON.stringify(progress)); } catch (e) { /* なし */ } }
  function firstOpen() { for (let i = 0; i < STAGES.length; i++) if (!progress.stars[i]) return i; return 0; }

  const bits = (n) => [1, 2, 4].filter((b) => (n || 0) & b).length;
  const starText = (n) => "★".repeat(bits(n)) + "☆".repeat(3 - bits(n));

  // ヒント: いまの ばめんから ソルバーで つぎの 1 手を さがす
  const ACT_NAMES = { L: "◀ ひだりへ あるく", R: "▶ みぎへ あるく", W: "まつ", "<": "↺ ひだりに まわす", ">": "↻ みぎに まわす" };
  function showHint() {
    if (phase || st.status !== "play" || !L.isSettled(st) || chasePass < 3) return;
    const a = L.solve(st, { all: true, limit: 8000 }) || L.solve(st, { limit: 20000 });
    if (a) toast("つぎは… " + ACT_NAMES[a.path[0]], 2200);
    else toast("ここからは にげられないかも。「もどす」を つかってみよう", 2600);
  }

  // ---------------- ゲームの 状態
  let chasePass = 3; // 0: みんなの 1 ぽめ / 1: ゴロピョンの 2 ほめ / 2: グルリンの ばん / 3: おわり
  let par = 0;
  let mode = "title";
  let stageIdx = 0;
  let st = null;
  let hist = [];
  let angle = 0, angleFrom = 0, angleTo = 0;
  let phase = null; // { k, t, dur, ... }
  const disp = new Map(); // id → { fx, fy, tx, ty }
  let facing = 1, walkFrame = 0, fallChain = 0, moves = 0, idleTime = 0;
  let time = 0;
  let fusedAt = -9;
  const particles = [];
  const ghosts = [];
  let shake = 0;
  let toastTimer = null;

  function syncDisp(all) {
    for (const o of st.objs) {
      const d = disp.get(o.id);
      if (!d || all) disp.set(o.id, { fx: o.x, fy: o.y, tx: o.x, ty: o.y });
      else { d.fx = d.tx; d.fy = d.ty; d.tx = o.x; d.ty = o.y; }
    }
  }
  function snapshotFrom() {
    for (const o of st.objs) { const d = disp.get(o.id); if (d) { d.fx = d.tx; d.fy = d.ty; } }
  }
  function setTargets() {
    for (const o of st.objs) { const d = disp.get(o.id); if (d) { d.tx = o.x; d.ty = o.y; } }
  }

  // グルリンの ステージは、向きを くじびきして、かならず とけるか たしかめてから はじめる
  function newState(i) {
    st = L.parse(STAGES[i]);
    par = STAGES[i].par;
    for (let n = 0; !par && n < 30; n++) {
      const a = L.solve(st, { all: true });
      if (a) par = a.path.length;
      else st = L.parse(STAGES[i]);
    }
  }

  function startStage(i) {
    stageIdx = i;
    newState(i);
    hist = [];
    angle = angleFrom = angleTo = 0;
    phase = null; chasePass = 3;
    moves = 0; fallChain = 0; facing = 1; idleTime = 0;
    disp.clear(); syncDisp(true);
    particles.length = 0; ghosts.length = 0;
    buffered = null;
    mode = "play";
    hideOverlay();
    toast(STAGES[i].hint, 4200);
    AU.play("start");
    AU.bgmStart();
    updateHud();
    snapshotHot();
  }
  function nextStage() {
    if (stageIdx + 1 < STAGES.length) startStage(stageIdx + 1);
    else showEnding();
  }

  function pushHist() { hist.push({ s: L.clone(st), angle: angleTo, moves }); if (hist.length > 300) hist.shift(); }
  function undo() {
    if (!hist.length || st.status !== "play" || (phase && phase.k !== "walk")) return;
    const h = hist.pop();
    st = h.s; angle = angleFrom = angleTo = h.angle; moves = h.moves;
    phase = null; chasePass = 3; buffered = null; fallChain = 0;
    disp.clear(); syncDisp(true);
    ghosts.length = 0;
    AU.play("bump");
    updateHud();
  }

  function doAction(a) {
    idleTime = 0;
    if (a === "W") {
      pushHist();
      L.wait(st);
      moves++;
      chasePass = 0;
      phase = { k: "wait", t: 0, dur: 0.16 };
      AU.play("step");
    } else if (a === "L" || a === "R") {
      const dir = a === "L" ? -1 : 1;
      facing = dir;
      pushHist();
      snapshotFrom();
      const r = L.walk(st, dir);
      if (!r.ok) {
        hist.pop();
        phase = { k: "bump", t: 0, dur: 0.12, dir };
        if (!heldDir()) AU.play("bump");
        return;
      }
      setTargets();
      moves++;
      chasePass = 0;
      walkFrame ^= 1;
      phase = { k: "walk", t: 0, dur: 0.13 };
      handleEvents(r.ev);
      if (st.status === "play") AU.play("step");
    } else {
      pushHist();
      const cw = a === ">";
      L.rotate(st, cw);
      angleFrom = angleTo;
      angleTo = angleFrom + (cw ? 1 : -1) * Math.PI / 2;
      moves++;
      chasePass = 0;
      phase = { k: "rotate", t: 0, dur: 0.34 };
      AU.play("rotate", cw);
    }
    updateHud();
  }
  function heldDir() { return held.L || held.R || touchHeld.L || touchHeld.R; }

  function handleEvents(ev) {
    for (const e of ev) {
      if (e.k === "berry") {
        AU.play("berry");
        burst(e.x, e.y, ["#ff4f9a", "#ffc2df", "#ffffff"], 12, 90);
        updateHud();
      } else if (e.k === "squash") {
        AU.play(e.who === "F" ? "pop" : "squash");
        if (e.who === "R") {
          burst(e.x, e.y, ["#19b8b0", "#8ff2e4", "#ffd23f", "#ffffff"], 36, 190);
          toast("グルリンを やっつけた！ もう まわらないよ", 2200);
        } else ghosts.push({ x: e.x, y: e.y, t: 0, img: spriteOf({ t: e.who, awake: 2 }) });
        burst(e.x, e.y, ["#ffffff", "#ffe94d", "#a9bce6"], 14, 120);
        shake = Math.max(shake, 0.15);
      } else if (e.k === "boom") {
        AU.play("boom");
        burst(e.x, e.y, ["#ff5a3c", "#ffb23e", "#fff3a0", "#ffffff"], 40, 230);
        for (const c of e.gone) burst(c.x, c.y, [ART.THEMES[stageIdx % ART.THEMES.length].wall[0], ART.THEMES[stageIdx % ART.THEMES.length].wall[2]], 14, 130);
        shake = Math.max(shake, 0.5);
        toast("ドカーン！", 900);
      } else if (e.k === "wake") {
        AU.play("wake");
        burst(e.x, e.y, ["#ffe94d", "#ffffff"], 10, 100);
        toast("ネムリンが おきた！", 1300);
      } else if (e.k === "key") {
        AU.play("key");
        burst(e.x, e.y, ["#ffd23f", "#fff4b3", "#ff69b4"], 16, 110);
      } else if (e.k === "open") {
        toast("とびらが ひらいた！", 1500);
        for (let y = 0; y < st.h; y++) for (let x = 0; x < st.w; x++) if (st.cells[y * st.w + x] === "D") burst(x, y, ["#c98a4b", "#ecbd83", "#ffd23f"], 14, 90);
      } else if (e.k === "fuse") {
        AU.play("fuse");
        burst(e.x, e.y, ["#8a5bd6", "#c9a6ff", "#ffb23e", "#ffffff"], 30, 170);
        shake = Math.max(shake, 0.3);
        fusedAt = time;
        toast("がったい！ ゴロピョンに なった！", 1900);
      }
    }
  }

  function startChase() {
    snapshotFrom();
    const r = L.chase(st, chasePass++);
    setTargets();
    if (!r.ids.length && !r.ev.length) return;
    phase = { k: "chase", t: 0, dur: 0.16 };
    AU.play("chase");
    handleEvents(r.ev);
  }

  function startSpin() {
    const had = L.spinner(st);
    const r = L.spinTick(st);
    if (r.spun) {
      const cw = r.spun === ">";
      angleFrom = angleTo;
      angleTo = angleFrom + (cw ? 1 : -1) * Math.PI / 2;
      phase = { k: "rotate", t: 0, dur: 0.55 };
      shake = Math.max(shake, 0.25);
      AU.play("spin", cw);
      toast(cw ? "グルリンが ↻ まわした！" : "グルリンが ↺ まわした！", 1100);
    } else if (had) AU.play("tick", st.spinN);
  }

  function startFall() {
    snapshotFrom();
    const r = L.settleStep(st);
    setTargets();
    const landed = [];
    if (st.status === "play") {
      for (const id of r.ids) {
        const o = st.objs.find((q) => q.id === id);
        if (o && o.alive && !L.canFall(st, o)) landed.push(o);
      }
    }
    phase = { k: "fall", t: 0, dur: Math.max(0.04, 0.095 - fallChain * 0.011), landed };
    fallChain++;
    handleEvents(r.ev);
  }

  function endPhase() {
    const p = phase;
    phase = null;
    if (p.k === "rotate") { angle = angleTo; }
    if (p.k === "fall" && p.landed.length) {
      AU.play("land");
      for (const o of p.landed) dust(o.x, o.y);
      if (fallChain > 3) shake = Math.max(shake, 0.12);
    }
    if (p.k === "walk" || p.k === "fall" || p.k === "chase") syncDisp(true);
    if (p.k === "miss") {
      if (hist.length) {
        const h = hist.pop();
        st = h.s; angle = angleFrom = angleTo = h.angle; moves = h.moves;
      } else newState(stageIdx);
      disp.clear(); syncDisp(true);
      fallChain = 0; chasePass = 3; buffered = null;
      toast("もういっかい！ (1 手 もどったよ)", 1600);
      updateHud();
    }
    if (p.k === "clear") showClear();
  }

  function update(dt) {
    time += dt;
    idleTime += dt;
    if (shake > 0) shake = Math.max(0, shake - dt);
    for (let i = particles.length - 1; i >= 0; i--) {
      const q = particles[i];
      q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += q.g * dt;
      if (q.t > q.life) particles.splice(i, 1);
    }
    for (let i = ghosts.length - 1; i >= 0; i--) { ghosts[i].t += dt; if (ghosts[i].t > 0.5) ghosts.splice(i, 1); }
    if (mode !== "play") return;
    if (phase) {
      phase.t += dt;
      if (phase.k === "rotate") {
        const k = ease(Math.min(1, phase.t / phase.dur));
        angle = angleFrom + (angleTo - angleFrom) * k;
      }
      if (phase.t < phase.dur) return;
      endPhase();
      if (mode !== "play" || phase) return;
    }
    if (st.status === "miss") {
      AU.play("miss");
      shake = 0.3;
      phase = { k: "miss", t: 0, dur: 1.1 };
      return;
    }
    if (st.status === "clear") {
      AU.play("clear");
      const p = L.player(st);
      burst(p.x, p.y, ["#ff5c8a", "#ffb84d", "#ffe94d", "#6ee07a", "#55c7ff", "#a97bff"], 30, 160);
      phase = { k: "clear", t: 0, dur: 1.2 };
      return;
    }
    if (!L.isSettled(st)) { startFall(); return; }
    fallChain = 0;
    if (chasePass === 2) { chasePass = 3; startSpin(); return; }
    if (chasePass < 2) { startChase(); return; }
    let a = buffered;
    buffered = null;
    if (!a) {
      if (held.L || touchHeld.L) a = "L";
      else if (held.R || touchHeld.R) a = "R";
    }
    if (a) doAction(a);
  }

  function ease(k) { return k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; }

  // ---------------- つぶつぶ (画面の 座標で うごく)
  let view = { cx: 0, cy: 0, sc: 1, bw: 0, bh: 0 };
  function toScreen(x, y) {
    const lx = (x + 0.5) * T - view.bw / 2, ly = (y + 0.5) * T - view.bh / 2;
    const c = Math.cos(angle), s = Math.sin(angle);
    return { x: view.cx + (lx * c - ly * s) * view.sc, y: view.cy + (lx * s + ly * c) * view.sc };
  }
  function burst(x, y, cols, n, speed) {
    const p = toScreen(x, y);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = speed * (0.4 + Math.random() * 0.8) * view.sc;
      particles.push({ x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40 * view.sc, g: 260 * view.sc, t: 0, life: 0.6 + Math.random() * 0.3, c: cols[i % cols.length], s: 3 * view.sc });
    }
  }
  function dust(x, y) {
    const p = toScreen(x, y);
    for (let i = 0; i < 6; i++) {
      const side = i % 2 ? 1 : -1;
      particles.push({ x: p.x + side * 10 * view.sc, y: p.y + 13 * view.sc, vx: side * (30 + Math.random() * 40) * view.sc, vy: -(10 + Math.random() * 25) * view.sc, g: 60 * view.sc, t: 0, life: 0.35, c: "rgba(255,255,255,0.85)", s: 3 * view.sc });
    }
  }

  // ---------------- 描画
  let W = 0, H = 0, dpr = 1;
  function resize() {
    const r = cv.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  }
  window.addEventListener("resize", resize);

  const clouds = Array.from({ length: 7 }, (_, i) => ({ x: Math.random(), y: 0.08 + Math.random() * 0.8, s: 0.6 + Math.random() * 0.9, v: 0.006 + Math.random() * 0.01, i }));

  function drawBackground(theme) {
    const th = ART.THEMES[theme];
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const night = theme === 4;
    if (night) {
      for (let i = 0; i < 40; i++) {
        const x = (i * 97.3) % W, y = (i * 53.7) % H;
        const tw = 0.5 + 0.5 * Math.sin(time * 2 + i);
        ctx.fillStyle = `rgba(255,255,255,${0.3 + tw * 0.6})`;
        ctx.fillRect(Math.round(x), Math.round(y), 2, 2);
      }
    }
    ctx.fillStyle = night ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.75)";
    for (const c of clouds) {
      const x = ((c.x + time * c.v) % 1.2 - 0.1) * W, y = c.y * H, u = Math.round(8 * c.s);
      ctx.fillRect(Math.round(x), Math.round(y), u * 6, u * 2);
      ctx.fillRect(Math.round(x + u), Math.round(y - u), u * 3, u);
      ctx.fillRect(Math.round(x + u * 2), Math.round(y - u * 2), u * 2, u);
    }
  }

  function lerpPos(id) {
    const d = disp.get(id);
    if (!d) return null;
    let k = 1;
    if (phase && (phase.k === "walk" || phase.k === "fall" || phase.k === "chase")) k = Math.min(1, phase.t / phase.dur);
    if (phase && phase.k === "walk") k = ease(k);
    return { x: d.fx + (d.tx - d.fx) * k, y: d.fy + (d.ty - d.fy) * k };
  }

  function drawUpright(img, x, y, size, opts) {
    ctx.save();
    ctx.translate((x + 0.5) * T, (y + 0.5) * T);
    ctx.rotate(-angle);
    if (opts && opts.rot) ctx.rotate(opts.rot);
    const s = size * ((opts && opts.scale) || 1);
    if (opts && opts.alpha != null) ctx.globalAlpha = opts.alpha;
    ctx.drawImage(img, -s / 2, -s / 2 + ((opts && opts.dy) || 0), s, s);
    ctx.restore();
  }

  function popoFrame() {
    if (phase && phase.k === "fall" && disp.get(L.player(st).id) && fallChain > 0) {
      const d = disp.get(L.player(st).id);
      if (d.fx !== d.tx || d.fy !== d.ty) return "jump";
    }
    if (phase && phase.k === "walk") return (facing > 0 ? "walk_right" : "walk_left") + (walkFrame ? "1" : "2");
    if (phase && phase.k === "wait") return "crouch";
    if (idleTime > 2.5) return "idle";
    return facing > 0 ? "right1" : "left1";
  }

  function drawBoard() {
    const theme = stageIdx % ART.THEMES.length;
    const bw = st.w * T, bh = st.h * T;
    const c = Math.abs(Math.cos(angle)), s = Math.abs(Math.sin(angle));
    const rw = c * bw + s * bh, rh = s * bw + c * bh;
    const sc = Math.min(W / rw, H / rh) * 0.96;
    view = { cx: W / 2, cy: H / 2, sc, bw, bh };
    ctx.save();
    let sx = 0, sy = 0;
    if (shake > 0) { sx = (Math.random() - 0.5) * 10 * shake * sc; sy = (Math.random() - 0.5) * 10 * shake * sc; }
    ctx.translate(W / 2 + sx, H / 2 + sy);
    ctx.rotate(angle);
    ctx.scale(sc, sc);
    ctx.translate(-bw / 2, -bh / 2);

    // ゆか
    ctx.fillStyle = ART.THEMES[theme].floor;
    ctx.fillRect(T * 0.5, T * 0.5, bw - T, bh - T);
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    for (let y = 1; y < st.h - 1; y++) for (let x = 1; x < st.w - 1; x++) ctx.fillRect(x * T + 15, y * T + 15, 2, 2);

    // かべ と トゲトゲ
    const wimg = ART.wall(theme);
    for (let y = 0; y < st.h; y++) for (let x = 0; x < st.w; x++) {
      const k = L.cell(st, x, y);
      if (k === "#" && st.cells[y * st.w + x] === "#") ctx.drawImage(wimg, x * T, y * T, T, T);
      else if (k === "x") drawUpright(ART.sprite("spike"), x, y, T, { rot: Math.sin(time * 3 + x + y) * 0.08 });
    }
    // とびら と カギ
    for (let y = 0; y < st.h; y++) for (let x = 0; x < st.w; x++) if (st.cells[y * st.w + x] === "D") drawUpright(ART.door(st.open), x, y, T);
    for (const k of st.keys) if (!k.got) drawUpright(ART.sprite("key"), k.x, k.y, T * 0.85, { dy: Math.sin(time * 3 + k.x) * 2 });
    // ゴール
    drawUpright(ART.ring(time), st.goal.x, st.goal.y, T * 1.1);
    // ベリー
    for (const b of st.berries) if (!b.got) drawUpright(ART.sprite("berry"), b.x, b.y, T * 0.8, { dy: Math.sin(time * 3 + b.x) * 2 });
    // ふまれた ゴロン
    for (const gh of ghosts) {
      ctx.save();
      ctx.translate((gh.x + 0.5) * T, (gh.y + 0.5) * T);
      ctx.rotate(-angle);
      ctx.globalAlpha = 1 - gh.t / 0.5;
      ctx.drawImage(gh.img, -T * 0.6, T * 0.16, T * 1.2, T * 0.34); // ぺちゃんこ
      ctx.restore();
    }
    // はこ と ゴロン
    for (const o of st.objs) {
      if (!o.alive || o.t === "P") continue;
      const p = lerpPos(o.id);
      if (o.t === "R") drawSpinner(p);
      else if (o.t === "B") drawUpright(ART.sprite("box"), p.x, p.y, T);
      else {
        const asleep = o.t === "N" && !o.awake;
        const hop = asleep ? 0 : o.t === "Y" || o.t === "Z" || o.t === "F" ? 3 : 1.5;
        const pop = o.t === "Z" ? 1.12 + Math.max(0, 0.6 - (time - fusedAt)) : 1;
        drawUpright(spriteOf(o), p.x, p.y, T, { dy: Math.abs(Math.sin(time * 5 + o.id)) * -hop - (pop - 1) * T / 2, scale: pop });
        if (asleep) drawZzz(p, o.id);
      }
    }
    // ポポ
    const P = L.player(st);
    const pp = lerpPos(P.id);
    if (phase && phase.k === "miss") {
      const k = phase.t / phase.dur;
      drawUpright(ART.popo("jump"), pp.x, pp.y, T, { rot: k * Math.PI * 4, scale: Math.max(0.05, 1 - k), alpha: 1 - k * 0.5 });
    } else if (phase && phase.k === "clear") {
      drawUpright(ART.popo("jump"), pp.x, pp.y, T, { dy: -Math.abs(Math.sin(phase.t * 10)) * 10 });
    } else {
      const bumpX = phase && phase.k === "bump" ? Math.sin((phase.t / phase.dur) * Math.PI) * 3 * phase.dir : 0;
      ctx.save();
      ctx.translate((pp.x + 0.5) * T, (pp.y + 0.5) * T);
      ctx.rotate(-angle);
      ctx.drawImage(ART.popo(popoFrame()), -T / 2 + bumpX, -T / 2 + 1, T, T);
      ctx.restore();
    }
    ctx.restore();
  }

  const SPRITES = { E: "goron", Y: "pyon", Z: "goropyon", F: "fuwarin", M: "manerin", O: "bomurin", K: "kaburin", R: "gururin" };
  function spriteOf(o) { return ART.sprite(o.t === "N" ? (o.awake ? "nemurinUp" : "nemurin") : SPRITES[o.t]); }

  // ねている ネムリンの「Z」
  function drawZzz(p, id) {
    ctx.save();
    ctx.translate((p.x + 0.5) * T, (p.y + 0.5) * T);
    ctx.rotate(-angle);
    for (let i = 0; i < 2; i++) {
      const k = (time * 0.5 + i * 0.5 + id * 0.3) % 1, u = 1 + k, x = 7 + k * 7, y = -6 - k * 13;
      ctx.globalAlpha = 1 - k;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(x, y, 5 * u, u); ctx.fillRect(x + 3 * u, y + u, u, u); ctx.fillRect(x + 2 * u, y + 2 * u, u, u);
      ctx.fillRect(x + u, y + 3 * u, u, u); ctx.fillRect(x, y + 4 * u, 5 * u, u);
    }
    ctx.restore();
  }

  // グルリンと よこく: まわりの ブロックの 上の やじるしが つぎの 向き、すぐ下の ブロックの 玉が のこりの 回数
  function drawSpinner(p) {
    const cw = st.spins[st.spinI] === ">", dir = cw ? 1 : -1, n = st.spinN;
    drawUpright(ART.sprite("gururin"), p.x, p.y, T, { rot: n === 1 ? Math.sin(time * 22) * 0.12 : 0, dy: Math.abs(Math.sin(time * 5)) * -1.5 });
    ctx.save();
    ctx.translate((p.x + 0.5) * T, (p.y + 0.5) * T);
    ctx.rotate(-angle);
    const R = T * 0.76, col = n === 1 ? "#ff3b5c" : "#ffe94d";
    const base = dir * time * (4 - n) * 1.3;
    for (let k = 0; k < 2; k++) {
      const a0 = base + k * Math.PI, a1 = a0 + dir * 1.9;
      for (const [c, w] of [["#2a1650", 7], [col, 3.5]]) {
        ctx.strokeStyle = ctx.fillStyle = c;
        ctx.lineWidth = w;
        ctx.beginPath(); ctx.arc(0, 0, R, a0, a1, dir < 0); ctx.stroke();
        ctx.save();
        ctx.rotate(a1); ctx.translate(R, 0); ctx.scale(1, dir);
        const h = w > 5 ? 9 : 6;
        ctx.beginPath(); ctx.moveTo(-h, -1); ctx.lineTo(h, -1); ctx.lineTo(0, h + 1); ctx.fill();
        ctx.restore();
      }
    }
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = "#2a1650"; ctx.fillRect(-17 + i * 12, T - 1, 10, 10);
      ctx.fillStyle = i < n ? col : "#6b5a94"; ctx.fillRect(-15 + i * 12, T + 1, 6, 6);
    }
    ctx.restore();
  }

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    const theme = (mode === "title" ? 0 : stageIdx) % ART.THEMES.length;
    drawBackground(theme);
    if (st && mode !== "title") drawBoard();
    for (const q of particles) {
      ctx.globalAlpha = Math.max(0, 1 - q.t / q.life);
      ctx.fillStyle = q.c;
      ctx.fillRect(Math.round(q.x), Math.round(q.y), Math.ceil(q.s), Math.ceil(q.s));
    }
    ctx.globalAlpha = 1;
    if (mode === "title") drawTitleArt();
  }

  // タイトルの うしろで ぐるぐる まわる ポポ
  function drawTitleArt() {
    // パネルの あいだ (.spacer) の まん中に かく
    const box = document.querySelector("#panel .spacer");
    if (!box) return;
    const br = box.getBoundingClientRect(), cr = cv.getBoundingClientRect();
    const cy = br.top + br.height / 2 - cr.top;
    const s = br.height * 0.42;
    ctx.save();
    ctx.translate(W / 2, cy);
    const a = Math.floor(time / 1.6) * (Math.PI / 2) + ease(Math.min(1, (time % 1.6) / 0.4)) * (Math.PI / 2);
    ctx.rotate(a);
    const wimg = ART.wall(0);
    const u = s / 3;
    for (let i = -2; i <= 2; i++) {
      ctx.drawImage(wimg, i * u - u / 2, s * 0.9 - u / 2, u, u);
      ctx.drawImage(wimg, i * u - u / 2, -s * 0.9 - u / 2, u, u);
      ctx.drawImage(wimg, s * 0.9 - u / 2, i * u - u / 2, u, u);
      ctx.drawImage(wimg, -s * 0.9 - u / 2, i * u - u / 2, u, u);
    }
    ctx.restore();
    ctx.drawImage(ART.popo("idle"), W / 2 - s / 2, cy - s / 2 + Math.sin(time * 3) * 4, s, s);
  }

  // ---------------- 画面の かざり (HTML)
  function updateHud() {
    if (!st) return;
    $("stageName").textContent = `${stageIdx + 1}. ${STAGES[stageIdx].name}`;
    $("berryCount").textContent = `${st.got}/${st.berries.length}`;
    $("moveCount").textContent = `${moves}/${par}`;
  }
  function toast(text, ms) {
    const el = $("toast");
    el.textContent = text;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), ms);
  }
  function hideOverlay() { $("overlay").hidden = true; document.body.dataset.mode = mode; }
  function showPanel(html) {
    $("toast").classList.remove("show");
    $("panel").innerHTML = html;
    $("overlay").hidden = false;
    document.body.dataset.mode = mode;
  }

  function showTitle() {
    mode = "title";
    AU.bgmStop();
    const items = STAGES.map((s, i) => `<button class="stage" data-stage="${i}" aria-label="ステージ ${i + 1} ${s.name}"><b>${i + 1}</b><i>${progress.stars[i] ? starText(progress.stars[i]) : ""}</i></button>`).join("");
    showPanel(`
      <h1>スーパー ポポランド 3<small>フュージョン (しさくばん)</small></h1>
      <div class="spacer"></div>
      <button class="big" data-act="start">はじめる</button>
      <div class="stages">${items}</div>
      <p class="help">まわる めいろ ＋ だっしゅつ めいろ！<br>1かい うごくたび、てきも おいかけてくるよ</p>`);
  }
  function showClear() {
    mode = "clear";
    const total = st.berries.length;
    const now = 1 | (st.got === total ? 2 : 0) | (moves <= par ? 4 : 0);
    progress.stars[stageIdx] = (progress.stars[stageIdx] || 0) | now;
    saveProgress();
    const last = stageIdx + 1 >= STAGES.length;
    showPanel(`
      <h2>クリア！</h2>
      <p class="stars">${starText(now)}</p>
      <p class="score">${now & 2 ? "★" : "☆"} ポポベリー <b>${st.got} / ${total}</b><br>${now & 4 ? "★" : "☆"} てかず <b>${moves}</b>（${par} いないで ★）</p>
      <button class="big" data-act="next">${last ? "つぎへ" : "つぎの ステージ"}</button>
      <button data-act="retry">もういちど</button>
      <button data-act="title">タイトルへ</button>`);
    snapshotHot();
  }
  function showEnding() {
    mode = "ending";
    AU.bgmStop();
    const got = progress.stars.reduce((a, b) => a + bits(b), 0);
    showPanel(`
      <h2>ぜんぶ クリア！</h2>
      <p class="score">あそんでくれて ありがとう！<br>あつめた ★ <b>${got} / ${STAGES.length * 3}</b></p>
      <p class="help">これは しさくばん です。<br>どの ステージが おもしろかったか おしえてね</p>
      <button class="big" data-act="title">タイトルへ</button>`);
  }

  $("panel").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    AU.unlock();
    if (b.dataset.stage) { startStage(+b.dataset.stage); return; }
    const a = b.dataset.act;
    if (a === "start") startStage(firstOpen());
    else if (a === "next") nextStage();
    else if (a === "retry") startStage(stageIdx);
    else if (a === "title") showTitle();
  });
  $("undoBtn").addEventListener("click", () => { AU.unlock(); press("undo"); });
  $("retryBtn").addEventListener("click", () => { AU.unlock(); press("retry"); });
  $("hintBtn").addEventListener("click", () => { AU.unlock(); press("hint"); });
  $("menuBtn").addEventListener("click", () => { AU.unlock(); showTitle(); });
  $("muteBtn").addEventListener("click", () => { AU.unlock(); toggleMute(); });
  function toggleMute() {
    AU.setMuted(!AU.isMuted());
    $("muteBtn").textContent = AU.isMuted() ? "音 オフ" : "音 オン";
  }
  $("muteBtn").textContent = AU.isMuted() ? "音 オフ" : "音 オン";

  // 新しい 版に なっても つづきから あそべるように
  function snapshotHot() {
    const h = window.claude && window.claude.hot;
    if (h && h.snapshot) h.snapshot(() => ({ stage: stageIdx, mode: mode === "title" ? "title" : "play" }));
  }

  // ---------------- ループ
  let last = 0;
  function frame(ts) {
    const dt = Math.min(0.05, last ? (ts - last) / 1000 : 0);
    last = ts;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  }

  function start(data) {
    resize();
    if (data && data.mode === "play" && STAGES[data.stage]) startStage(data.stage);
    else showTitle();
    requestAnimationFrame(frame);
  }
  const hot = window.claude && window.claude.hot;
  if (hot && hot.ready) hot.ready(start); else start(hot && hot.data ? hot.data : {});

  // テスト用 (tools/smoke.js から つかう)
  window.POPO3_DEBUG = { press, get state() { return st; }, get mode() { return mode; }, update, draw, startStage };
})();
