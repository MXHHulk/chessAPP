// 課程引擎：一組純函式，不碰 DOM、React 或 localStorage，也不改動傳入的物件。
// 畫面（React）和 CI 驗證（validate.js）使用同一份程式。
// 規格：docs/designs/chessacademy-v1-lessons.md，Technical Plan §3、Detailed Implementation 第 17 項。

import { Chess } from 'chess.js'
import { validateLessonShape } from './schema.js'

const PIECE_LETTER = { K: 'k', Q: 'q', R: 'r', B: 'b', N: 'n', P: 'p' }

export function loadLesson(json, fileName) {
  const errors = validateLessonShape(json, fileName)
  if (errors.length > 0) throw new Error(errors.join('\n'))
  return json
}

// 套用一步 UCI 走法；不合法時回傳 null（chess.js 1.x 會丟出例外）
export function applyUci(chess, uci) {
  try {
    return chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
  } catch {
    return null
  }
}

// 示範畫面：第 i 格是套用 demo[0..i] 的走法之後的局面，配 demo[i] 的文字。
// move 為 null 的步驟只顯示文字。
export function demoFrames(lesson) {
  const chess = new Chess(lesson.fen)
  return lesson.demo.map((step) => {
    let lastMove = null
    if (step.move !== null) {
      if (!applyUci(chess, step.move)) throw new Error(`${lesson.id} 示範走法不合法：${step.move}`)
      lastMove = step.move
    }
    return { fen: chess.fen(), text: step.text, arrows: step.arrows ?? [], lastMove }
  })
}

function practiceFen(lesson) {
  return lesson.practice.fen ?? lesson.fen
}

export function startPractice(lesson) {
  const practice = lesson.practice
  const startFen = practiceFen(lesson)
  const chess = new Chess(startFen)
  let movableNow = practice.movable
  if (movableNow.length === 0) {
    movableNow = []
    for (const row of chess.board()) {
      for (const cell of row) {
        if (cell && cell.color === chess.turn()) movableNow.push(cell.square)
      }
    }
  }
  return {
    lesson,
    startFen,
    moves: [],
    fen: startFen,
    nodeId: practice.start,
    movableNow: [...movableNow],
    prompt: practice.nodes[practice.start].prompt ?? practice.instruction,
  }
}

// 用起始局面加走法紀錄重播，保留歷史（三次重複局面需要）
export function replay(state) {
  const chess = new Chess(state.startFen)
  for (const uci of state.moves) {
    if (!applyUci(chess, uci)) throw new Error(`重播失敗：${uci}`)
  }
  return chess
}

export function gameStatusOf(chess) {
  if (chess.isCheckmate()) return 'checkmate'
  if (chess.isStalemate()) return 'stalemate'
  if (chess.isThreefoldRepetition()) return 'threefold'
  if (chess.isInsufficientMaterial()) return 'insufficient'
  if (chess.isDrawByFiftyMoves()) return 'fifty'
  return 'none'
}

export function selectableSquares(state) {
  const chess = new Chess(state.fen)
  const turn = chess.turn()
  return state.movableNow.filter((sq) => chess.get(sq)?.color === turn)
}

export function targetsFrom(state, square) {
  if (!selectableSquares(state).includes(square)) return []
  const chess = new Chess(state.fen)
  const byTarget = new Map()
  for (const m of chess.moves({ square, verbose: true })) {
    const prev = byTarget.get(m.to)
    byTarget.set(m.to, { square: m.to, needsPromotion: Boolean(prev?.needsPromotion || m.isPromotion()) })
  }
  return [...byTarget.values()]
}

function moveToUci(m) {
  return m.from + m.to + (m.promotion ?? '')
}

// uci 是否和 pattern 相符（只看樣式和棋子種類，不檢查合法性與可選取）
export function matchesPattern(state, pattern, uci) {
  if (typeof pattern === 'string') return pattern === uci
  if (uci.slice(2, 4) !== pattern.to) return false
  const piece = new Chess(state.fen).get(uci.slice(0, 2))
  if (!piece || piece.type !== PIECE_LETTER[pattern.piece]) return false
  if (pattern.promotion !== undefined && uci[4] !== pattern.promotion) return false
  return true
}

