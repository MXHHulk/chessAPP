import { LESSONS, LOAD_ERRORS } from '../../lessons/index.js'
import { ChessBoard } from '../../components/ChessBoard.jsx'

// 作者審閱用：列出每一課的所有文字和劇本。首頁沒有連結，網址是 #/preview。
const fmtMove = (m) => (typeof m === 'string' ? m : `${m.piece} → ${m.to}${m.promotion ? `=${m.promotion}` : ''}`)

function Field({ label, children }) {
  if (children == null || children === '') return null
  return (
    <div className="text-sm leading-relaxed">
      <span className="font-bold text-slate-500">{label}：</span>
      {children}
    </div>
  )
}

function Mono({ children }) {
  return <code className="px-1 rounded bg-slate-100 text-slate-700">{children}</code>
}

function LessonPreview({ lesson }) {
  const p = lesson.practice
  return (
    <article id={lesson.id} className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col gap-3">
      <h2 className="text-lg font-bold">
        {lesson.title} <span className="text-sm font-normal text-slate-500">（{lesson.id}，{lesson.unit} #{lesson.order}）</span>
      </h2>
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="shrink-0">
          <ChessBoard fen={lesson.fen} orientation={lesson.playerColor} width={200} />
        </div>
        <div className="flex flex-col gap-1">
          {lesson.intro.map((t, i) => <p key={i} className="text-sm leading-relaxed">{t}</p>)}
        </div>
      </div>
      <section>
        <h3 className="font-bold">示範</h3>
        <ol className="list-decimal pl-6 flex flex-col gap-1">
          {lesson.demo.map((d, i) => (
            <li key={i} className="text-sm leading-relaxed">
              {d.move && <Mono>{d.move}</Mono>} {d.text}
              {d.arrows?.length > 0 && <span className="text-slate-500">（箭頭：{d.arrows.map((a) => a.join('→')).join('、')}）</span>}
            </li>
          ))}
        </ol>
      </section>
      {lesson.demoOnly ? (
        <p className="text-sm text-slate-500">只有示範，沒有練習。</p>
      ) : (
        <section className="flex flex-col gap-2">
          <h3 className="font-bold">練習</h3>
          {p.fen && <Field label="練習局面"><Mono>{p.fen}</Mono></Field>}
          <Field label="指示">{p.instruction}</Field>
          <Field label="可動的棋子">{p.movable.length ? p.movable.join('、') : '全部'}</Field>
          <Field label="點到不能動的棋子">{p.restrictedText}</Field>
          <Field label="偏題預設說明">{p.offTopicText}</Field>
          {Object.entries(p.nodes).map(([nodeId, node]) => (
            <div key={nodeId} className="border-l-4 border-emerald-200 pl-3 flex flex-col gap-1">
              <p className="font-bold text-sm">
                節點 <Mono>{nodeId}</Mono>{nodeId === p.start && '（起點）'}
              </p>
              <Field label="提示">{node.prompt}</Field>
              {node.accept.map((a, i) => (
                <p key={i} className="text-sm leading-relaxed">
                  ✓ <Mono>{fmtMove(a.move)}</Mono> {a.feedback}
                  {a.reply && <> 對手 <Mono>{a.reply}</Mono></>}
                  {' → '}{a.next === null ? '完成' : <Mono>{a.next}</Mono>}
                </p>
              ))}
              {(node.offTopic ?? []).map((o, i) => (
                <p key={i} className="text-sm leading-relaxed text-amber-800">
                  ✗ <Mono>{fmtMove(o.move)}</Mono> {o.text}
                  {o.consequence && <> 後果 <Mono>{o.consequence}</Mono></>}
                </p>
              ))}
            </div>
          ))}
        </section>
      )}
    </article>
  )
}

export function PreviewPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-black">課程預覽（{LESSONS.length} 課）</h1>
      {LOAD_ERRORS.length > 0 && (
        <div className="p-4 bg-red-50 border border-red-300 text-red-800 rounded-xl text-sm">
          {LOAD_ERRORS.map((e) => <p key={e.file}>{e.file}：{e.message}</p>)}
        </div>
      )}
      <nav className="flex flex-wrap gap-2 text-sm">
        {LESSONS.map((l) => (
          <a key={l.id} href={`#/preview`} onClick={(e) => { e.preventDefault(); document.getElementById(l.id)?.scrollIntoView() }} className="underline min-h-11 flex items-center">
            {l.shortTitle}
          </a>
        ))}
      </nav>
      {LESSONS.map((l) => <LessonPreview key={l.id} lesson={l} />)}
    </div>
  )
}
