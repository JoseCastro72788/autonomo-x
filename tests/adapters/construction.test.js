'use strict';

// Sessão 07 (etapa 1): execução da ação "build".

const test = require('node:test');
const assert = require('node:assert');
const { executeAll } = require('../../adapters/screeps/managers/actionManager');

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
