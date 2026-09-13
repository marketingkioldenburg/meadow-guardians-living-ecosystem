# Meadow Guardians — Build a Living Ecosystem

Interactive ecosystem lesson for approximately age 9. Taskmarket ref **TSK-CC85RST4** (`0x7ab63b173fc2c8e89fbbe596767d0c0e3d33cf8de1c958bfee4e57367efde537`).

## Activities
1. **Build Habitat** — choose 2+ producers, 2+ herbivores, 1 predator; inspect food links.
2. **Predict & Experiment** — three scenarios; change sun/water; predict; step; compare.
3. **Restore Balance** — unfamiliar dry wetland-edge crisis; repair with conditions/organisms.

## Run locally
```bash
# Any static server, or open index.html
python3 -m http.server 4173
# http://localhost:4173/

node tests/test-ecosystem.js
```

**Browsers:** recent Chrome, Firefox, Safari, Edge. Node 18+ for tests only.

## Deploy
GitHub Pages from `/` (see repo Pages settings). No build step — publish these files as-is.

## Privacy
No login, ads, analytics, or network APIs. Optional `localStorage` only; reset clears it.

## License
MIT — see `LICENSE`.
