import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { Script } from 'node:vm'

const read = (file) => readFileSync(file, 'utf8').trim()
const html = read('dist/index.html')

test('The standalone game includes the full license, styles and compiled scripts', () => {
  assert.ok(html.includes(read('LICENSE')))
  assert.ok(html.includes(read('src/style.css')))
  const code = html.match(/<script>([\s\S]*?)<\/script>/)?.[1]
  assert.ok(code, 'missing inline game')
  for (const name of ['sky', 'sprites', 'run', 'soundtrack', 'cabinet', 'arcade']) {
    assert.ok(code.includes(read('dist/' + name + '.js')), 'missing ' + name)
  }
  assert.doesNotThrow(() => new Script(code))
})

test('The release needs no server, external assets or score API', () => {
  assert.doesNotMatch(html, /<(?:img|iframe|audio|video|script)\b[^>]*\bsrc\s*=/i)
  assert.doesNotMatch(html, /<link\b[^>]*href="(?!data:)|@import\b|\burl\(/i)
  assert.doesNotMatch(html, /\/api\/scores|\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon/)
})
