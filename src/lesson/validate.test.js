import { describe, expect, it } from 'vitest'
import { validateLesson } from './validate.js'
import { base, oneStep, queenTwoPawns, rookShuffle } from './testLessons.js'

const check = (lesson) => validateLesson(lesson, lesson.id)
const expectError = (lesson, path, text) => {
  const { errors } = check(lesson)
  expect(errors).toContainEqual(expect.stringMatching(new RegExp(`^${lesson.id} ${path.replace(/[.[\]]/g, '\\$&')}: .*${text}`)))
}

describe('validateLesson：正確的課程', () => {
  it('沒有錯誤，並提示在某些局面走不通的 accept', () => {
    const { errors, notes } = check(queenTwoPawns())
    expect(errors).toEqual([])
    expect(notes.some((n) => n.includes('one.accept[0].move') && n.includes('走不通'))).toBe(true)
  })
  it('格式錯誤時只回傳格式錯誤', () => {
    const { errors } = check({ ...queenTwoPawns(), unit: 'x' })
    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain('unit')
  })
})

describe('局面檢查', () => {
  it('缺王', () => expectError(base({ fen: '8/8/8/8/8/8/8/K7 w - - 0 1', demoOnly: true }), 'fen', 'chess.js 無法載入'))
  it('fen 輪走方和 playerColor 不同', () => expectError({ ...queenTwoPawns(), playerColor: 'b' }, 'fen', '輪走的一方'))
  it('practice.fen 輪走方不同', () => {
    const lesson = queenTwoPawns()
    lesson.practice.fen = lesson.fen.replace(' w ', ' b ')
    expectError(lesson, 'practice.fen', '輪走的一方')
  })
  it('不輪走的一方被將軍', () => expectError(base({ fen: 'k7/8/8/8/8/8/8/K6Q w - - 0 1', demoOnly: true }), 'fen', '正被將軍'))
  it('movable 格上沒有玩家棋子', () => {
    const lesson = queenTwoPawns()
    lesson.practice.movable = ['d5']
    expectError(lesson, 'practice.movable[0]', '沒有玩家的棋子')
  })
})

describe('示範檢查', () => {
  it('不合法的示範走法', () => {
    const lesson = queenTwoPawns()
    lesson.demo.push({ move: 'd4e6', text: '騎士走法？' })
    expectError(lesson, 'demo[1].move', '不合法')
  })
  it('升變走法沒帶字母', () => {
    const lesson = base({ fen: '4k3/P7/8/8/8/8/8/4K3 w - - 0 1', demoOnly: true, demo: [{ move: 'a7a8', text: '升變。' }] })
    expectError(lesson, 'demo[0].move', '必須帶棋子字母')
  })
})

describe('劇本走法', () => {
  it('某個局面沒有任何 accept 走得通', () => {
    const lesson = queenTwoPawns()
    lesson.practice.nodes.one.accept = [{ move: { piece: 'Q', to: 'd7' }, feedback: '好。', next: null }]
    expectError(lesson, 'practice.nodes.one', '沒有任何 accept 走得通')
  })
  it('某個 accept 在所有局面都走不通', () => {
    const lesson = queenTwoPawns()
    lesson.practice.nodes.one.accept.push({ move: { piece: 'Q', to: 'h8' }, feedback: '好。', next: null })
    expectError(lesson, 'practice.nodes.one.accept[2].move', '在所有局面都走不通')
  })
  it('accept 起點不可選取', () => {
    const lesson = queenTwoPawns()
    lesson.practice.nodes.start.accept.push({ move: 'a1a2', feedback: '好。', reply: 'a8b8', next: 'one' })
    expectError(lesson, 'practice.nodes.start.accept[2].move', '不是可選取的棋子')
  })
  it('{ piece, to } 有兩顆可選取棋子都能走到', () => {
    const lesson = queenTwoPawns()
    lesson.fen = 'k7/3p4/8/8/3Q2p1/8/8/K2Q4 w - - 0 1'
    lesson.practice.movable = ['d4', 'd1']
    lesson.practice.nodes.start.accept[0].move = { piece: 'Q', to: 'd3' }
    expectError(lesson, 'practice.nodes.start.accept[0].move', '兩顆以上')
  })
  it('字串升變走法沒帶字母', () => {
    const lesson = oneStep({ fen: '4k3/P7/8/8/8/8/8/4K3 w - - 0 1', movable: ['a7'], move: 'a7a8' })
    expectError(lesson, 'practice.nodes.a.accept[0].move', '必須帶棋子字母')
  })
  it('同一節點重複的 accept', () => {
    const lesson = queenTwoPawns()
    lesson.practice.nodes.start.accept.push({ ...lesson.practice.nodes.start.accept[0] })
    expectError(lesson, 'practice.nodes.start.accept[2].move', '重複')
  })
})

