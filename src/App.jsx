import { useEffect } from 'react'
import { Layout } from './components/Layout.jsx'
import { BattlePage } from './features/battle/BattlePage.jsx'
import { HomePage } from './features/home/HomePage.jsx'
import { LessonPage } from './features/lesson/LessonPage.jsx'
import { PreviewPage } from './features/preview/PreviewPage.jsx'
import { LOAD_ERRORS } from './lessons/index.js'
import { navigate, useRoute } from './router.js'

export default function App() {
  const route = useRoute()

  useEffect(() => {
    if (route.page === 'notFound') navigate('/', { replace: true })
    window.scrollTo(0, 0)
  }, [route])

  return (
    <Layout>
      {import.meta.env.DEV && LOAD_ERRORS.length > 0 && (
        <div className="mb-4 p-4 bg-red-50 border border-red-300 text-red-800 rounded-xl text-sm">
          <p className="font-bold">課程載入失敗</p>
          <ul className="list-disc pl-5">
            {LOAD_ERRORS.map((e) => <li key={e.file}>{e.file}：{e.message}</li>)}
          </ul>
        </div>
      )}
      {route.page === 'lesson' ? (
        <LessonPage id={route.id} />
      ) : route.page === 'preview' ? (
        <PreviewPage />
      ) : route.page === 'battle' ? (
        <BattlePage />
      ) : (
        <HomePage />
      )}
    </Layout>
  )
}
