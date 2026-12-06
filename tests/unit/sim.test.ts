import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../../src/sim';

test('the next hop moves one step closer on a grid', () => {
  const roads = S.gridRoads(4, 4);
  const from = S.idx(4, 0, 0);
  const to = S.idx(4, 3, 3);
  const hop = S.nextHop(roads, from, to);
  assert.ok(hop === S.idx(4, 1, 0) || hop === S.idx(4, 0, 1));
  assert.equal(S.nextHop(roads, to, to), -1);
});

test('the same seed gives the same run', () => {
  const a = S.run(S.create({ cols: 5, rows: 5, strategy: 'fixed', seed: 9, spawnRate: 0.4 }), 300);
  const b = S.run(S.create({ cols: 5, rows: 5, strategy: 'fixed', seed: 9, spawnRate: 0.4 }), 300);
  assert.deepEqual(S.stats(a), S.stats(b));
});

test('no car is lost: entered = finished + still in the city', () => {
  for (const strategy of ['fixed', 'adaptive'] as const) {
    const s = S.run(S.create({ cols: 5, rows: 5, strategy, seed: 3, spawnRate: 0.5 }), 500);
    const st = S.stats(s);
    assert.equal(st.spawned, st.finished + st.inCity);
  }
});

test('with no new cars, the city empties', () => {
  let s = S.run(S.create({ cols: 4, rows: 4, strategy: 'adaptive', seed: 5, spawnRate: 0.6 }), 200);
  s = S.run({ ...s, spawnRate: 0 }, 2000);
  assert.equal(s.cars.length, 0);
});

test('adaptive lights do not finish fewer cars than fixed timers on the same demand', () => {
  const base = { cols: 6, rows: 6, seed: 21, spawnRate: 0.55 };
  const fixed = S.stats(S.run(S.create({ ...base, strategy: 'fixed' }), 1500));
  const adaptive = S.stats(S.run(S.create({ ...base, strategy: 'adaptive' }), 1500));
  assert.ok(adaptive.finished >= fixed.finished * 0.95, `${adaptive.finished} vs ${fixed.finished}`);
});
