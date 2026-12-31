'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { DOWNGRADE_URGENT_THRESHOLD, planEconomy } = require('../../core/policies/economy');

const plan = (workers, ticksToDowngrade) => planEconomy({ workers, ticksToDowngrade });

test('normal: construção antes do upgrade, com todos os trabalhadores', () => {
  assert.deepStrictEqual(plan(3, 10000), {
    buildPriority: 50,
    upgradePriority: 10,
    upgradeMaxAgents: 3,
  });
});

test('urgente: upgrade passa na frente com um agente só', () => {
  const expected = { buildPriority: 50, upgradePriority: 60, upgradeMaxAgents: 1 };
  assert.deepStrictEqual(plan(3, DOWNGRADE_URGENT_THRESHOLD - 1), expected);
  assert.deepStrictEqual(plan(3, 0), expected);
});

test('exatamente no limite ainda é normal', () => {
  assert.deepStrictEqual(plan(2, DOWNGRADE_URGENT_THRESHOLD), {
    buildPriority: 50,
    upgradePriority: 10,
    upgradeMaxAgents: 2,
  });
});

test('sem trabalhadores, maxAgents continua 1', () => {
  assert.strictEqual(plan(0, 10000).upgradeMaxAgents, 1);
  assert.strictEqual(plan(0, 100).upgradeMaxAgents, 1);
});

test('rejeita entradas inválidas', () => {
  for (const value of [-1, 1.5, NaN, Infinity, '2', undefined, null]) {
    assert.throws(() => plan(value, 10000), { name: 'TypeError', message: /workers/ });
    assert.throws(() => plan(2, value), { name: 'TypeError', message: /ticksToDowngrade/ });
  }
});
