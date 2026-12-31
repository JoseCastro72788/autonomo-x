'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { planPopulation, planMiners } = require('../../core/policies/population');

const miners = (currentWorkers, currentMiners, minerSlots) => planMiners({
  currentWorkers, minWorkers: 2, currentMiners, minerSlots,
}).spawn;

test('mineradores: nenhum antes do mínimo de trabalhadores', () => {
  assert.strictEqual(miners(0, 0, 2), 0);
  assert.strictEqual(miners(1, 0, 2), 0);
});

test('mineradores: um por vaga, descontando os que já existem', () => {
  assert.strictEqual(miners(2, 0, 2), 2);
  assert.strictEqual(miners(3, 1, 2), 1);
  assert.strictEqual(miners(2, 3, 2), 0);
  assert.strictEqual(miners(2, 0, 0), 0);
});

test('mineradores: rejeita contagens inválidas', () => {
  assert.throws(() => miners(-1, 0, 1), TypeError);
  assert.throws(() => miners(2, 1.5, 1), TypeError);
  assert.throws(() => miners(2, 0, undefined), TypeError);
});

const spawn = (currentAgents, minAgents) => planPopulation({ currentAgents, minAgents }).spawn;

test('pede a diferença até o mínimo', () => {
  assert.strictEqual(spawn(0, 3), 3);
  assert.strictEqual(spawn(2, 3), 1);
});

test('não pede nada no mínimo ou acima dele', () => {
  assert.strictEqual(spawn(3, 3), 0);
  assert.strictEqual(spawn(5, 3), 0);
  assert.strictEqual(spawn(0, 0), 0);
});

test('não altera a entrada', () => {
  const input = Object.freeze({ currentAgents: 1, minAgents: 2 });
  assert.deepStrictEqual(planPopulation(input), { spawn: 1 });
});

test('rejeita contagens inválidas', () => {
  for (const value of [-1, 1.5, NaN, Infinity, '2', undefined, null]) {
    assert.throws(() => spawn(value, 2), TypeError);
    assert.throws(() => spawn(2, value), TypeError);
  }
});
