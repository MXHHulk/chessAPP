export const STORAGE_KEY = 'chessAPP:v1:progress'

export function emptyProgress() {
  return { version: 1, completed: {} }
}

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

// store 沒有預設值：封鎖儲存空間的瀏覽器在讀 localStorage 時就會丟例外，所以在 try 裡取得。
export function loadProgress(store) {
  try {
    const s = store ?? globalThis.localStorage
    const raw = s.getItem(STORAGE_KEY)
    if (raw == null) return emptyProgress()
    const data = JSON.parse(raw)
    if (!isPlainObject(data) || data.version !== 1 || !isPlainObject(data.completed)) return emptyProgress()
    const completed = {}
    for (const [id, at] of Object.entries(data.completed)) {
      if (typeof at === 'string') completed[id] = at
    }
    return { version: 1, completed }
  } catch {
    return emptyProgress()
  }
}

// 回傳更新後的進度。同一課重複完成時保留第一次的時間；寫入失敗時忽略。
export function markCompleted(id, store, base) {
  const current = base ?? loadProgress(store)
  if (current.completed[id]) return current
  const next = { version: 1, completed: { ...current.completed, [id]: new Date().toISOString() } }
  try {
    const s = store ?? globalThis.localStorage
    s.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // 儲存空間被封鎖或已滿：網站照常運作，只是重新整理後不會記得。
  }
  return next
}

// 「入門規則」目前所有課程都完成時回傳 false。已刪除課程的紀錄不影響判斷。
export function shouldSuggestRulesFirst(progress, units) {
  const rules = units.find((u) => u.id === 'rules')
  if (!rules) return false
  return rules.lessons.some((l) => !progress.completed[l.id])
}
