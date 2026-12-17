import { describe, expect, it } from 'vitest'
import { validateLessonShape } from './schema.js'
import { base, queenTwoPawns } from './testLessons.js'

const errorsOf = (lesson, fileName = lesson.id) => validateLessonShape(lesson, fileName)

describe('validateLessonShape', () => {
  it('正確的課程沒有錯誤', () => {
    expect(errorsOf(queenTwoPawns())).toEqual([])
  })

  it.each(['schemaVersion', 'id', 'unit', 'order', 'title', 'shortTitle', 'intro', 'fen', 'playerColor', 'demo'])(
    '缺少 %s 時有錯誤',
    (key) => {
      const lesson = queenTwoPawns()
      delete lesson[key]
      expect(errorsOf(lesson, 'queen-two').some((e) => e.includes(key))).toBe(true)
    },
  )

  it('錯誤訊息以 <課程 ID> <欄位路徑>: 開頭', () => {
    const lesson = queenTwoPawns()
    lesson.practice.nodes.start.accept[0].reply = 'xx'
    expect(errorsOf(lesson)).toEqual([expect.stringMatching(/^queen-two practice\.nodes\.start\.accept\[0\]\.reply: /)])
  })

  it('不認得的欄位有錯誤', () => {
    expect(errorsOf({ ...queenTwoPawns(), extra: 1 })).toEqual([expect.stringContaining('extra: 不認得的欄位')])
    const lesson = queenTwoPawns()
    lesson.practice.nodes.start.accept[0].move.from = 'd4'
    expect(errorsOf(lesson)[0]).toContain('accept[0].move.from')
  })

  it('空字串和空陣列有錯誤', () => {
    expect(errorsOf({ ...queenTwoPawns(), title: '  ' })[0]).toContain('title')
    expect(errorsOf({ ...queenTwoPawns(), intro: [] })[0]).toContain('intro')
    expect(errorsOf({ ...queenTwoPawns(), demo: [] })[0]).toContain('demo')
    const lesson = queenTwoPawns()
    lesson.practice.nodes = {}
    expect(errorsOf(lesson)[0]).toContain('practice.nodes')
  })

  it('錯誤的 UCI 字串和格子名稱有錯誤', () => {
    const lesson = queenTwoPawns()
    lesson.demo[0].move = 'e2e9'
    lesson.practice.movable = ['z9']
    const errors = errorsOf(lesson)
    expect(errors.some((e) => e.includes('demo[0].move'))).toBe(true)
    expect(errors.some((e) => e.includes('practice.movable[0]'))).toBe(true)
  })

  it('arrows 每一項必須是兩個格子', () => {
    const lesson = queenTwoPawns()
    lesson.demo[0].arrows = [['a1']]
    expect(errorsOf(lesson)[0]).toContain('demo[0].arrows[0]')
  })

  it('物件形式 MovePattern 的欄位檢查', () => {
    const lesson = queenTwoPawns()
    lesson.practice.nodes.start.accept[0].move = { piece: 'X', to: 'd7', promotion: 'k' }
    const errors = errorsOf(lesson)
    expect(errors.some((e) => e.includes('move.piece'))).toBe(true)
    expect(errors.some((e) => e.includes('move.promotion'))).toBe(true)
  })

  it('demoOnly 和 practice 剛好有一個', () => {
    expect(errorsOf(base())[0]).toContain('practice')
    expect(errorsOf({ ...queenTwoPawns(), demoOnly: true })[0]).toContain('demoOnly 的課不能有 practice')
    expect(errorsOf(base({ demoOnly: true }))).toEqual([])
  })

  it('reply 和 next 的組合', () => {
    const lesson = queenTwoPawns()
    delete lesson.practice.nodes.start.accept[0].reply
    lesson.practice.nodes.one.accept[0].reply = 'b8a8'
    const errors = errorsOf(lesson)
    expect(errors.some((e) => e.includes('start.accept[0].reply: next 不是 null 時必須有 reply'))).toBe(true)
    expect(errors.some((e) => e.includes('one.accept[0].reply: next 是 null 時不能有 reply'))).toBe(true)
  })

  it('id 必須等於檔名；沒給檔名時跳過', () => {
    expect(errorsOf(queenTwoPawns(), 'other')[0]).toContain('必須等於檔名 other')
    expect(validateLessonShape(queenTwoPawns())).toEqual([])
  })
})
