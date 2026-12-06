import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DICTS } from '../../src/strings';

test('English and French dictionaries have exactly the same keys', () => {
  assert.deepEqual(Object.keys(DICTS.fr).sort(), Object.keys(DICTS.en).sort());
});

test('every translation is non-empty', () => {
  for (const key of Object.keys(DICTS.en)) {
    assert.ok((DICTS.en[key] ?? '').length > 0, `en ${key}`);
    assert.ok((DICTS.fr[key] ?? '').length > 0, `fr ${key}`);
  }
});
