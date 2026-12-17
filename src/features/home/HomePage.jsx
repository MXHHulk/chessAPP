import { LESSONS, UNITS } from '../../lessons/index.js'
import { navigate } from '../../router.js'

export function HomePage() {
  const first = LESSONS[0]
  // M1b 還沒有進度功能：全部顯示為未完成，第二單元一律顯示建議提示。
  const rulesDone = false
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
            開始第一課
          </button>
        )}
      </section>
      {UNITS.filter((u) => u.lessons.length > 0).map((unit) => (
        <section key={unit.id} className="flex flex-col gap-3">
          <div className="flex flex-wrap items-baseline gap-x-3">
            <h2 className="text-xl font-bold text-slate-900">{unit.title}</h2>
            {unit.id === 'mistakes' && !rulesDone && <span className="text-sm text-amber-700">建議先完成入門規則</span>}
          </div>
          <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {unit.lessons.map((lesson, i) => (
              <li key={lesson.id}>
                <a
                  href={`#/lesson/${lesson.id}`}
                  className="flex items-center gap-3 min-h-11 px-4 py-3 bg-white border border-slate-200 rounded-xl hover:border-emerald-400"
                >
                  <span className="text-sm text-slate-400 w-6">{i + 1}</span>
                  <span className="font-medium">{lesson.shortTitle}</span>
                </a>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  )
}