// 從可選取的格子出發、和 pattern 相符的所有合法走法（完整 UCI）
export function matchingMoves(state, pattern) {
  const chess = new Chess(state.fen)
  const selectable = new Set(selectableSquares(state))
  return chess
    .moves({ verbose: true })
    .filter((m) => selectable.has(m.from))
    .map(moveToUci)
    .filter((uci) => matchesPattern(state, pattern, uci))
}

// 依 Technical Plan §3 的規則更新 movableNow
function trackPlayerMove(movableNow, move) {
  let next = movableNow.map((sq) => (sq === move.from ? move.to : sq))
  if (move.isKingsideCastle() || move.isQueensideCastle()) {
    const rank = move.from[1]
    const [rookFrom, rookTo] = move.isKingsideCastle() ? [`h${rank}`, `f${rank}`] : [`a${rank}`, `d${rank}`]
    next = next.map((sq) => (sq === rookFrom ? rookTo : sq))
  }
  return next
}

function trackOpponentMove(movableNow, move) {
  // chess.js 的 isCapture() 不包含吃過路兵，所以兩個都要看
  if (!move.isCapture() && !move.isEnPassant()) return movableNow
  const captured = move.isEnPassant() ? move.to[0] + move.from[1] : move.to
  return movableNow.filter((sq) => sq !== captured)
}

function unchanged(state, verdict, text) {
  return {
    verdict, state, afterPlayerFen: null, afterResponseFen: null,
    text, replyMove: null, consequenceMove: null, gameStatus: 'none',
  }
}

export function playMove(state, uci) {
  const practice = state.lesson.practice
  const node = practice.nodes[state.nodeId]
  const from = uci.slice(0, 2)

  if (!selectableSquares(state).includes(from)) return unchanged(state, 'restricted', practice.restrictedText)

  const chess = replay(state)
  const playerMove = applyUci(chess, uci)
  if (!playerMove) return unchanged(state, 'illegal', null)
  const afterPlayerFen = chess.fen()
  const statusAfterPlayer = gameStatusOf(chess)

  const accept = node.accept.find((a) => matchesPattern(state, a.move, uci))
  if (accept) {
    const movableAfterPlayer = trackPlayerMove(state.movableNow, playerMove)
    if (accept.next === null) {
      return {
        verdict: 'complete',
        state: { ...state, moves: [...state.moves, uci], fen: afterPlayerFen, nodeId: null, movableNow: movableAfterPlayer },
        afterPlayerFen, afterResponseFen: null, text: accept.feedback,
        replyMove: null, consequenceMove: null, gameStatus: statusAfterPlayer,
      }
    }
    const replyMove = applyUci(chess, accept.reply)
    if (!replyMove) throw new Error(`${state.lesson.id} 節點 ${state.nodeId}：對手回應 ${accept.reply} 在走完 ${uci} 後不合法`)
    const nextNode = practice.nodes[accept.next]
    return {
      verdict: 'accepted',
      state: {
        ...state,
        moves: [...state.moves, uci, accept.reply],
        fen: chess.fen(),
        nodeId: accept.next,
        movableNow: trackOpponentMove(movableAfterPlayer, replyMove),
        prompt: nextNode?.prompt ?? state.prompt,
      },
      afterPlayerFen, afterResponseFen: chess.fen(), text: accept.feedback,
      replyMove: accept.reply, consequenceMove: null, gameStatus: statusAfterPlayer,
    }
  }

  const offTopic = (node.offTopic ?? []).find((o) => matchesPattern(state, o.move, uci))
  let afterResponseFen = null
  let consequenceMove = null
  if (offTopic?.consequence) {
    if (!applyUci(chess, offTopic.consequence)) {
      throw new Error(`${state.lesson.id} 節點 ${state.nodeId}：後果 ${offTopic.consequence} 在走完 ${uci} 後不合法`)
    }
    afterResponseFen = chess.fen()
    consequenceMove = offTopic.consequence
  }
  return {
    verdict: 'offTopic', state, afterPlayerFen, afterResponseFen,
    text: offTopic?.text ?? practice.offTopicText,
    replyMove: null, consequenceMove, gameStatus: statusAfterPlayer,
  }
}
