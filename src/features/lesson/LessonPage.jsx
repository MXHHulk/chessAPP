import { useState } from 'react'
import { useProgress } from '../../progress/useProgress.js'
import { getLesson, nextLesson } from '../../lessons/index.js'
import { navigate } from '../../router.js'
import { ChessBoard } from '../../components/ChessBoard.jsx'
import { BoardLayout, Button } from '../../components/BoardLayout.jsx'
import { DemoPhase } from './DemoPhase.jsx'
import { MessagePanel } from '../../components/MessagePanel.jsx'
import { PracticePhase } from './PracticePhase.jsx'

// 「仍然進入」只記在記憶體：之後在第二單元的課程之間切換不再提示，重新整理後會再提示一次。
let acknowledgedRulesFirst = false

export function LessonPage({ id }) {
  const lesson = getLesson(id)
  const { shouldSuggestRulesFirst } = useProgress()
  const [, setAcknowledged] = useState(acknowledgedRulesFirst)
  if (!lesson) {
    return (
      <div className="flex flex-col items-start gap-4">
        <p>找不到這一課。</p>
        <Button onClick={() => navigate('/')}>回首頁</Button>
      </div>
    )
  }
  if (lesson.unit === 'mistakes' && shouldSuggestRulesFirst && !acknowledgedRulesFirst) {
    return (
      <div className="flex flex-col items-start gap-4 bg-white border border-amber-300 rounded-2xl p-6">
        <p className="text-lg font-bold text-amber-800">建議先完成入門規則</p>
        <p className="leading-relaxed">這個單元會用到入門規則裡的走法和規則。先學完規則再來，會比較容易看懂。</p>
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={() => {
              acknowledgedRulesFirst = true
              setAcknowledged(true)
            }}
          >
            仍然進入
          </Button>
          <Button variant="secondary" onClick={() => navigate('/')}>回首頁</Button>
        </div>
      </div>
    )
  }
  // key 讓換課時重設所有狀態
  return <Lesson key={lesson.id} lesson={lesson} />
}

function Lesson({ lesson }) {
  const [phase, setPhaseState] = useState('intro')
  const { markCompleted } = useProgress()
  const setPhase = (next) => {
    if (next === 'complete') markCompleted(lesson.id)
    setPhaseState(next)
  }
  const next = nextLesson(lesson.id)

  let body
  if (phase === 'intro') {
    body = (
      <BoardLayout
        top={<MessagePanel messages={lesson.intro.map((text) => ({ tone: 'info', text }))} />}
        board={<ChessBoard fen={lesson.fen} orientation={lesson.playerColor} />}
        bottom={<Button onClick={() => setPhase('demo')}>開始示範</Button>}
      />
    )
  } else if (phase === 'demo') {
    body = <DemoPhase lesson={lesson} onDone={() => setPhase(lesson.demoOnly ? 'complete' : 'practice')} />
  } else if (phase === 'practice') {
    body = <PracticePhase lesson={lesson} onComplete={() => setPhase('complete')} />
  } else {
    body = (
      <div className="flex flex-col items-start gap-4 bg-white border border-emerald-300 rounded-2xl p-6">
        <p className="text-xl font-bold text-emerald-800">完成「{lesson.shortTitle}」！</p>
        <div className="flex flex-wrap gap-2">
          {next ? (
            <Button onClick={() => navigate(`/lesson/${next.id}`)}>下一課：{next.shortTitle}</Button>
          ) : (
            <Button onClick={() => navigate('/')}>回首頁</Button>
          )}
          <Button variant="secondary" onClick={() => setPhase('intro')}>再上一次</Button>
          {next && <Button variant="secondary" onClick={() => navigate('/')}>回首頁</Button>}
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-black text-slate-900">{lesson.title}</h1>
      {body}
    </div>
  )
}
