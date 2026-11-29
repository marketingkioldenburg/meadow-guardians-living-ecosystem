const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function fixture() {
  function element() {
    return { value: '', innerHTML: '', textContent: '', hidden: true, style: {}, dataset: {},
      events: {}, classList: { toggle() {} }, setAttribute() {}, appendChild() {}, focus() {},
      addEventListener(name, fn) { this.events[name] = fn; } };
  }
  const elements = new Map();
  const get = key => { if (!elements.has(key)) elements.set(key, element()); return elements.get(key); };
  const context = vm.createContext({ console, localStorage: { setItem() {} },
    document: { readyState: 'loading', addEventListener() {}, querySelector: get,
      querySelectorAll: () => [], createElement: element } });
  context.window = context;
  for (const file of ['ecosystem-model.js', 'app.js']) {
    let source = fs.readFileSync(path.join(__dirname, '../js', file), 'utf8');
    if (file === 'app.js') source = source.replace(/\}\)\(\);\s*$/, 'globalThis.api={state,refreshRestore,bind};})();');
    vm.runInContext(source, context);
  }
  context.api.bind();
  context.api.state.restore = context.EcoModel.healthyMeadow();
  context.api.state.restore.step = 2;
  get('#rSun').value = '75';
  get('#rWater').value = '70';
  context.api.refreshRestore();
  return { ...context.api, get };
}

const checks = [
  ['healthy restoration still completes', () => {
    const f = fixture();
    assert.equal(f.state.restoredOk, true);
    f.get('#rDone').events.click();
    assert.equal(f.state.completed.restore, true);
  }],
  ['collapsed restoration loses its earlier success flag', () => {
    const f = fixture();
    for (const id of Object.keys(f.state.restore.populations)) f.state.restore.populations[id] = 0;
    f.get('#rWater').value = '0';
    f.refreshRestore();
    assert.equal(f.state.restoredOk, false);
    assert.ok(f.get('#rFb').hidden || !f.get('#rFb').innerHTML.includes('Looking better!'));
  }],
  ['collapsed restoration cannot complete after earlier success', () => {
    const f = fixture();
    for (const id of Object.keys(f.state.restore.populations)) f.state.restore.populations[id] = 0;
    f.get('#rWater').value = '0';
    f.refreshRestore();
    f.get('#rDone').events.click();
    assert.equal(f.state.completed.restore, false);
  }]
];
let failures = 0;
for (const [name, check] of checks) {
  try { check(); console.log('PASS ' + name); }
  catch (error) { failures++; console.error('FAIL ' + name + ': ' + error.message); }
}
process.exitCode = failures ? 1 : 0;
