// Discrete traffic simulation on a grid. Deterministic for a seed. Only the light strategy differs between runs.

export type Strategy = 'fixed' | 'adaptive';

export interface Car {
  id: number;
  at: number; // intersection the car is at
  from: number; // intersection it came from (-1 when it just entered the city)
  dest: number;
  waited: number; // steps spent waiting at red lights
  spawned: number; // time of entry
}

export interface Sim {
  cols: number;
  rows: number;
  /** neighbours of each intersection, in a fixed order (N, E, S, W when they exist) */
  roads: number[][];
  cars: Car[];
  /** per intersection: index into roads[i] of the approach that has green */
  green: number[];
  /** steps since the green last changed, per intersection */
  age: number[];
  time: number;
  finished: number;
  totalWait: number;
  totalTravel: number;
  nextId: number;
  seed: number;
  strategy: Strategy;
  spawnRate: number;
  greenLen: number;
  minGreen: number;
}

export function idx(cols: number, x: number, y: number): number {
  return y * cols + x;
}

export function gridRoads(cols: number, rows: number): number[][] {
  const roads: number[][] = [];
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const n: number[] = [];
      if (y > 0) n.push(idx(cols, x, y - 1));
      if (x < cols - 1) n.push(idx(cols, x + 1, y));
      if (y < rows - 1) n.push(idx(cols, x, y + 1));
      if (x > 0) n.push(idx(cols, x - 1, y));
      roads.push(n);
    }
  return roads;
}

/** Next intersection on a shortest path from a towards b (BFS from b), or -1 if unreachable or already there. */
export function nextHop(roads: number[][], a: number, b: number): number {
  if (a === b) return -1;
  const dist = new Map<number, number>([[b, 0]]);
  const queue = [b];
  for (let q = 0; q < queue.length; q++) {
    const cur = queue[q] as number;
    for (const n of roads[cur] ?? []) {
      if (!dist.has(n)) {
        dist.set(n, (dist.get(cur) ?? 0) + 1);
        queue.push(n);
      }
    }
  }
  if (!dist.has(a)) return -1;
  const here = dist.get(a) ?? 0;
  // Among neighbours one step closer to b, take the first in the fixed order: deterministic.
  return (roads[a] ?? []).find((n) => dist.get(n) === here - 1) ?? -1;
}

export function create(opts: { cols: number; rows: number; strategy: Strategy; seed: number; spawnRate: number }): Sim {
  const roads = gridRoads(opts.cols, opts.rows);
  return {
    cols: opts.cols,
    rows: opts.rows,
    roads,
    cars: [],
    green: roads.map(() => 0),
    age: roads.map(() => 0),
    time: 0,
    finished: 0,
    totalWait: 0,
    totalTravel: 0,
    nextId: 1,
    seed: opts.seed >>> 0,
    strategy: opts.strategy,
    spawnRate: opts.spawnRate,
    greenLen: 8,
    minGreen: 4,
  };
}

/** mulberry32; returns a value in [0, 1) and the new state. */
export function random(state: number): [number, number] {
  const s = (state + 0x6d2b79f5) >>> 0;
  let t = s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, s];
}

/** Border intersections, used as entry and exit points. */
export function borders(cols: number, rows: number): number[] {
  const out: number[] = [];
  for (let x = 0; x < cols; x++) out.push(idx(cols, x, 0), idx(cols, x, rows - 1));
  for (let y = 1; y < rows - 1; y++) out.push(idx(cols, 0, y), idx(cols, cols - 1, y));
  return out;
}

export function step(s: Sim): Sim {
  let seed = s.seed;
  const draw = (): number => {
    const [v, next] = random(seed);
    seed = next;
    return v;
  };
  let cars = s.cars.map((c) => ({ ...c }));
  let finished = s.finished;
  let totalWait = s.totalWait;
  let totalTravel = s.totalTravel;
  let nextId = s.nextId;

  // Entries: with probability spawnRate a car enters at a border and heads to another border.
  if (draw() < s.spawnRate) {
    const edge = borders(s.cols, s.rows);
    const from = edge[Math.floor(draw() * edge.length)] as number;
    const to = edge[Math.floor(draw() * edge.length)] as number;
    if (from !== to && nextHop(s.roads, from, to) >= 0) {
      cars.push({ id: nextId++, at: from, from: -1, dest: to, waited: 0, spawned: s.time });
    }
  }

  // Each intersection lets through at most one car per step: the one waiting on the green approach.
  const passed = new Set<number>();
  const order = [...cars].sort((a, b) => a.id - b.id);
  const movedIds = new Set<number>();
  for (const c of order) {
    if (c.at === c.dest) continue;
    const approaches = s.roads[c.at] ?? [];
    const k = approaches.indexOf(c.from);
    const greenHere = c.from === -1 || k === (s.green[c.at] ?? 0) || approaches.length < 3;
    if (!greenHere || passed.has(c.at)) {
      c.waited++;
      totalWait++;
      continue;
    }
    passed.add(c.at);
    movedIds.add(c.id);
    const hop = nextHop(s.roads, c.at, c.dest);
    c.from = c.at;
    c.at = hop;
    totalTravel++;
  }

  // Cars that reached their destination leave the city.
  const remaining: Car[] = [];
  for (const c of cars) {
    if (c.at === c.dest) finished++;
    else remaining.push(c);
  }
  cars = remaining;

  // Lights: fixed rotates on a timer; adaptive gives green to the longest queue once the minimum green has run.
  const green = [...s.green];
  const age = s.age.map((a) => a + 1);
  for (let i = 0; i < s.roads.length; i++) {
    const approaches = s.roads[i] ?? [];
    if (approaches.length < 3) continue;
    if (s.strategy === 'fixed') {
      if ((age[i] ?? 0) >= s.greenLen) {
        green[i] = ((green[i] ?? 0) + 1) % approaches.length;
        age[i] = 0;
      }
    } else if ((age[i] ?? 0) >= s.minGreen) {
      const queue = approaches.map((n) => cars.filter((c) => c.at === i && c.from === n).length);
      const best = queue.indexOf(Math.max(...queue));
      if ((queue[best] ?? 0) > (queue[green[i] ?? 0] ?? 0)) {
        green[i] = best;
        age[i] = 0;
      }
    }
  }

  return { ...s, cars, green, age, seed, time: s.time + 1, finished, totalWait, totalTravel, nextId };
}

export interface Stats {
  time: number;
  spawned: number;
  finished: number;
  inCity: number;
  avgWait: number;
  throughputPerMin: number;
}

export function stats(s: Sim): Stats {
  return {
    time: s.time,
    spawned: s.finished + s.cars.length,
    finished: s.finished,
    inCity: s.cars.length,
    avgWait: s.finished ? s.totalWait / s.finished : 0,
    throughputPerMin: s.time ? (s.finished / s.time) * 60 : 0,
  };
}

/** Runs the simulation for `steps` steps. */
export function run(s: Sim, steps: number): Sim {
  let cur = s;
  for (let i = 0; i < steps; i++) cur = step(cur);
  return cur;
}
