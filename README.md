# スーパー ポポ パズル（試作）

「まわる めいろ」と「だっしゅつ めいろ」を合体させたパズルゲームです（旧名: スーパー ポポランド 3 フュージョン）。
世界を90度ずつ回して落ちながら、1手ごとに追いかけてくる敵から逃げて、にじのわっかを目指します。
全20ステージ、敵は10種類です。

## 遊び方

- ゲーム: https://nobukins.github.io/Super-POPO-Puzzle/
- 敵図鑑: https://nobukins.github.io/Super-POPO-Puzzle/zukan/

`main` に push すると、全ステージが解けることを確かめてから自動で公開します。
手元では `index.html` をブラウザで開くと遊べます。ビルドは不要です。

| 操作 | キー | 画面のボタン |
|---|---|---|
| 歩く | ← → | ◀ ▶ |
| 世界を回す | Z X | ↺ ↻ |
| まつ | ↓ / スペース | まつ |
| もどす / やりなおし / ヒント | U / R / H | 上のボタン |

## ファイル

- `js/logic.js`: ルールとソルバー（画面なしでも動く）。マップの文字の意味もここにあります
- `js/stages.js`: ステージ
- `js/art.js`、`js/sprites.js`: ドット絵
- `js/audio.js`: 音
- `js/game.js`: 入力、アニメーション、画面
- `tools/check.js`: 全ステージが解けるかの確認（`node tools/check.js`）
- `tools/gen_*.js`: ステージ候補の自動生成。例: `node tools/gen_enemies.js fuwa 5 20`（名前、乱数の種、秒数）。結果は `tools/out/` に出ます

## ライセンス・クレジット

[LICENSE](LICENSE) と [CREDITS.md](CREDITS.md) を 見てください。
