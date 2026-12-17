// 課程驗證腳本（CI 與本機使用）：npm run validate:lessons
// 讀取 src/lessons/*.json，逐課呼叫 src/lesson/validate.js，另外檢查 id 和單元內的 order 不重複。
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { validateLesson } from '../src/lesson/validate.js'

export const LESSONS_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/lessons')

export function runValidation(dir = LESSONS_DIR) {
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')).sort() : []
  const errors = []
  const notes = []
  const demoOnly = []
  const lessons = []
  const ids = new Map()
  const orders = new Map()

  if (files.length === 0) errors.push(`- -: ${dir} 裡沒有任何課程`)

  for (const file of files) {
    const fileName = path.basename(file, '.json')
    let json
    try {
      json = JSON.parse(readFileSync(path.join(dir, file), 'utf8'))
    } catch (e) {
      errors.push(`${fileName} -: JSON parse error ${e.message}`)
      continue
    }
    const result = validateLesson(json, fileName)
    errors.push(...result.errors)
    notes.push(...result.notes)
    lessons.push(fileName)
    if (json?.demoOnly === true) demoOnly.push(fileName)

    if (typeof json?.id === 'string') {
      if (ids.has(json.id)) errors.push(`${json.id} id: 和 ${ids.get(json.id)}.json 重複`)
      else ids.set(json.id, fileName)
    }
    if (typeof json?.unit === 'string' && Number.isInteger(json?.order)) {
      const key = `${json.unit}:${json.order}`
      if (orders.has(key)) errors.push(`${json.id} order: 和 ${orders.get(key)} 在單元 ${json.unit} 中重複`)
      else orders.set(key, json.id)
    }
  }

  return { lessons, errors, notes, demoOnly }
}

const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href
if (isDirectRun) {
  const { lessons, errors, notes, demoOnly } = runValidation()
  if (notes.length > 0) {
    console.log(`提示（${notes.length}）：`)
    for (const n of notes) console.log(`  ${n}`)
  }
  if (errors.length > 0) {
    console.error(`錯誤（${errors.length}）：`)
    for (const e of errors) console.error(`  ${e}`)
  }
  console.log(`共 ${lessons.length} 課；demoOnly：${demoOnly.length} 課${demoOnly.length ? `（${demoOnly.join('、')}）` : ''}；錯誤：${errors.length}`)
  if (errors.length > 0) process.exit(1)
}
