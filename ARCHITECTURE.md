# Architecture — Meadow Guardians

Static HTML/CSS/JS. No backend, build step, ads, or secrets.

```
index.html              Lesson UI & copy
css/styles.css          Responsive layout, focus, reduced-motion
js/ecosystem-model.js   Deterministic domain model (populations, resources, steps)
js/app.js               Activity state, feedback, meters/tables, localStorage
tests/test-ecosystem.js Node assertions for acceptance examples
```

## Activity state
In-memory object in `app.js`: `completed`, `build` ecosystem, `experiment` ecosystem + prediction, `restore` crisis ecosystem. Optional `localStorage` key `meadow-guardians-v1`. **Reset all progress** clears both.

## Model logic
Discrete steps. Plants grow from `min(sunlight,water)`. Herbivores need plant food from their diet list; predators need prey. All values clamped to `[0,100]`. Same inputs ⇒ same outputs (no RNG). Food-link arrows mean energy/food **to the consumer**.

## Content vs UI
Species definitions and step rules live in `ecosystem-model.js`. Learner-facing text lives mainly in `index.html`. Rendering/feedback in `app.js`.
