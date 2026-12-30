'use strict';

const test = require('node:test');
const assert = require('node:assert');
const vm = require('node:vm');
const { buildObservation, loop } = require('../../adapters/screeps/main');
const { bundle } = require('../../adapters/screeps/build');
const { createObservation } = require('../../core/contracts/observation');

// Valores iguais aos da API do Screeps
const CONSTANTS = {
  FIND_SOURCES: 105,
  RESOURCE_ENERGY: 'energy',
  OK: 0,
  ERR_NO_PATH: -2,
  ERR_NOT_ENOUGH_RESOURCES: -6,
  ERR_FULL: -8,
  ERR_NOT_IN_RANGE: -9,
  ERR_TIRED: -11,
  ERR_BUSY: -4,
};
Object.assign(global, CONSTANTS);

function fakeWorld({ harvestCode = 0, free = 50, energy = 3000 } = {}) {
  const calls = [];
  const source = { id: 's1', energy, pos: { roomName: 'W1N1' } };
  const creep = {
    name: 'w1',
    spawning: false,
    memory: {},
    body: ['work', 'carry', 'move'].map((type) => ({ type, hits: 100 })),
    store: { getFreeCapacity: () => free },
    harvest: () => { calls.push('harvest'); return harvestCode; },
    moveTo: () => { calls.push('moveTo'); return 0; },
  };
  const game = {
    time: 42,
    spawns: { Spawn1: { pos: { roomName: 'W1N1', getRangeTo: () => 5 } } },
    creeps: { w1: creep },
    rooms: { W1N1: { find: () => [source] } },
    getObjectById: (id) => (id === 's1' ? source : null),
  };
  return { game, creep, calls };
}

function runTick(t, world) {
  const log = t.mock.method(console, 'log', () => {});
  global.Game = world.game;
  loop();
  delete global.Game;
  return log.mock.calls[0].arguments[0];
}

test('observação Screeps respeita o contrato do core', () => {
  const observation = createObservation(buildObservation(fakeWorld().game));
  assert.strictEqual(observation.tasks[0].targetId, 's1');
  assert.strictEqual(observation.tasks[0].priority, 95);
});

test('ciclo ponta a ponta: colhe e grava só IDs em Memory', (t) => {
  const world = fakeWorld();
  assert.match(runTick(t, world), /w1:gather=harvesting/);
  assert.deepStrictEqual(world.creep.memory, { taskId: 'gather-s1', targetId: 's1' });
});

test('fora de alcance: move até a fonte', (t) => {
  const world = fakeWorld({ harvestCode: -9 });
  assert.match(runTick(t, world), /w1:gather=moving/);
  assert.deepStrictEqual(world.calls, ['harvest', 'moveTo']);
});

test('cheio ou fonte vazia: nenhuma ação', (t) => {
  const full = fakeWorld({ free: 0 });
  assert.match(runTick(t, full), /acoes=0/);
  t.mock.restoreAll();
  const empty = fakeWorld({ energy: 0 });
  assert.match(runTick(t, empty), /tarefas=0 acoes=0/);
});

test('arquivo único carrega sem require externo e executa o loop', () => {
  const world = fakeWorld();
  const lines = [];
  const module = { exports: {} };
  vm.runInNewContext(bundle(), {
    ...CONSTANTS, module, Game: world.game, console: { log: (line) => lines.push(line) },
  });
  module.exports.loop();
  assert.match(lines[0], /w1:gather=harvesting/);
});
