import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import { gameResult, hangingPieces, replay, targetsFrom, undoMoves } from './game.js'

describe('replay', () => {
  it('從走法清單重播出局面', () => {
    expect(replay(['e2e4', 'e7e5']).fen()).toBe(new Chess('rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2').fen())
  })
  it('三次重複局面需要歷史，重播後可以判斷', () => {
    const moves = ['g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1', 'f6g8']
    expect(replay(moves).isThreefoldRepetition()).toBe(true)
  })
})

describe('targetsFrom', () => {
  it('兵走到底線時標記需要升變，四種升變只列一次', () => {
    const chess = new Chess('4k3/P7/8/8/8/8/8/4K3 w - - 0 1')
    expect(targetsFrom(chess, 'a7')).toEqual([{ square: 'a8', needsPromotion: true }])
  })
})

describe('gameResult', () => {
  it('玩家將死電腦是 win，被將死是 loss', () => {
    const mated = new Chess('R5k1/5ppp/8/8/8/8/8/6K1 b - - 0 1')
    expect(gameResult(mated, 'w').result).toBe('win')
    expect(gameResult(mated, 'b').result).toBe('loss')
  })
  it('逼和與子力不足是 draw，進行中是 null', () => {
    expect(gameResult(new Chess('7k/8/6Q1/8/8/8/8/6K1 b - - 0 1'), 'w').result).toBe('draw')
    expect(gameResult(new Chess('7k/8/8/8/8/8/8/6K1 w - - 0 1'), 'w').result).toBe('draw')
    expect(gameResult(new Chess(), 'w')).toBeNull()
  })
})

describe('undoMoves', () => {
  it('執白：退掉玩家的上一步與電腦的回應', () => {
    expect(undoMoves(['e2e4', 'e7e5', 'g1f3', 'b8c6'], 'w')).toEqual(['e2e4', 'e7e5'])
  })
  it('執白：棋局結束在玩家那一步時只退一步', () => {
    expect(undoMoves(['e2e4', 'e7e5', 'g1f3'], 'w')).toEqual(['e2e4', 'e7e5'])
  })
  it('執黑：不會退掉電腦的第一步', () => {
    expect(undoMoves(['e2e4'], 'b')).toEqual(['e2e4'])
    expect(undoMoves(['e2e4', 'e7e5', 'g1f3'], 'b')).toEqual(['e2e4'])
  })
  it('沒有走過棋時不變', () => {
    expect(undoMoves([], 'w')).toEqual([])
  })
})

describe('hangingPieces', () => {
  it('被攻擊又沒有保護的棋子會列出，有保護的不會', () => {
    // 白騎士 c3 被 b4 的黑兵攻擊，有 b2 兵保護但攻擊者比較便宜 → 列出
    // 白主教 f4 被 e5 的黑兵攻擊、g3 兵保護、攻擊者比較便宜 → 列出
    // 白城堡 h1 沒有被攻擊 → 不列出
    const chess = new Chess('4k3/8/8/4p3/1p3B2/2N3P1/1P6/4K2R w - - 0 1')
    expect(hangingPieces(chess, 'w').sort()).toEqual(['c3', 'f4'])
  })
  it('被同價值的棋子攻擊、但有保護時不列出', () => {
    // 白兵 d4 被 e5 的黑兵攻擊，有 c3 的兵保護
    const chess = new Chess('4k3/8/8/4p3/3P4/2P5/8/4K3 w - - 0 1')
    expect(hangingPieces(chess, 'w')).toEqual([])
  })
  it('沒有保護的兵被攻擊時列出', () => {
    const chess = new Chess('4k3/8/8/4p3/3P4/8/8/4K3 w - - 0 1')
    expect(hangingPieces(chess, 'w')).toEqual(['d4'])
  })
})
