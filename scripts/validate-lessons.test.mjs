import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { runValidation } from './validate-lessons.mjs'
import { queenTwoPawns } from '../src/lesson/testLessons.js'

const dirs = []
function tempDir(files) {
  const dir = mkdtempSync(path.join(tmpdir(), 'lessons-'))
  dirs.push(dir)
  for (const [name, content] of Object.entries(files)) {
    writeFileSync(path.join(dir, name), typeof content === 'string' ? content : JSON.stringify(content))
  }
  return dir
}
afterEach(() => {
  while (dirs.length) rmSync(dirs.pop(), { recursive: true, force: true })
})

describe('src/lessons', () => {
  it('所有課程都通過驗證', () => {
    const { lessons, errors } = runValidation()
    expect(errors).toEqual([])
    expect(lessons.length).toBeGreaterThan(0)
  })
})

describe('runValidation', () => {
  it('0 課算錯誤', () => {
    expect(runValidation(tempDir({})).errors).toEqual([expect.stringContaining('沒有任何課程')])
  })
  it('JSON 解析失敗', () => {
    expect(runValidation(tempDir({ 'bad.json': '{' })).errors).toEqual([expect.stringMatching(/^bad -: JSON parse error/)])
  })
  it('重複的 order', () => {
    const a = { ...queenTwoPawns(), id: 'a' }
    const b = { ...queenTwoPawns(), id: 'b' }
    const { errors } = runValidation(tempDir({ 'a.json': a, 'b.json': b }))
    expect(errors).toEqual([expect.stringContaining('b order:')])
  })
  it('檔名和 id 不同時報錯（因此 id 不會重複）', () => {
    const { errors } = runValidation(tempDir({ 'other.json': queenTwoPawns() }))
    expect(errors.some((e) => e.includes('必須等於檔名 other'))).toBe(true)
  })
  it('列出 demoOnly 的課', () => {
    const lesson = { ...queenTwoPawns(), id: 'd', demoOnly: true }
    delete lesson.practice
    expect(runValidation(tempDir({ 'd.json': lesson })).demoOnly).toEqual(['d'])
  })
})
