import { Chessboard } from 'react-chessboard'

// react-chessboard 4.7.3 的包裝：只用點擊，不能拖曳。
export function ChessBoard({
  fen,
  orientation = 'w',
  width,
  onSquareClick,
  squareStyles,
  arrows,
  animationMs = 300,
  promotionToSquare = null,
  onPromotionSelect,
}) {
  return (
    <Chessboard
      position={fen}
      boardOrientation={orientation === 'b' ? 'black' : 'white'}
      {...(width ? { boardWidth: width } : {})}
      arePiecesDraggable={false}
      onSquareClick={onSquareClick}
      customSquareStyles={squareStyles}
      customArrows={arrows}
      animationDuration={animationMs}
      showPromotionDialog={promotionToSquare !== null}
      promotionToSquare={promotionToSquare ?? undefined}
      onPromotionPieceSelect={(piece) => {
        // 一律回傳 false：回傳 true 時 4.7.3 在點擊模式會把棋子寫進內部局面卻不刪原格棋子。
        onPromotionSelect?.(piece ? piece[1].toLowerCase() : null)
        return false
      }}
    />
  )
}
