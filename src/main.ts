// Interface: a canvas city with cars and lights, play/step/reset, strategy and demand controls, measurements and a comparison.
import { applyStatic, detectLang, lang, onLang, setLang, t } from './i18n';
import * as S from './sim';

const $ = <T extends HTMLElement = HTMLElement>(id: string): T => {
  const node = document.getElementById(id);
  if (!node) throw new Error(`missing #${id}`);
  return node as T;
};

const SEED = 21;
const COLS = 6;
const ROWS = 6;
let sim: S.Sim = S.create({ cols: COLS, rows: ROWS, strategy: 'fixed', seed: SEED, spawnRate: 0.55 });
let playing = false;
let frame = 0;
let last = 0;
const canvas = $<HTMLCanvasElement>('city');

function fmt(v: number, digits = 1): string {
  return v.toLocaleString(lang() === 'fr' ? 'fr-FR' : 'en-US', { maximumFractionDigits: digits, minimumFractionDigits: digits });
}

function draw(): void {
  const dpr = devicePixelRatio || 1;
  const size = canvas.clientWidth || 560;
  if (canvas.width !== Math.round(size * dpr)) {
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, size, size);
  const css = getComputedStyle(document.documentElement);
  const road = css.getPropertyValue('--line').trim() || '#888';
  const fg = css.getPropertyValue('--fg').trim() || '#000';
  const accent = css.getPropertyValue('--accent').trim() || '#c00';
  const pad = 40;
  const gap = (size - 2 * pad) / (COLS - 1);
  const P = (i: number): [number, number] => [pad + (i % COLS) * gap, pad + Math.floor(i / COLS) * gap];
  ctx.strokeStyle = road;
  ctx.lineWidth = 6;
  for (let i = 0; i < COLS * ROWS; i++) {
    for (const n of sim.roads[i] ?? []) {
      const [x1, y1] = P(i);
      const [x2, y2] = P(n);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
  }
  // Lights: the approach with green gets a green dot on the intersection, the others red.
  for (let i = 0; i < COLS * ROWS; i++) {
    const [x, y] = P(i);
    const approaches = sim.roads[i] ?? [];
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
    if (approaches.length >= 3) {
      const gn = approaches[sim.green[i] ?? 0];
      if (gn !== undefined) {
        const [gx, gy] = P(gn);
        const dx = gx - x;
        const dy = gy - y;
        const len = Math.hypot(dx, dy) || 1;
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(x + (dx / len) * 16, y + (dy / len) * 16, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // Cars: waiting cars are drawn in the accent colour, moving ones are dots in between intersections.
  ctx.fillStyle = accent;
  for (const c of sim.cars) {
    const [x, y] = P(c.at);
    const waiting = c.waited > 0;
    ctx.globalAlpha = waiting ? 1 : 0.7;
    ctx.beginPath();
    ctx.arc(
      x + (c.from >= 0 ? (P(c.from)[0] - x) * 0.25 : 0),
      y + (c.from >= 0 ? (P(c.from)[1] - y) * 0.25 : 0),
      4,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function render(): void {
  draw();
  const st = S.stats(sim);
  const vals: Array<[string, string]> = [
    ['m_time', fmt(st.time, 0)],
    ['m_finished', fmt(st.finished, 0)],
    ['m_inCity', fmt(st.inCity, 0)],
    ['m_avgWait', fmt(st.avgWait, 1)],
    ['m_throughput', fmt(st.throughputPerMin, 1)],
  ];
  const dl = $('measures');
  dl.replaceChildren();
  for (const [k, v] of vals) {
    const dt = document.createElement('dt');
    dt.textContent = t(k);
    const dd = document.createElement('dd');
    dd.textContent = v;
    dd.dataset['key'] = k;
    dl.append(dt, dd);
  }
  $('state').textContent = t(playing ? 'running' : 'paused');
}

function tick(now: number): void {
  frame = 0;
  if (!playing) return;
  if (now - last > 120) {
    last = now;
    sim = S.step(sim);
    render();
  }
  frame = requestAnimationFrame(tick);
}

function setPlaying(on: boolean): void {
  playing = on;
  $('play').textContent = t(on ? 'pause' : 'play');
  if (on && !frame) {
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  render();
}

function reset(): void {
  setPlaying(false);
  sim = S.create({
    cols: COLS,
    rows: ROWS,
    strategy: $<HTMLSelectElement>('strategy').value === 'adaptive' ? 'adaptive' : 'fixed',
    seed: SEED,
    spawnRate: Number($<HTMLInputElement>('demand').value),
  });
  render();
}

function compare(): void {
  const base = { cols: COLS, rows: ROWS, seed: SEED, spawnRate: Number($<HTMLInputElement>('demand').value) };
  const f = S.stats(S.run(S.create({ ...base, strategy: 'fixed' }), 1500)).finished;
  const a = S.stats(S.run(S.create({ ...base, strategy: 'adaptive' }), 1500)).finished;
  $('compare-result').textContent = t('compareResult', { f, a });
}

function boot(): void {
  setLang(detectLang());
  applyStatic();
  $('play').textContent = t('play');
  $('play').addEventListener('click', () => setPlaying(!playing));
  $('step').addEventListener('click', () => {
    setPlaying(false);
    sim = S.step(sim);
    render();
  });
  $('reset').addEventListener('click', reset);
  $('strategy').addEventListener('change', reset);
  $('demand').addEventListener('input', () => {
    $('demand-out').textContent = fmt(Number($<HTMLInputElement>('demand').value), 2);
    reset();
  });
  $('compare').addEventListener('click', compare);
  $('lang').addEventListener('click', () => setLang(lang() === 'en' ? 'fr' : 'en'));
  onLang(() => {
    applyStatic();
    $('play').textContent = t(playing ? 'pause' : 'play');
    render();
  });
  $('demand-out').textContent = fmt(Number($<HTMLInputElement>('demand').value), 2);
  addEventListener('resize', draw);
  render();
  const dlg = $<HTMLDialogElement>('onboard');
  if (!localStorage.getItem('trafficlab:onboarded') && typeof dlg.showModal === 'function') {
    dlg.showModal();
    dlg.addEventListener('close', () => {
      try {
        localStorage.setItem('trafficlab:onboarded', '1');
      } catch {
        // ignore blocked storage
      }
    });
  }
  document.body.dataset['ready'] = 'true';
}

boot();
