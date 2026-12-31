'use strict';

// Sessão 08: execução da ação "withdraw" (etapa 1) e criação da tarefa pelo mapper (etapa 2).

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
  ERR_FULL: -8,
  ERR_NOT_IN_RANGE: -9,
  ERR_INVALID_ARGS: -10,
  ERR_TIRED: -11,
  RESOURCE_ENERGY: 'energy',
  FIND_SOURCES: 105,
  FIND_STRUCTURES: 107,
  FIND_MY_CONSTRUCTION_SITES: 114,
  STRUCTURE_CONTAINER: 'container',
  STRUCTURE_EXTENSION: 'extension',
  CARRY_CAPACITY: 50,
  TERRAIN_MASK_WALL: 1,
});

const ACTION = { agentId: 'w1', taskId: 'withdraw-k1', actionType: 'withdraw', targetId: 'k1' };

function fakeWorld({ withdrawCode = 0, moveCode = 0 } = {}) {
  const calls = [];
  const container = { id: 'k1' };
  const creep = {
    name: 'w1',
    memory: {},
    withdraw: (target, resource) => {
      calls.push(['withdraw', target.id, resource]);
      return withdrawCode;
    },
    moveTo: (target) => { calls.push(['moveTo', target.id]); return moveCode; },
  };
  const game = {
    time: 1,
    creeps: { w1: creep },
    getObjectById: (id) => (id === 'k1' ? container : null),
  };
  return { game, creep, calls };
}

const statusOf = (world) => executeAll([ACTION], world.game)[0].status;

test('withdraw: retira energia, grava só IDs e working=false', () => {
  const world = fakeWorld();
  world.creep.memory = { working: true };
  assert.strictEqual(statusOf(world), 'withdrawn');
  assert.deepStrictEqual(world.creep.memory, { taskId: 'withdraw-k1', targetId: 'k1', working: false });
  assert.deepStrictEqual(world.calls, [['withdraw', 'k1', 'energy']]);
});

test('withdraw: fora de alcance usa moveTo e repassa o resultado', () => {
  [[0, 'moving'], [-11, 'tired'], [-2, 'no_path'], [-4, 'move_error']].forEach(([moveCode, status]) => {
    const world = fakeWorld({ withdrawCode: -9, moveCode });
    assert.strictEqual(statusOf(world), status);
    assert.deepStrictEqual(world.calls, [['withdraw', 'k1', 'energy'], ['moveTo', 'k1']]);
  });
});

test('withdraw: container vazio, Creep cheio, ocupado e erros não movem o Creep', () => {
  [
    [-6, 'target_empty'], [-8, 'full'], [-4, 'busy'],
    [-1, 'withdraw_error'], [-7, 'withdraw_error'], [-10, 'withdraw_error'],
  ].forEach(([withdrawCode, status]) => {
    const world = fakeWorld({ withdrawCode });
    assert.strictEqual(statusOf(world), status);
    assert.strictEqual(world.calls.length, 1);
  });
});

test('withdraw: container destruído não chama a API nem toca a Memory', () => {
  const world = fakeWorld();
  world.game.getObjectById = () => null;
  assert.strictEqual(statusOf(world), 'target_missing');
  assert.deepStrictEqual(world.creep.memory, {});
  assert.deepStrictEqual(world.calls, []);
});

test('withdraw: Creep morto não chama a API', () => {
  const world = fakeWorld();
  world.game.creeps = {};
  assert.strictEqual(statusOf(world), 'agent_missing');
  assert.deepStrictEqual(world.calls, []);
});

test('withdraw: Memory inválida é recriada', () => {
  const world = fakeWorld();
  world.creep.memory = null;
  assert.strictEqual(statusOf(world), 'withdrawn');
  assert.strictEqual(world.creep.memory.working, false);
});

// --- Etapa 2: tarefa "withdraw" ---

function container(id, energy, structureType = 'container') {
  // Longe da fonte (10,10): estes testes não envolvem a tarefa "mine".
  const pos = { x: 30, y: 30, roomName: 'W1N1' };
  return { id, structureType, pos, store: { getUsedCapacity: () => energy } };
}

// Sala com uma fonte colada no Spawn (gather com prioridade máxima) e estruturas do teste.
function taskWorld({ structures = [container('k1', 120)], energy = 0 } = {}) {
  const source = { id: 's1', energy: 3000, pos: { x: 10, y: 10, roomName: 'W1N1' } };
  const creep = {
    name: 'w1',
    spawning: false,
    memory: {},
    body: ['work', 'carry', 'move'].map((type) => ({ type, hits: 100 })),
    store: { getUsedCapacity: () => energy, getFreeCapacity: () => 50 - energy },
  };
  const game = {
    time: 1,
    creeps: { w1: creep },
    spawns: { Spawn1: { pos: { roomName: 'W1N1', getRangeTo: () => 1 }, store: { getFreeCapacity: () => 0 } } },
    rooms: {
      W1N1: {
        find: (type) => ({ [FIND_SOURCES]: [source], [FIND_STRUCTURES]: structures }[type] || []),
        getTerrain: () => ({ get: () => 0 }),
      },
    },
  };
  return { game, creep };
}

const agentOf = (world) => buildObservation(world.game).agents[0];

test('tarefa withdraw: uma por container com energia', () => {
  const world = taskWorld({
    structures: [container('k1', 120), container('k2', 0), container('t1', 500, 'tower')],
  });
  const tasks = buildObservation(world.game).tasks.filter((task) => task.type === 'withdraw');
  assert.deepStrictEqual(tasks, [{
    id: 'withdraw-k1',
    type: 'withdraw',
    targetId: 'k1',
    priority: 101,
    maxAgents: 3,
    requiredCapabilities: ['withdraw', 'carry', 'move'],
  }]);
});

test('capacidade withdraw: só fora do modo de entrega', () => {
  const can = (world) => agentOf(world).capabilities.includes('withdraw');
  assert.strictEqual(can(taskWorld()), true);
  assert.strictEqual(can(taskWorld({ energy: 30 })), true);
  assert.strictEqual(can(taskWorld({ energy: 50 })), false);
  const partial = taskWorld({ energy: 30 });
  partial.creep.memory = { working: true };
  assert.strictEqual(can(partial), false);
});

test('tarefa withdraw: vence gather; sem energia no container, volta a colher', () => {
  const typeOf = (world) => decide(buildObservation(world.game)).map((a) => a.actionType);
  assert.deepStrictEqual(typeOf(taskWorld()), ['withdraw']);
  assert.deepStrictEqual(typeOf(taskWorld({ structures: [container('k1', 0)] })), ['gather']);
});

test('tarefa withdraw: currentTaskId segue enquanto coleta e o container tem energia', () => {
  const withMemory = (options) => {
    const world = taskWorld(options);
    world.creep.memory = { taskId: 'withdraw-k1' };
    return agentOf(world).currentTaskId;
  };
  assert.strictEqual(withMemory(), 'withdraw-k1');
  assert.strictEqual(withMemory({ energy: 50 }), undefined);
  assert.strictEqual(withMemory({ structures: [container('k1', 0)] }), undefined);
});
