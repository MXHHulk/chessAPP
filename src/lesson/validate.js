// 課程驗證：Technical Plan §4 的局面、示範、劇本檢查（errors）和提示（notes）。
// 局面和示範直接用 chess.js；劇本只透過 engine.js 的公開函式走，和畫面使用同一份邏輯。

import { Chess } from 'chess.js'
import { validateLessonShape, SQUARE_RE } from './schema.js'
import {
  applyUci, gameStatusOf, matchingMoves, playMove, replay,
  selectableSquares, startPractice, targetsFrom,
} from './engine.js'

export const MAX_COMBINATIONS = 5000

const fen4 = (fen) => fen.split(' ').slice(0, 4).join(' ')
const other = (color) => (color === 'w' ? 'b' : 'w')

function loadFen(fen) {
  try {
    return new Chess(fen)
  } catch (e) {
    return e
  }
}

// 目前局面在走法紀錄中出現的次數（含目前這一次）
function repetitionCount(state) {
  const chess = new Chess(state.startFen)
  const target = fen4(state.fen)
  let count = fen4(chess.fen()) === target ? 1 : 0
  for (const uci of state.moves) {
    applyUci(chess, uci)
    if (fen4(chess.fen()) === target) count++
  }
  return count
}

function isPromotionWithoutLetter(chess, uci) {
  if (uci.length !== 4) return false
  const piece = chess.get(uci.slice(0, 2))
  const rank = uci[3]
  return piece?.type === 'p' && (rank === '8' || rank === '1')
}

