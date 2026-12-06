# TrafficLab

[![CI](https://github.com/evo-dev-solutions/trafficlab/actions/workflows/ci.yml/badge.svg)](https://github.com/evo-dev-solutions/trafficlab/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6.svg)](tsconfig.json)
[![Zero runtime dependencies](https://img.shields.io/badge/runtime%20dependencies-0-brightgreen.svg)](package.json)

**TrafficLab asks which traffic lights keep cars moving.** Watch cars cross a grid city, switch the lights from fixed timers to adaptive ones (green for the longest queue), and compare how many cars get through on the same demand.

> A simplified model: one car per approach at a time, a grid of intersections, cars entering and leaving at the border. It is a teaching tool, not a traffic engineering model.

Live demo: <https://evo-dev-solutions.netlify.app/trafficlab/> (English by default, French via the **FR** button or `?lang=fr`).

![TrafficLab in English](docs/screenshots/desktop.png)

![TrafficLab in French](docs/screenshots/desktop-fr.png)

## What you can do

- **Play, step and reset** the city. Cars appear at the border and drive to another border along the shortest path.
- **Choose the traffic lights**: a fixed timer that rotates the green, or adaptive lights that give green to the longest queue once the minimum green time has run.
- **Set the demand** with the slider, from quiet to busy.
- **Compare** both strategies on the same demand over 1,500 steps.

## Quick start

```bash
npm install
npm run dev        # watch build into dist/
npm run build      # production build
npm test           # unit tests (node:test)
npm run test:e2e   # browser tests (Playwright; set CHROME_PATH to use a local Chrome)
npm run check      # typecheck, lint, unit tests, build, e2e
```

## Design

| Part       | File                         | Notes                                                                       |
| ---------- | ---------------------------- | --------------------------------------------------------------------------- |
| Simulation | `src/sim.ts`                 | grid, shortest paths, lights, a seeded random generator; pure steps         |
| Interface  | `src/main.ts`, `src/i18n.ts` | canvas city, controls, measurements, comparison; all text via `textContent` |

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the rules of a step and the test plan.

## Limits

- A grid of 36 intersections with no turns, no lanes, no pedestrians and no buses.
- One car per approach per step; no acceleration or queue length in metres.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) and run `npm run check` first. Security reports: see [SECURITY.md](SECURITY.md).

## Licence

MIT. See [LICENSE](LICENSE).

Open source by Evo Dev Solutions: Engineering the extraordinary.
