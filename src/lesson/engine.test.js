import { describe, expect, it } from 'vitest'
import {
  demoFrames, gameStatusOf, loadLesson, matchesPattern, matchingMoves, playMove,
  replay, selectableSquares, startPractice, targetsFrom,
} from './engine.js'
import { base, oneStep, queenTwoPawns, rookShuffle } from './testLessons.js'

const deepFreeze = (o) => {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o)
    Object.values(o).forEach(deepFreeze)
  }
  return o
}

describe('loadLesson', () => {
  it('格式錯誤時丟出包含所有錯誤的 Error', () => {
    expect(() => loadLesson({ ...queenTwoPawns(), unit: 'x' }, 'queen-two')).toThrow(/unit/)
  })
  it('格式正確時回傳課程', () => {
    const lesson = queenTwoPawns()
    expect(loadLesson(lesson, 'queen-two')).toBe(lesson)
  })
})

describe('demoFrames', () => {
  it('每格是套用到這一步為止的局面', () => {
    const lesson = base({
      fen: '4k3/8/8/8/8/8/8/R3K3 w - - 0 1',
      demo: [
        { move: null, text: '開始。' },
        { move: 'a1a5', text: '城堡往上走。', arrows: [['a1', 'a5']] },
      ],
      demoOnly: true,
    })
    const frames = demoFrames(lesson)
    expect(frames).toHaveLength(2)
    expect(frames[0]).toMatchObject({ fen: lesson.fen, lastMove: null, arrows: [] })
    expect(frames[1]).toMatchObject({ lastMove: 'a1a5', text: '城堡往上走。', arrows: [['a1', 'a5']] })
    expect(frames[1].fen.startsWith('4k3/8/8/R7/')).toBe(true)
  })
})

describe('startPractice', () => {
  it('建立起始狀態', () => {
    const state = startPractice(queenTwoPawns())
    expect(state).toMatchObject({ moves: [], nodeId: 'start', movableNow: ['d4'], prompt: '用皇后吃掉兩個兵。' })
  })
  it('movable 是空陣列時填入所有玩家棋子', () => {
    const lesson = queenTwoPawns()
    lesson.practice.movable = []
    expect(startPractice(lesson).movableNow.sort()).toEqual(['a1', 'd4'])
  })
})

describe('MovePattern 比對', () => {
  const state = startPractice(queenTwoPawns())
  it('物件形式只看棋子種類和目標格', () => {
    expect(matchesPattern(state, { piece: 'Q', to: 'd7' }, 'd4d7')).toBe(true)
    expect(matchesPattern(state, { piece: 'R', to: 'd7' }, 'd4d7')).toBe(false)
    expect(matchesPattern(state, { piece: 'Q', to: 'd6' }, 'd4d7')).toBe(false)
  })
  it('字串形式必須完全相同', () => {
    expect(matchesPattern(state, 'd4d7', 'd4d7')).toBe(true)
    expect(matchesPattern(state, 'd4d6', 'd4d7')).toBe(false)
  })
  it('matchingMoves 只列可選取棋子的合法走法', () => {
    expect(matchingMoves(state, { piece: 'Q', to: 'g4' })).toEqual(['d4g4'])
    expect(matchingMoves(state, { piece: 'K', to: 'a2' })).toEqual([])
  })
  it('升變：字串要帶字母，物件沒寫 promotion 時符合任何升變', () => {
    const s = startPractice(oneStep({ fen: '4k3/P7/8/8/8/8/8/4K3 w - - 0 1', movable: ['a7'], move: 'a7a8q' }))
    expect(matchesPattern(s, 'a7a8', 'a7a8q')).toBe(false)
    expect(matchesPattern(s, { piece: 'P', to: 'a8' }, 'a7a8n')).toBe(true)
    expect(matchesPattern(s, { piece: 'P', to: 'a8', promotion: 'q' }, 'a7a8n')).toBe(false)
    expect(matchingMoves(s, { piece: 'P', to: 'a8' }).sort()).toEqual(['a7a8b', 'a7a8n', 'a7a8q', 'a7a8r'])
  })
})

describe('selectableSquares / targetsFrom', () => {
  it('只有可選取的格子有目標', () => {
    const state = startPractice(queenTwoPawns())
    expect(selectableSquares(state)).toEqual(['d4'])
    expect(targetsFrom(state, 'a1')).toEqual([])
    expect(targetsFrom(state, 'd4').map((t) => t.square)).toContain('d7')
  })
  it('升變格只列一次並標成 needsPromotion', () => {
    const s = startPractice(oneStep({ fen: '4k3/P7/8/8/8/8/8/4K3 w - - 0 1', movable: ['a7'], move: 'a7a8q' }))
    expect(targetsFrom(s, 'a7')).toEqual([{ square: 'a8', needsPromotion: true }])
  })
})

