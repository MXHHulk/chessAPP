// 課程 JSON 的格式檢查（schema v1）。
// 只檢查欄位、型別和字串格式，不檢查棋局；棋局檢查在 validate.js。
// 規格：docs/designs/chessacademy-v1-lessons.md，Technical Plan §2。

export const UCI_RE = /^[a-h][1-8][a-h][1-8][qrbn]?$/
export const SQUARE_RE = /^[a-h][1-8]$/
export const PIECES = ['K', 'Q', 'R', 'B', 'N', 'P']
export const PROMOTIONS = ['q', 'r', 'b', 'n']
export const UNITS = ['rules', 'mistakes']

const LESSON_KEYS = [
  'schemaVersion', 'id', 'unit', 'order', 'title', 'shortTitle', 'intro',
  'fen', 'playerColor', 'demo', 'demoOnly', 'practice',
]
const DEMO_KEYS = ['move', 'text', 'arrows']
const PRACTICE_KEYS = ['fen', 'instruction', 'movable', 'restrictedText', 'offTopicText', 'start', 'nodes']
const NODE_KEYS = ['prompt', 'accept', 'offTopic']
const ACCEPT_KEYS = ['move', 'feedback', 'reply', 'next']
const OFFTOPIC_KEYS = ['move', 'text', 'consequence']
const PATTERN_KEYS = ['piece', 'to', 'promotion']

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
const isNonEmptyString = (v) => typeof v === 'string' && v.trim() !== ''

