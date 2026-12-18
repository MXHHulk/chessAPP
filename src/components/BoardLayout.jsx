// 手機單欄（上：文字，中：棋盤，下：按鈕）；電腦兩欄（左：棋盤 520px，右：文字和按鈕）。
// reserveTop：練習時文字區保留高度，避免訊息變長變短時棋盤上下跳動、手機上點錯格子。
export function BoardLayout({ board, top, bottom, reserveTop = false }) {
  return (
    <div className="grid gap-4 md:gap-x-8 md:grid-cols-[520px_minmax(0,1fr)] md:grid-rows-[auto_1fr] md:items-start">
      <div className={`flex flex-col gap-4 md:col-start-2 md:row-start-1 ${reserveTop ? 'min-h-36 md:min-h-0' : ''}`}>{top}</div>
      <div className="board-container w-full max-w-[560px] mx-auto md:mx-0 md:max-w-none md:col-start-1 md:row-start-1 md:row-span-2">
        {board}
      </div>
      <div className="md:col-start-2 md:row-start-2">{bottom}</div>
    </div>
  )
}

export function Button({ children, onClick, variant = 'primary' }) {
  const styles = {
    primary: 'bg-emerald-600 text-white hover:bg-emerald-700',
    secondary: 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50',
  }
  return (
    <button type="button" onClick={onClick} className={`min-h-11 px-5 rounded-xl font-bold text-sm ${styles[variant]}`}>
      {children}
    </button>
  )
}