describe('對手回應', () => {
  it('不合法的 reply', () => {
    const lesson = queenTwoPawns()
    lesson.practice.nodes.start.accept[0].reply = 'a8a7'
    expectError(lesson, 'practice.nodes.start.accept[0].reply', '不合法')
  })
  it('將死後 next 不是 null', () => {
    const lesson = oneStep({ fen: '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', movable: ['a1'], move: 'a1a8', reply: 'g8h8' })
    expectError(lesson, 'practice.nodes.a.accept[0].next', 'checkmate')
  })
  it('逼和後 next 不是 null', () => {
    const lesson = oneStep({ fen: 'k7/8/1K6/8/8/8/8/2Q5 w - - 0 1', movable: ['c1'], move: 'c1c7', reply: 'a8b8' })
    expectError(lesson, 'practice.nodes.a.accept[0].next', 'stalemate')
  })
  it('對手回應造成三次重複局面', () => {
    expectError(rookShuffle(), 'practice.nodes.n4.accept[0].reply', 'threefold')
  })
})

describe('偏題說明', () => {
  it('offTopic 和 accept 相符', () => {
    const lesson = queenTwoPawns()
    lesson.practice.nodes.start.offTopic = [{ move: 'd4d7', text: '？' }]
    expectError(lesson, 'practice.nodes.start.offTopic[0].move', '和同一節點的 accept 相符')
  })
  it('offTopic 起點不可選取', () => {
    const lesson = queenTwoPawns()
    lesson.practice.nodes.start.offTopic = [{ move: 'a1a2', text: '？' }]
    expectError(lesson, 'practice.nodes.start.offTopic[0].move', '不是可選取的棋子')
  })
  it('不合法的 consequence', () => {
    const lesson = queenTwoPawns()
    lesson.practice.nodes.start.offTopic = [{ move: 'd4d5', text: '？', consequence: 'a8a1' }]
    expectError(lesson, 'practice.nodes.start.offTopic[0].consequence', '不合法')
  })
  it('任何局面都不會出現的 offTopic', () => {
    const lesson = queenTwoPawns()
    lesson.practice.nodes.start.offTopic = [{ move: { piece: 'Q', to: 'h1' }, text: '？' }]
    lesson.practice.nodes.start.offTopic[0].move.to = 'b2'
    lesson.fen = 'k7/3p4/8/8/3Q2p1/2P5/8/K7 w - - 0 1'
    expectError(lesson, 'practice.nodes.start.offTopic[0].move', '不會出現')
  })
})

describe('節點結構', () => {
  it('指向不存在的節點', () => {
    const lesson = queenTwoPawns()
    lesson.practice.nodes.start.accept[0].next = 'nope'
    expectError(lesson, 'practice.nodes.start.accept[0].next', '不存在')
  })
  it('走不到的節點', () => {
    const lesson = queenTwoPawns()
    lesson.practice.nodes.lonely = { accept: [{ move: 'd4d5', feedback: '？', next: null }] }
    expectError(lesson, 'practice.nodes.lonely', '走不到')
  })
  it('迴圈', () => {
    const lesson = queenTwoPawns()
    lesson.practice.nodes.one.accept[0] = { move: { piece: 'Q', to: 'd7' }, feedback: '？', reply: 'b8a8', next: 'start' }
    expectError(lesson, 'practice.nodes', '迴圈')
  })
  it('組合超過上限', async () => {
    const mod = await import('./validate.js')
    expect(mod.MAX_COMBINATIONS).toBe(5000)
  })
})

describe('提示', () => {
  it('文字提到局面裡沒有的格子', () => {
    const lesson = queenTwoPawns()
    lesson.intro = ['看看 h5 這一格。']
    expect(check(lesson).notes.some((n) => n.includes('intro[0]') && n.includes('h5'))).toBe(true)
  })
  it('只會得到預設說明的走法數', () => {
    expect(check(queenTwoPawns()).notes.some((n) => n.includes('practice.nodes.start') && n.includes('預設'))).toBe(true)
  })
})
