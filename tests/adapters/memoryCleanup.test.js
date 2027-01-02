'use strict';

// Sessão 09 (etapa 1): limpeza de Memory.creeps.

const test = require('node:test');
const assert = require('node:assert');

// Valor igual ao da API do Screeps
global.RESOURCE_ENERGY = 'energy';

const { loop } = require('../../adapters/screeps/main');

function fakeCreep(name, spawning) {
  return {
    name,
    spawning,
    memory: {},
    body: ['work', 'carry', 'move'].map((type) => ({ type, hits: 100 })),
    store: { getUsedCapacity: () => 0, getFreeCapacity: () => 50 },
  };
}

// Mundo sem salas nem Spawns: nenhuma tarefa, só a limpeza importa.
function runTick(t, creeps, memory) {
  const log = t.mock.method(console, 'log', () => {});
  global.Game = { time: 1, creeps, spawns: {}, rooms: {}, getObjectById: () => null };
  if (memory !== undefined) global.Memory = memory;
  t.after(() => {
    delete global.Game;
    delete global.Memory;
  });
  loop();
  // loop() captura exceções; sem esta checagem um erro passaria despercebido.
  const lines = log.mock.calls.map((call) => String(call.arguments[0]));
  assert.ok(!lines.some((line) => line.includes('erro no loop')), lines.join('\n'));
}

test('Creep vivo mantém a memória', (t) => {
  const memory = { creeps: { vivo: { working: true } } };
  runTick(t, { vivo: fakeCreep('vivo', false) }, memory);
  assert.deepStrictEqual(memory.creeps, { vivo: { working: true } });
});

test('Creep nascendo mantém a memória', (t) => {
  const memory = { creeps: { novo: { working: false } } };
  runTick(t, { novo: fakeCreep('novo', true) }, memory);
  assert.deepStrictEqual(memory.creeps, { novo: { working: false } });
});

test('Creep morto perde só a própria entrada', (t) => {
  const memory = { creeps: { vivo: {}, morto: { taskId: 'gather-s1' } }, outra: 1 };
  runTick(t, { vivo: fakeCreep('vivo', false) }, memory);
  assert.deepStrictEqual(memory, { creeps: { vivo: {} }, outra: 1 });
});

test('Memory.creeps ausente não quebra o tick nem é criado', (t) => {
  const memory = {};
  runTick(t, {}, memory);
  assert.deepStrictEqual(memory, {});
});