export function validateLesson(json, fileName) {
  const shapeErrors = validateLessonShape(json, fileName)
  if (shapeErrors.length > 0) return { errors: shapeErrors, notes: [] }

  const id = json.id
  const errors = []
  const notes = []
  const err = (path, reason) => errors.push(`${id} ${path}: ${reason}`)
  const note = (path, text) => notes.push(`${id} ${path}: ${text}`)

  // ---- 局面檢查 ----
  const checkPosition = (fen, path) => {
    const chess = loadFen(fen)
    if (chess instanceof Error) {
      err(path, `chess.js 無法載入：${chess.message}`)
      return null
    }
    if (chess.turn() !== json.playerColor) err(path, `輪走的一方是 ${chess.turn()}，必須等於 playerColor ${json.playerColor}`)
    const notToMove = other(chess.turn())
    const [king] = chess.findPiece({ type: 'k', color: notToMove })
    if (king && chess.isAttacked(king, chess.turn())) err(path, '不輪走的一方正被將軍，這不是合法局面')
    return chess
  }

  const lessonChess = checkPosition(json.fen, 'fen')
  const practice = json.practice
  let practiceChess = null
  if (practice) {
    practiceChess = practice.fen !== undefined ? checkPosition(practice.fen, 'practice.fen') : lessonChess
    if (practiceChess) {
      practice.movable.forEach((sq, i) => {
        if (practiceChess.get(sq)?.color !== json.playerColor) err(`practice.movable[${i}]`, `${sq} 上沒有玩家的棋子`)
      })
    }
  }
  if (!lessonChess) return { errors, notes }

  // ---- 示範檢查 ----
  const demoChess = new Chess(json.fen)
  for (const [i, step] of json.demo.entries()) {
    if (step.move === null) continue
    if (isPromotionWithoutLetter(demoChess, step.move)) {
      err(`demo[${i}].move`, `升變走法必須帶棋子字母：${step.move}`)
      break
    }
    if (!applyUci(demoChess, step.move)) {
      err(`demo[${i}].move`, `不合法的走法：${step.move}`)
      break
    }
  }

  // ---- 文字中提到的格子 ----
  const mentioned = new Set()
  const collectSquares = (fen) => {
    const c = loadFen(fen)
    if (c instanceof Error) return
    for (const row of c.board()) for (const cell of row) if (cell) mentioned.add(cell.square)
  }
  const collectPattern = (p) => {
    if (typeof p === 'string') {
      mentioned.add(p.slice(0, 2))
      mentioned.add(p.slice(2, 4))
    } else mentioned.add(p.to)
  }
  collectSquares(json.fen)
  for (const step of json.demo) {
    if (step.move) collectPattern(step.move)
    for (const [a, b] of step.arrows ?? []) {
      mentioned.add(a)
      mentioned.add(b)
    }
  }

  if (!practice || !practiceChess || errors.length > 0) {
    checkTextSquares(json, mentioned, note)
    return { errors, notes }
  }
  collectSquares(practiceFen(json))

  // ---- 劇本結構：節點圖 ----
  const nodes = practice.nodes
  if (!nodes[practice.start]) {
    err('practice.start', `節點 ${practice.start} 不存在`)
    return { errors, notes }
  }
  for (const [nodeId, node] of Object.entries(nodes)) {
    node.accept.forEach((a, i) => {
      collectPattern(a.move)
      if (a.reply) collectPattern(a.reply)
      if (a.next !== null && !nodes[a.next]) err(`practice.nodes.${nodeId}.accept[${i}].next`, `節點 ${a.next} 不存在`)
    })
    for (const o of node.offTopic ?? []) {
      collectPattern(o.move)
      if (o.consequence) collectPattern(o.consequence)
    }
    const seen = new Set()
    node.accept.forEach((a, i) => {
      const key = JSON.stringify(a.move)
      if (seen.has(key)) err(`practice.nodes.${nodeId}.accept[${i}].move`, '同一個節點裡有重複的走法')
      seen.add(key)
    })
  }
  checkTextSquares(json, mentioned, note)
  if (errors.length > 0) return { errors, notes }

  const reachable = new Set()
  const visiting = new Set()
  let hasCycle = false
  const dfs = (nodeId) => {
    if (visiting.has(nodeId)) {
      hasCycle = true
      return
    }
    if (reachable.has(nodeId)) return
    visiting.add(nodeId)
    reachable.add(nodeId)
    for (const a of nodes[nodeId].accept) if (a.next !== null) dfs(a.next)
    visiting.delete(nodeId)
  }
  dfs(practice.start)
  if (hasCycle) err('practice.nodes', '節點之間有迴圈')
  for (const nodeId of Object.keys(nodes)) {
    if (!reachable.has(nodeId)) err(`practice.nodes.${nodeId}`, '從 start 走不到這個節點')
  }
  if (errors.length > 0) return { errors, notes }

  // ---- 劇本走法：以「節點＋局面」為單位走遍 ----
  const acceptWorks = new Map() // "node:i" -> 走得通的組合數
  const acceptFails = new Map() // "node:i" -> 走不通的組合數
  const offTopicWorks = new Map()
  const defaultOnly = new Map() // node -> 只得到預設說明的走法數（取最大）
  const visited = new Set()
  let tooMany = false

  const walk = (state) => {
    if (tooMany) return
    const key = `${state.nodeId}|${fen4(state.fen)}|${repetitionCount(state)}`
    if (visited.has(key)) return
    visited.add(key)
    if (visited.size > MAX_COMBINATIONS) {
      err('practice', `「節點＋局面」組合超過 ${MAX_COMBINATIONS} 個，請拆課或簡化劇本`)
      tooMany = true
      return
    }

    const node = nodes[state.nodeId]
    const path = `practice.nodes.${state.nodeId}`
    const where = `（局面 ${fen4(state.fen)}）`
    const selectable = new Set(selectableSquares(state))
    const chessNow = new Chess(state.fen)
    const accepted = new Set()
    let anyWorks = false
    const children = []

    node.accept.forEach((a, i) => {
      const ap = `${path}.accept[${i}]`
      const k = `${state.nodeId}:${i}`
      if (typeof a.move === 'string' && isPromotionWithoutLetter(chessNow, a.move)) {
        err(`${ap}.move`, `升變走法必須帶棋子字母：${a.move}`)
        return
      }
      const moves = matchingMoves(state, a.move)
      if (typeof a.move === 'string' && moves.length === 0) {
        const piece = chessNow.get(a.move.slice(0, 2))
        if (piece?.color === json.playerColor && !selectable.has(a.move.slice(0, 2))) {
          err(`${ap}.move`, `起點 ${a.move.slice(0, 2)} 不是可選取的棋子${where}`)
          return
        }
      }
      if (moves.length === 0) {
        acceptFails.set(k, (acceptFails.get(k) ?? 0) + 1)
        return
      }
      if (typeof a.move !== 'string') {
        const origins = new Set(moves.map((m) => m.slice(0, 2)))
        if (origins.size > 1) {
          err(`${ap}.move`, `有兩顆以上可選取的棋子都能走到 ${a.move.to}（${[...origins].join('、')}），請改寫成完整 UCI${where}`)
          return
        }
      }
      acceptWorks.set(k, (acceptWorks.get(k) ?? 0) + 1)
      anyWorks = true

      for (const uci of moves) {
        if (accepted.has(uci)) continue // 前面的 accept 已經接住這一步
        accepted.add(uci)
        const target = targetsFrom(state, uci.slice(0, 2)).find((t) => t.square === uci.slice(2, 4))
        if (!target) {
          err(`${ap}.move`, `${uci} 不在 targetsFrom 的結果裡${where}`)
          continue
        }
        if (target.needsPromotion !== (uci.length === 5)) {
          err(`${ap}.move`, `${uci} 的升變標記不一致${where}`)
          continue
        }
        if (a.next !== null) {
          const probe = replay(state)
          applyUci(probe, uci)
          const status = gameStatusOf(probe)
          if (status !== 'none') {
            err(`${ap}.next`, `${uci} 造成終局（${status}），next 必須是 null${where}`)
            continue
          }
        }
        let result
        try {
          result = playMove(state, uci)
        } catch (e) {
          err(`${ap}.reply`, `${e.message}${where}`)
          continue
        }
        if (a.next === null) {
          if (result.verdict !== 'complete') err(`${ap}.move`, `${uci} 應該完成課程，結果是 ${result.verdict}${where}`)
          continue
        }
        if (result.verdict !== 'accepted') {
          err(`${ap}.move`, `${uci} 的結果是 ${result.verdict}，應該是 accepted${where}`)
          continue
        }
        const afterReply = replay(result.state)
        if (gameStatusOf(afterReply) !== 'none') {
          err(`${ap}.reply`, `對手回應 ${a.reply} 造成終局（${gameStatusOf(afterReply)}），玩家無法繼續${where}`)
          continue
        }
        children.push(result.state)
      }
    })

    if (!anyWorks) err(path, `這個局面沒有任何 accept 走得通，玩家會卡住${where}`)

    let defaultCount = 0
    for (const m of chessNow.moves({ verbose: true })) {
      if (!selectable.has(m.from)) continue
      const uci = moveToUciVerbose(m)
      if (accepted.has(uci)) continue
      const oi = (node.offTopic ?? []).findIndex((o) => matchingMoves(state, o.move).includes(uci))
      if (oi === -1) {
        defaultCount++
        continue
      }
      const o = node.offTopic[oi]
      offTopicWorks.set(`${state.nodeId}:${oi}`, true)
      if (o.consequence) {
        const c = replay(state)
        applyUci(c, uci)
        if (!applyUci(c, o.consequence)) err(`${path}.offTopic[${oi}].consequence`, `${o.consequence} 在 ${uci} 之後不合法${where}`)
      }
    }
    ;(node.offTopic ?? []).forEach((o, oi) => {
      const moves = matchingMoves(state, o.move)
      if (moves.some((uci) => accepted.has(uci))) {
        err(`${path}.offTopic[${oi}].move`, `和同一節點的 accept 相符${where}`)
      }
      if (typeof o.move === 'string' && moves.length === 0) {
        const piece = chessNow.get(o.move.slice(0, 2))
        if (piece?.color === json.playerColor && !selectable.has(o.move.slice(0, 2))) {
          err(`${path}.offTopic[${oi}].move`, `起點 ${o.move.slice(0, 2)} 不是可選取的棋子${where}`)
        }
      }
    })
    defaultOnly.set(state.nodeId, Math.max(defaultOnly.get(state.nodeId) ?? 0, defaultCount))

    for (const child of children) walk(child)
  }

  walk(startPractice(json))
  if (tooMany) return { errors, notes }

  for (const [nodeId, node] of Object.entries(nodes)) {
    node.accept.forEach((a, i) => {
      const k = `${nodeId}:${i}`
      if (!acceptWorks.has(k)) err(`practice.nodes.${nodeId}.accept[${i}].move`, '在所有局面都走不通')
      else if (acceptFails.has(k)) note(`practice.nodes.${nodeId}.accept[${i}].move`, `在 ${acceptFails.get(k)} 個局面走不通，請確認這是故意的`)
    })
    ;(node.offTopic ?? []).forEach((o, i) => {
      if (!offTopicWorks.has(`${nodeId}:${i}`)) err(`practice.nodes.${nodeId}.offTopic[${i}].move`, '在任何局面都不會出現')
    })
    const d = defaultOnly.get(nodeId) ?? 0
    if (d > 0) note(`practice.nodes.${nodeId}`, `有 ${d} 種走法只會得到預設的 offTopicText`)
  }

  return { errors, notes }
}

