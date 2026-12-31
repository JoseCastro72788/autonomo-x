'use strict';

// Sessão 08 (etapa 3): minerador estático e tarefa "mine".

const test = require('node:test');
const assert = require('node:assert');
const { executeAll } = require('../../adapters/screeps/managers/actionManager');
const { buildObservation } = require('../../adapters/screeps/mappers/observationMapper');
const { decide } = require('../../core/services/decisionService');

// Valores iguais aos da API do Screeps
Object.assign(global, {
  OK: 0, ERR_NOT_OWNER: -1, ERR_BUSY: -4, ERR_NOT_ENOUGH_RESOURCES: -6,
  FIND_SOURCES: 105, FIND_STRUCTURES: 107, FIND_MY_CONSTRUCTION_SITES: 114,
  RESOURCE_ENERGY: 'energy', STRUCTURE_CONTAINER: 'container',
  STRUCTURE_EXTENSION: 'extension', CARRY_CAPACITY: 50, TERRAIN_MASK_WALL: 1,
});

const at = (x, y, roomName = 'W1N1') => ({ x, y, roomName });

// Fonte em (10,10) e container controlado pelo teste; o Creep começa fora do container.
function fakeWorld({
  parts = ['work', 'move'], pos = at(11, 11), energy = 3000, harvestCode = 0, onTile = false,
} = {}) {
  const calls = [];
  const source = { id: 's1', energy, pos: at(10, 10) };
  const container = {
    id: 'k1',
    structureType: 'container',
    pos: Object.assign(pos, { findInRange: () => [source] }),
    store: { getUsedCapacity: () => 0 },
  };
  const creep = {
    name: 'm1',
    spawning: false,
    memory: {},
    body: parts.map((type) => ({ type, hits: 100 })),
    store: { getUsedCapacity: () => 0, getFreeCapacity: () => 0 },
    pos: { isEqualTo: () => onTile },
    harvest: (target) => { calls.push(['harvest', target.id]); return harvestCode; },
    moveTo: (target) => { calls.push(['moveTo', target.id]); return 0; },
  };
  const game = {
    time: 1,
    creeps: { m1: creep },
    spawns: {},
    rooms: {
      W1N1: {
        find: (type) => ({ [FIND_SOURCES]: [source], [FIND_STRUCTURES]: [container] }[type] || []),
        getTerrain: () => ({ get: () => 0 }),
      },
    },
    getObjectById: (id) => (id === 'k1' ? container : null),
  };
  return { game, creep, container, calls };
}

const mineTasks = (world) => buildObservation(world.game).tasks.filter((t) => t.type === 'mine');
const step = (world) => executeAll(decide(buildObservation(world.game)), world.game)
  .map((r) => `${r.action.actionType}=${r.status}`);

test('tarefa mine: uma vaga por container vizinho à fonte, mesmo com a fonte vazia', () => {
  assert.deepStrictEqual(mineTasks(fakeWorld({ energy: 0 })), [{
    id: 'mine-k1',
    type: 'mine',
    targetId: 'k1',
    priority: 100,
    maxAgents: 1,
    requiredCapabilities: ['mine', 'move'],
  }]);
});

test('tarefa mine: não existe para container longe ou em outra sala', () => {
  [at(12, 10), at(10, 12), at(11, 11, 'W2N2')].forEach((pos) => {
    assert.deepStrictEqual(mineTasks(fakeWorld({ pos })), []);
  });
});

test('capacidade mine: só com WORK e MOVE vivas e sem parte CARRY', () => {
  const capabilities = (world) => buildObservation(world.game).agents[0].capabilities;
  assert.deepStrictEqual(capabilities(fakeWorld()), ['move', 'mine']);
  [['work', 'carry', 'move'], ['work'], ['move']].forEach((parts) => {
    assert.ok(!capabilities(fakeWorld({ parts })).includes('mine'));
  });
  const deadCarry = fakeWorld({ parts: ['work', 'carry', 'move'] });
  deadCarry.creep.body[1].hits = 0;
  assert.ok(!capabilities(deadCarry).includes('mine'));
});

test('mine: fora da casa do container, só se move', () => {
  const world = fakeWorld();
  assert.deepStrictEqual(step(world), ['mine=moving']);
  assert.deepStrictEqual(world.calls, [['moveTo', 'k1']]);
});

test('mine: sobre o container, colhe a fonte e segue na mesma tarefa', () => {
  const world = fakeWorld({ onTile: true });
  assert.deepStrictEqual(step(world), ['mine=harvesting']);
  assert.deepStrictEqual(world.calls, [['harvest', 's1']]);
  assert.deepStrictEqual(world.creep.memory, { taskId: 'mine-k1', targetId: 'k1', working: false });
  assert.strictEqual(buildObservation(world.game).agents[0].currentTaskId, 'mine-k1');
});

test('mine: fonte vazia, ocupado e erro da API não movem o Creep', () => {
  [[-6, 'source_empty'], [-4, 'busy'], [-1, 'harvest_error']].forEach(([harvestCode, status]) => {
    const world = fakeWorld({ onTile: true, harvestCode });
    assert.deepStrictEqual(step(world), [`mine=${status}`]);
    assert.strictEqual(world.calls.length, 1);
  });
});

test('mine: sem fonte vizinha na execução não chama a API', () => {
  const world = fakeWorld({ onTile: true });
  world.container.pos.findInRange = () => [];
  assert.deepStrictEqual(step(world), ['mine=no_source']);
  assert.deepStrictEqual(world.calls, []);
});

test('mine: dois mineradores e um container geram uma única ação', () => {
  const world = fakeWorld();
  world.game.creeps.m2 = Object.assign({}, world.creep, { name: 'm2', memory: {} });
  assert.strictEqual(decide(buildObservation(world.game)).length, 1);
});
