import { useMemo, useState } from 'react'
import { demoFrames } from '../../lesson/engine.js'
import { ChessBoard } from '../../components/ChessBoard.jsx'
import { BoardLayout, Button } from '../../components/BoardLayout.jsx'
import { MessagePanel } from '../../components/MessagePanel.jsx'
import { lastMoveStyles } from '../../components/squareStyles.js'

export function DemoPhase({ lesson, onDone }) {
  const frames = useMemo(() => demoFrames(lesson), [lesson])
  const [index, setIndex] = useState(0)
  const frame = frames[index]
  const last = index === frames.length - 1

  return (
    <BoardLayout
      top={
        <>
          <p className="text-sm text-slate-500">示範 {index + 1} / {frames.length}</p>
          <MessagePanel messages={[{ tone: 'info', text: frame.text }]} />
        </>
      }
      board={
        <ChessBoard
          fen={frame.fen}
          orientation={lesson.playerColor}
          arrows={frame.arrows}
          squareStyles={lastMoveStyles(frame.lastMove)}
        />
      }
      bottom={
        <div className="flex flex-wrap gap-2">
          {last ? (
            <Button onClick={onDone}>{lesson.demoOnly ? '完成' : '開始練習'}</Button>
          ) : (
            <Button onClick={() => setIndex(index + 1)}>下一步</Button>
          )}
          {index > 0 && <Button variant="secondary" onClick={() => setIndex(0)}>重播</Button>}
          {!last && <Button variant="secondary" onClick={onDone}>跳過示範</Button>}
        </div>
      }
    />
  )
}
