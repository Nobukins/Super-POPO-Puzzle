// ポポランド3 フュージョン (しさく): 「まわる めいろ」と「だっしゅつ めいろ」を がったいした ルール
//
// 1 ターン = ポポの 1 手 (あるく・まつ・まわす) → ぜんぶ おちる → 敵が おいかける → ぜんぶ おちる
//          → (グルリンが いれば) 3 ターンごとに せかいが まわる → ぜんぶ おちる
//  ゴロン:   よこに 1 ぽ。かべは のぼれない
//  ピョン:   よこに 1 ぽ。1 だんなら とびのれる
//  ゴロピョン: ゴロンと ピョンが ぶつかると がったい。2 ほ うごいて 1 だん とびのれる
// 画面 なしで 動く (ゲーム本体 と tools/solve.js の 両方 から 使う)。
//
// マップの 文字:
//   #  かべ          .  なにもない
//   P  ポポ          G  ゴール (にじの わっか)
//   E  ゴロン   Y  ピョン   (Z  ゴロピョン。がったいで うまれる)
//   F  フワリン (上に おちる 風船。よこに 1 ぽ)
//   N  ネムリン (ポポが 2 マス いないに くると おきて、つぎから 2 ほ)
//   M  マネリン (ポポが あるいた ときだけ、はんたいに 1 ぽ)
//   O  ボムリン (よこに 1 ぽ。ふむと ばくはつして、上下左右の かべ・トゲトゲ・敵を けす)
//   K  カブリン (よこに 1 ぽ。ふむと ミス。ポポばこで たおす)
//   R  グルリン (おちない。3 ターンごとに せかいを ランダムに まわす。ステージでは まわりを かべで かこんで ある)
//   k  カギ (ぜんぶ とると とびらが ひらく)   D  とびら (しまっている あいだは かべと 同じ)
//   B  ポポばこ (はこ。じゅうりょくで おちる。ポポが 上に のれる)
//   x  トゲトゲ (さわると ミス。うごかない)
//   o  ポポベリー (あつめると ボーナス)
//
// じゅうりょく g は「画面の 下」が せかいの どの 向きか。
// みぎ回し (↻) で 画面の みぎ が 新しい 下に なる。
(function (root) {
  "use strict";

  function right(g) { return { x: g.y, y: -g.x }; } // 画面の みぎ (せかいの 向き)
  function left(g) { return { x: -g.y, y: g.x }; }

  const SPIN_EVERY = 3;
  // グルリンが まわす 向きの 順番 (12 回ぶん。おわったら くりかえし)
  function randomSpins() {
    let q = "";
    for (let i = 0; i < 12; i++) q += Math.random() < 0.5 ? "<" : ">";
    return q;
  }

  // spins: グルリンの 向きの 順番。しょうりゃくすると ランダム
  function parse(stage, spins) {
    const rows = stage.map;
    const h = rows.length;
    const w = rows[0].length;
    const s = {
      w, h, cells: [], goal: null, objs: [], berries: [], got: 0, keys: [], open: false,
      last: 0, broken: "",
      spins: "", spinI: 0, spinN: SPIN_EVERY,
      g: { x: 0, y: 1 }, status: "play", nextId: 1,
    };
    for (let y = 0; y < h; y++) {
      if (rows[y].length !== w) throw new Error("row " + y + " length " + rows[y].length + " != " + w);
      for (let x = 0; x < w; x++) {
        const c = rows[y][x];
        let cell = ".";
        if (c === "#") cell = "#";
        else if (c === "x" || c === "D") cell = c;
        else if (c === "k") s.keys.push({ x, y, got: false });
        else if (c === "G") s.goal = { x, y };
        else if (c === "o") s.berries.push({ x, y, got: false });
        else if (c === "P" || c === "E" || c === "Y" || c === "Z" || c === "B" || "RFNMOK".includes(c)) s.objs.push({ id: s.nextId++, t: c, x, y, alive: true });
        else if (c !== ".") throw new Error("unknown char " + c);
        s.cells.push(cell);
      }
    }
    if (spinner(s)) s.spins = spins || randomSpins();
    if (!s.goal) throw new Error("no goal");
    if (s.objs.filter((o) => o.t === "P").length !== 1) throw new Error("need one P");
    return s;
  }

  function clone(s) {
    return {
      w: s.w, h: s.h, cells: s.cells, goal: s.goal,
      objs: s.objs.map((o) => ({ ...o })),
      berries: s.berries.map((b) => ({ ...b })),
      keys: s.keys.map((k) => ({ ...k })), open: s.open,
      last: s.last, broken: s.broken,
      spins: s.spins, spinI: s.spinI, spinN: s.spinN,
      got: s.got, g: { ...s.g }, status: s.status, nextId: s.nextId,
    };
  }

  function cell(s, x, y) {
    if (x < 0 || y < 0 || x >= s.w || y >= s.h) return "#";
    const c = s.cells[y * s.w + x];
    return c === "D" ? (s.open ? "." : "#") : c; // しまった とびらは かべと 同じ
  }
  function isFoe(o) { return "EYZFNMOK".includes(o.t); }

  // ボムリンの ばくはつ。そとがわの かべと、グルリンを かこむ かべは こわれない
  function boom(s, x, y, ev) {
    const gone = [], R = spinner(s);
    ev.push({ k: "boom", x, y, gone });
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const cx = x + dx, cy = y + dy, i = cy * s.w + cx;
      if (cx < 1 || cy < 1 || cx > s.w - 2 || cy > s.h - 2) continue;
      if (R && Math.abs(R.x - cx) < 2 && Math.abs(R.y - cy) < 2) continue;
      if (s.cells[i] === "#" || s.cells[i] === "x") {
        s.cells = s.cells.slice(); // clone どうしで 共有しているので、かきかえる ときだけ コピー
        s.cells[i] = ".";
        s.broken += i + ",";
        gone.push({ x: cx, y: cy });
      }
      const o = objAt(s, cx, cy);
      if (o && isFoe(o)) kill(s, o, "O", ev);
    }
  }
  function kill(s, o, by, ev) {
    o.alive = false;
    ev.push({ k: "squash", id: o.id, x: o.x, y: o.y, by, who: o.t });
    if (o.t === "O") boom(s, o.x, o.y, ev);
  }
  function canFuse(a, b) { return (a.t === "E" && b.t === "Y") || (a.t === "Y" && b.t === "E"); }
  function fuse(mover, other, ev) {
    mover.alive = false;
    other.t = "Z";
    ev.push({ k: "fuse", id: other.id, x: other.x, y: other.y });
  }
  function objAt(s, x, y) {
    for (const o of s.objs) if (o.alive && o.x === x && o.y === y) return o;
    return null;
  }
  function spinner(s) { return s.objs.find((o) => o.t === "R" && o.alive) || null; }
  function player(s) { return s.objs.find((o) => o.t === "P"); }

  // ポポが いまの マスで ベリーや ゴールに ふれたか
  function touch(s, p, ev) {
    for (const b of s.berries) {
      if (!b.got && b.x === p.x && b.y === p.y) { b.got = true; s.got++; ev.push({ k: "berry", x: b.x, y: b.y }); }
    }
    for (const k of s.keys) {
      if (!k.got && k.x === p.x && k.y === p.y) {
        k.got = true; ev.push({ k: "key", x: k.x, y: k.y });
        if (s.keys.every((q) => q.got)) { s.open = true; ev.push({ k: "open" }); }
      }
    }
    if (p.x === s.goal.x && p.y === s.goal.y) { s.status = "clear"; ev.push({ k: "clear" }); }
  }

  // おちる を 1 マス ぶん すすめる。うごいた ものが なければ moved=false
  function settleStep(s) {
    const ev = [];
    if (s.status !== "play") return { moved: false, ev, ids: [] };
    const g = s.g;
    const order = s.objs.filter((o) => o.alive)
      .sort((a, b) => {
        if ((a.t === "F") !== (b.t === "F")) return a.t === "F" ? 1 : -1;
        const d = (b.x * g.x + b.y * g.y) - (a.x * g.x + a.y * g.y);
        return a.t === "F" ? -d : d; // すすむ さきに いる ものから
      });
    let moved = false;
    const ids = [];
    for (const o of order) {
      if (!o.alive || o.t === "R" || s.status !== "play") continue;
      const up = o.t === "F" ? -1 : 1; // フワリンは 上に おちる
      const nx = o.x + g.x * up, ny = o.y + g.y * up;
      const c = cell(s, nx, ny);
      if (c === "#") continue;
      if (c === "x") {
        if (o.t === "P") { s.status = "miss"; ev.push({ k: "miss", why: "spike", x: nx, y: ny }); }
        continue;
      }
      const other = objAt(s, nx, ny);
      if (other) {
        if (o.t === "F") { // 下から ポポや はこに あたると われる
          if (other.t === "P" || other.t === "B") { kill(s, o, other.t, ev); moved = true; }
          continue;
        }
        if (o.t === "P" && (other.t === "R" || other.t === "K")) {
          s.status = "miss"; ev.push({ k: "miss", why: other.t === "K" ? "enemy" : "spinner", x: nx, y: ny });
          continue;
        }
        if (((o.t === "P" || o.t === "B") && isFoe(other)) || (o.t === "B" && other.t === "R")) {
          kill(s, other, o.t, ev);
        } else if (canFuse(o, other)) {
          fuse(o, other, ev); moved = true; continue;
        } else if (isFoe(o) && other.t === "P") {
          s.status = "miss"; ev.push({ k: "miss", why: "enemy", x: nx, y: ny });
          continue;
        } else continue;
      }
      o.x = nx; o.y = ny; moved = true; ids.push(o.id);
      if (o.t === "P") touch(s, o, ev);
    }
    return { moved, ev, ids };
  }
  function canFall(s, o) {
    if (o.t === "R") return false;
    const up = o.t === "F" ? -1 : 1;
    const nx = o.x + s.g.x * up, ny = o.y + s.g.y * up;
    const c = cell(s, nx, ny);
    if (c === "#") return false;
    if (c === "x") return o.t === "P";
    const other = objAt(s, nx, ny);
    if (!other) return true;
    if (o.t === "F") return other.t === "P" || other.t === "B" || (other.t === "F" && canFall(s, other));
    if ((o.t === "P" || o.t === "B") && (isFoe(other) || other.t === "R")) return true;
    if (isFoe(o) && other.t === "P") return true;
    if (canFuse(o, other)) return true;
    if (other.t === "F") return false; // おしあって とまる
    return canFall(s, other);
  }

  function isSettled(s) {
    if (s.status !== "play") return true;
    for (const o of s.objs) if (o.alive && canFall(s, o)) return false;
    return true;
  }

  // あるく: dir = -1 (画面の ひだり) / +1 (画面の みぎ)
  function walk(s, dir) {
    const ev = [];
    if (s.status !== "play") return { ok: false, ev };
    const p = player(s);
    const d = dir > 0 ? right(s.g) : left(s.g);
    const nx = p.x + d.x, ny = p.y + d.y;
    const c = cell(s, nx, ny);
    if (c === "#") return { ok: false, ev: [{ k: "bump" }] };
    if (c === "x") { s.status = "miss"; ev.push({ k: "miss", why: "spike", x: nx, y: ny }); return { ok: true, ev }; }
    const other = objAt(s, nx, ny);
    if (other && (isFoe(other) || other.t === "R")) { s.status = "miss"; ev.push({ k: "miss", why: "enemy", x: nx, y: ny }); return { ok: true, ev }; }
    if (other) return { ok: false, ev: [{ k: "bump" }] };
    p.x = nx; p.y = ny;
    s.last = dir;
    ev.push({ k: "step" });
    touch(s, p, ev);
    return { ok: true, ev };
  }

  // まつ
  function wait(s) { s.last = 0; return { ok: true, ev: [] }; }

  // まわす: cw = true で みぎ回し
  function rotate(s, cw) {
    if (s.status !== "play") return { ok: false, ev: [] };
    s.last = 0;
    s.g = cw ? right(s.g) : left(s.g);
    return { ok: true, ev: [{ k: "rotate", cw }] };
  }

  // 敵が 1 ぽ おいかける。pass = 0 は みんな、1 は ゴロピョンと おきた ネムリンの 2 ほめ
  function chase(s, pass) {
    const ev = [], ids = [];
    if (s.status !== "play") return { ev, ids };
    const p = player(s), r = right(s.g);
    const ahead = (o) => (p.x - o.x) * r.x + (p.y - o.y) * r.y; // 画面の よこで どれだけ はなれているか
    const fast = (o) => o.t === "Z" || (o.t === "N" && o.awake === 2);
    const foes = s.objs.filter((o) => o.alive && isFoe(o) && (pass === 0 || fast(o)))
      .sort((a, b) => Math.abs(ahead(a)) - Math.abs(ahead(b)) || a.id - b.id);
    for (const f of foes) {
      if (!f.alive || (pass === 1 && !fast(f))) continue;
      if (f.t === "N" && f.awake !== 2) {
        if (f.awake === 1) f.awake = 2; // おきた つぎの ターンから はしる
        else {
          if (Math.abs(p.x - f.x) + Math.abs(p.y - f.y) <= 2) { f.awake = 1; ev.push({ k: "wake", x: f.x, y: f.y }); }
          continue;
        }
      }
      const dir = f.t === "M" ? -s.last : Math.sign(ahead(f));
      if (!dir) continue;
      const free = (x, y) => {
        if (cell(s, x, y) !== ".") return false;
        const o = objAt(s, x, y);
        return !o || o.t === "P" || canFuse(f, o);
      };
      let nx = f.x + r.x * dir, ny = f.y + r.y * dir;
      if (!free(nx, ny)) {
        if (f.t !== "Y" && f.t !== "Z") continue;
        const ux = f.x - s.g.x, uy = f.y - s.g.y; // 頭の 上
        nx -= s.g.x; ny -= s.g.y;
        if (cell(s, ux, uy) !== "." || objAt(s, ux, uy) || !free(nx, ny)) continue;
      }
      const o = objAt(s, nx, ny);
      if (o && o.t === "P") { s.status = "miss"; ev.push({ k: "miss", why: "enemy", x: nx, y: ny }); return { ev, ids }; }
      if (o) { fuse(f, o, ev); continue; }
      f.x = nx; f.y = ny; ids.push(f.id);
    }
    return { ev, ids };
  }

  // グルリンの ばん: カウントを へらして、0 に なったら よこくした 向きに まわす
  function spinTick(s) {
    if (s.status !== "play" || !spinner(s)) return { ev: [], spun: null };
    if (--s.spinN > 0) return { ev: [], spun: null };
    const a = s.spins[s.spinI];
    s.g = a === ">" ? right(s.g) : left(s.g);
    s.spinI = (s.spinI + 1) % s.spins.length;
    s.spinN = SPIN_EVERY;
    return { ev: [{ k: "spin", cw: a === ">" }], spun: a };
  }

  // 1 手 やって おちきるまで すすめる (ソルバー用)
  // もどり値の evs に、おきた ことが 順番に はいる
  function act(s, a) {
    const t = clone(s);
    let r;
    if (a === "L") r = walk(t, -1);
    else if (a === "R") r = walk(t, 1);
    else if (a === "W") r = wait(t);
    else if (a === "<") r = rotate(t, false);
    else if (a === ">") r = rotate(t, true);
    if (!r.ok) return null;
    const evs = r.ev.slice();
    const fall = () => {
      let guard = 0;
      while (t.status === "play") {
        const q = settleStep(t);
        evs.push(...q.ev);
        if (!q.moved) break;
        if (++guard > 500) throw new Error("settle loop");
      }
    };
    fall();
    for (let pass = 0; pass < 2; pass++) { evs.push(...chase(t, pass).ev); fall(); }
    evs.push(...spinTick(t).ev);
    fall();
    t.evs = evs;
    return t;
  }

  // いちばん みじかい 手順。opt.all = ベリーも ぜんぶ とる / opt.ban = おきては いけない こと / opt.acts = つかえる 手
  function solve(s0, opt) {
    opt = opt || {};
    const acts = opt.acts || "LRW<>";
    const seen = new Set([key(s0)]);
    let front = [{ s: s0, p: null, a: "" }];
    while (front.length && seen.size < (opt.limit || 60000)) {
      const next = [];
      for (const n of front) for (const a of acts) {
        const t = act(n.s, a);
        if (!t || t.status === "miss") continue;
        if (opt.ban && t.evs.some((e) => opt.ban.includes(e.k))) continue;
        const m = { s: t, p: n, a };
        if (t.status === "clear") {
          if (opt.all && t.got < t.berries.length) continue;
          let path = "";
          const evs = [];
          for (let q = m; q.p; q = q.p) { path = q.a + path; evs.unshift(...q.s.evs); }
          return { path, evs };
        }
        const k = key(t);
        if (seen.has(k)) continue;
        seen.add(k);
        next.push(m);
      }
      front = next;
    }
    return null;
  }

  function key(s) {
    const os = s.objs.filter((o) => o.alive).map((o) => o.t + o.x + "," + o.y + (o.awake ? "a" + o.awake : "")).sort().join(";");
    const bs = s.berries.map((b) => (b.got ? 1 : 0)).join("");
    return s.g.x + "," + s.g.y + "|" + os + "|" + bs + "|" + s.keys.map((k) => (k.got ? 1 : 0)).join("") + "|" + s.broken + (spinner(s) ? "|" + s.spinI + "," + s.spinN : "");
  }

  const api = { parse, clone, settleStep, isSettled, canFall, walk, wait, rotate, chase, spinTick, spinner, act, solve, isFoe, key, player, cell, objAt, right, left };
  root.PopoLogic = api;
  if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
