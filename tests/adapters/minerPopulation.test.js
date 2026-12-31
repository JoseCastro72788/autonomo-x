'use strict';

// Sessão 08 (etapa 4): população e corpo do minerador.

const test = require('node:test');
const assert = require('node:assert');

// Valores iguais aos da API do Screeps
Object.assign(global, {
  OK: 0, ERR_NAME_EXISTS: -3, ERR_BUSY: -4, ERR_NOT_ENOUGH_ENERGY: -6,
  ERR_NOT_ENOUGH_RESOURCES: -6,
  FIND_SOURCES: 105, FIND_STRUCTURES: 107, FIND_MY_CONSTRUCTION_SITES: 114,
  RESOURCE_ENERGY: 'energy', STRUCTURE_CONTAINER: 'container',
  STRUCTURE_EXTENSION: 'extension', CARRY_CAPACITY: 50, TERRAIN_MASK_WALL: 1,
  WORK: 'work', CARRY: 'carry', MOVE: 'move',
  BODYPART_COST: { work: 100, carry: 50, move: 50 },
});

const { loop, buildObservation } = require('../../adapters/screeps/main');

const WORKER = ['work', 'carry', 'move'];
const MINER = ['work', 'work', 'move'];

// Uma fonte com um container vizinho e um Spawn.
function fakeWorld({ bodies = [WORKER, WORKER], available = 300, capacity = 300 } = {}) {
  const spawned = [];
  const pos = (x, y) => ({ x, y, roomName: 'W1N1' });
  const source = { id: 's1', energy: 3000, pos: pos(10, 10) };
  const container = {
    id: 'k1',
    structureType: 'container',
    pos: Object.assign(pos(11, 11), { findInRange: () => [source] }),
    store: { getUsedCapacity: () => 0 },
  };
  const creeps = {};
  bodies.forEach((body, i) => {
    creeps[`c${i}`] = {
      name: `c${i}`,
      spawning: false,
      memory: {},
      body: body.map((type) => ({ type, hits: 100 })),
      store: { getUsedCapacity: () => 0, getFreeCapacity: () => 50 },
      pos: { isEqualTo: () => false },
      harvest: () => 0,
      moveTo: () => 0,
    };
  });
  const spawn = {
    name: 'Spawn1',
    spawning: null,
    room: { energyAvailable: available, energyCapacityAvailable: capacity },
    pos: { roomName: 'W1N1', getRangeTo: () => 5 },
    spawnCreep: (body, name) => { spawned.push([body.join(), name]); return 0; },
  };
  const room = {
    find: (type) => ({ [FIND_SOURCES]: [source], [FIND_STRUCTURES]: [container] }[type] || []),
    getTerrain: () => ({ get: () => 0 }),
  };
  const game = {
    time: 9,
    creeps,
    spawns: { Spawn1: spawn },
    rooms: { W1N1: room },
    getObjectById: (id) => ({ s1: source, k1: container }[id] || null),
  };
  return { game, room, spawned };
}

function runTick(t, options) {
  const world = fakeWorld(options);
  t.mock.method(console, 'log', () => {});
  global.Game = world.game;
  loop();
  delete global.Game;
  return world.spawned;
}

const MINER_REQUEST = [['work,work,move', 'miner-9-Spawn1']];
const WORKER_REQUEST = [['work,carry,move', 'worker-9-Spawn1']];

test('com o mínimo de trabalhadores, pede um minerador', (t) => {
  assert.deepStrictEqual(runTick(t), MINER_REQUEST);
});

test('abaixo do mínimo, há só um pedido e é de trabalhador', (t) => {
  assert.deepStrictEqual(runTick(t, { bodies: [WORKER] }), WORKER_REQUEST);
});

test('minerador não conta para o mínimo de trabalhadores', (t) => {
  assert.deepStrictEqual(runTick(t, { bodies: [WORKER, MINER] }), WORKER_REQUEST);
});

test('container já atendido: nenhum pedido', (t) => {
  assert.deepStrictEqual(runTick(t, { bodies: [WORKER, WORKER, MINER] }), []);
});

test('sem energia para os 250 do minerador, espera', (t) => {
  assert.deepStrictEqual(runTick(t, { available: 249 }), []);
});

test('só com mineradores vivos, o trabalhador usa a energia disponível', (t) => {
  const spawned = runTick(t, { bodies: [MINER], available: 300, capacity: 550 });
  assert.deepStrictEqual(spawned, WORKER_REQUEST);
});

test('vagas de build e upgrade ignoram mineradores', () => {
  const { game, room } = fakeWorld({ bodies: [WORKER, WORKER, MINER] });
  room.controller = { id: 'ctl', my: true, ticksToDowngrade: 10000 };
  const find = room.find;
  room.find = (type) => (type === FIND_MY_CONSTRUCTION_SITES ? [{ id: 'b1' }] : find(type));
  const slots = buildObservation(game).tasks
    .filter((task) => task.type === 'upgrade' || task.type === 'build')
    .map((task) => [task.type, task.maxAgents]);
  assert.deepStrictEqual(slots, [['upgrade', 2], ['build', 2]]);
});
