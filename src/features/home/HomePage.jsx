import { LESSONS, UNITS } from '../../lessons/index.js'
import { navigate } from '../../router.js'
import { useProgress } from '../../progress/useProgress.js'

export function HomePage() {
  const { progress, shouldSuggestRulesFirst } = useProgress()
  // 建議的起點：第一個還沒完成的入門規則課；全部完成時是第一課。
  const first = LESSONS.find((l) => l.unit === 'rules' && !progress.completed[l.id]) ?? LESSONS[0]
  const started = Object.keys(progress.completed).length > 0
  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-4">
        <h1 className="text-3xl font-black text-slate-900">從零開始學西洋棋</h1>
        <p className="leading-relaxed text-slate-600">
          先看示範，再自己動手走一次。從棋子怎麼走、特殊規則，到新手最常犯的錯誤，一課一課慢慢學。
        </p>
        {first && (
          <button
            type="button"
            onClick={() => navigate(`/lesson/${first.id}`)}
            className="self-start min-h-11 px-6 rounded-xl font-bold bg-emerald-600 text-white hover:bg-emerald-700"
          >
            {started ? `繼續：${first.shortTitle}` : '開始第一課'}
          </button>
        )}
      </section>
      {UNITS.filter((u) => u.lessons.length > 0).map((unit) => (
        <section key={unit.id} className="flex flex-col gap-3">
          <div className="flex flex-wrap items-baseline gap-x-3">
            <h2 className="text-xl font-bold text-slate-900">{unit.title}</h2>
            {unit.id === 'mistakes' && shouldSuggestRulesFirst && <span className="text-sm text-amber-700">建議先完成入門規則</span>}
          </div>
          <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {unit.lessons.map((lesson, i) => {
              const done = Boolean(progress.completed[lesson.id])
              return (
              <li key={lesson.id}>
                <a
                  href={`#/lesson/${lesson.id}`}
                  className="flex items-center gap-3 min-h-11 px-4 py-3 bg-white border border-slate-200 rounded-xl hover:border-emerald-400"
                >
                  <span className="text-sm text-slate-400 w-6">{i + 1}</span>
                  <span className="font-medium flex-1">{lesson.shortTitle}</span>
                  {done && <span className="text-sm font-bold text-emerald-600">✓ 已完成</span>}
                </a>
              </li>
              )
            })}
          </ol>
        </section>
      ))}
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold text-slate-900">實戰練習</h2>
        <a
          href="#/battle"
          className="flex flex-col gap-1 px-4 py-3 bg-white border border-slate-200 rounded-xl hover:border-emerald-400 sm:max-w-md"
        >
          <span className="font-medium">和電腦下一盤</span>
          <span className="text-sm text-slate-500">三種程度的電腦，可以悔棋，也可以標出危險的棋子。</span>
        </a>
      </section>
    </div>
  )
}