describe('playMove', () => {
  it('restricted：點不能動的棋子', () => {
    const state = startPractice(queenTwoPawns())
    const r = playMove(state, 'a1a2')
    expect(r).toMatchObject({ verdict: 'restricted', state, afterPlayerFen: null, afterResponseFen: null, text: '這一課只用皇后。', gameStatus: 'none' })
  })
  it('illegal：不合法的走法', () => {
    const state = startPractice(queenTwoPawns())
    const r = playMove(state, 'd4e6')
    expect(r).toMatchObject({ verdict: 'illegal', state, afterPlayerFen: null, text: null })
  })
  it('accepted：套用玩家走法和對手回應，前進到下一個節點', () => {
    const state = startPractice(queenTwoPawns())
    const r = playMove(state, 'd4d7')
    expect(r.verdict).toBe('accepted')
    expect(r.text).toBe('直走吃兵！')
    expect(r.replyMove).toBe('a8b8')
    expect(r.afterPlayerFen.startsWith('k7/3Q4/')).toBe(true)
    expect(r.afterResponseFen.startsWith('1k6/3Q4/')).toBe(true)
    expect(r.state).toMatchObject({ nodeId: 'one', moves: ['d4d7', 'a8b8'], movableNow: ['d7'], prompt: '再吃掉最後一個兵。' })
  })
  it('兩種順序接到同一個節點，接著都能完成', () => {
    for (const [first, second] of [['d4d7', 'd7g4'], ['d4g4', 'g4d7']]) {
      const s1 = playMove(startPractice(queenTwoPawns()), first).state
      expect(s1.nodeId).toBe('one')
      const r = playMove(s1, second)
      expect(r).toMatchObject({ verdict: 'complete', afterResponseFen: null, text: '全部吃光了！' })
      expect(r.state.nodeId).toBe(null)
    }
  })
  it('offTopic：回傳原狀態和走完後的局面，有專屬說明', () => {
    const state = startPractice(queenTwoPawns())
    const r = playMove(state, 'd4d5')
    expect(r).toMatchObject({ verdict: 'offTopic', state, text: '還沒吃到兵。', afterResponseFen: null })
    expect(r.afterPlayerFen).not.toBe(state.fen)
  })
  it('offTopic：沒有專屬說明時用 offTopicText；consequence 會被套用', () => {
    const lesson = queenTwoPawns()
    lesson.practice.nodes.start.offTopic = [{ move: 'd4e5', text: '這格會被吃。', consequence: 'd7d6' }]
    const state = startPractice(lesson)
    expect(playMove(state, 'd4c3').text).toBe('這樣走是合法的，但不是現在要學的。')
    const r = playMove(state, 'd4e5')
    expect(r).toMatchObject({ verdict: 'offTopic', consequenceMove: 'd7d6', text: '這格會被吃。' })
    expect(r.afterResponseFen).toContain('3p4')
  })
  it('不改動傳入的物件', () => {
    const lesson = deepFreeze(queenTwoPawns())
    const state = deepFreeze(startPractice(lesson))
    expect(() => playMove(state, 'd4d7')).not.toThrow()
    expect(() => playMove(state, 'd4d5')).not.toThrow()
  })
})

describe('movableNow 的追蹤', () => {
  it('入堡時城堡的格子一起更新', () => {
    const lesson = oneStep({ fen: 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', movable: ['e1', 'h1'], move: 'e1g1', reply: 'e8c8' })
    lesson.practice.nodes.b.accept[0].move = { piece: 'K', to: 'h1' }
    const r = playMove(startPractice(lesson), 'e1g1')
    expect(r.state.movableNow.sort()).toEqual(['f1', 'g1'])
  })
  it('長易位時 a 線城堡移到 d 線', () => {
    const lesson = oneStep({ fen: 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', movable: ['e1', 'a1'], move: 'e1c1' })
    const r = playMove(startPractice(lesson), 'e1c1')
    expect(r.state.movableNow.sort()).toEqual(['c1', 'd1'])
  })
  it('被吃過路兵時移除被吃的兵', () => {
    const lesson = oneStep({ fen: '4k3/8/8/8/3p4/8/4P3/7K w - - 0 1', movable: [], move: 'e2e4', reply: 'd4e3' })
    const r = playMove(startPractice(lesson), 'e2e4')
    expect(r.state.movableNow).toEqual(['h1'])
  })
  it('被吃時移除', () => {
    const lesson = oneStep({ fen: '4k3/8/8/8/8/2p5/1P6/7K w - - 0 1', movable: [], move: 'h1g1', reply: 'c3b2' })
    lesson.practice.nodes.b.accept[0].move = { piece: 'K', to: 'h1' }
    const r = playMove(startPractice(lesson), 'h1g1')
    expect(r.state.movableNow).toEqual(['g1'])
  })
  it('升變後格子不變', () => {
    const lesson = oneStep({ fen: '4k3/P7/8/8/8/8/8/4K3 w - - 0 1', movable: ['a7'], move: { piece: 'P', to: 'a8' } })
    const r = playMove(startPractice(lesson), 'a7a8n')
    expect(r.verdict).toBe('complete')
    expect(r.state.movableNow).toEqual(['a8'])
  })
})

describe('歷史與終局', () => {
  it('moves 記錄每一步，重播可以判斷三次重複局面', () => {
    let state = startPractice(rookShuffle())
    for (const uci of ['a1a2', 'a2a1', 'a1a2', 'a2a1']) state = playMove(state, uci).state
    expect(state.moves).toHaveLength(8)
    expect(gameStatusOf(replay(state))).toBe('threefold')
  })
  it('gameStatus 回報將死', () => {
    const lesson = oneStep({ fen: '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', movable: ['a1'], move: 'a1a8' })
    expect(playMove(startPractice(lesson), 'a1a8')).toMatchObject({ verdict: 'complete', gameStatus: 'checkmate' })
  })
})
