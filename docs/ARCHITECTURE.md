# Architecture

## Rules of one step

1. With probability `spawnRate`, a car enters at a random border intersection and heads to another border intersection (if one is reachable).
2. Each car that has not arrived tries to leave its intersection. It may leave only if the approach it came from has green, or if it just entered the city. Each intersection lets through at most one car per step, the first by id.
3. A car that cannot leave waits (its `waited` counter increases). A car that leaves moves to the next hop on its shortest path.
4. Cars that reached their destination leave the city and count as finished.
5. Lights update: a fixed light moves to the next approach every `greenLen` steps; an adaptive light, once `minGreen` steps have passed, switches to the approach with the longest queue if that queue is longer than the one with green.

Intersections with fewer than three roads (corners and edges) have no lights.

## Routing

`nextHop` runs a breadth-first search from the destination, then picks the first neighbour (in the fixed N, E, S, W order) that is one step closer. Given the same map, the route is always the same.

## Randomness

A mulberry32 generator carries its state in the simulation object. Each step returns the new state, so a run is fully determined by its seed.

## Tests

| Layer      | What it checks                                                                                                                                                                             |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Unit: sim  | next hop on a grid, identical runs for a seed, no car lost (entered = finished + in the city), the city empties with no demand, adaptive lights do not finish fewer cars than fixed timers |
| Unit: i18n | equal dictionary keys, every translation non-empty                                                                                                                                         |
| E2E        | boot with no errors, stepping advances time and cars enter, the comparison reports both results, French switch                                                                             |

## Risks

- The comparison is a single run on one seed. It shows the effect on that demand, not a general result.
