'use strict';

// Sessão 09 (etapa 3): reposição antecipada do minerador no adaptador.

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
const { replacementLeadTime } = require('../../adapters/screeps/roles/miner');
const { decide } = require('../../core/services/decisionService');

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

// Um par fonte + container (k1, k2...) por entrada; distance = casas desde o Spawn.
function fakeWorld({ paths = [{ distance: 10 }], miners = [] } = {}) {
  const spawned = [];
  const pos = (x, y) => ({ x, y, roomName: 'W1N1' });
  const sources = paths.map((p, i) => ({ id: `s${i + 1}`, energy: 3000, pos: pos(10 + i * 20, 10) }));
  const containers = paths.map((p, i) => ({
    id: `k${i + 1}`,
    structureType: 'container',
    pos: Object.assign(pos(11 + i * 20, 11), { findInRange: () => [sources[i]] }),
    store: { getUsedCapacity: () => 0 },
  }));
  // A linha y do caminho indica o container; y de pântano devolve a máscara 2.
  const terrain = { get: (x, y) => (paths[y] && paths[y].swamp && x < 40 ? 2 : 0) };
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
        const i = containers.indexOf(target);
        return Array.from({ length: paths[i].distance }, (_, x) => ({ x, y: i }));
      },
    },
    spawnCreep: (body, name) => { spawned.push([body.join(), name]); return 0; },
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
  return { game, containers, spawned };
}

function runTick(t, options) {
  const world = fakeWorld(options);
  t.mock.method(console, 'log', () => {});
  global.Game = world.game;
  loop();
  delete global.Game;
  return world.spawned;
}

const oldMiner = (ttl, task = 'mine-k1', name = 'm1') => fakeCreep(name, MINER, { ttl, taskId: task });
const MINER_REQUEST = [['work,work,move', 'miner-9-Spawn1']];

function mineSlots(game) {
  return buildObservation(game).tasks
    .filter((task) => task.type === 'mine')
    .map((task) => [task.id, task.maxAgents]);
}

function mineTargets(game) {
  const actions = decide(buildObservation(game)).filter((action) => action.actionType === 'mine');
  return Object.fromEntries(actions.map((action) => [action.agentId, action.targetId]));
}

test('antecedência: 9 de spawn + 2 por casa no plano, 10 no pântano', () => {
  const plain = fakeWorld();
  assert.strictEqual(replacementLeadTime(plain.game, plain.containers[0]), 29);
  const swamp = fakeWorld({ paths: [{ distance: 10, swamp: true }] });
  assert.strictEqual(replacementLeadTime(swamp.game, swamp.containers[0]), 109);
  plain.game.spawns = {};
  assert.strictEqual(replacementLeadTime(plain.game, plain.containers[0]), 9);
});

test('pede o substituto quando ticksToLive chega à antecedência, não antes', (t) => {
  assert.deepStrictEqual(runTick(t, { miners: [oldMiner(30)] }), []);
  assert.deepStrictEqual(runTick(t, { miners: [oldMiner(29)] }), MINER_REQUEST);
});

test('substituto nascendo: sem segundo pedido', (t) => {
  const miners = [oldMiner(20), fakeCreep('sub', MINER)];
  assert.deepStrictEqual(runTick(t, { miners }), []);
});

test('com dois containers, o pedido usa o caminho mais longo', (t) => {
  const paths = [{ distance: 2 }, { distance: 20 }];
  const miners = [oldMiner(40), oldMiner(1000, 'mine-k2', 'm2')];
  assert.deepStrictEqual(runTick(t, { paths, miners }), MINER_REQUEST);
});

test('a segunda vaga só abre durante a troca', () => {
  assert.deepStrictEqual(mineSlots(fakeWorld({ miners: [oldMiner(30)] }).game), [['mine-k1', 1]]);
  assert.deepStrictEqual(mineSlots(fakeWorld({ miners: [oldMiner(29)] }).game), [['mine-k1', 2]]);
});

test('o substituto vai ao container que está trocando e o antigo fica', () => {
  const miners = [
    oldMiner(1000), oldMiner(20, 'mine-k2', 'm2'), fakeCreep('sub', MINER, { ttl: 1500 }),
  ];
  const { game } = fakeWorld({ paths: [{ distance: 10 }, { distance: 10 }], miners });
  assert.deepStrictEqual(mineTargets(game), { m1: 'k1', m2: 'k2', sub: 'k2' });
});

test('morto o antigo, a vaga volta a 1 e o substituto continua', () => {
  const miners = [fakeCreep('sub', MINER, { ttl: 1480, taskId: 'mine-k1' })];
  const { game } = fakeWorld({ miners });
  assert.deepStrictEqual(mineSlots(game), [['mine-k1', 1]]);
  assert.deepStrictEqual(mineTargets(game), { sub: 'k1' });
});
