# ChessAcademy

給朋友的繁體中文西洋棋入門網站，只靠 GitHub Pages 運作，不需要後端。設計文件在 `docs/designs/chessacademy-v1-lessons.md`。

網站：https://mxhhulk.github.io/chessAPP/（作者審閱課程用的預覽頁：`#/preview`，首頁沒有連結）

## 目錄結構

```
src/
├── lessons/
│   ├── *.json              # 每課一個檔案（撰寫規範見 docs/lesson-authoring.md）
│   └── index.js            # 載入並排序課程
├── lesson/
│   ├── schema.js           # 課程 JSON 格式檢查
│   ├── engine.js           # 課程引擎：判定走法、對手回應（不依賴 React）
│   └── validate.js         # 走遍每條分支的課程驗證
├── features/
│   ├── home/               # 首頁
│   ├── lesson/             # 課程頁：介紹、示範、練習、完成
│   └── preview/            # #/preview 課程預覽頁
├── progress/               # localStorage 進度（chessAPP:v1:progress）
├── components/             # 棋盤、版面
├── router.js               # hash 路由
└── App.jsx
scripts/
└── validate-lessons.mjs    # CI 執行的課程驗證
```

## 常用指令

```
npm run dev               # 本機開發
npm run lint              # ESLint
npm run validate:lessons  # 驗證課程資料
npm test                  # Vitest
npm run build             # 產生 dist/
```

推到 main 時，GitHub Actions 依序執行 lint、課程驗證、測試、build，全部通過才部署到 GitHub Pages；pull request 只檢查、不部署。

## 棋子圖像

棋子使用 react-chessboard 內建的 Cburnett 棋子，作者 Colin M.L. Burnett，取自 [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:SVG_chess_pieces)。

授權條款：作者已在 Wikimedia Commons 確認可以使用，使用時須署名（見網站頁尾）。
