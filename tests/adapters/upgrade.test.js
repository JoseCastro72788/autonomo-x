'use strict';

// Sessão 06: execução de "upgrade" (etapa 1) e criação da tarefa pelo mapper (etapa 2).

const test = require('node:test');
const assert = require('node:assert');
const { executeAll } = require('../../adapters/screeps/managers/actionManager');
const { buildObservation } = require('../../adapters/screeps/mappers/observationMapper');
const { decide } = require('../../core/services/decisionService');

// Valores iguais aos da API do Screeps
Object.assign(global, {
  FIND_SOURCES: 105,
  FIND_STRUCTURES: 107,
  STRUCTURE_CONTAINER: 'container',
  FIND_MY_CONSTRUCTION_SITES: 114,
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
  const controller = { id: 'c1', my: true, ticksToDowngrade: 20000 };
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

// --- Etapa 2: tarefa "upgrade" ---

// Sala sem fontes, com Controller e um Spawn cujo espaço livre o teste controla.
function taskWorld({
  controller = { id: 'c1', my: true, ticksToDowngrade: 20000 }, spawnFree = 0, energy = 50,
} = {}) {
  const world = fakeWorld({ energy });
  const spawn = {
    id: 'sp1',
    free: spawnFree,
    pos: { roomName: 'W1N1' },
    store: { getFreeCapacity: () => spawn.free },
  };
  world.game.spawns = { Spawn1: spawn };
  world.game.rooms = { W1N1: { controller, find: () => [] } };
  world.game.getObjectById = (id) => ({ c1: controller, sp1: spawn }[id] || null);
  world.creep.transfer = () => 0;
  return Object.assign(world, { spawn });
}

const upgradeTasks = (world) => buildObservation(world.game).tasks
  .filter((task) => task.type === 'upgrade');
const actionsOf = (world) => decide(buildObservation(world.game))
  .map((action) => `${action.agentId}:${action.actionType}`);

test('tarefa upgrade: só com Controller próprio', () => {
  [null, { id: 'c1', my: false }, { id: 'c1' }].forEach((controller) => {
    assert.deepStrictEqual(upgradeTasks(taskWorld({ controller })), []);
  });
  const noRooms = taskWorld();
  noRooms.game.rooms = {};
  assert.deepStrictEqual(upgradeTasks(noRooms), []);
  assert.deepStrictEqual(upgradeTasks(taskWorld()).map((t) => [t.id, t.targetId]), [['upgrade-c1', 'c1']]);
});

test('tarefa upgrade: prioridade abaixo das entregas', () => {
  const world = taskWorld({ spawnFree: 100 });
  world.game.structures = {
    e1: { id: 'e1', structureType: 'extension', store: { getFreeCapacity: () => 50 } },
  };
  const { tasks } = buildObservation(world.game);
  const [upgrade] = tasks.filter((task) => task.type === 'upgrade');
  const delivers = tasks.filter((task) => task.type === 'deliver');
  assert.strictEqual(delivers.length, 2);
  delivers.forEach((deliver) => assert.ok(upgrade.priority < deliver.priority));
});

test('tarefa upgrade: maxAgents = max(1, Creeps)', () => {
  const world = taskWorld();
  world.game.creeps.w2 = Object.assign({}, world.creep, { name: 'w2' });
  world.game.creeps.w3 = Object.assign({}, world.creep, { name: 'w3' });
  assert.strictEqual(upgradeTasks(world)[0].maxAgents, 3);
  world.game.creeps = {};
  assert.strictEqual(upgradeTasks(world)[0].maxAgents, 1);
});

test('capacidade upgrade: exige WORK viva, energia e estado de entrega', () => {
  const can = (world) => buildObservation(world.game).agents[0].capabilities.includes('upgrade');
  assert.strictEqual(can(taskWorld()), true);
  assert.strictEqual(can(taskWorld({ energy: 0 })), false);

  const deadWork = taskWorld();
  deadWork.creep.body[0].hits = 0;
  assert.strictEqual(can(deadWork), false);
  assert.deepStrictEqual(actionsOf(deadWork), []);

  const partial = taskWorld({ energy: 30 });
  assert.strictEqual(can(partial), false);
  delete partial.creep.memory;
  assert.strictEqual(can(partial), false);
  partial.creep.memory = { working: true };
  assert.strictEqual(can(partial), true);
});

test('tarefa upgrade: nunca vira currentTaskId', () => {
  const world = taskWorld();
  world.creep.memory = { taskId: 'upgrade-c1', working: true };
  assert.strictEqual('currentTaskId' in buildObservation(world.game).agents[0], false);
});

test('ciclo: Spawn cheio faz upgrade; com espaço volta a deliver', () => {
  const world = taskWorld();
  const step = () => executeAll(decide(buildObservation(world.game)), world.game)
    .map((r) => `${r.action.actionType}=${r.status}`);
  assert.deepStrictEqual(step(), ['upgrade=upgrading']);
  world.spawn.free = 100;
  assert.deepStrictEqual(step(), ['deliver=transferred']);
  world.spawn.free = 0;
  assert.deepStrictEqual(step(), ['upgrade=upgrading']);
});

test('uma vaga de entrega e dois Creeps: um entrega, o outro faz upgrade', () => {
  const world = taskWorld({ spawnFree: 40 });
  world.game.creeps.w2 = Object.assign({}, world.creep, { name: 'w2', memory: {} });
  assert.deepStrictEqual(actionsOf(world), ['w1:deliver', 'w2:upgrade']);
});