export function validateLessonShape(json, fileName) {
  const id = isObject(json) && isNonEmptyString(json.id) ? json.id : (fileName ?? '?')
  const errors = []
  const err = (path, reason) => errors.push(`${id} ${path}: ${reason}`)

  if (!isObject(json)) {
    err('-', '課程必須是 JSON 物件')
    return errors
  }

  const unknownKeys = (obj, allowed, path) => {
    for (const key of Object.keys(obj)) {
      if (!allowed.includes(key)) err(path ? `${path}.${key}` : key, '不認得的欄位')
    }
  }
  const requireString = (obj, key, path) => {
    if (!isNonEmptyString(obj[key])) err(path, '必須是非空字串')
  }
  const checkUci = (value, path) => {
    if (typeof value !== 'string' || !UCI_RE.test(value)) err(path, `不是 UCI 走法：${JSON.stringify(value)}`)
  }
  const checkSquare = (value, path) => {
    if (typeof value !== 'string' || !SQUARE_RE.test(value)) err(path, `不是格子名稱：${JSON.stringify(value)}`)
  }
  const checkPattern = (value, path) => {
    if (typeof value === 'string') {
      checkUci(value, path)
      return
    }
    if (!isObject(value)) {
      err(path, '必須是 UCI 字串或 { piece, to } 物件')
      return
    }
    unknownKeys(value, PATTERN_KEYS, path)
    if (!PIECES.includes(value.piece)) err(`${path}.piece`, `必須是 ${PIECES.join('/')} 之一`)
    checkSquare(value.to, `${path}.to`)
    if (value.promotion !== undefined && !PROMOTIONS.includes(value.promotion)) {
      err(`${path}.promotion`, `必須是 ${PROMOTIONS.join('/')} 之一`)
    }
  }

  unknownKeys(json, LESSON_KEYS, '')

  if (json.schemaVersion !== 1) err('schemaVersion', '必須是 1')
  if (!isNonEmptyString(json.id)) err('id', '必須是非空字串')
  else if (fileName !== undefined && json.id !== fileName) err('id', `必須等於檔名 ${fileName}`)
  if (!UNITS.includes(json.unit)) err('unit', `必須是 ${UNITS.join('/')} 之一`)
  if (!Number.isInteger(json.order) || json.order < 1) err('order', '必須是正整數')
  requireString(json, 'title', 'title')
  requireString(json, 'shortTitle', 'shortTitle')
  requireString(json, 'fen', 'fen')
  if (json.playerColor !== 'w' && json.playerColor !== 'b') err('playerColor', '必須是 w 或 b')

  if (!Array.isArray(json.intro) || json.intro.length === 0) err('intro', '必須是非空陣列')
  else json.intro.forEach((p, i) => { if (!isNonEmptyString(p)) err(`intro[${i}]`, '必須是非空字串') })

  if (!Array.isArray(json.demo) || json.demo.length === 0) err('demo', '必須是非空陣列')
  else {
    json.demo.forEach((step, i) => {
      const path = `demo[${i}]`
      if (!isObject(step)) {
        err(path, '必須是物件')
        return
      }
      unknownKeys(step, DEMO_KEYS, path)
      if (step.move !== null) checkUci(step.move, `${path}.move`)
      requireString(step, 'text', `${path}.text`)
      if (step.arrows !== undefined) {
        if (!Array.isArray(step.arrows)) err(`${path}.arrows`, '必須是陣列')
        else {
          step.arrows.forEach((arrow, j) => {
            if (!Array.isArray(arrow) || arrow.length !== 2) err(`${path}.arrows[${j}]`, '必須是兩個格子名稱')
            else arrow.forEach((sq, k) => checkSquare(sq, `${path}.arrows[${j}][${k}]`))
          })
        }
      }
    })
  }

  const hasPractice = json.practice !== undefined
  if (json.demoOnly !== undefined && json.demoOnly !== true) err('demoOnly', '只能是 true 或省略')
  if (json.demoOnly === true && hasPractice) err('practice', 'demoOnly 的課不能有 practice')
  if (json.demoOnly !== true && !hasPractice) err('practice', '不是 demoOnly 的課必須有 practice')

  if (hasPractice) {
    const p = json.practice
    if (!isObject(p)) err('practice', '必須是物件')
    else {
      unknownKeys(p, PRACTICE_KEYS, 'practice')
      if (p.fen !== undefined) requireString(p, 'fen', 'practice.fen')
      requireString(p, 'instruction', 'practice.instruction')
      requireString(p, 'restrictedText', 'practice.restrictedText')
      requireString(p, 'offTopicText', 'practice.offTopicText')
      requireString(p, 'start', 'practice.start')
      if (!Array.isArray(p.movable)) err('practice.movable', '必須是陣列')
      else p.movable.forEach((sq, i) => checkSquare(sq, `practice.movable[${i}]`))

      if (!isObject(p.nodes) || Object.keys(p.nodes).length === 0) err('practice.nodes', '必須是非空物件')
      else {
        for (const [nodeId, node] of Object.entries(p.nodes)) {
          const path = `practice.nodes.${nodeId}`
          if (!isObject(node)) {
            err(path, '必須是物件')
            continue
          }
          unknownKeys(node, NODE_KEYS, path)
          if (node.prompt !== undefined) requireString(node, 'prompt', `${path}.prompt`)
          if (!Array.isArray(node.accept) || node.accept.length === 0) err(`${path}.accept`, '必須是非空陣列')
          else {
            node.accept.forEach((a, i) => {
              const ap = `${path}.accept[${i}]`
              if (!isObject(a)) {
                err(ap, '必須是物件')
                return
              }
              unknownKeys(a, ACCEPT_KEYS, ap)
              checkPattern(a.move, `${ap}.move`)
              requireString(a, 'feedback', `${ap}.feedback`)
              if (a.next !== null && !isNonEmptyString(a.next)) err(`${ap}.next`, '必須是節點 ID 或 null')
              if (a.next === null && a.reply !== undefined) err(`${ap}.reply`, 'next 是 null 時不能有 reply')
              if (a.next !== null && a.reply === undefined) err(`${ap}.reply`, 'next 不是 null 時必須有 reply')
              if (a.reply !== undefined) checkUci(a.reply, `${ap}.reply`)
            })
          }
          if (node.offTopic !== undefined) {
            if (!Array.isArray(node.offTopic)) err(`${path}.offTopic`, '必須是陣列')
            else {
              node.offTopic.forEach((o, i) => {
                const op = `${path}.offTopic[${i}]`
                if (!isObject(o)) {
                  err(op, '必須是物件')
                  return
                }
                unknownKeys(o, OFFTOPIC_KEYS, op)
                checkPattern(o.move, `${op}.move`)
                requireString(o, 'text', `${op}.text`)
                if (o.consequence !== undefined) checkUci(o.consequence, `${op}.consequence`)
              })
            }
          }
        }
      }
    }
  }

  return errors
}
