import { useCallback, useSyncExternalStore } from 'react'
import { UNITS } from '../lessons/index.js'
import { loadProgress, markCompleted as save, shouldSuggestRulesFirst } from './storage.js'

// 模組層級的進度 store：所有頁面共用；儲存空間被封鎖時，換頁後記憶體中的紀錄仍在。
let current = null
const listeners = new Set()

function getSnapshot() {
  if (current === null) current = loadProgress()
  return current
}

function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function useProgress() {
  const progress = useSyncExternalStore(subscribe, getSnapshot)
  const markCompleted = useCallback((id) => {
    current = save(id, undefined, getSnapshot())
    listeners.forEach((fn) => fn())
  }, [])
  return { progress, markCompleted, shouldSuggestRulesFirst: shouldSuggestRulesFirst(progress, UNITS) }
}
