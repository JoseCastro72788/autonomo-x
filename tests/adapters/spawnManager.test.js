'use strict';

const test = require('node:test');
const assert = require('node:assert');

// Valores iguais aos da API do Screeps
Object.assign(global, {
  WORK: 'work',
  CARRY: 'carry',
  MOVE: 'move',
  BODYPART_COST: { work: 100, carry: 50, move: 50 },
  OK: 0,
  ERR_NAME_EXISTS: -3,
  ERR_BUSY: -4,
  ERR_NOT_ENOUGH_ENERGY: -6,
});

const { spawnWorker, buildBody, bodyCost } = require('../../adapters/screeps/managers/spawnManager');

function world({ available = 300, capacity = 300, creeps = 1, spawning = null, code = 0 } = {}) {
  const calls = [];
  const spawn = {
    name: 'Spawn1',
    spawning,
    room: { energyAvailable: available, energyCapacityAvailable: capacity },
    spawnCreep: (body, name) => { calls.push({ body, name }); return code; },
  };
  const game = { time: 7, creeps: {} };
  for (let i = 0; i < creeps; i += 1) game.creeps[`c${i}`] = {};
  return { game, spawn, calls };
}

test('corpo cresce por unidades de 200, com limite de 3', () => {
  assert.deepStrictEqual(buildBody(199), []);
  assert.strictEqual(buildBody(300).length, 3);
  assert.strictEqual(bodyCost(buildBody(550)), 400);
  assert.strictEqual(buildBody(5000).length, 9);
});

test('cria o trabalhador e informa nome e custo', () => {
  const { game, spawn, calls } = world();
  assert.deepStrictEqual(spawnWorker(game, spawn), {
    status: 'spawning', name: 'worker-7-Spawn1', cost: 200,
  });
  assert.deepStrictEqual(calls[0].body, ['work', 'carry', 'move']);
});

test('com Creeps vivos, espera a energia do corpo maior', () => {
  const { game, spawn, calls } = world({ available: 300, capacity: 550 });
  assert.deepStrictEqual(spawnWorker(game, spawn), { status: 'waiting_energy', cost: 400 });
  assert.strictEqual(calls.length, 0);
});

test('sem nenhum Creep, usa a energia disponível', () => {
  const { game, spawn } = world({ available: 300, capacity: 550, creeps: 0 });
  assert.strictEqual(spawnWorker(game, spawn).cost, 200);
});

test('Spawn ocupado, sem energia ou com erro da API', () => {
  const busy = world({ spawning: {} });
  assert.strictEqual(spawnWorker(busy.game, busy.spawn).status, 'busy');
  assert.strictEqual(busy.calls.length, 0);
  const poor = world({ available: 100, creeps: 0 });
  assert.strictEqual(spawnWorker(poor.game, poor.spawn).status, 'waiting_energy');
  const failed = world({ code: -14 });
  assert.strictEqual(spawnWorker(failed.game, failed.spawn).status, 'error_-14');
});
