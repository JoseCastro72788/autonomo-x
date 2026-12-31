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
  FIND_STRUCTURES: 107,
  STRUCTURE_CONTAINER: 'container',
  RESOURCE_ENERGY: 'energy',
  STRUCTURE_EXTENSION: 'extension',
  OK: 0,
  ERR_NO_PATH: -2,
  ERR_NOT_ENOUGH_RESOURCES: -6,
  ERR_FULL: -8,
  ERR_NOT_IN_RANGE: -9,
  ERR_TIRED: -11,
  ERR_BUSY: -4,
  CARRY_CAPACITY: 50,
  TERRAIN_MASK_WALL: 1,
  WORK: 'work',
  CARRY: 'carry',
  MOVE: 'move',
  BODYPART_COST: { work: 100, carry: 50, move: 50 },
  ERR_NAME_EXISTS: -3,
  ERR_NOT_ENOUGH_ENERGY: -6,
};
Object.assign(global, CONSTANTS);

function fakeWorld({ harvestCode = 0, free = 50, energy = 3000 } = {}) {
  const calls = [];
  const source = { id: 's1', energy, pos: { x: 10, y: 10, roomName: 'W1N1' } };
  // Parede na coluna x=9: sobram 5 casas livres em volta da fonte.
  const terrain = { get: (x) => (x === 9 ? 1 : 0) };
  const creep = {
    name: 'w1',
    spawning: false,
    memory: {},
    body: ['work', 'carry', 'move'].map((type) => ({ type, hits: 100 })),
    store: { getFreeCapacity: () => free, getUsedCapacity: () => 50 - free },
    harvest: () => { calls.push('harvest'); return harvestCode; },
    moveTo: () => { calls.push('moveTo'); return 0; },
  };
  // Spawn sem energia: a reposição só registra a espera, a menos que o teste mude isso.
  const spawn = {
    name: 'Spawn1',
    spawning: null,
    room: { energyAvailable: 0, energyCapacityAvailable: 300 },
    pos: { roomName: 'W1N1', getRangeTo: () => 5 },
    spawnCreep: (body, name) => { calls.push(['spawnCreep', body.join(), name]); return 0; },
  };
  const game = {
    time: 42,
    spawns: { Spawn1: spawn },
    creeps: { w1: creep },
    rooms: { W1N1: { find: () => [source], getTerrain: () => terrain } },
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

test('currentTaskId: só vai se a tarefa existe e o Creep pode fazê-la', () => {
  const agentOf = (world, taskId) => {
    world.creep.memory = { taskId };
    return buildObservation(world.game).agents[0];
  };
  assert.strictEqual(agentOf(fakeWorld(), 'gather-s1').currentTaskId, 'gather-s1');
  assert.strictEqual('currentTaskId' in agentOf(fakeWorld(), 'gather-sumiu'), false);
  assert.strictEqual('currentTaskId' in agentOf(fakeWorld({ energy: 0 }), 'gather-s1'), false);
  // Cheio: passa a entregar, então a coleta salva não vale mais.
  assert.strictEqual('currentTaskId' in agentOf(fakeWorld({ free: 0 }), 'gather-s1'), false);
});

test('maxAgents: casas livres na fonte e cargas no destino', () => {
  const { tasks } = buildObservation(deliveryWorld({ spawnFree: 120 }).game);
  assert.deepStrictEqual(tasks.map((task) => [task.id, task.maxAgents]), [
    ['gather-s1', 5],
    ['deliver-sp1', 3],
  ]);
});

test('ciclo ponta a ponta: colhe e grava só IDs e estado em Memory', (t) => {
  const world = fakeWorld();
  assert.match(runTick(t, world), /w1:gather=harvesting/);
  assert.deepStrictEqual(world.creep.memory, { taskId: 'gather-s1', targetId: 's1', working: false });
});

test('fora de alcance: move até a fonte', (t) => {
  const world = fakeWorld({ harvestCode: -9 });
  assert.match(runTick(t, world), /w1:gather=moving/);
  assert.deepStrictEqual(world.calls, ['harvest', 'moveTo']);
});

test('cheio sem destino ou fonte vazia: nenhuma ação', (t) => {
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

// Mundo com o Creep carregado e um Spawn com espaço.
function deliveryWorld({ free = 0, transferCode = 0, spawnFree = 100 } = {}) {
  const world = fakeWorld({ free });
  const spawn = world.game.spawns.Spawn1;
  Object.assign(spawn, { id: 'sp1', store: { getFreeCapacity: () => spawnFree } });
  const find = world.game.getObjectById;
  world.game.getObjectById = (id) => (id === 'sp1' ? spawn : find(id));
  world.creep.transfer = () => { world.calls.push('transfer'); return transferCode; };
  return world;
}

test('cheio: entrega no Spawn e marca o estado de entrega', (t) => {
  const world = deliveryWorld();
  assert.match(runTick(t, world), /w1:deliver=transferred/);
  assert.strictEqual(world.creep.memory.working, true);
});

test('carga parcial: mantém o estado anterior', (t) => {
  const delivering = deliveryWorld({ free: 30 });
  delivering.creep.memory = { working: true };
  assert.match(runTick(t, delivering), /w1:deliver=transferred/);
  t.mock.restoreAll();
  assert.match(runTick(t, deliveryWorld({ free: 30 })), /w1:gather=harvesting/);
});

test('entrega fora de alcance move; destino cheio é tratado', (t) => {
  const far = deliveryWorld({ transferCode: -9 });
  assert.match(runTick(t, far), /w1:deliver=moving/);
  assert.deepStrictEqual(far.calls, ['transfer', 'moveTo']);
  t.mock.restoreAll();
  assert.match(runTick(t, deliveryWorld({ transferCode: -8 })), /deliver=target_full/);
  t.mock.restoreAll();
  assert.match(runTick(t, deliveryWorld({ spawnFree: 0 })), /acoes=0/);
});

test('população: sem Creeps, o Spawn cria um sozinho', (t) => {
  const world = fakeWorld();
  world.game.creeps = {};
  world.game.spawns.Spawn1.room.energyAvailable = 300;
  assert.match(runTick(t, world), /agentes=0 .*spawn=spawning/);
  assert.deepStrictEqual(world.calls, [['spawnCreep', 'work,carry,move', 'worker-42-Spawn1']]);
});

test('população: Creep nascendo conta para o mínimo', (t) => {
  const world = fakeWorld();
  world.game.creeps.w2 = Object.assign({}, world.creep, { name: 'w2', spawning: true, memory: {} });
  world.game.spawns.Spawn1.room.energyAvailable = 300;
  assert.doesNotMatch(runTick(t, world), /spawn=/);
  assert.strictEqual(world.calls.some((call) => call[0] === 'spawnCreep'), false);
});
