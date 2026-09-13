/**
 * Meadow Guardians — deterministic ecosystem model (documented).
 * All values are MODEL VALUES (0–100), not scientific measurements.
 *
 * Assumptions (educator guide):
 * - Discrete steps; same inputs → same outputs.
 * - Plants need sunlight + water; growth is min(light, water) scaled.
 * - Herbivores eat plant biomass; predators eat herbivore biomass.
 * - Populations/resources are clamped to [0, 100]; never NaN/Infinity.
 * - Energy-flow arrows mean: food → consumer (who eats whom).
 */
(function (global) {
  'use strict';

  const SPECIES = {
    grass: { id: 'grass', name: 'Meadow Grass', role: 'producer', emoji: '🌿', eats: null, habitat: 'meadow' },
    clover: { id: 'clover', name: 'Clover', role: 'producer', emoji: '☘️', eats: null, habitat: 'meadow' },
    reed: { id: 'reed', name: 'Pond Reed', role: 'producer', emoji: '🌾', eats: null, habitat: 'wetland' },
    rabbit: { id: 'rabbit', name: 'Rabbit', role: 'herbivore', emoji: '🐇', eats: ['grass', 'clover'], habitat: 'meadow' },
    grasshopper: { id: 'grasshopper', name: 'Grasshopper', role: 'herbivore', emoji: '🦗', eats: ['grass', 'clover', 'reed'], habitat: 'meadow' },
    duck: { id: 'duck', name: 'Duck', role: 'herbivore', emoji: '🦆', eats: ['reed', 'clover'], habitat: 'wetland' },
    fox: { id: 'fox', name: 'Fox', role: 'predator', emoji: '🦊', eats: ['rabbit', 'grasshopper'], habitat: 'meadow' },
    hawk: { id: 'hawk', name: 'Hawk', role: 'predator', emoji: '🦅', eats: ['rabbit', 'grasshopper', 'duck'], habitat: 'meadow' }
  };

  function clamp(n, lo, hi) {
    if (typeof n !== 'number' || Number.isNaN(n) || !Number.isFinite(n)) return lo;
    return Math.min(hi, Math.max(lo, n));
  }

  function round1(n) {
    return Math.round(n * 10) / 10;
  }

  function emptyPops() {
    const p = {};
    Object.keys(SPECIES).forEach((k) => { p[k] = 0; });
    return p;
  }

  function createState(opts) {
    const o = opts || {};
    return {
      sunlight: clamp(o.sunlight != null ? o.sunlight : 70, 0, 100),
      water: clamp(o.water != null ? o.water : 70, 0, 100),
      populations: Object.assign(emptyPops(), o.populations || {}),
      step: o.step || 0,
      log: o.log ? o.log.slice() : [],
      selected: o.selected ? o.selected.slice() : []
    };
  }

  function cloneState(s) {
    return createState({
      sunlight: s.sunlight,
      water: s.water,
      populations: Object.assign({}, s.populations),
      step: s.step,
      log: s.log.slice(),
      selected: s.selected.slice()
    });
  }

  function producersIn(selected) {
    return selected.filter((id) => SPECIES[id] && SPECIES[id].role === 'producer');
  }
  function herbivoresIn(selected) {
    return selected.filter((id) => SPECIES[id] && SPECIES[id].role === 'herbivore');
  }
  function predatorsIn(selected) {
    return selected.filter((id) => SPECIES[id] && SPECIES[id].role === 'predator');
  }

  function habitatViable(selected) {
    const p = producersIn(selected).length;
    const h = herbivoresIn(selected).length;
    const pr = predatorsIn(selected).length;
    return {
      ok: p >= 2 && h >= 2 && pr >= 1,
      producers: p,
      herbivores: h,
      predators: pr,
      message: p >= 2 && h >= 2 && pr >= 1
        ? 'Habitat looks viable: enough plants, plant-eaters, and a hunter.'
        : 'Need at least 2 producers, 2 herbivores, and 1 predator for a viable meadow web.'
    };
  }

  /** Total plant food available to a herbivore from present producers. */
  function plantFoodFor(herbId, pops, selected) {
    const sp = SPECIES[herbId];
    if (!sp || !sp.eats) return 0;
    let food = 0;
    sp.eats.forEach((pid) => {
      if (selected.indexOf(pid) >= 0) food += pops[pid] || 0;
    });
    return food;
  }

  function preyFoodFor(predId, pops, selected) {
    const sp = SPECIES[predId];
    if (!sp || !sp.eats) return 0;
    let food = 0;
    sp.eats.forEach((hid) => {
      if (selected.indexOf(hid) >= 0) food += pops[hid] || 0;
    });
    return food;
  }

  /**
   * Advance one deterministic step.
   * Order: plants grow from light/water → herbivores feed → predators feed → mild natural decline.
   */
  function stepOnce(state) {
    const s = cloneState(state);
    const selected = s.selected;
    const before = Object.assign({}, s.populations);
    const notes = [];

    const growthFactor = (Math.min(s.sunlight, s.water) / 100) * 0.35;
    const stress = s.sunlight < 30 || s.water < 30;

    // Producers
    selected.forEach((id) => {
      const sp = SPECIES[id];
      if (!sp || sp.role !== 'producer') return;
      let pop = s.populations[id] || 0;
      if (pop <= 0 && (s.sunlight > 20 && s.water > 20)) {
        pop = 5; // sprout if conditions ok and was zero but selected
        notes.push(sp.name + ' sprouts a little when light and water allow (model).');
      }
      const delta = pop * growthFactor - (stress ? 4 : 1.5);
      const next = clamp(round1(pop + delta), 0, 100);
      if (next < pop - 0.05) notes.push(sp.name + ' shrank: low light or water limits growth.');
      if (next > pop + 0.05) notes.push(sp.name + ' grew using sunlight and water (model values).');
      s.populations[id] = next;
    });

    // Herbivores
    selected.forEach((id) => {
      const sp = SPECIES[id];
      if (!sp || sp.role !== 'herbivore') return;
      let pop = s.populations[id] || 0;
      const food = plantFoodFor(id, s.populations, selected);
      let delta;
      if (food < 8) {
        delta = -6 - (8 - food) * 0.4;
        notes.push(sp.name + ' struggled: not enough plant food in the model.');
      } else {
        delta = Math.min(8, food * 0.04) - 2;
        // consume a little plant biomass
        const eatShare = Math.min(6, food * 0.05);
        sp.eats.forEach((pid) => {
          if (selected.indexOf(pid) >= 0 && s.populations[pid] > 0) {
            const take = eatShare * ((s.populations[pid] || 0) / food);
            s.populations[pid] = clamp(round1(s.populations[pid] - take), 0, 100);
          }
        });
        if (delta > 0) notes.push(sp.name + ' found enough plants to stay steady or grow.');
      }
      s.populations[id] = clamp(round1(pop + delta), 0, 100);
    });

    // Predators
    selected.forEach((id) => {
      const sp = SPECIES[id];
      if (!sp || sp.role !== 'predator') return;
      let pop = s.populations[id] || 0;
      const food = preyFoodFor(id, s.populations, selected);
      let delta;
      if (food < 10) {
        delta = -5 - (10 - food) * 0.3;
        notes.push(sp.name + ' declined: not enough prey animals (model).');
      } else {
        delta = Math.min(5, food * 0.03) - 1.5;
        const eatShare = Math.min(5, food * 0.04);
        sp.eats.forEach((hid) => {
          if (selected.indexOf(hid) >= 0 && s.populations[hid] > 0) {
            const take = eatShare * ((s.populations[hid] || 0) / food);
            s.populations[hid] = clamp(round1(s.populations[hid] - take), 0, 100);
          }
        });
        if (delta > 0) notes.push(sp.name + ' found prey and held on (gentle model — no graphic hunting).');
      }
      s.populations[id] = clamp(round1(pop + delta), 0, 100);
    });

    // Sanitize
    Object.keys(s.populations).forEach((k) => {
      s.populations[k] = clamp(round1(s.populations[k]), 0, 100);
    });

    s.step += 1;
    const summary = notes.length ? notes.slice(0, 4).join(' ') : 'Little changed this step.';
    s.log.push({ step: s.step, summary: summary, before: before, after: Object.assign({}, s.populations) });
    if (s.log.length > 40) s.log.shift();
    return s;
  }

  function stepN(state, n) {
    let s = state;
    const times = Math.max(0, Math.floor(n));
    for (let i = 0; i < times; i++) s = stepOnce(s);
    return s;
  }

  function relationships(selected) {
    const edges = [];
    selected.forEach((id) => {
      const sp = SPECIES[id];
      if (!sp || !sp.eats) return;
      sp.eats.forEach((food) => {
        if (selected.indexOf(food) >= 0) {
          edges.push({
            from: food,
            to: id,
            label: SPECIES[food].name + ' → ' + sp.name + ' (energy/food to consumer)'
          });
        }
      });
    });
    return edges;
  }

  function healthyMeadow() {
    return createState({
      sunlight: 75,
      water: 70,
      selected: ['grass', 'clover', 'rabbit', 'grasshopper', 'fox'],
      populations: {
        grass: 70, clover: 55, reed: 0, rabbit: 45, grasshopper: 40, duck: 0, fox: 25, hawk: 0
      }
    });
  }

  /** Three starting scenarios for predict/experiment. */
  const SCENARIOS = {
    sunnyDry: {
      id: 'sunnyDry',
      name: 'Sunny & Dry',
      blurb: 'Lots of sun, but the soil is thirsty.',
      state: () => createState({
        sunlight: 90,
        water: 25,
        selected: ['grass', 'clover', 'rabbit', 'grasshopper', 'fox'],
        populations: { grass: 50, clover: 40, rabbit: 35, grasshopper: 30, fox: 20 }
      })
    },
    cloudyWet: {
      id: 'cloudyWet',
      name: 'Cloudy & Wet',
      blurb: 'Plenty of water, but sunlight is low.',
      state: () => createState({
        sunlight: 25,
        water: 85,
        selected: ['grass', 'clover', 'rabbit', 'grasshopper', 'fox'],
        populations: { grass: 50, clover: 40, rabbit: 35, grasshopper: 30, fox: 20 }
      })
    },
    balanced: {
      id: 'balanced',
      name: 'Balanced Start',
      blurb: 'A healthy starting meadow (model example).',
      state: () => healthyMeadow()
    }
  };

  /** Unfamiliar restore scenario: wetland edge with duck + hawk, drought. */
  function crisisScenario() {
    return createState({
      sunlight: 80,
      water: 18,
      selected: ['reed', 'clover', 'duck', 'grasshopper', 'hawk'],
      populations: {
        reed: 22, clover: 15, grass: 0, duck: 28, grasshopper: 20, rabbit: 0, hawk: 18, fox: 0
      }
    });
  }

  function healthScore(state) {
    const sel = state.selected;
    if (!sel.length) return 0;
    let sum = 0;
    let n = 0;
    sel.forEach((id) => {
      sum += state.populations[id] || 0;
      n++;
    });
    const avg = n ? sum / n : 0;
    const plants = producersIn(sel).reduce((a, id) => a + (state.populations[id] || 0), 0);
    const bonus = plants > 40 ? 10 : 0;
    return clamp(round1(avg + bonus * 0.3), 0, 100);
  }

  const API = {
    SPECIES,
    SCENARIOS,
    clamp,
    createState,
    cloneState,
    habitatViable,
    stepOnce,
    stepN,
    relationships,
    healthyMeadow,
    crisisScenario,
    healthScore,
    plantFoodFor,
    preyFoodFor,
    producersIn,
    herbivoresIn,
    predatorsIn
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else global.EcoModel = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
