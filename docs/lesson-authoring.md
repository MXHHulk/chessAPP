# 課程撰寫規範

給撰寫課程的 Claude 和審閱的作者看。格式的完整定義在設計文件 `docs/designs/chessacademy-v1-lessons.md` 的 Technical Plan §2–§4。

## 檔案與欄位

每課一個 JSON 檔，放在 `src/lessons/`，檔名等於 `id`（例如 `rook.json`）。

```json
{
  "schemaVersion": 1,
  "id": "rook",
  "unit": "rules",
  "order": 4,
  "title": "城堡：直線與橫線",
  "shortTitle": "城堡",
  "intro": ["開頭的說明段落，可以有好幾段。"],
  "fen": "7k/p2p4/8/8/p2R4/8/8/7K w - - 0 1",
  "playerColor": "w",
  "demo": [
    { "move": null, "text": "只顯示文字、不走棋。", "arrows": [["d4", "d8"]] },
    { "move": "d4h4", "text": "走一步再說明。" }
  ],
  "practice": {
    "instruction": "練習開始時的指示。",
    "movable": ["d4"],
    "restrictedText": "點到不能動的棋子時的說明。",
    "offTopicText": "偏題走法的預設說明。",
    "start": "start",
    "nodes": {
      "start": {
        "accept": [
          { "move": { "piece": "R", "to": "d7" }, "feedback": "走對時的回饋。", "reply": "h8g8", "next": "next-node" }
        ],
        "offTopic": [{ "move": "d4d5", "text": "這一步的專屬說明。", "consequence": "選填：對手接著走的一步" }]
      }
    }
  }
}
```

*   `unit`：`rules`（入門規則）或 `mistakes`（新手常犯錯誤）。`order` 在同一個單元內不能重複。
*   `demo` 的第 i 格是「套用 demo[0..i] 的走法之後」的局面，配 demo[i] 的文字。`move` 是 `null` 時只顯示文字。示範中的走法要照輪走方交替（白、黑、白……）。
*   `demoOnly: true` 的課沒有 `practice`，看完示範就算完成。只用在練習真的做不到的規則（例如開局擺放、五十步規則）。

## 走法寫法

*   UCI：起點格加終點格，升變時再加棋子字母，例如 `e2e4`、`e7e8n`。`reply`、`consequence`、`demo.move` 一律用 UCI。
*   `accept.move` 和 `offTopic.move` 可以寫 UCI，也可以寫 `{ "piece": "Q", "to": "d7" }`：
    *   物件形式只看「哪種棋子走到哪一格」，`piece` 是移動前的棋子種類（`K Q R B N P`）。
    *   兵走到底線時，字串形式必須帶升變字母；物件形式沒寫 `promotion` 時接受任何升變。
    *   如果有兩顆以上可選取的同種棋子都能走到那一格，驗證器會報錯，請改成 UCI。

## 分支劇本

*   節點代表教學進度（例如「已經吃了哪些兵」），不是一個固定局面。不同順序可以接到同一個節點。
*   `next` 不是 `null` 時必須有 `reply`；`next` 是 `null` 時不能有 `reply`。
*   對手的 `reply` 必須在這個節點所有可能的局面下都合法。如果不同局面需要不同回應，就拆成不同節點。
*   玩家走出將死、逼和或其他終局時，那個 `accept` 必須是 `next: null`。
*   `movable` 決定「不能動」和「偏題」的分界：不在 `movable` 的棋子會顯示 `restrictedText`；可選取的棋子走了劇本外的合法走法，會走出來、顯示說明、再退回。
*   常見的偏題走法寫進 `offTopic`，給專屬說明；想讓玩家看到後果（例如棋子被吃掉）時加上 `consequence`。

## 放置雙王

每一課都必須是有雙王的合法局面。

*   不要擋住教學棋子的路線，也不要讓教學棋子被釘住。
*   不要讓任何一方一開始就被將軍（「將軍」這類課可以讓玩家一開始就被將軍，但對手不能）。
*   單一棋子的課，對手的王在兩個不會被教學棋子攻擊到的格子來回走（例如 `h8g8`、`g8h8`）。回應只和「已經走了幾步」有關，同一個節點的所有局面才能共用同一個 `reply`。
*   對手的回應不是王的來回走時，`feedback` 必須說明對手為什麼這樣走。

## 中文用語

從舊後端 `後端.py` 的提示詞整理而來。

*   棋子名稱：國王、皇后、城堡、主教、騎士、兵。
*   結合座標時寫成「e4 兵」「d5 格」「白格主教」，不寫「e 槽」。
*   動作用「攻擊、防守、牽制、吃掉、推進」。
*   將軍、將死都寫中文，不寫 `+`、`#` 符號。
*   對玩家稱「你」；白方、黑方用「白方」「黑方」。

## 撰寫完成後的檢查清單

1.  `npm run validate:lessons` 沒有錯誤。
2.  pull request 描述列出每一條 note 的處理結果（修正，或說明為什麼保留）。
3.  合併部署後在正式站審閱：M1 期間把每一課玩一遍，M2 起用 `#/preview` 看每個分支和每段說明。
