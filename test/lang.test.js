import test from 'node:test';
import assert from 'node:assert/strict';
import { TEXT, pick } from '../js/lang.js';
import { FRUIT_EMOJI } from '../js/lang.js';
import { postLength } from '../js/share.js';

test('both languages have the same texts, none empty', () => {
  assert.deepEqual(Object.keys(TEXT.it).sort(), Object.keys(TEXT.en).sort());
  for (const [l, T] of Object.entries(TEXT)) for (const [k, v] of Object.entries(T)) {
    assert.equal(typeof v, typeof TEXT.en[k], `${l}.${k}`);
    if (typeof v === 'string') assert.ok(v.trim(), `${l}.${k}`);
  }
});

test('Italian for Italian browsers, English for the rest, and a choice wins', () => {
  assert.equal(pick({ langs: ['it-IT', 'en'] }), 'it');
  assert.equal(pick({ langs: ['it'] }), 'it');
  assert.equal(pick({ langs: ['en-US', 'it'] }), 'en');
  assert.equal(pick({ langs: ['fr-FR'] }), 'en');
  assert.equal(pick({ langs: [] }), 'en');
  assert.equal(pick({ langs: ['en'], saved: 'it' }), 'it');
  assert.equal(pick({ langs: ['en'], saved: 'it', query: 'en' }), 'en');
  assert.equal(pick({ langs: ['it'], query: 'xx', saved: 'zz' }), 'it');
});

test('the longest post still fits on X in both languages', () => {
  const row = '\u28ff'.repeat(11);
  for (const T of Object.values(TEXT)) for (const e of Object.values(FRUIT_EMOJI)) {
    for (const [name, rows] of [['', 6], ['w'.repeat(14), 6], ['w'.repeat(40), 5]]) {
      const post = `${e} ${T.post(100, name)}\n\n${Array(rows).fill(row).join('\n')}\n`;
      assert.ok(postLength(post) + 1 + 23 <= 280, `${postLength(post) + 24}: ${post}`);
      assert.ok(!post.startsWith('@'));
    }
  }
});
