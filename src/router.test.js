import { describe, expect, it } from 'vitest'
import { parseHash } from './router.js'

describe('parseHash', () => {
  it.each([['', 'home'], ['#/', 'home'], ['#/preview', 'preview'], ['#/battle', 'battle'], ['#/abc', 'notFound'], ['#lesson', 'notFound'], ['#/lesson/', 'notFound']])(
    '%s → %s',
    (hash, page) => expect(parseHash(hash).page).toBe(page),
  )
  it('#/lesson/rook → lesson rook', () => {
    expect(parseHash('#/lesson/rook')).toEqual({ page: 'lesson', id: 'rook' })
  })
})
