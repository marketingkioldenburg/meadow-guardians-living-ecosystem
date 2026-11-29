(function () {
  'use strict';
  const M = window.EcoModel;
  const KEY = 'meadow-guardians-v1';

  const state = {
    panel: 'welcome',
    completed: { build: false, experiment: false, restore: false },
    build: null,
    experiment: null,
    experimentId: 'balanced',
    prediction: null,
    predictionChecked: false,
    restore: null,
    restoredOk: false
  };

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        completed: state.completed,
        panel: state.panel,
        restoredOk: state.restoredOk
      }));
    } catch (_) {}
  }
  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!d) return;
      if (d.completed) Object.assign(state.completed, d.completed);
      if (d.restoredOk) state.restoredOk = true;
    } catch (_) {}
  }
  function clearStore() { try { localStorage.removeItem(KEY); } catch (_) {} }

  function fb(el, html, kind) {
    el.hidden = false;
    el.className = 'feedback' + (kind ? ' ' + kind : '');
    el.innerHTML = html;
  }

  function updateProgress() {
    const n = ['build', 'experiment', 'restore'].filter((k) => state.completed[k]).length;
    $('#progFill').style.width = (n / 3 * 100) + '%';
    $('#progBar').setAttribute('aria-valuenow', String(n));
    $('#progLabel').textContent = n + ' of 3 activities complete';
    $('#st-build').textContent = state.completed.build ? 'Complete' : 'Not started';
    $('#st-experiment').textContent = state.completed.experiment ? 'Complete' : 'Not started';
    $('#st-restore').textContent = state.completed.restore ? 'Complete' : 'Not started';
    $('#st-summary').textContent = n === 3 ? 'Ready' : 'Finish activities';
    save();
  }

  function showPanel(id) {
    state.panel = id;
    $$('.panel').forEach((p) => {
      const on = p.id === 'panel-' + id;
      p.classList.toggle('active', on);
      p.hidden = !on;
    });
    $$('.nav-btn').forEach((b) => b.setAttribute('aria-current', b.dataset.panel === id ? 'page' : 'false'));
    if (id === 'summary') renderSummary();
    const h = $('#panel-' + id + ' h2');
    if (h) h.focus();
    save();
  }

  function roleClass(role) {
    if (role === 'producer') return 'prod';
    if (role === 'herbivore') return 'herb';
    return 'pred';
  }

  function renderMeters(container, eco) {
    container.innerHTML = '';
    // resources
    [['Sunlight', eco.sunlight, 'sun'], ['Water', eco.water, 'water']].forEach(([label, val, cls]) => {
      const row = document.createElement('div');
      row.className = 'meter-row';
      row.innerHTML = '<div>' + label + '</div><div class="meter-track"><div class="meter-fill ' + cls + '" style="width:' + val + '%"></div></div><div class="meter-val">' + val + '</div>';
      container.appendChild(row);
    });
    eco.selected.forEach((id) => {
      const sp = M.SPECIES[id];
      const val = eco.populations[id] || 0;
      const row = document.createElement('div');
      row.className = 'meter-row';
      row.innerHTML = '<div>' + sp.emoji + ' ' + sp.name + '</div><div class="meter-track"><div class="meter-fill ' + roleClass(sp.role) + '" style="width:' + val + '%"></div></div><div class="meter-val">' + val + '</div>';
      container.appendChild(row);
    });
  }

  function renderTable(tbody, eco, mode) {
    const rows = [];
    if (mode === 'exp') {
      rows.push('<tr><td>Sunlight</td><td>' + eco.sunlight + '</td><td>Resource (model)</td></tr>');
      rows.push('<tr><td>Water</td><td>' + eco.water + '</td><td>Resource (model)</td></tr>');
    }
    eco.selected.forEach((id) => {
      const sp = M.SPECIES[id];
      const v = eco.populations[id] || 0;
      if (mode === 'build') rows.push('<tr><td>' + sp.name + '</td><td>' + sp.role + '</td><td>' + v + '</td></tr>');
      else if (mode === 'restore') rows.push('<tr><td>' + sp.name + '</td><td>' + v + '</td></tr>');
      else rows.push('<tr><td>' + sp.name + '</td><td>' + v + '</td><td>' + sp.role + '</td></tr>');
    });
    tbody.innerHTML = rows.join('') || '<tr><td colspan="3">None selected</td></tr>';
  }

  /* ---- Build ---- */
  function ensureBuild() {
    if (!state.build) state.build = M.healthyMeadow();
  }

  function renderPicker(container, eco, onToggle) {
    container.innerHTML = '';
    Object.keys(M.SPECIES).forEach((id) => {
      const sp = M.SPECIES[id];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'species-btn';
      btn.setAttribute('aria-pressed', eco.selected.indexOf(id) >= 0 ? 'true' : 'false');
      btn.innerHTML = '<span>' + sp.emoji + ' ' + sp.name + '</span><span class="role ' + sp.role + '">' + sp.role + '</span>';
      btn.addEventListener('click', () => onToggle(id));
      container.appendChild(btn);
    });
  }

  function refreshBuild() {
    ensureBuild();
    const eco = state.build;
    renderPicker($('#speciesPicker'), eco, (id) => {
      const i = eco.selected.indexOf(id);
      if (i >= 0) {
        eco.selected.splice(i, 1);
        eco.populations[id] = 0;
      } else {
        eco.selected.push(id);
        if (!eco.populations[id]) eco.populations[id] = 40;
      }
      refreshBuild();
    });
    const v = M.habitatViable(eco.selected);
    $('#buildPills').innerHTML =
      '<span class="pill">Producers: ' + v.producers + '</span>' +
      '<span class="pill">Herbivores: ' + v.herbivores + '</span>' +
      '<span class="pill">Predators: ' + v.predators + '</span>' +
      '<span class="pill">' + (v.ok ? 'Viable ✓' : 'Not yet viable') + '</span>';
    const edges = M.relationships(eco.selected);
    $('#edgeList').innerHTML = edges.length
      ? edges.map((e) => '<li>' + e.label + '</li>').join('')
      : '<li>Select matching food pairs to see links.</li>';
    renderMeters($('#buildMeters'), eco);
    renderTable($('#buildTable tbody'), eco, 'build');
    fb($('#buildFb'), v.message, v.ok ? 'ok' : 'warn');
  }

  /* ---- Experiment ---- */
  function loadScenario(id) {
    const sc = M.SCENARIOS[id];
    state.experimentId = id;
    state.experiment = sc.state();
    state.prediction = null;
    state.predictionChecked = false;
    $$('[data-pred]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
    $('#sunSlider').value = state.experiment.sunlight;
    $('#waterSlider').value = state.experiment.water;
    $('#sunLabel').textContent = state.experiment.sunlight;
    $('#waterLabel').textContent = state.experiment.water;
    $$('#scenarioChoices button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.scenario === id ? 'true' : 'false'));
    refreshExp();
    fb($('#expFb'), 'Loaded “' + sc.name + '”: ' + sc.blurb + ' Make a prediction, then step.', 'ok');
  }

  function refreshExp() {
    const eco = state.experiment;
    if (!eco) return;
    eco.sunlight = Number($('#sunSlider').value);
    eco.water = Number($('#waterSlider').value);
    renderMeters($('#expMeters'), eco);
    renderTable($('#expTable tbody'), eco, 'exp');
    const last = eco.log[eco.log.length - 1];
    $('#expLog').textContent = last
      ? 'Day ' + last.step + ': ' + last.summary
      : 'No steps yet. Press Step simulation.';
  }

  function renderScenarios() {
    const box = $('#scenarioChoices');
    box.innerHTML = '';
    Object.keys(M.SCENARIOS).forEach((id) => {
      const sc = M.SCENARIOS[id];
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.scenario = id;
      b.setAttribute('aria-pressed', 'false');
      b.textContent = sc.name;
      b.addEventListener('click', () => loadScenario(id));
      box.appendChild(b);
    });
  }

  /* ---- Restore ---- */
  function loadCrisis() {
    state.restore = M.crisisScenario();
    state.restoredOk = false;
    $('#rSun').value = state.restore.sunlight;
    $('#rWater').value = state.restore.water;
    $('#rSunLabel').textContent = state.restore.sunlight;
    $('#rWaterLabel').textContent = state.restore.water;
    $('#crisisBlurb').textContent = 'Unfamiliar wetland edge: water is very low (model 18). Reeds and clover are weak; ducks and hawk need a food chain that can recover.';
    refreshRestore();
  }

  function refreshRestore() {
    const eco = state.restore;
    if (!eco) return;
    eco.sunlight = Number($('#rSun').value);
    eco.water = Number($('#rWater').value);
    renderPicker($('#restorePicker'), eco, (id) => {
      const i = eco.selected.indexOf(id);
      if (i >= 0) {
        eco.selected.splice(i, 1);
        eco.populations[id] = 0;
      } else {
        eco.selected.push(id);
        if (!eco.populations[id]) eco.populations[id] = 35;
      }
      refreshRestore();
    });
    renderMeters($('#rMeters'), eco);
    renderTable($('#rTable tbody'), eco, 'restore');
    const hs = M.healthScore(eco);
    $('#healthPill').textContent = 'Health score: ' + hs + ' (model)';
    $('#stepPill').textContent = 'Day: ' + eco.step;
    const last = eco.log[eco.log.length - 1];
    $('#rLog').textContent = last ? 'Day ' + last.step + ': ' + last.summary : 'Adjust water/sun or organisms, then step.';
    state.restoredOk = hs >= 45 && eco.water >= 40 && eco.step >= 2;
    if (state.restoredOk) {
      fb($('#rFb'), 'Looking better! Water is up and average life levels recovered in the model. Real wetlands are more complex — this only shows a teaching pattern.', 'ok');
    } else if ($('#rFb').className === 'feedback ok') {
      $('#rFb').hidden = true;
    }
  }

  function renderSummary() {
    const n = ['build', 'experiment', 'restore'].filter((k) => state.completed[k]).length;
    const box = $('#summaryBody');
    if (n < 3) {
      box.innerHTML = '<p>Progress: ' + n + '/3. Finish Build, Experiment, and Restore to unlock the debrief.</p>';
      return;
    }
    box.innerHTML =
      '<h3>What you practiced</h3><ul>' +
      '<li>Producers need sunlight and water.</li>' +
      '<li>Herbivores need plants; predators need prey — without food they cannot thrive forever in the model.</li>' +
      '<li>Changing one condition (like water) can ripple through the web.</li>' +
      '<li>This is a simplified model, not a guarantee for real ecosystems.</li></ul>';
  }

  function bind() {
    $$('.nav-btn').forEach((b) => b.addEventListener('click', () => showPanel(b.dataset.panel)));
    $('#btnStart').addEventListener('click', () => showPanel('build'));
    $('#btnKeys').addEventListener('click', () => {
      fb($('#welcomeFb'), 'Tab moves focus. Enter/Space activates buttons. Every chart has a table. You never need drag-and-drop.', 'ok');
    });
    $('#btnResetAll').addEventListener('click', () => {
      clearStore();
      state.completed = { build: false, experiment: false, restore: false };
      state.build = M.healthyMeadow();
      state.prediction = null;
      state.predictionChecked = false;
      state.restoredOk = false;
      loadScenario('balanced');
      loadCrisis();
      refreshBuild();
      updateProgress();
      showPanel('welcome');
      fb($('#welcomeFb'), 'All progress cleared from memory and browser storage.', 'ok');
    });

    $('#buildHealthy').addEventListener('click', () => { state.build = M.healthyMeadow(); refreshBuild(); });
    $('#buildClear').addEventListener('click', () => {
      state.build = M.createState({ sunlight: 70, water: 70, selected: [], populations: {} });
      refreshBuild();
    });
    $('#buildHint').addEventListener('click', () => {
      fb($('#buildFb'), 'Scaffold: pick Grass + Clover, Rabbit + Grasshopper, and Fox. Then check the food links list.', 'warn');
    });
    $('#buildStep').addEventListener('click', () => {
      ensureBuild();
      state.build = M.stepOnce(state.build);
      refreshBuild();
      const last = state.build.log[state.build.log.length - 1];
      fb($('#buildStepFb'), last.summary, 'ok');
    });
    $('#buildReset').addEventListener('click', () => {
      const sel = state.build ? state.build.selected.slice() : [];
      state.build = M.healthyMeadow();
      if (sel.length) {
        state.build.selected = sel;
        sel.forEach((id) => { if (!state.build.populations[id]) state.build.populations[id] = 40; });
      }
      refreshBuild();
      $('#buildStepFb').hidden = true;
    });
    $('#buildDone').addEventListener('click', () => {
      ensureBuild();
      const v = M.habitatViable(state.build.selected);
      if (!v.ok) {
        fb($('#buildFb'), v.message + ' Keep editing until the habitat is viable.', 'warn');
        return;
      }
      state.completed.build = true;
      updateProgress();
      showPanel('experiment');
    });

    $('#sunSlider').addEventListener('input', () => {
      $('#sunLabel').textContent = $('#sunSlider').value;
      if (state.experiment) { state.experiment.sunlight = Number($('#sunSlider').value); refreshExp(); }
    });
    $('#waterSlider').addEventListener('input', () => {
      $('#waterLabel').textContent = $('#waterSlider').value;
      if (state.experiment) { state.experiment.water = Number($('#waterSlider').value); refreshExp(); }
    });
    $$('[data-pred]').forEach((b) => b.addEventListener('click', () => {
      $$('[data-pred]').forEach((x) => x.setAttribute('aria-pressed', 'false'));
      b.setAttribute('aria-pressed', 'true');
      state.prediction = b.dataset.pred;
      fb($('#expFb'), 'Prediction locked. Change water/sun if you like, then step to test it.', 'ok');
    }));
    $('#predSkip').addEventListener('click', () => {
      state.prediction = 'skip';
      $$('[data-pred]').forEach((x) => x.setAttribute('aria-pressed', 'false'));
      fb($('#expFb'), 'Prediction skipped — you can still experiment.', 'ok');
    });
    function runExpSteps(n) {
      if (!state.experiment) loadScenario(state.experimentId);
      const beforePlants = M.producersIn(state.experiment.selected).reduce((a, id) => a + (state.experiment.populations[id] || 0), 0);
      state.experiment.sunlight = Number($('#sunSlider').value);
      state.experiment.water = Number($('#waterSlider').value);
      state.experiment = M.stepN(state.experiment, n);
      refreshExp();
      const afterPlants = M.producersIn(state.experiment.selected).reduce((a, id) => a + (state.experiment.populations[id] || 0), 0);
      let msg = state.experiment.log[state.experiment.log.length - 1].summary;
      if (state.prediction && state.prediction !== 'skip' && !state.predictionChecked && state.experiment.water <= 35) {
        state.predictionChecked = true;
        const shrank = afterPlants < beforePlants - 0.5;
        if (state.prediction === 'shrink' && shrank) msg += ' Your prediction matched the model: plants struggled when water was low.';
        else if (state.prediction === 'grow' && shrank) msg += ' Counterexample: with low water, plants did not grow quickly — they lost level.';
        else if (state.prediction === 'same' && shrank) msg += ' Plants changed — low water usually does not leave them the same in this model.';
        else msg += ' Compare plant levels before and after in the table.';
      }
      fb($('#expFb'), msg, 'ok');
    }
    $('#expStep').addEventListener('click', () => runExpSteps(1));
    $('#expStep3').addEventListener('click', () => runExpSteps(3));
    $('#expPause').addEventListener('click', () => {
      fb($('#expFb'), 'Paused. Read the meters and table: sunlight and water are resources; plant bars respond first, then animals.', 'warn');
    });
    $('#expReset').addEventListener('click', () => loadScenario(state.experimentId));
    $('#expHint').addEventListener('click', () => {
      fb($('#expFb'), 'Try Sunny & Dry, predict “shrink”, lower water further, then Step ×3. Watch plant rows in the table.', 'warn');
    });
    $('#expDone').addEventListener('click', () => {
      if (!state.experiment || state.experiment.step < 1) {
        fb($('#expFb'), 'Run at least one simulation step (try all three scenarios over time).', 'warn');
        return;
      }
      state.completed.experiment = true;
      updateProgress();
      showPanel('restore');
    });

    $('#rSun').addEventListener('input', () => { $('#rSunLabel').textContent = $('#rSun').value; refreshRestore(); });
    $('#rWater').addEventListener('input', () => { $('#rWaterLabel').textContent = $('#rWater').value; refreshRestore(); });
    $('#rStep').addEventListener('click', () => {
      state.restore.sunlight = Number($('#rSun').value);
      state.restore.water = Number($('#rWater').value);
      state.restore = M.stepOnce(state.restore);
      refreshRestore();
      fb($('#rFb'), state.restore.log[state.restore.log.length - 1].summary, 'ok');
    });
    $('#rStep3').addEventListener('click', () => {
      state.restore.sunlight = Number($('#rSun').value);
      state.restore.water = Number($('#rWater').value);
      state.restore = M.stepN(state.restore, 3);
      refreshRestore();
      fb($('#rFb'), state.restore.log[state.restore.log.length - 1].summary, 'ok');
    });
    $('#rReload').addEventListener('click', () => {
      loadCrisis();
      fb($('#rFb'), 'Crisis reloaded to the unfamiliar starting state.', 'ok');
    });
    $('#rHint').addEventListener('click', () => {
      fb($('#rFb'), 'Scaffold: raise water toward 60+, keep some reeds/clover, keep a plant-eater and the hawk (or fox). Step a few days and watch health score.', 'warn');
    });
    $('#rDone').addEventListener('click', () => {
      if (!state.restore || state.restore.step < 1) {
        fb($('#rFb'), 'Make at least one change and step the model before finishing.', 'warn');
        return;
      }
      if (!state.restoredOk && M.healthScore(state.restore) < 40) {
        fb($('#rFb'), 'Keep repairing — raise water and step until the health score climbs (or retry freely). Hint available.', 'warn');
        return;
      }
      state.completed.restore = true;
      updateProgress();
      showPanel('summary');
    });

    $('#sumReplay').addEventListener('click', () => showPanel('welcome'));
    $('#sumPractice').addEventListener('click', () => {
      fb($('#practiceFb'), 'Offline idea: on paper, draw Grass → Rabbit → Fox. Circle what needs sunlight. Then open Build and recreate your drawing.', 'ok');
    });
  }

  function init() {
    load();
    state.build = M.healthyMeadow();
    renderScenarios();
    loadScenario('balanced');
    loadCrisis();
    refreshBuild();
    bind();
    updateProgress();
    showPanel('welcome');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
