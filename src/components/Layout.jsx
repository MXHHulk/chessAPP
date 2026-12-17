export function Layout({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-stone-100 text-slate-800">
      <header className="bg-emerald-950 text-white">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center">
          <a href="#/" className="text-lg font-black tracking-tight min-h-11 flex items-center">
            Chess<span className="text-emerald-400">Academy</span>
          </a>
        </div>
      </header>
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 py-6">{children}</main>
      <footer className="bg-emerald-950 text-white/60 text-xs py-6 px-4 text-center leading-relaxed">
        <p>給朋友的繁體中文西洋棋入門課程。</p>
        <p className="mt-2">
          棋子圖像：Colin M.L. Burnett（Cburnett），取自{' '}
          <a className="underline hover:text-white" href="https://commons.wikimedia.org/wiki/Category:SVG_chess_pieces" target="_blank" rel="noreferrer">
            Wikimedia Commons
          </a>
        </p>
      </footer>
    </div>
  )
}
