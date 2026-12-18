import { useEffect, useRef, useState } from 'react'
import { Chess } from 'chess.js'
import { playMove, selectableSquares, startPractice, targetsFrom } from '../../lesson/engine.js'
import { ChessBoard } from '../../components/ChessBoard.jsx'
import { BoardLayout, Button } from '../../components/BoardLayout.jsx'
import { MessagePanel } from '../../components/MessagePanel.jsx'
import { CAPTURE_TARGET, DIMMED, SELECTED, TARGET, lastMoveStyles } from '../../components/squareStyles.js'

const ANIMATION_MS = 300

function initialView(lesson) {
  const practice = startPractice(lesson)
  return {
    practice,
    fen: practice.fen,
    lastMove: null,
    selected: null,
    targets: [],
    promotion: null, // { from, to }
    busy: false, // 對手回應播放中
    offTopic: false, // 偏題說明顯示中，等「知道了」
    completed: false, // 最後一步走完，等「繼續」
    messages: [{ tone: 'info', text: practice.prompt }],
  }
}

export function PracticePhase({ lesson, onComplete }) {
  const [view, setView] = useState(() => initialView(lesson))
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])

  const { practice } = view
  const later = (fn) => {
    clearTimeout(timer.current)
    timer.current = setTimeout(fn, ANIMATION_MS + 100)
  }

  function restart() {
    clearTimeout(timer.current)
    setView(initialView(lesson))
  }

  function play(uci) {
    const r = playMove(practice, uci)
    const base = { selected: null, targets: [], promotion: null, lastMove: uci }
    if (r.verdict === 'accepted') {
      setView((v) => ({ ...v, ...base, fen: r.afterPlayerFen, busy: true, messages: [{ tone: 'good', text: r.text }] }))
      later(() =>
        setView((v) => ({
          ...v,
          practice: r.state,
          fen: r.afterResponseFen,
          lastMove: r.replyMove,
          busy: false,
          messages: [{ tone: 'good', text: r.text }, { tone: 'info', text: r.state.prompt }],
        })),
      )
    } else if (r.verdict === 'complete') {
      setView((v) => ({ ...v, ...base, practice: r.state, fen: r.afterPlayerFen, completed: true, messages: [{ tone: 'good', text: r.text }] }))
    } else if (r.verdict === 'offTopic') {
      const general = practice.lesson.practice.offTopicText
      const messages = [{ tone: 'warn', text: general }]
      if (r.text !== general) messages.push({ tone: 'warn', text: r.text })
      setView((v) => ({ ...v, ...base, fen: r.afterPlayerFen, offTopic: true, busy: Boolean(r.afterResponseFen), messages }))
      if (r.afterResponseFen) {
        later(() => setView((v) => ({ ...v, fen: r.afterResponseFen, lastMove: r.consequenceMove, busy: false })))
      }
    } else {
      setView((v) => ({ ...v, selected: null, targets: [] }))
    }
  }

  function revertOffTopic() {
    clearTimeout(timer.current)
    setView((v) => ({
      ...v,
      fen: v.practice.fen,
      lastMove: null,
      offTopic: false,
      busy: false,
      messages: [{ tone: 'info', text: v.practice.prompt }],
    }))
  }

  function onSquareClick(square) {
    if (view.busy || view.offTopic || view.promotion || view.completed) return
    const target = view.targets.find((t) => t.square === square)
    if (view.selected && target) {
      if (target.needsPromotion) setView((v) => ({ ...v, promotion: { from: v.selected, to: square } }))
      else play(view.selected + square)
      return
    }
    if (selectableSquares(practice).includes(square)) {
      if (view.selected === square) setView((v) => ({ ...v, selected: null, targets: [] }))
      else setView((v) => ({ ...v, selected: square, targets: targetsFrom(practice, square) }))
      return
    }
    const chess = new Chess(practice.fen)
    if (chess.get(square)?.color === chess.turn()) {
      setView((v) => ({
        ...v,
        selected: null,
        targets: [],
        messages: [{ tone: 'warn', text: lesson.practice.restrictedText }, { tone: 'info', text: practice.prompt }],
      }))
      return
    }
    setView((v) => ({ ...v, selected: null, targets: [] }))
  }

  function onPromotionSelect(letter) {
    if (letter) play(view.promotion.from + view.promotion.to + letter)
    else setView((v) => ({ ...v, selected: null, targets: [], promotion: null }))
  }

  const styles = { ...lastMoveStyles(view.lastMove) }
  const idle = !view.busy && !view.offTopic && !view.completed
  if (idle) {
    const chess = new Chess(practice.fen)
    const selectable = selectableSquares(practice)
    for (const row of chess.board()) {
      for (const cell of row) {
        if (cell && cell.color === chess.turn() && !selectable.includes(cell.square)) styles[cell.square] = DIMMED
      }
    }
    if (view.selected) styles[view.selected] = SELECTED
    for (const t of view.targets) styles[t.square] = chess.get(t.square) ? CAPTURE_TARGET : TARGET
  }

  return (
    <BoardLayout
      reserveTop
      top={<MessagePanel messages={view.messages} />}
      board={
        <ChessBoard
          fen={view.fen}
          orientation={lesson.playerColor}
          animationMs={ANIMATION_MS}
          onSquareClick={onSquareClick}
          squareStyles={styles}
          promotionToSquare={view.promotion?.to ?? null}
          onPromotionSelect={onPromotionSelect}
        />
      }
      bottom={
        <div className="flex flex-wrap gap-2">
          {view.offTopic && <Button onClick={revertOffTopic}>知道了</Button>}
          {view.completed && <Button onClick={onComplete}>繼續</Button>}
          {!view.completed && <Button variant="secondary" onClick={restart}>重來</Button>}
        </div>
      }
    />
  )
}
