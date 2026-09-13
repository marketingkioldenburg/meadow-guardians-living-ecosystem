# TEST_REPORT — Meadow Guardians (TSK-CC85RST4)

**Date:** 2026-09-13  
**Environment:** Linux, Node.js v20.19.2, headless Chromium for screenshots.

## Automated tests (real run)

```bash
node tests/test-ecosystem.js
```

**Result:** **17 passed, 0 failed.** See `tests/last-run.json`.

| Acceptance example | Evidence |
|--------------------|----------|
| Lowering water → explainable plant change | `Lowering water produces lower plant growth across steps` |
| Consumer without food cannot thrive indefinitely | Herbivore-without-plants & predator-without-prey decline tests |
| Restoring resources → model-consistent recovery | `Restoring water yields model-consistent recovery` |
| Identical starts+actions → identical results | Determinism JSON equality after 5 steps |
| Values never negative / infinite / NaN | Bound scans after dry, crisis, starvation runs |
| Reset returns to starting scenario | `Fresh crisisScenario resets…`; UI Reset/Reload wired to scenario factories |

## Manual UI checks (adult walkthrough)

| Check | Outcome |
|-------|---------|
| Build viable habitat (grass, clover, rabbit, grasshopper, fox) | Viable badge; food links listed |
| Step 1 day on Build | Inspectable log; meters/table update |
| Experiment: 3 scenarios load | Sunny & Dry, Cloudy & Wet, Balanced |
| Predict shrink + low water + Step×3 | Feedback compares prediction to plant change |
| Restore: raise water, step | Health score rises; recovery message |
| Reset all progress | Returns to welcome; storage cleared |
| Keyboard / focus-visible | Nav + controls reachable |
| Reduced motion CSS | `prefers-reduced-motion` disables transitions |
| Viewports 360 / 768 / 1280 | Layout stacks; targets ≥44px; tables scroll in region |

## Screenshots
See `screenshots/` (numbered walkthrough): welcome, build, experiment, restore, mobile 360.
