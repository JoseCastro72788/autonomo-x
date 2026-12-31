'use strict';

// Sessão 07: execução da ação "build" (etapa 1) e criação da tarefa pelo mapper (etapa 3).

const test = require('node:test');
const assert = require('node:assert');
const { executeAll } = require('../../adapters/screeps/managers/actionManager');
const { buildObservation } = require('../../adapters/screeps/mappers/observationMapper');
const { decide } = require('../../core/services/decisionService');

// Valores iguais aos da API do Screeps
Object.assign(global, {
  OK: 0,
  ERR_NOT_OWNER: -1,
  ERR_NO_PATH: -2,
  ERR_BUSY: -4,
  ERR_NOT_ENOUGH_RESOURCES: -6,
  ERR_INVALID_TARGET: -7,
  ERR_NOT_IN_RANGE: -9,
  ERR_TIRED: -11,
  FIND_SOURCES: 105,
  FIND_STRUCTURES: 107,
  STRUCTURE_CONTAINER: 'container',
  FIND_MY_CONSTRUCTION_SITES: 114,
  RESOURCE_ENERGY: 'energy',
  STRUCTURE_EXTENSION: 'extension',
  CARRY_CAPACITY: 50,
});

const ACTION = { agentId: 'w1', taskId: 'build-s1', actionType: 'build', targetId: 's1' };

function fakeWorld({ buildCode = 0, moveCode = 0 } = {}) {
  const calls = [];
  const site = { id: 's1' };
  const creep = {
    name: 'w1',
    memory: {},
    build: (target) => { calls.push(['build', target.id]); return buildCode; },
    moveTo: (target) => { calls.push(['moveTo', target.id]); return moveCode; },
  };
  const game = {
    time: 1,
    creeps: { w1: creep },
    getObjectById: (id) => (id === 's1' ? site : null),
  };
  return { game, creep, calls };
}

const statusOf = (world) => executeAll([ACTION], world.game)[0].status;

test('build: executa e grava só IDs e working=true', () => {
  const world = fakeWorld();
  assert.strictEqual(statusOf(world), 'building');
  assert.deepStrictEqual(world.creep.memory, { taskId: 'build-s1', targetId: 's1', working: true });
  assert.deepStrictEqual(world.calls, [['build', 's1']]);
});

test('build: fora de alcance usa moveTo e repassa o resultado', () => {
  [[0, 'moving'], [-11, 'tired'], [-2, 'no_path']].forEach(([moveCode, status]) => {
    const world = fakeWorld({ buildCode: -9, moveCode });
    assert.strictEqual(statusOf(world), status);
    assert.deepStrictEqual(world.calls, [['build', 's1'], ['moveTo', 's1']]);
  });
});

test('build: sem energia, ocupado, obstruído e sem permissão não movem o Creep', () => {
  [[-6, 'empty'], [-4, 'busy'], [-7, 'build_error'], [-1, 'build_error']]
    .forEach(([buildCode, status]) => {
      const world = fakeWorld({ buildCode });
      assert.strictEqual(statusOf(world), status);
      assert.strictEqual(world.calls.length, 1);
    });
});

test('build: obra que sumiu não chama a API nem toca a Memory', () => {
  const world = fakeWorld();
  world.game.getObjectById = () => null;
  assert.strictEqual(statusOf(world), 'target_missing');
  assert.deepStrictEqual(world.creep.memory, {});
  assert.deepStrictEqual(world.calls, []);
});

test('build: Memory inválida é recriada', () => {
  const world = fakeWorld();
  world.creep.memory = null;
  assert.strictEqual(statusOf(world), 'building');
  assert.strictEqual(world.creep.memory.working, true);
});

// --- Etapa 3: tarefa "build" ---

// Sala sem fontes, com Controller, um Spawn (cheio por padrão) e canteiros controlados pelo teste.
function taskWorld({
  controller = { id: 'c1', my: true, ticksToDowngrade: 20000 },
  sites = [{ id: 's1' }], workers = 1, energy = 50, spawnFree = 0,
} = {}) {
  const spawn = {
    id: 'sp1',
    free: spawnFree,
    pos: { roomName: 'W1N1' },
    store: { getFreeCapacity: () => spawn.free },
  };
  const creeps = {};
  for (let i = 1; i <= workers; i += 1) {
    creeps[`w${i}`] = {
      name: `w${i}`,
      spawning: false,
      memory: {},
      body: ['work', 'carry', 'move'].map((type) => ({ type, hits: 100 })),
      store: { getUsedCapacity: () => energy, getFreeCapacity: () => 50 - energy },
      build: () => 0,
      upgradeController: () => 0,
      transfer: () => 0,
    };
  }
  const objects = { sp1: spawn, c1: controller };
  sites.forEach((site) => { objects[site.id] = site; });
  const game = {
    time: 1,
    creeps,
    spawns: { Spawn1: spawn },
    rooms: {
      W1N1: {
        controller,
        find: (type) => (type === FIND_MY_CONSTRUCTION_SITES ? sites : []),
      },
    },
    getObjectById: (id) => objects[id] || null,
  };
  return { game, spawn };
}

