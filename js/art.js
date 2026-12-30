// ポポランド3 フュージョン (しさく) の ドット絵。ぜんぶ コードで 描く (画像ファイルは つかわない)
// ポポ本人の 絵は js/sprites.js (ポポランドII と 同じもの) を つかう。
(function () {
  "use strict";

  // 左半分 8 ドットを かいて、左右対称に して 16x16 に する
  function mirror(half) { return half.map((r) => r + r.split("").reverse().join("")); }

  const ART = {
    // ゴロン: ころころ おちてくる 石の こ
    goron: {
      pal: { 1: "#231b38", 2: "#6f84b5", 3: "#a9bce6", 4: "#ffffff", 5: "#231b38", 6: "#f28aa8" },
      rows: mirror([
        "........",
        ".....111",
        "...11222",
        "..123322",
        ".1233222",
        ".1232222",
        "12224442",
        "12224452",
        "12224452",
        "12622222",
        "12222221",
        ".1222222",
        ".1222222",
        "..122222",
        "...11111",
        "..111.1.",
      ]),
    },
    // ぺちゃんこ ゴロン (ふまれた とき)
    goronFlat: {
      pal: { 1: "#231b38", 2: "#6f84b5", 3: "#a9bce6", 4: "#ffffff" },
      rows: mirror([
        "........",
        "........",
        "........",
        "........",
        "........",
        "........",
        "........",
        "........",
        "........",
        "........",
        "...11111",
        "..122222",
        ".1224142",
        "11222222",
        ".1111111",
        "........",
      ]),
    },
    // ピョン: たて さきで おいかけてくる ばねの こ
    pyon: {
      pal: { 1: "#2b1a08", 2: "#ffb23e", 3: "#ffe08a", 4: "#ffffff", 5: "#2b1a08", 6: "#ff6f6f", 7: "#9a5a12" },
      rows: mirror(["......11", ".....133", "......12", "....1112", "...12332", "..123222", ".1232222", ".1224442",
        ".1224452", ".1622222", ".1222222", "..122222", "...11111", "....1771", "...17711", "..11111."]),
    },
    // カギ: ポポいろの ハートが ついた カギ
    key: {
      pal: { 1: "#3a2208", 2: "#ffd23f", 3: "#fff4b3", 4: "#c98b10", 5: "#ff69b4", 6: "#ffc2df" },
      rows: [
        "................", ".....11.11......", ".....1561551....", ".....1555551....", ".....1555551....", "......15551.....", ".......151......", "......12321.....", "......12321.....", "......12221.....", "......12221.....", "......124411....", "......122221....", "......124411....", "......12221.....", ".......111......",
      ],
    },
    // ゴロピョン: ゴロンと ピョンが がったいした すがた
    goropyon: {
      pal: { 1: "#2b1030", 2: "#8a5bd6", 3: "#c9a6ff", 4: "#ffffff", 5: "#d21f4b", 6: "#ffb23e", 7: "#ffe08a" },
      rows: mirror([
        "1.....11", "11...167", "161...16", ".1611117", ".1162332", ".1623222", "11222222", "12112222",
        "12441122", "12445222", "12222222", "12222111", ".1222141", "..122222", "..111111", ".1661.11",
      ]),
    },
    // グルリン: まん中で せかいを まわす コマの こ。じくと 黄色い おびが めじるし
    gururin: {
      pal: { 1: "#12302a", 2: "#3dbb6e", 3: "#a6f0b4", 4: "#ffffff", 5: "#12302a", 6: "#f28aa8", 7: "#ffd23f", 8: "#23804c", 9: "#e0564a" },
      rows: mirror([
        "......11", "......19", "......19", "...11111", ".1133333", "13322222", "12224442", "12224452",
        "12224452", "12622222", "12222221", "17777777", ".1188888", "...11888", ".....118", ".......1",
      ]),
    },
    // フワリン: 上に おちる 風船の こ
    fuwarin: {
      pal: { 1: "#10304a", 2: "#4fb4ee", 3: "#c4ecff", 4: "#ffffff", 5: "#10304a", 6: "#f28aa8", 7: "#ffd23f" },
      rows: mirror([
        "....1111", "...12222", "..123322", "..132222", "..124442", "..124452", "..124452", "..162222",
        "..122221", "...12222", "....1222", ".....112", "......17", ".....177", "......11", ".......1",
      ]),
    },
    // ネムリン: ナイトキャップの こ (ねている)
    nemurin: {
      pal: { 1: "#1c1c4a", 2: "#5566d8", 3: "#a7b3ff", 4: "#ffffff", 5: "#1c1c4a", 6: "#f28aa8", 7: "#ffffff", 8: "#e8587a", 9: "#ffc2d0" },
      rows: mirror([
        "......11", "......17", "......17", ".....118", "....1888", "...19999", "..188888", ".1777777",
        ".1111111", "12332222", "12222222", "12111222", "12222222", "12622221", "11222222", ".1111111",
      ]),
    },
    // ネムリン (おきた)
    nemurinUp: {
      pal: { 1: "#1c1c4a", 2: "#5566d8", 3: "#a7b3ff", 4: "#ffffff", 5: "#d21f4b", 6: "#f28aa8", 7: "#ffffff", 8: "#e8587a", 9: "#ffc2d0" },
      rows: mirror([
        "......11", "......17", "......17", ".....118", "....1888", "...19999", "..188888", ".1777777",
        ".1111111", "12112222", "12441122", "12444512", "12444522", "12222221", "11222214", ".1111111",
      ]),
    },
    // マネリン: ポポの はんたいに うごく かがみの こ
    manerin: {
      pal: { 1: "#3a2a08", 2: "#b9ecf2", 3: "#ffffff", 4: "#ffffff", 5: "#1f4650", 6: "#f28aa8", 7: "#f2b92e", 8: "#5fb3c4" },
      rows: mirror([
        "..111111", ".1777777", "17711111", "17122222", "17123222", "17132222", "17124442", "17124452",
        "17124452", "17162222", "17122228", "17122222", "17711111", ".1777777", "..111111", "..1771..",
      ]),
    },
    // ボムリン: ふむと ばくはつ
    bomurin: {
      pal: { 1: "#3a0c10", 2: "#e5483a", 3: "#ff9d7e", 4: "#ffffff", 5: "#3a0c10", 6: "#ffc0a0", 7: "#ffd23f", 8: "#6a6a7c", 9: "#fff3a0" },
      rows: mirror([
        "....7..7", ".....797", "....7799", "......71", ".....111", "....1888", "...11111", "..123322",
        ".1233222", ".1224442", ".1224452", ".1622222", ".1222221", "..122222", "...11111", "..1771..",
      ]),
    },
    // カブリン: とがった かぶとの こ。ふめない
    kaburin: {
      pal: { 1: "#22242e", 2: "#b8794a", 3: "#e2ab7a", 4: "#ffffff", 5: "#22242e", 6: "#f28aa8", 7: "#eef2fa", 8: "#97a3ba" },
      rows: mirror([
        ".......1", "......17", "......17", ".....178", ".....178", "....1788", "..117788", ".1778888",
        "17788888", "11111111", ".1224442", ".1224452", ".1224452", ".1622221", "..111111", "..111.1.",
      ]),
    },
    // ポポばこ: ポポの マークの 木の はこ
    box: {
      pal: { 1: "#3b2414", 2: "#c98a4b", 3: "#ecbd83", 4: "#8a5528", 5: "#ff69b4", 6: "#8c3cc8" },
      rows: mirror([
        "11111111",
        "13333333",
        "13222222",
        "13211111",
        "13212222",
        "13212222",
        "13212266",
        "13212255",
        "13212255",
        "13212225",
        "13212222",
        "13212222",
        "13211111",
        "13222222",
        "14444444",
        "11111111",
      ]),
    },
    // トゲトゲ: さわると ミス
    spike: {
      pal: { 1: "#2b1640", 2: "#c2408a", 3: "#f39ac6", 4: "#ffffff", 5: "#2b1640" },
      rows: mirror([
        "1.......",
        ".1.....1",
        "..1..111",
        "...11222",
        "..122332",
        ".1223322",
        "11222222",
        "..122442",
        "..122452",
        "11222222",
        ".1222222",
        "..122222",
        "...11222",
        "..1..111",
        ".1.....1",
        "1.......",
      ]),
    },
    // ポポベリー
    berry: {
      pal: { 1: "#4a1030", 2: "#ff4f9a", 3: "#ffc2df", 4: "#5bd36b", 5: "#2c8a3c" },
      rows: mirror([
        "......44",
        ".....454",
        "......15",
        "....1121",
        "...12222",
        "..123222",
        ".1232222",
        ".1222232",
        ".1222222",
        ".1232222",
        "..122222",
        "..122232",
        "...12222",
        "....1122",
        "......11",
        "........",
      ]),
    },
  };

  // かべの 色 (ステージごと)
  const THEMES = [
    { sky: ["#8fd8ff", "#e9f8ff"], wall: ["#ff9ec7", "#ffd3e6", "#c25b8a", "#5a1f3d"], floor: "rgba(40,20,70,0.55)" },
    { sky: ["#b7a6ff", "#f1ecff"], wall: ["#9aa8ff", "#d4dbff", "#5a67c9", "#21265a"], floor: "rgba(30,25,80,0.55)" },
    { sky: ["#ffbf8f", "#fff1e4"], wall: ["#ffcf6e", "#fff0b8", "#c48a26", "#5a3a08"], floor: "rgba(70,35,20,0.55)" },
    { sky: ["#7fe0c7", "#e6fff8"], wall: ["#7fd0a8", "#c9f2dc", "#3a8c69", "#123d2c"], floor: "rgba(15,50,45,0.55)" },
    { sky: ["#3a2f7a", "#8d6fd1"], wall: ["#c79cff", "#ecdcff", "#7b4bc4", "#2a1650"], floor: "rgba(10,5,35,0.6)" },
  ];

  function makeCanvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    return c;
  }
  function pixelArt(rows, pal) {
    const h = rows.length, w = rows[0].length;
    const c = makeCanvas(w, h);
    const g = c.getContext("2d");
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = rows[y][x];
      if (k === "." || !pal[k]) continue;
      g.fillStyle = pal[k];
      g.fillRect(x, y, 1, 1);
    }
    return c;
  }

  const cache = {};
  function sprite(name) {
    if (!cache[name]) cache[name] = pixelArt(ART[name].rows, ART[name].pal);
    return cache[name];
  }

  // ポポ (sprites.js の 32x32)
  const popoCache = {};
  function popo(frame) {
    if (!popoCache[frame]) {
      const S = window.POPO_SPRITES;
      const pal = {};
      S.palette.forEach((c, i) => (pal[i] = c));
      popoCache[frame] = pixelArt(S.frames[frame] || S.frames.idle, pal);
    }
    return popoCache[frame];
  }

  // かべ 1 マス (16x16) をテーマ色で
  const wallCache = {};
  function wall(theme) {
    if (wallCache[theme]) return wallCache[theme];
    const [base, hi, lo, line] = THEMES[theme].wall;
    const c = makeCanvas(16, 16);
    const g = c.getContext("2d");
    g.fillStyle = line; g.fillRect(0, 0, 16, 16);
    g.fillStyle = base; g.fillRect(1, 1, 14, 14);
    g.fillStyle = hi; g.fillRect(1, 1, 14, 2); g.fillRect(1, 1, 2, 14);
    g.fillStyle = lo; g.fillRect(1, 13, 14, 2); g.fillRect(13, 1, 2, 14);
    // まるい もよう
    g.fillStyle = hi; g.fillRect(6, 5, 3, 1); g.fillRect(5, 6, 1, 3);
    g.fillStyle = lo; g.fillRect(9, 10, 2, 1); g.fillRect(10, 9, 1, 2);
    g.clearRect(0, 0, 1, 1); g.clearRect(15, 0, 1, 1); g.clearRect(0, 15, 1, 1); g.clearRect(15, 15, 1, 1);
    wallCache[theme] = c;
    return c;
  }

  // とびら (しまっている / ひらいた)
  function door(open) {
    const k = open ? "doorOpen" : "door";
    if (cache[k]) return cache[k];
    const c = makeCanvas(16, 16), g = c.getContext("2d");
    if (open) {
      g.fillStyle = "#6b3e1c"; g.fillRect(0, 0, 3, 16); g.fillRect(13, 0, 3, 16);
      g.fillStyle = "#c98a4b"; g.fillRect(1, 1, 1, 14); g.fillRect(14, 1, 1, 14);
    } else {
      g.fillStyle = "#3b2414"; g.fillRect(0, 0, 16, 16);
      g.fillStyle = "#c98a4b"; g.fillRect(1, 1, 14, 14);
      g.fillStyle = "#8a5528"; for (let x = 4; x < 15; x += 4) g.fillRect(x, 1, 1, 14);
      g.fillStyle = "#ecbd83"; g.fillRect(1, 1, 14, 1);
      g.fillStyle = "#3b2414"; g.fillRect(5, 6, 6, 6);
      g.fillStyle = "#ffd23f"; g.fillRect(6, 7, 4, 4);
      g.fillStyle = "#3b2414"; g.fillRect(7, 8, 2, 1); g.fillRect(7, 9, 1, 1);
      g.strokeStyle = "#3b2414"; g.fillStyle = "#ffd23f"; g.fillRect(6, 4, 1, 3); g.fillRect(9, 4, 1, 3); g.fillRect(6, 4, 4, 1);
    }
    return (cache[k] = c);
  }

  // にじの わっか (ゴール): 32x32 に かいて ドットっぽく
  const ringCanvas = makeCanvas(32, 32);
  function ring(t) {
    const g = ringCanvas.getContext("2d");
    g.clearRect(0, 0, 32, 32);
    const cols = ["#ff5c8a", "#ffb84d", "#ffe94d", "#6ee07a", "#55c7ff", "#a97bff"];
    const pulse = 1 + Math.sin(t * 4) * 0.06;
    for (let i = 0; i < cols.length; i++) {
      g.strokeStyle = cols[(i + Math.floor(t * 6)) % cols.length];
      g.lineWidth = 2;
      g.beginPath();
      g.arc(16, 16, (13 - i * 1.6) * pulse, 0, Math.PI * 2);
      g.stroke();
    }
    g.fillStyle = "#ffffff";
    const a = t * 3;
    for (let k = 0; k < 3; k++) {
      const aa = a + (k * Math.PI * 2) / 3;
      g.fillRect(Math.round(16 + Math.cos(aa) * 14), Math.round(16 + Math.sin(aa) * 14), 2, 2);
    }
    return ringCanvas;
  }

  window.POPO3_ART = { sprite, popo, wall, door, ring, THEMES };
})();
