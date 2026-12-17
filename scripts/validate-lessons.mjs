// 課程驗證腳本（M0 暫時版）
// M0 還沒有任何課程：src/lessons/ 不存在或沒有 *.json 時印出「0 課」並成功結束。
// M1a 會換成正式版，呼叫 src/lesson/validate.js 檢查每一課。
import { existsSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const lessonsDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/lessons')

const files = existsSync(lessonsDir)
  ? readdirSync(lessonsDir).filter((name) => name.endsWith('.json'))
  : []

if (files.length > 0) {
  console.error(`找到 ${files.length} 個課程檔，但正式的驗證腳本還沒建立（M1a）。`)
  process.exit(1)
}

console.log('0 課')
