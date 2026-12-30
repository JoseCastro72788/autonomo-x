'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { planPopulation } = require('../../core/policies/population');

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