const tasksOf = (world, type) => buildObservation(world.game).tasks
  .filter((task) => task.type === type);
const typesOf = (world) => decide(buildObservation(world.game))
  .map((action) => action.actionType)
  .sort();

test('tarefa build: sem canteiro não há tarefa e o upgrade segue como antes', () => {
  const world = taskWorld({ sites: [], workers: 3 });
  assert.deepStrictEqual(tasksOf(world, 'build'), []);
  const [upgrade] = tasksOf(world, 'upgrade');
  assert.deepStrictEqual([upgrade.priority, upgrade.maxAgents], [10, 3]);
  assert.deepStrictEqual(typesOf(world), ['upgrade', 'upgrade', 'upgrade']);
});

test('tarefa build: só em sala com Controller próprio', () => {
  [null, { id: 'c1', my: false }, { id: 'c1' }].forEach((controller) => {
    assert.deepStrictEqual(tasksOf(taskWorld({ controller }), 'build'), []);
  });
  const tasks = tasksOf(taskWorld({ sites: [{ id: 's1' }, { id: 's2' }] }), 'build');
  assert.deepStrictEqual(tasks.map((t) => [t.id, t.targetId]), [['build-s1', 's1'], ['build-s2', 's2']]);
});

test('tarefa build: normal, build 50 > upgrade 10 e todos constroem', () => {
  const world = taskWorld({ workers: 3 });
  const [build] = tasksOf(world, 'build');
  assert.deepStrictEqual([build.priority, build.maxAgents], [50, 3]);
  assert.strictEqual(tasksOf(world, 'upgrade')[0].priority, 10);
  assert.deepStrictEqual(typesOf(world), ['build', 'build', 'build']);
  assert.strictEqual(tasksOf(taskWorld({ workers: 0 }), 'build')[0].maxAgents, 1);
});

test('tarefa build: urgente, 1 Creep faz upgrade e os demais constroem', () => {
  const controller = { id: 'c1', my: true, ticksToDowngrade: 3999 };
  const world = taskWorld({ controller, workers: 3 });
  const [upgrade] = tasksOf(world, 'upgrade');
  assert.deepStrictEqual([upgrade.priority, upgrade.maxAgents], [60, 1]);
  assert.deepStrictEqual(typesOf(world), ['build', 'build', 'upgrade']);
});

test('capacidade build: exige WORK viva, energia e estado de entrega', () => {
  const can = (world) => buildObservation(world.game).agents[0].capabilities.includes('build');
  assert.strictEqual(can(taskWorld()), true);
  assert.strictEqual(can(taskWorld({ energy: 0 })), false);
  assert.deepStrictEqual(typesOf(taskWorld({ energy: 0 })), []);

  const deadWork = taskWorld();
  deadWork.game.creeps.w1.body[0].hits = 0;
  assert.strictEqual(can(deadWork), false);
  assert.deepStrictEqual(typesOf(deadWork), []);

  const partial = taskWorld({ energy: 30 });
  assert.strictEqual(can(partial), false);
  partial.game.creeps.w1.memory = { working: true };
  assert.strictEqual(can(partial), true);
});

test('tarefa build: nunca vira currentTaskId', () => {
  const world = taskWorld();
  world.game.creeps.w1.memory = { taskId: 'build-s1', working: true };
  assert.strictEqual('currentTaskId' in buildObservation(world.game).agents[0], false);
});

test('ciclo: constrói, volta a deliver quando o Spawn tem espaço e retoma a obra', () => {
  const world = taskWorld();
  const step = () => executeAll(decide(buildObservation(world.game)), world.game)
    .map((r) => `${r.action.actionType}=${r.status}`);
  assert.deepStrictEqual(step(), ['build=building']);
  world.spawn.free = 100;
  assert.deepStrictEqual(step(), ['deliver=transferred']);
  world.spawn.free = 0;
  assert.deepStrictEqual(step(), ['build=building']);
});
