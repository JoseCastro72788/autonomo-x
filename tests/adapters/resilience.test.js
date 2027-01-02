'use strict';

// Sessão 10 (QA): casos de falha no loop completo.

const test = require('node:test');
const assert = require('node:assert');

// Valores iguais aos da API do Screeps
Object.assign(global, {
  OK: 0, ERR_NAME_EXISTS: -3, ERR_BUSY: -4, ERR_NOT_ENOUGH_ENERGY: -6,
  ERR_NOT_ENOUGH_RESOURCES: -6, ERR_FULL: -8,
  FIND_SOURCES: 105, FIND_STRUCTURES: 107, FIND_MY_CONSTRUCTION_SITES: 114,
  RESOURCE_ENERGY: 'energy', STRUCTURE_CONTAINER: 'container',
  STRUCTURE_EXTENSION: 'extension', CARRY_CAPACITY: 50,
  TERRAIN_MASK_WALL: 1, TERRAIN_MASK_SWAMP: 2, CREEP_SPAWN_TIME: 3,
  WORK: 'work', CARRY: 'carry', MOVE: 'move',
  BODYPART_COST: { work: 100, carry: 50, move: 50 },
});

const { loop } = require('../../adapters/screeps/main');

function fakeCreep(name) {
  return {
    name,
    spawning: false,
    ticksToLive: 1000,
    memory: {},
    body: ['work', 'carry', 'move'].map((type) => ({ type, hits: 100 })),
    store: { getUsedCapacity: () => 0, getFreeCapacity: () => 50 },
    harvest: () => 0,
    moveTo: () => 0,
  };
}

function fakeWorld({ names = ['w1', 'w2'], energy = 300 } = {}) {
  const spawned = [];
  const source = { id: 's1', energy: 3000, pos: { x: 10, y: 10, roomName: 'W1N1' } };
  const spawn = {
    name: 'Spawn1',
    spawning: null,
    room: { energyAvailable: energy, energyCapacityAvailable: 300 },
    pos: { roomName: 'W1N1', getRangeTo: () => 5 },
    spawnCreep: (body, name) => { spawned.push(name); return 0; },
  };
  const room = {
    find: (type) => (type === FIND_SOURCES ? [source] : []),
    getTerrain: () => ({ get: () => 0 }),
  };
  const game = {
    time: 7,
    creeps: Object.fromEntries(names.map((name) => [name, fakeCreep(name)])),
    spawns: { Spawn1: spawn },
    rooms: { W1N1: room },
    getObjectById: (id) => (id === 's1' ? source : null),
  };
  return { game, room, spawned };
}

function runTick(t, game) {
  const log = t.mock.method(console, 'log', () => {});
  global.Game = game;
  try {
    loop();
  } finally {
    delete global.Game;
  }
  return log.mock.calls.map((call) => call.arguments[0]).join('\n');
}

test('erro na observação: o loop não estoura e registra o tick', (t) => {
  const world = fakeWorld();
  world.room.find = () => { throw new Error('boom'); };
  assert.match(runTick(t, world.game), /\[tick 7\] erro no loop: Error: boom/);
});

test('exceção em um Creep não interrompe os demais', (t) => {
  const world = fakeWorld();
  world.game.creeps.w1.harvest = () => { throw new Error('boom'); };
  const output = runTick(t, world.game);
  assert.match(output, /w1:gather=exception/);
  assert.match(output, /w2:gather=harvesting/);
});

test('sem Spawn e sem Creeps: registra no_spawn', (t) => {
  const world = fakeWorld({ names: [] });
  world.game.spawns = {};
  assert.match(runTick(t, world.game), /spawn=no_spawn/);
});

test('sem Creeps e energia zerada: espera, sem chamar spawnCreep', (t) => {
  const world = fakeWorld({ names: [], energy: 0 });
  assert.match(runTick(t, world.game), /spawn=waiting_energy/);
  assert.deepStrictEqual(world.spawned, []);
});

test('memory corrompida é recriada só com IDs e estado', (t) => {
  const world = fakeWorld();
  world.game.creeps.w1.memory = 'lixo';
  runTick(t, world.game);
  assert.deepStrictEqual(world.game.creeps.w1.memory,
    { taskId: 'gather-s1', targetId: 's1', working: false });
});
