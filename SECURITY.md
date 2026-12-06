# Security policy

## Scope

TrafficLab is a static page with an in-browser simulation. It makes no network requests after load and stores only the chosen language and the onboarding flag in `localStorage` (`trafficlab:lang`, `trafficlab:onboarded`). It runs no user code.

## Measures in place

- All text is written with `textContent`; no HTML is built from user input.
- `_headers` (also `netlify.toml`) sets a Content-Security-Policy that allows scripts and styles from the same origin only and forbids objects and framing.
- Dependencies are build-time only. `npm audit --omit=dev` runs in CI.

## Reporting a problem

Please do not open a public issue for a security problem. Use GitHub's private vulnerability reporting on this repository, or contact the maintainers through the Evo Dev Solutions organisation page. We aim to acknowledge reports within five working days.
