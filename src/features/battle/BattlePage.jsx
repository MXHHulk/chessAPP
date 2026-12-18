import { useEffect, useMemo, useRef, useState } from 'react'
import { LEVELS, chooseMove } from '../../battle/bots.js'
import { gameResult, hangingPieces, replay, targetsFrom, undoMoves } from '../../battle/game.js'
import { ChessBoard } from '../../components/ChessBoard.jsx'
import { BoardLayout, Button } from '../../components/BoardLayout.jsx'
import { MessagePanel } from '../../components/MessagePanel.jsx'
import { CAPTURE_TARGET, SELECTED, TARGET, lastMoveStyles } from '../../components/squareStyles.js'

const ANIMATION_MS = 300
const BOT_DELAY_MS = 500 // 電腦「思考」的時間，讓玩家看得到自己那一步
const HANGING = { boxShadow: 'inset 0 0 0 4px rgba(220, 38, 38, 0.85)' }
const COLOR_CHOICES = [
  { id: 'w', label: '白方（先走）' },
  { id: 'b', label: '黑方' },
  { id: 'random', label: '隨機' },
]

export function BattlePage() {
  const [game, setGame] = useState(null) // { level, player, id }
  const [choice, setChoice] = useState({ level: 1, color: 'w' }) // 「再下一盤」時沿用上一次的選擇
  if (!game) {
    return (
      <SetupScreen
        initial={choice}
        onStart={(c) => {
          setChoice(c)
          const player = c.color === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : c.color
          setGame({ level: c.level, player, id: Date.now() })
        }}
      />
    )
  }
  return <Game key={game.id} level={game.level} player={game.player} onNewGame={() => setGame(null)} />
}

function SetupScreen({ initial, onStart }) {
  const [level, setLevel] = useState(initial.level)
  const [color, setColor] = useState(initial.color)
  const start = () => onStart({ level, color })
  return (
    <div className="flex flex-col gap-6 max-w-xl">
      <section className="flex flex-col gap-2">
        <h1 className="text-2xl font-black text-slate-900">和電腦下一盤</h1>
        <p className="leading-relaxed text-slate-600">把課程裡學到的規則實際用一次。可以悔棋，也可以讓棋盤標出被攻擊又沒有保護的棋子。</p>
      </section>
      <fieldset className="flex flex-col gap-2">
        <legend className="font-bold text-slate-900 mb-2">對手</legend>
        {LEVELS.map((l) => (
          <label
            key={l.id}
            className={`flex gap-3 p-4 rounded-xl border bg-white cursor-pointer ${level === l.id ? 'border-emerald-500 ring-2 ring-emerald-200' : 'border-slate-200'}`}
          >
            <input type="radio" name="level" className="mt-1 accent-emerald-600" checked={level === l.id} onChange={() => setLevel(l.id)} />
            <span>
              <span className="font-bold">{l.id}. {l.name}</span>
              <span className="block text-sm text-slate-600">{l.description}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <fieldset className="flex flex-col gap-2">
        <legend className="font-bold text-slate-900 mb-2">你執</legend>
        <div className="flex flex-wrap gap-2">
          {COLOR_CHOICES.map((c) => (
            <label
              key={c.id}
              className={`min-h-11 px-4 flex items-center gap-2 rounded-xl border bg-white cursor-pointer ${color === c.id ? 'border-emerald-500 ring-2 ring-emerald-200' : 'border-slate-200'}`}
            >
              <input type="radio" name="color" className="accent-emerald-600" checked={color === c.id} onChange={() => setColor(c.id)} />
              {c.label}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <Button onClick={start}>開始對局</Button>
      </div>
    </div>
  )
}

function Game({ level, player, onNewGame }) {
  const [moves, setMoves] = useState([])
  const [selected, setSelected] = useState(null)
  const [promotion, setPromotion] = useState(null) // { from, to }
  const [showHints, setShowHints] = useState(true)
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])

  const chess = useMemo(() => replay(moves), [moves])
  const result = gameResult(chess, player)
  const botTurn = !result && chess.turn() !== player
  const levelName = LEVELS.find((l) => l.id === level).name

  // 輪到電腦時，延遲一下再走。
  useEffect(() => {
    if (!botTurn) return
    timer.current = setTimeout(() => {
      const uci = chooseMove(chess.fen(), level)
      if (uci) setMoves((m) => [...m, uci])
    }, BOT_DELAY_MS)
    return () => clearTimeout(timer.current)
  }, [botTurn, chess, level])

  const targets = selected ? targetsFrom(chess, selected) : []

  function play(uci) {
    setSelected(null)
    setPromotion(null)
    setMoves((m) => [...m, uci])
  }

  function onSquareClick(square) {
    if (botTurn || result || promotion) return
    const target = targets.find((t) => t.square === square)
    if (selected && target) {
      if (target.needsPromotion) setPromotion({ from: selected, to: square })
      else play(selected + square)
      return
    }
    const piece = chess.get(square)
    if (piece && piece.color === player && square !== selected) setSelected(square)
    else setSelected(null)
  }

  function onPromotionSelect(letter) {
    if (letter) play(promotion.from + promotion.to + letter)
    else {
      setPromotion(null)
      setSelected(null)
    }
  }

  function undo() {
    clearTimeout(timer.current)
    setSelected(null)
    setPromotion(null)
    setMoves((m) => undoMoves(m, player))
  }

  const hanging = showHints && !result ? hangingPieces(chess, player) : []
  const messages = []
  if (result) {
    messages.push({ tone: result.result === 'win' ? 'good' : result.result === 'loss' ? 'warn' : 'info', text: result.text })
  } else if (botTurn) {
    messages.push({ tone: 'info', text: '電腦思考中…' })
  } else {
    messages.push({ tone: 'info', text: chess.inCheck() ? '你被將軍了！先解除將軍。' : '輪到你走。' })
    if (hanging.length > 0) messages.push({ tone: 'warn', text: '紅框的棋子被攻擊，而且沒有足夠的保護。' })
  }

  const lastMove = moves[moves.length - 1] ?? null
  const styles = { ...lastMoveStyles(lastMove) }
  for (const sq of hanging) styles[sq] = { ...styles[sq], ...HANGING }
  if (selected) styles[selected] = SELECTED
  for (const t of targets) styles[t.square] = chess.get(t.square) ? CAPTURE_TARGET : TARGET

  const canUndo = undoMoves(moves, player).length < moves.length

  return (
    <BoardLayout
      reserveTop
      top={
        <>
          <p className="text-sm text-slate-500">
            對手：{levelName}{" · "}你執{player === 'w' ? '白' : '黑'}
          </p>
          <MessagePanel messages={messages} />
        </>
      }
      board={
        <ChessBoard
          fen={chess.fen()}
          orientation={player}
          animationMs={ANIMATION_MS}
          onSquareClick={onSquareClick}
          squareStyles={styles}
          promotionToSquare={promotion?.to ?? null}
          onPromotionSelect={onPromotionSelect}
        />
      }
      bottom={
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            {canUndo && <Button variant="secondary" onClick={undo}>悔棋</Button>}
            <Button variant={result ? 'primary' : 'secondary'} onClick={onNewGame}>{result ? '再下一盤' : '重新開始'}</Button>
          </div>
          <label className="flex items-center gap-2 min-h-11 text-sm text-slate-700 cursor-pointer">
            <input type="checkbox" className="w-5 h-5 accent-emerald-600" checked={showHints} onChange={(e) => setShowHints(e.target.checked)} />
            標出被攻擊又沒有保護的棋子
          </label>
        </div>
      }
    />
  )
}
