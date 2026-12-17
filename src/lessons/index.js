import { loadLesson } from '../lesson/engine.js'

// 載入 src/lessons/*.json。格式錯誤的課程放進 LOAD_ERRORS，不出現在課程清單。
const modules = import.meta.glob('./*.json', { eager: true })

export const LOAD_ERRORS = []
const loaded = []
for (const [path, mod] of Object.entries(modules)) {
  const fileName = path.replace(/^\.\//, '').replace(/\.json$/, '')
  try {
    loaded.push(loadLesson(mod.default ?? mod, fileName))
  } catch (e) {
    LOAD_ERRORS.push({ file: fileName, message: e.message })
  }
}
if (LOAD_ERRORS.length) console.error('課程載入失敗', LOAD_ERRORS)

const UNIT_TITLES = { rules: '入門規則', mistakes: '新手常犯錯誤' }

export const LESSONS = loaded.sort(
  (a, b) => Object.keys(UNIT_TITLES).indexOf(a.unit) - Object.keys(UNIT_TITLES).indexOf(b.unit) || a.order - b.order,
)

export const UNITS = Object.entries(UNIT_TITLES).map(([id, title]) => ({
  id,
  title,
  lessons: LESSONS.filter((l) => l.unit === id),
}))

export function getLesson(id) {
  return LESSONS.find((l) => l.id === id) ?? null
}

// 同單元的下一課，或下一個單元的第一課；沒有時回傳 null。
export function nextLesson(id) {
  const i = LESSONS.findIndex((l) => l.id === id)
  return i >= 0 && i + 1 < LESSONS.length ? LESSONS[i + 1] : null
}
