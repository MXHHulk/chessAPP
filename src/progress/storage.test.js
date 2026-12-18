import { describe, expect, it } from 'vitest'
import { STORAGE_KEY, loadProgress, markCompleted, shouldSuggestRulesFirst } from './storage.js'

function fakeStore(initial) {
  const data = new Map(initial === undefined ? [] : [[STORAGE_KEY, initial]])
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, v),
    data,
  }
}
const EMPTY = { version: 1, completed: {} }

describe('loadProgress', () => {
  it.each([
    ['沒有資料', undefined],
    ['JSON 壞掉', '{'],
    ['版本不認得', JSON.stringify({ version: 2, completed: {} })],
    ['completed 不是物件', JSON.stringify({ version: 1, completed: [] })],
    ['不是物件', JSON.stringify('x')],
  ])('%s → 空進度', (_, raw) => {
    expect(loadProgress(fakeStore(raw))).toEqual(EMPTY)
  })
  it('讀取時丟出例外 → 空進度', () => {
    expect(loadProgress({ getItem: () => { throw new Error('blocked') } })).toEqual(EMPTY)
  })
  it('取得 store 時丟出例外 → 空進度', () => {
    const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('SecurityError') } })
    try {
      expect(loadProgress()).toEqual(EMPTY)
      expect(markCompleted('rook').completed.rook).toBeTypeOf('string')
    } finally {
      if (original) Object.defineProperty(globalThis, 'localStorage', original)
      else delete globalThis.localStorage
    }
  })
  it('讀回已存的進度', () => {
    const store = fakeStore(JSON.stringify({ version: 1, completed: { rook: '2026-01-01T00:00:00.000Z' } }))
    expect(loadProgress(store).completed).toEqual({ rook: '2026-01-01T00:00:00.000Z' })
  })
})

describe('markCompleted', () => {
  it('寫入並回傳新進度', () => {
    const store = fakeStore()
    const p = markCompleted('rook', store)
    expect(p.completed.rook).toBeTypeOf('string')
    expect(loadProgress(store)).toEqual(p)
  })
  it('寫入丟出例外時不出錯，回傳的進度包含這一課', () => {
    const store = { getItem: () => null, setItem: () => { throw new Error('QuotaExceeded') } }
    expect(markCompleted('rook', store).completed.rook).toBeTypeOf('string')
  })
  it('重複完成時保留第一次的時間', () => {
    const store = fakeStore(JSON.stringify({ version: 1, completed: { rook: '2026-01-01T00:00:00.000Z' } }))
    expect(markCompleted('rook', store).completed.rook).toBe('2026-01-01T00:00:00.000Z')
  })
})

describe('shouldSuggestRulesFirst', () => {
  const units = [
    { id: 'rules', lessons: [{ id: 'king' }, { id: 'rook' }] },
    { id: 'mistakes', lessons: [{ id: 'hanging-pieces' }] },
  ]
  const done = (...ids) => ({ version: 1, completed: Object.fromEntries(ids.map((id) => [id, 'x'])) })
  it('第一單元全部完成 → false', () => expect(shouldSuggestRulesFirst(done('king', 'rook'), units)).toBe(false))
  it('少一課 → true', () => expect(shouldSuggestRulesFirst(done('king'), units)).toBe(true))
  it('已刪除的課程 ID 不影響判斷', () => {
    expect(shouldSuggestRulesFirst(done('king', 'rook', 'old-lesson'), units)).toBe(false)
    expect(shouldSuggestRulesFirst(done('king', 'old-lesson'), units)).toBe(true)
  })
})
