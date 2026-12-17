// 測試專用的課程物件（不會被網站載入）。每次呼叫都回傳新物件，測試可以放心修改。

export function base(overrides = {}) {
  return {
    schemaVersion: 1,
    id: 'test',
    unit: 'rules',
    order: 1,
    title: '測試課程',
    shortTitle: '測試',
    intro: ['測試用的說明。'],
    fen: '8/8/8/8/8/8/8/8 w - - 0 1',
    playerColor: 'w',
    demo: [{ move: null, text: '開始。' }],
    ...overrides,
  }
}

// 皇后吃兩個兵：d7 和 g4，兩種順序都接到節點 one；黑王在 a8、b8 之間來回。
export function queenTwoPawns() {
  return base({
    id: 'queen-two',
    fen: 'k7/3p4/8/8/3Q2p1/8/8/K7 w - - 0 1',
    demo: [{ move: null, text: '皇后可以直走、橫走、斜走。' }],
    practice: {
      instruction: '用皇后吃掉兩個兵。',
      movable: ['d4'],
      restrictedText: '這一課只用皇后。',
      offTopicText: '這樣走是合法的，但不是現在要學的。',
      start: 'start',
      nodes: {
        start: {
          accept: [
            { move: { piece: 'Q', to: 'd7' }, feedback: '直走吃兵！', reply: 'a8b8', next: 'one' },
            { move: { piece: 'Q', to: 'g4' }, feedback: '橫走吃兵！', reply: 'a8b8', next: 'one' },
          ],
          offTopic: [{ move: 'd4d5', text: '還沒吃到兵。' }],
        },
        one: {
          prompt: '再吃掉最後一個兵。',
          accept: [
            { move: { piece: 'Q', to: 'd7' }, feedback: '全部吃光了！', next: null },
            { move: { piece: 'Q', to: 'g4' }, feedback: '全部吃光了！', next: null },
          ],
        },
      },
    },
  })
}

// 城堡來回走，第四次回應後回到起始局面第三次（三次重複局面）。
export function rookShuffle() {
  const step = (move, reply, next) => ({ accept: [{ move, feedback: '好。', reply, next }] })
  return base({
    id: 'rook-shuffle',
    fen: '4k3/8/8/8/8/8/8/R3K3 w - - 0 1',
    practice: {
      instruction: '城堡上下走。',
      movable: ['a1'],
      restrictedText: '只用城堡。',
      offTopicText: '不是這樣走。',
      start: 'n1',
      nodes: {
        n1: step('a1a2', 'e8d8', 'n2'),
        n2: step('a2a1', 'd8e8', 'n3'),
        n3: step('a1a2', 'e8d8', 'n4'),
        n4: step('a2a1', 'd8e8', 'n5'),
        n5: { accept: [{ move: 'a1a2', feedback: '完成。', next: null }] },
      },
    },
  })
}

// 單一節點的練習：一步走完就結束，用來測 movableNow 的特殊情況。
export function oneStep({ fen, movable, move, reply, playerColor = 'w' }) {
  const nodes = reply
    ? {
        a: { accept: [{ move, feedback: '好。', reply, next: 'b' }] },
        b: { accept: [{ move: { piece: 'K', to: 'h2' }, feedback: '完成。', next: null }] },
      }
    : { a: { accept: [{ move, feedback: '完成。', next: null }] } }
  return base({
    id: 'one-step',
    fen,
    playerColor,
    practice: {
      instruction: '走一步。',
      movable,
      restrictedText: '不能動。',
      offTopicText: '不是這樣走。',
      start: 'a',
      nodes,
    },
  })
}
