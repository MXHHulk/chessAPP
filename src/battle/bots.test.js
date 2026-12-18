import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import { chooseMove } from './bots.js'

// 固定的「亂數」：一律挑第一個候選，讓測試結果固定。
const first = () => 0

function seeded(seed) {
  let s = seed
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648
    return s / 2147483648
  }
}

const isLegal = (fen, uci) => new Chess(fen).moves({ verbose: true }).some((m) => m.from + m.to + (m.promotion ?? '') === uci)

describe('chooseMove', () => {
  const START = new Chess().fen()

  it.each([1, 2, 3])('等級 %i 在開局走出合法的一步', (level) => {
    const uci = chooseMove(START, level, seeded(level))
    expect(isLegal(START, uci)).toBe(true)
  })

  it('沒有合法走法時回傳 null', () => {
    expect(chooseMove('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1', 3)).toBeNull()
  })

  it.each([2, 3])('等級 %i 會一步將死', (level) => {
    // 白城堡 a1 走到 a8 將死
    expect(chooseMove('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', level, first)).toBe('a1a8')
  })

  it('等級 2 吃價值最高的棋子', () => {
    // 白騎士 d4 可以吃 b5 的兵或 f5 的皇后
    expect(chooseMove('4k3/8/8/1p3q2/3N4/8/8/4K3 w - - 0 1', 2, first)).toBe('d4f5')
  })

  it('等級 2 會用皇后去吃有保護的兵（不看後果）', () => {
    // 唯一能吃的是皇后吃 e5 的兵，那個兵被 d6 的兵保護
    expect(chooseMove('4k3/8/3p4/4p3/8/8/4Q3/4K3 w - - 0 1', 2, first)).toBe('e2e5')
  })

  it('等級 3 不用皇后去吃有保護的兵', () => {
    expect(chooseMove('4k3/8/3p4/4p3/8/8/4Q3/4K3 w - - 0 1', 3, seeded(7))).not.toBe('e2e5')
  })

  it('等級 3 會把被攻擊的皇后移走', () => {
    // 白皇后 d4 被 c5 的黑兵攻擊
    for (const seed of [1, 2, 3, 4, 5]) {
      const uci = chooseMove('4k3/8/8/2p5/3Q4/8/8/4K3 w - - 0 1', 3, seeded(seed))
      const after = new Chess('4k3/8/8/2p5/3Q4/8/8/4K3 w - - 0 1')
      after.move({ from: uci.slice(0, 2), to: uci.slice(2, 4) })
      const queen = after.board().flat().find((c) => c && c.type === 'q')
      expect(after.isAttacked(queen.square, 'b')).toBe(false)
    }
  })

  it('等級 3 吃沒有保護的棋子', () => {
    // 黑城堡 a5 沒有保護，白主教 d2 可以吃（雙方各留一個兵，避免吃完變成子力不足的和棋）
    expect(chooseMove('4k3/7p/8/r7/8/8/3B3P/4K3 w - - 0 1', 3, first)).toBe('d2a5')
  })

  it('等級 3 領先時不走成逼和', () => {
    // 白皇后 f6 走 g6 會逼和（黑王 h8 沒有合法走法、也沒有被將軍）
    for (const seed of [1, 2, 3, 4, 5]) {
      expect(chooseMove('7k/8/5Q2/8/8/8/8/6K1 w - - 0 1', 3, seeded(seed))).not.toBe('f6g6')
    }
  })

  it('等級 3 落後時願意吃子換成和棋', () => {
    // 白方只剩主教、黑方有城堡；主教吃城堡後是子力不足的和棋，比繼續落後好
    expect(chooseMove('4k3/8/8/r7/8/8/3B4/4K3 w - - 0 1', 3, first)).toBe('d2a5')
  })

  it('等級 3 避開會被一步將死的走法', () => {
    // 白王 g1 前面有 f2 g2 h2 三個兵，黑城堡在 a8。白方走 h2h3 或 g2g3 之外的走法時，Ra1 會將死
    const fen = 'r5k1/5ppp/8/8/8/8/5PPP/6K1 w - - 0 1'
    for (const seed of [1, 2, 3, 4, 5]) {
      const uci = chooseMove(fen, 3, seeded(seed))
      const chess = new Chess(fen)
      chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4) })
      expect(chess.moves({ verbose: true }).some((m) => {
        chess.move(m)
        const mate = chess.isCheckmate()
        chess.undo()
        return mate
      })).toBe(false)
    }
  })
})
