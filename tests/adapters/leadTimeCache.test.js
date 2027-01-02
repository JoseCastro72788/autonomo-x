'use strict';

// Sessão 10 (etapa 2): antecedência calculada no máximo 1x por container por tick.

const test = require('node:test');
const assert = require('node:assert');

// Valores iguais aos da API do Screeps
Object.assign(global, {
  OK: 0, ERR_NAME_EXISTS: -3, ERR_BUSY: -4, ERR_NOT_ENOUGH_ENERGY: -6,
  ERR_NOT_ENOUGH_RESOURCES: -6,
  FIND_SOURCES: 105, FIND_STRUCTURES: 107, FIND_MY_CONSTRUCTION_SITES: 114,
  RESOURCE_ENERGY: 'energy', STRUCTURE_CONTAINER: 'container',
  STRUCTURE_EXTENSION: 'extension', CARRY_CAPACITY: 50,
  TERRAIN_MASK_WALL: 1, TERRAIN_MASK_SWAMP: 2, CREEP_SPAWN_TIME: 3,
  WORK: 'work', CARRY: 'carry', MOVE: 'move',
  BODYPART_COST: { work: 100, carry: 50, move: 50 },
});

const { loop, buildObservation } = require('../../adapters/screeps/main');

const WORKER = ['work', 'carry', 'move'];
const MINER = ['work', 'work', 'move'];

function fakeCreep(name, body, { ttl, taskId } = {}) {
  return {
    name,
    spawning: ttl === undefined,
    ticksToLive: ttl,
    memory: taskId ? { taskId } : {},
    body: body.map((type) => ({ type, hits: 100 })),
    store: { getUsedCapacity: () => 0, getFreeCapacity: () => 50 },
    pos: { isEqualTo: () => false },
    harvest: () => 0,
    moveTo: () => 0,
  };
}

// Um par fonte + container por posição; calls guarda o id de cada findPathTo.
function fakeWorld({ containers: count = 1, miners = [] } = {}) {
  const calls = [];
  const spawned = [];
  const path = { distance: 10 };
  const pos = (x, y) => ({ x, y, roomName: 'W1N1' });
  const indexes = Array.from({ length: count }, (_, i) => i);
  const sources = indexes.map((i) => ({ id: `s${i + 1}`, energy: 3000, pos: pos(10 + i * 20, 10) }));
  const containers = indexes.map((i) => ({
    id: `k${i + 1}`,
    structureType: 'container',
    pos: Object.assign(pos(11 + i * 20, 11), { findInRange: () => [sources[i]] }),
    store: { getUsedCapacity: () => 0 },
  }));
  const terrain = { get: () => 0 };
  const creeps = {};
  [fakeCreep('w1', WORKER, { ttl: 1000 }), fakeCreep('w2', WORKER, { ttl: 1000 }), ...miners]
    .forEach((creep) => { creeps[creep.name] = creep; });
  const spawn = {
    name: 'Spawn1',
    spawning: null,
    room: { energyAvailable: 300, energyCapacityAvailable: 300, getTerrain: () => terrain },
    pos: {
      roomName: 'W1N1',
      getRangeTo: () => 5,
      findPathTo: (target) => {
        calls.push(target.id);
        return Array.from({ length: path.distance }, (_, x) => ({ x, y: 0 }));
      },
    },
    spawnCreep: (body, name) => { spawned.push(name); return 0; },
  };
  const room = {
    find: (type) => ({ [FIND_SOURCES]: sources, [FIND_STRUCTURES]: containers }[type] || []),
    getTerrain: () => terrain,
  };
  const byId = new Map([...sources, ...containers].map((object) => [object.id, object]));
  const game = {
    time: 9,
    creeps,
    spawns: { Spawn1: spawn },
    rooms: { W1N1: room },
    getObjectById: (id) => byId.get(id) || null,
  };
  return { game, calls, spawned, path };
}

function runTick(t, game) {
  t.mock.method(console, 'log', () => {});
  global.Game = game;
  loop();
  delete global.Game;
}

const miner = (name, ttl, task) => fakeCreep(name, MINER, { ttl, taskId: task });

test('1 findPathTo por container no tick, partilhado entre mapper e reposição', (t) => {
  const { game, calls } = fakeWorld({ miners: [miner('m1', 500, 'mine-k1')] });
  runTick(t, game);
  assert.deepStrictEqual(calls, ['k1']);
});

test('sem minerador vivo (nenhum ou só nascendo) não calcula caminho', (t) => {
  const empty = fakeWorld();
  runTick(t, empty.game);
  assert.deepStrictEqual(empty.calls, []);
  const spawning = fakeWorld({ miners: [miner('sub', undefined, 'mine-k1')] });
  runTick(t, spawning.game);
  assert.deepStrictEqual(spawning.calls, []);
});

test('o tick seguinte recalcula e usa o caminho novo', (t) => {
  const { game, calls, spawned, path } = fakeWorld({ miners: [miner('m1', 30, 'mine-k1')] });
  runTick(t, game); // antecedência 29: ainda não pede
  assert.deepStrictEqual(spawned, []);
  game.time += 1;
  path.distance = 11; // antecedência 31
  runTick(t, game);
  assert.deepStrictEqual(calls, ['k1', 'k1']);
  assert.deepStrictEqual(spawned, ['miner-10-Spawn1']);
});

test('2 containers: 1 findPathTo para cada um', (t) => {
  const miners = [miner('m1', 500, 'mine-k1'), miner('m2', 500, 'mine-k2')];
  const { game, calls } = fakeWorld({ containers: 2, miners });
  runTick(t, game);
  assert.deepStrictEqual(calls.sort(), ['k1', 'k2']);
});

test('buildObservation com um só argumento não reaproveita o cache entre chamadas', () => {
  const { game, calls } = fakeWorld({ miners: [miner('m1', 500, 'mine-k1')] });
  buildObservation(game);
  buildObservation(game);
  assert.deepStrictEqual(calls, ['k1', 'k1']);
});