function practiceFen(json) {
  return json.practice.fen ?? json.fen
}

function moveToUciVerbose(m) {
  return m.from + m.to + (m.promotion ?? '')
}

function checkTextSquares(json, mentioned, note) {
  const texts = [
    ['title', json.title], ['shortTitle', json.shortTitle],
    ...json.intro.map((t, i) => [`intro[${i}]`, t]),
    ...json.demo.map((s, i) => [`demo[${i}].text`, s.text]),
  ]
  const p = json.practice
  if (p) {
    texts.push(['practice.instruction', p.instruction], ['practice.restrictedText', p.restrictedText], ['practice.offTopicText', p.offTopicText])
    for (const [nodeId, node] of Object.entries(p.nodes)) {
      if (node.prompt) texts.push([`practice.nodes.${nodeId}.prompt`, node.prompt])
      node.accept.forEach((a, i) => texts.push([`practice.nodes.${nodeId}.accept[${i}].feedback`, a.feedback]))
      ;(node.offTopic ?? []).forEach((o, i) => texts.push([`practice.nodes.${nodeId}.offTopic[${i}].text`, o.text]))
    }
  }
  for (const [path, text] of texts) {
    for (const match of text.matchAll(/(?<![a-z])[a-h][1-8](?![0-9])/g)) {
      const sq = match[0]
      if (SQUARE_RE.test(sq) && !mentioned.has(sq)) note(path, `文字提到 ${sq}，但局面、走法和箭頭裡都沒有這一格`)
    }
  }
}
