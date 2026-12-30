// ぜんぶの ステージが、ベリーを ぜんぶ とって par で クリアできるか たしかめる: node tools/check.js
// グルリンの 面は、まわる 向きの はじめの 7 回 (128 とおり) を ぜんぶ ためす
const fs = require("fs"), path = require("path");
global.window = {};
eval(fs.readFileSync(path.join(__dirname, "../js/stages.js"), "utf8"));
const L = require("../js/logic.js");
let bad = 0;
window.POPO3_STAGES.forEach((st, i) => {
  const spin = st.map.join("").includes("R"), lens = [];
  for (let n = 0; n < (spin ? 128 : 1); n++) {
    const q = Array.from({ length: 12 }, (_, b) => "<>"[(n >> b) & 1]).join("");
    const a = L.solve(L.parse(st, q), { all: true });
    lens.push(a ? a.path.length : -1);
  }
  const ok = !lens.includes(-1) && (spin || lens[0] === st.par);
  if (!ok) bad++;
  console.log(`${ok ? "OK" : "NG"} ${i + 1}. ${st.name}: ${Math.min(...lens)}${spin ? "〜" + Math.max(...lens) : ""} 手`);
});
process.exit(bad ? 1 : 0);
