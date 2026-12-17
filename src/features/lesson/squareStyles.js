export const LAST_MOVE = { backgroundColor: 'rgba(250, 204, 21, 0.35)' }
export const SELECTED = { backgroundColor: 'rgba(250, 204, 21, 0.6)' }
export const TARGET = { background: 'radial-gradient(circle, rgba(0,0,0,0.25) 22%, transparent 24%)' }
export const CAPTURE_TARGET = { background: 'radial-gradient(circle, transparent 58%, rgba(0,0,0,0.25) 60%)' }
export const DIMMED = { filter: 'grayscale(0.7) brightness(0.75)' }

export function lastMoveStyles(uci) {
  if (!uci) return {}
  return { [uci.slice(0, 2)]: LAST_MOVE, [uci.slice(2, 4)]: LAST_MOVE }
}
