#!/usr/bin/env node
/*
 * Lists every English line on the public pages that has no Bangla or Hindi
 * line, and every translation whose English line is gone. Fails if any.
 *   node tools/check-words.mjs          check
 *   node tools/check-words.mjs --list   print all the lines
 */
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { parse } from '@babel/parser'

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), '../src')
const FILES = [...readdirSync(resolve(SRC, 'site')).map((f) => `site/${f}`), ...['Home', 'ZenOS', 'Runner', 'Pillars', 'Company', 'Join', 'Lost'].map((p) => `pages/${p}.jsx`), 'components/Safe.jsx']
/* Names and values that stay as they are, and code that looks like words. */
const SAME = /^(WhatsApp|Zen OS|ezRunner|Escape|Hotel Khoai|EZENTIX LLP|Starter|Growth|Full|Employee 360)$|^[\d,₹.:%×+ ]+$|^\+91/
const SKIP_ATTR = new Set(['className', 'href', 'to', 'id', 'd', 'type', 'viewBox', 'sizes', 'srcSet', 'src', 'htmlFor', 'transform', 'style', 'rel', 'target', 'autoComplete', 'preserveAspectRatio', 'textAnchor', 'aria-labelledby', 'aria-describedby', 'name'])

const lines = new Set()
const walk = (n, up) => {
  if (!n || typeof n !== 'object') return
  if (Array.isArray(n)) { n.forEach((x) => walk(x, up)); return }
  if (n.type === 'ImportDeclaration') return
  if (n.type === 'JSXAttribute' && (SKIP_ATTR.has(n.name.name) && !(n.name.name === 'name' && n.value?.type === 'JSXExpressionContainer'))) return
  if (n.type === 'CallExpression' && /matchMedia|querySelector|addEventListener|getElementById/.test(n.callee.property?.name || '')) return
  if (n.type === 'JSXText' && !SAME.test(n.value.trim()) && /[A-Za-z]{3}/.test(n.value)) lines.add(`UNWRAPPED ${n.value.trim()}`)
  if (n.type === 'StringLiteral' && !SAME.test(n.value) && (/^[A-Z{][a-z}]|^[A-Z] /.test(n.value) || (/[a-z] [a-z]/i.test(n.value) && !/\.\w|--|^M\d|[a-z]-[a-z]+ |^ /.test(n.value)))) lines.add(n.value)
  for (const [k, v] of Object.entries(n)) if (k !== 'loc') walk(v, n)
}
for (const f of FILES) walk(parse(readFileSync(resolve(SRC, f), 'utf8'), { sourceType: 'module', plugins: ['jsx'] }).program)

if (process.argv.includes('--list')) { for (const l of lines) console.log(l); process.exit() }
let bad = 0
for (const lang of ['bn', 'hi']) {
  const { default: words } = await import(`../src/i18n/${lang}.js`)
  for (const l of lines) if (!(l in words)) { bad++; console.log(`${lang} missing: ${l}`) }
  for (const [k, v] of Object.entries(words)) {
    const put = (s) => (s.match(/\{\w+\}/g) || []).sort().join()
    if (put(k) !== put(v)) { bad++; console.log(`${lang} has different {values}: ${k}`) }
    if ((k.match(/\*/g) || []).length !== (v.match(/\*/g) || []).length) { bad++; console.log(`${lang} has different *marks*: ${k}`) }
  }
}
if (bad) process.exit(1)
console.log(`PASS: ${lines.size} lines are in Bangla and Hindi.`)
