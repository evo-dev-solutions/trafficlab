# Contributing to TrafficLab

Thanks for helping. Keep the project small, readable and dependency-free at runtime.

## Before you open a pull request

1. Run `npm ci` then `npm run check`.
2. Run `npm run format` (Prettier 3.8.1).
3. Keep text in both languages: every key in `src/strings.ts` must exist in `en` and `fr`.
4. Keep `step()` pure: the same state and seed must give the same next state. Add a unit test for any new rule.
