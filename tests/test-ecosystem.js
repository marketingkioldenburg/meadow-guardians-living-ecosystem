'use strict';
const path = require('path');
const fs = require('fs');
const M = require(path.join(__dirname, '..', 'js', 'ecosystem-model.js'));

let passed = 0, failed = 0;
function assert(cond, name, detail) {
  if (cond) { passed++; console.log('  PASS  ' + name); }
  else { failed++; console.log('  FAIL  ' + name + (detail ? ' — ' + detail : '')); }
}

console.log('Meadow Guardians — ecosystem model tests\n');

// Determinism
const a = M.SCENARIOS.sunnyDry.state();
const b = M.SCENARIOS.sunnyDry.state();
a.water = 20; b.water = 20;
const a2 = M.stepN(a, 5);
const b2 = M.stepN(b, 5);
assert(JSON.stringify(a2.populations) === JSON.stringify(b2.populations), 'Identical starts+actions → identical results');
assert(a2.sunlight === b2.sunlight && a2.water === b2.water, 'Resources match across identical runs');

// Lowering water changes plants
const wet = M.SCENARIOS.balanced.state();
const dry = M.SCENARIOS.balanced.state();
dry.water = 15;
const wetAfter = M.stepN(wet, 4);
const dryAfter = M.stepN(dry, 4);
const plantSum = (s) => M.producersIn(s.selected).reduce((x, id) => x + (s.populations[id] || 0), 0);
assert(plantSum(dryAfter) < plantSum(wetAfter), 'Lowering water produces lower plant growth across steps',
  'dry=' + plantSum(dryAfter) + ' wet=' + plantSum(wetAfter));

// Consumer without food cannot thrive indefinitely
let lonely = M.createState({
  sunlight: 80, water: 80,
  selected: ['rabbit'],
  populations: { rabbit: 50 }
});
lonely = M.stepN(lonely, 12);
assert(lonely.populations.rabbit < 10, 'Herbivore without plants declines toward zero', 'rabbit=' + lonely.populations.rabbit);

let lonelyFox = M.createState({
  sunlight: 80, water: 80,
  selected: ['fox'],
  populations: { fox: 40 }
});
lonelyFox = M.stepN(lonelyFox, 12);
assert(lonelyFox.populations.fox < 10, 'Predator without prey declines', 'fox=' + lonelyFox.populations.fox);

// Restoring resources → recovery
let crisis = M.crisisScenario();
const before = M.healthScore(crisis);
crisis.water = 70;
crisis = M.stepN(crisis, 6);
const after = M.healthScore(crisis);
assert(after > before, 'Restoring water yields model-consistent recovery', 'before=' + before + ' after=' + after);

// Bounds: never negative, NaN, Infinity
function scan(s, label) {
  let ok = true;
  Object.keys(s.populations).forEach((k) => {
    const v = s.populations[k];
    if (v < 0 || v > 100 || Number.isNaN(v) || !Number.isFinite(v)) ok = false;
  });
  ['sunlight', 'water'].forEach((k) => {
    const v = s[k];
    if (v < 0 || v > 100 || Number.isNaN(v) || !Number.isFinite(v)) ok = false;
  });
  assert(ok, 'Bounded values OK after ' + label);
}
scan(dryAfter, 'dry run');
scan(crisis, 'crisis recovery');
scan(lonely, 'starving herbivore');

// Habitat viability
const bad = M.habitatViable(['grass']);
assert(!bad.ok, 'Incomplete habitat not viable');
const good = M.habitatViable(['grass', 'clover', 'rabbit', 'grasshopper', 'fox']);
assert(good.ok && good.producers >= 2 && good.herbivores >= 2 && good.predators >= 1, 'Healthy meadow combination is viable');

// Reset semantics: crisisScenario fresh each call
const c1 = M.crisisScenario();
c1.water = 99; c1.step = 5;
const c2 = M.crisisScenario();
assert(c2.water === 18 && c2.step === 0, 'Fresh crisisScenario resets to starting unfamiliar state');

// Three scenarios exist
assert(Object.keys(M.SCENARIOS).length >= 3, 'At least 3 experiment scenarios');

// clamp helper
assert(M.clamp(-5, 0, 100) === 0 && M.clamp(200, 0, 100) === 100, 'clamp bounds');
assert(M.clamp(NaN, 0, 100) === 0, 'clamp NaN → lo');

// Relationships labelled
const edges = M.relationships(['grass', 'rabbit', 'fox']);
assert(edges.some((e) => e.from === 'grass' && e.to === 'rabbit'), 'Grass→rabbit energy link');
assert(edges.some((e) => e.from === 'rabbit' && e.to === 'fox'), 'Rabbit→fox energy link');

console.log('\n────────────────────────────────');
console.log('Passed: ' + passed + '  Failed: ' + failed);
fs.writeFileSync(path.join(__dirname, 'last-run.json'), JSON.stringify({
  generatedAt: new Date().toISOString(), passed, failed
}, null, 2));
process.exitCode = failed ? 1 : 0;
