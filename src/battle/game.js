import { Chess } from 'chess.js'
import { PIECE_VALUES } from './bots.js'

// 對弈的局面狀態：只記錄走過的 UCI 走法，需要時從頭重播（保留三次重複局面的判斷所需的歷史）。

export function replay(moves) {
  const chess = new Chess()
  for (const uci of moves) chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
  return chess
}

// 點選 square 後可以走到的格子；needsPromotion 表示要先選升變棋子。
export function targetsFrom(chess, square) {
  const seen = new Map()
  for (const m of chess.moves({ square, verbose: true })) {
    if (!seen.has(m.to)) seen.set(m.to, { square: m.to, needsPromotion: Boolean(m.promotion) })
  }
  return [...seen.values()]
}

// 棋局結束時回傳 { result: 'win' | 'loss' | 'draw', text }，否則回傳 null。player 是玩家執的顏色。
export function gameResult(chess, player) {
  if (chess.isCheckmate()) {
    return chess.turn() === player ? { result: 'loss', text: '你被將死了，電腦獲勝。' } : { result: 'win', text: '將死！你贏了。' }
  }
  if (chess.isStalemate()) return { result: 'draw', text: '逼和：輪到走棋的一方沒有合法走法，但沒有被將軍。和棋。' }
  if (chess.isInsufficientMaterial()) return { result: 'draw', text: '子力不足：雙方都不可能將死對方。和棋。' }
  if (chess.isThreefoldRepetition()) return { result: 'draw', text: '同一個局面出現了三次。和棋。' }
  if (chess.isDrawByFiftyMoves()) return { result: 'draw', text: '五十步內沒有吃子、也沒有走兵。和棋。' }
  return null
}

// 悔棋：退回玩家的上一步（以及電腦對它的回應）。回傳新的走法清單。
// 玩家執黑而電腦先走時，最多退回到電腦的第一步之後。
export function undoMoves(moves, player) {
  const minLength = player === 'b' ? 1 : 0
  let next = moves.slice()
  // 輪到玩家時，最後一步是電腦的回應，要一起退掉；輪到電腦時（棋局在玩家那步結束），只退玩家那步。
  const playerToMove = (next.length % 2 === 0) === (player === 'w')
  next = next.slice(0, Math.max(minLength, next.length - (playerToMove ? 2 : 1)))
  return next
}

// 「被攻擊又沒有足夠保護」的棋子：被對手攻擊，而且沒有我方棋子保護，或攻擊它的棋子比它便宜。
// 國王不列入（國王被攻擊就是將軍，棋盤本身已經會標示）。
export function hangingPieces(chess, color) {
  const enemy = color === 'w' ? 'b' : 'w'
  const result = []
  for (const row of chess.board()) {
    for (const cell of row) {
      if (!cell || cell.color !== color || cell.type === 'k') continue
      const attackers = chess.attackers(cell.square, enemy)
      if (attackers.length === 0) continue
      const defended = chess.attackers(cell.square, color).length > 0
      const cheapest = Math.min(...attackers.map((sq) => PIECE_VALUES[chess.get(sq).type] || 100))
      if (!defended || cheapest < PIECE_VALUES[cell.type]) result.push(cell.square)
    }
  }
  return result
}
