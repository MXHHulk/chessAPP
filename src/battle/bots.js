import { Chess } from 'chess.js'

// 對弈頁的簡單電腦，全部是純 JavaScript、不依賴 React。
// 三個等級：
//   1 隨機走：從所有合法走法中隨機挑一步。
//   2 會吃子：能一步將死就將死；否則吃價值最高的棋子（同價值時用便宜的棋子去吃）；沒得吃就隨機走。
//   3 不送子：能一步將死就將死；否則每一步都算「吃到多少」減去「對手下一步最多能淨吃回多少」，
//            避開會被一步將死的走法；領先時不走成和棋（例如逼和）。

export const LEVELS = [
  { id: 1, name: '隨機走的電腦', description: '完全隨機走棋，適合第一次實際下完一盤。' },
  { id: 2, name: '會吃子的電腦', description: '看到能吃的棋子就吃，但不會注意自己的棋子有沒有危險。' },
  { id: 3, name: '不送子的電腦', description: '會吃沒有保護的棋子，也會避免把自己的棋子白白送掉。' },
]

export const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }

const uciOf = (m) => m.from + m.to + (m.promotion ?? '')
const gainOf = (m) => (m.captured ? PIECE_VALUES[m.captured] : 0) + (m.promotion ? PIECE_VALUES[m.promotion] - 1 : 0)

function pick(list, rng) {
  return list[Math.floor(rng() * list.length)]
}

// 分數最高的走法中隨機挑一步。
function best(scored, rng) {
  const top = Math.max(...scored.map((s) => s.score))
  return pick(scored.filter((s) => s.score === top), rng).move
}

function givesMate(chess, m) {
  chess.move(m)
  const mate = chess.isCheckmate()
  chess.undo()
  return mate
}

// 一方的子力總和（不含國王）。
export function material(chess, color) {
  let sum = 0
  for (const row of chess.board()) for (const c of row) if (c && c.color === color) sum += PIECE_VALUES[c.type]
  return sum
}

// 對手下一步最多能淨吃到多少：吃到的價值，減去「吃的那顆棋子停在被我方攻擊的格子時，它自己的價值」。
// 只看一步回應與一步回吃，是刻意簡化的估計。
function worstReply(chess) {
  const me = chess.turn() === 'w' ? 'b' : 'w'
  let worst = 0
  for (const r of chess.moves({ verbose: true })) {
    chess.move(r)
    if (chess.isCheckmate()) {
      chess.undo()
      return Infinity
    }
    const recapture = chess.isAttacked(r.to, me) ? PIECE_VALUES[r.promotion ?? r.piece] : 0
    chess.undo()
    worst = Math.max(worst, gainOf(r) - recapture)
  }
  return worst
}

function scoreCautious(chess, m, color) {
  const ahead = material(chess, color) - material(chess, color === 'w' ? 'b' : 'w')
  chess.move(m)
  let score = gainOf(m) - worstReply(chess)
  if (chess.isStalemate() || chess.isInsufficientMaterial() || chess.isThreefoldRepetition()) {
    // 和棋等於把子力差歸零：落後時和棋是好事，領先時要避免。
    score = -ahead
  }
  if (chess.inCheck()) score += 0.1 // 同分時偏好將軍，讓棋局有進展
  chess.undo()
  return score
}

// 回傳電腦要走的 UCI 字串（例如 'e7e8q'）；沒有合法走法時回傳 null。
// rng 預設 Math.random，測試時可傳入固定的函式。
export function chooseMove(fen, level, rng = Math.random) {
  const chess = new Chess(fen)
  const moves = chess.moves({ verbose: true })
  if (moves.length === 0) return null
  if (level <= 1) return uciOf(pick(moves, rng))

  const mates = moves.filter((m) => givesMate(chess, m))
  if (mates.length > 0) return uciOf(pick(mates, rng))

  if (level === 2) {
    const captures = moves.filter((m) => m.captured || m.promotion)
    if (captures.length === 0) return uciOf(pick(moves, rng))
    // 吃價值高的優先；同價值時用便宜的棋子去吃；升變只升皇后。
    const scored = captures
      .filter((m) => !m.promotion || m.promotion === 'q')
      .map((m) => ({ move: m, score: gainOf(m) * 10 - PIECE_VALUES[m.piece] }))
    return uciOf(best(scored, rng))
  }

  const color = chess.turn()
  const scored = moves.map((m) => ({ move: m, score: scoreCautious(chess, m, color) }))
  return uciOf(best(scored, rng))
}
