const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function bootApp() {
  const elements = new Map();
  function element(id) {
    if (!elements.has(id)) elements.set(id, {
      id, dataset: {}, hidden: false, textContent: '', listeners: {},
      addEventListener(type, fn) { this.listeners[type] = fn; },
      click() { this.listeners.click?.({ preventDefault() {} }); },
    });
    return elements.get(id);
  }
  const screens = ['start', 'paused', 'over'].map(name => {
    const node = element(`screen-${name}`); node.dataset.screen = name; return node;
  });
  function context() { return { clearRect() {}, fillRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, setTransform() {} }; }
  const board = element('board'); board.getContext = context; board.style = {};
  const next = element('next'); next.getContext = context;
  const actionButtons = [];
  const document = {
    body: { dataset: {} },
    listeners: {},
    querySelector(selector) {
      if (selector === '#board') return board;
      if (selector === '#next') return next;
      return element(selector.slice(1));
    },
    querySelectorAll(selector) { return selector === '[data-screen]' ? screens : actionButtons; },
    addEventListener(type, fn) { this.listeners[type] = fn; },
  };
  const window = { innerWidth: 1000, innerHeight: 900, devicePixelRatio: 1, addEventListener() {} };
  const contextVm = { document, window, globalThis: null, requestAnimationFrame() {}, Math, console };
  contextVm.globalThis = contextVm;
  vm.runInNewContext(fs.readFileSync('static/game.js', 'utf8'), contextVm);
  return { document, element, key: key => document.listeners.keydown({ key, preventDefault() {} }) };
}

test('SPA switches start, playing, paused, and resumed without reload', () => {
  const app = bootApp();
  assert.equal(app.document.body.dataset.state, 'start');
  app.element('start').click();
  assert.equal(app.document.body.dataset.state, 'playing');
  app.key('p');
  assert.equal(app.document.body.dataset.state, 'paused');
  app.element('resume').click();
  assert.equal(app.document.body.dataset.state, 'playing');
});

test('SPA can be paused and resumed using Escape', () => {
  const app = bootApp();
  app.element('start').click();
  app.key('Escape');
  assert.equal(app.document.body.dataset.state, 'paused');
  app.key('Escape');
  assert.equal(app.document.body.dataset.state, 'playing');
});
