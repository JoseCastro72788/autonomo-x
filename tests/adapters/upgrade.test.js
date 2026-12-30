'use strict';

// Sessão 06, etapa 1: execução de "upgrade". A tarefa ainda não é criada pelo mapper,
// por isso os testes chamam o actionManager direto.

const test = require('node:test');
const assert = require('node:assert');
const { executeAll } = require('../../adapters/screeps/managers/actionManager');
const { buildObservation } = require('../../adapters/screeps/mappers/observationMapper');

// Valores iguais aos da API do Screeps
Object.assign(global, {
  FIND_SOURCES: 105,
  RESOURCE_ENERGY: 'energy',
  STRUCTURE_EXTENSION: 'extension',
  OK: 0,
  ERR_NOT_OWNER: -1,
  ERR_NO_PATH: -2,
  ERR_BUSY: -4,
  ERR_NOT_ENOUGH_RESOURCES: -6,
  ERR_NOT_IN_RANGE: -9,
  ERR_TIRED: -11,
  CARRY_CAPACITY: 50,
});

const ACTION = { agentId: 'w1', taskId: 'upgrade-c1', actionType: 'upgrade', targetId: 'c1' };

function fakeWorld({ upgradeCode = 0, energy = 50 } = {}) {
  const calls = [];
  const controller = { id: 'c1', my: true };
  const creep = {
    name: 'w1',
    spawning: false,
    memory: {},
    body: ['work', 'carry', 'move'].map((type) => ({ type, hits: 100 })),
    store: { getUsedCapacity: () => energy, getFreeCapacity: () => 50 - energy },
    upgradeController: (target) => { calls.push(['upgradeController', target.id]); return upgradeCode; },
    moveTo: (target) => { calls.push(['moveTo', target.id]); return 0; },
  };
  const game = {
    time: 1,
    creeps: { w1: creep },
    spawns: {},
    rooms: {},
    getObjectById: (id) => (id === 'c1' ? controller : null),
  };
  return { game, creep, calls };
}

const statusOf = (world) => executeAll([ACTION], world.game)[0].status;

test('upgrade: executa e grava só IDs e working=true', () => {
  const world = fakeWorld();
  assert.strictEqual(statusOf(world), 'upgrading');
  assert.deepStrictEqual(world.creep.memory, { taskId: 'upgrade-c1', targetId: 'c1', working: true });
  assert.deepStrictEqual(world.calls, [['upgradeController', 'c1']]);
});

test('upgrade: fora de alcance usa moveTo', () => {
  const world = fakeWorld({ upgradeCode: -9 });
  assert.strictEqual(statusOf(world), 'moving');
  assert.deepStrictEqual(world.calls, [['upgradeController', 'c1'], ['moveTo', 'c1']]);
});

test('upgrade: energia zerada, ocupado e erro da API não movem o Creep', () => {
  [[-6, 'empty'], [-4, 'busy'], [-1, 'upgrade_error']].forEach(([upgradeCode, status]) => {
    const world = fakeWorld({ upgradeCode });
    assert.strictEqual(statusOf(world), status);
    assert.strictEqual(world.calls.length, 1);
  });
});

test('upgrade: alvo nulo ou Creep morto não chamam a API nem tocam a Memory', () => {
  const noTarget = fakeWorld();
  noTarget.game.getObjectById = () => null;
  assert.strictEqual(statusOf(noTarget), 'target_missing');
  assert.deepStrictEqual(noTarget.creep.memory, {});
  assert.deepStrictEqual(noTarget.calls, []);

  const dead = fakeWorld();
  dead.game.creeps = {};
  assert.strictEqual(statusOf(dead), 'agent_missing');
  assert.deepStrictEqual(dead.calls, []);
});

test('upgrade: Memory ausente é recriada', () => {
  const world = fakeWorld();
  delete world.creep.memory;
  assert.strictEqual(statusOf(world), 'upgrading');
  assert.strictEqual(world.creep.memory.working, true);
});

test('upgrade: carga parcial segue gastando; carga zerada volta a coletar', () => {
  const capabilitiesAfterUpgrade = (energy) => {
    const world = fakeWorld({ energy });
    statusOf(world);
    return buildObservation(world.game).agents[0].capabilities;
  };
  assert.ok(capabilitiesAfterUpgrade(30).includes('deliver'));
  assert.ok(capabilitiesAfterUpgrade(0).includes('harvest'));
  assert.ok(!capabilitiesAfterUpgrade(0).includes('deliver'));
});
