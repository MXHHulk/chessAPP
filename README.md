# ChessAcademy

給朋友的繁體中文西洋棋入門網站，只靠 GitHub Pages 運作，不需要後端。設計文件在 `docs/designs/chessacademy-v1-lessons.md`。

> 目前在重構中（M0 清理階段）。課程頁和首頁會在 M1 換成新版本，本文件屆時會改寫。

## 目錄結構

```
src/
├── data/
│   └── tutorials.js        # 舊版教學課程資料（M1 改成 src/lessons/*.json）
├── components/
│   └── ChessBoard.jsx      # 棋盤元件（包裝 react-chessboard）
├── views/
│   ├── HomeView.jsx        # 首頁
│   └── TutorialsView.jsx   # 基礎課程頁
└── App.jsx                 # 導覽列 + 頁面切換
scripts/
└── validate-lessons.mjs    # 課程驗證（M0 是暫時版）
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

授權條款：**待確認**（設計文件 Open Questions，M0 合併前由作者到 Wikimedia 確認後填寫）。
