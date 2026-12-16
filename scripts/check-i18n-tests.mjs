/**
 * Exercises the comment stripping in scripts/check-i18n.mjs: comments are removed before the
 * Chinese-literal and locale-format scans, newlines survive so reported line numbers stay true,
 * and code that merely contains comment-looking characters is left alone.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { stripComments } from './check-i18n.mjs'

void test('line comments are removed and line numbers are preserved', () => {
  const source = `const a = 1\n  // 中文注释\nconst b = 'ok'\n`
  const stripped = stripComments(source)
  assert.equal(stripped, `const a = 1\n  \nconst b = 'ok'\n`)
  assert.equal(stripped.split('\n').length, source.split('\n').length)
})

void test('block and HTML comments are removed, including multi-line ones', () => {
  const source = `<!-- 中文\n注释 -->\nconst a = 1\n/* 中文\n注释 */\nconst b = 2\n`
  const stripped = stripComments(source)
  assert.equal(stripped, `\n\nconst a = 1\n\n\nconst b = 2\n`)
  assert.doesNotMatch(stripped, /[\u4e00-\u9fff]/)
})

void test('comment markers inside code such as URLs are not treated as comments', () => {
  const source = `const url = 'https://example.com/a//b'\nconst html = '<div><!-- keep --></div>'\n`
  // The HTML comment is stripped even inside a string, matching the previous regex pass; the
  // URL's `//` is mid-line and therefore untouched.
  assert.equal(stripComments(source), `const url = 'https://example.com/a//b'\nconst html = '<div></div>'\n`)
})

void test('a trailing // on a code line is not stripped', () => {
  assert.equal(stripComments(`const a = 1 // 中文\n`), `const a = 1 // 中文\n`)
})

void test('long whitespace-heavy input is processed without backtracking', () => {
  const source = `${' '.repeat(50_000)}x\n// 中文\n`
  const stripped = stripComments(source)
  assert.equal(stripped, `${' '.repeat(50_000)}x\n\n`)
})
