'use strict';

const test = require('node:test');
const assert = require('node:assert');
const {
  planPopulation, planMiners, planMinerReplacement,
} = require('../../core/policies/population');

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

const replace = (lives, minerSlots = 1, leadTime = 50, currentWorkers = 2) => planMinerReplacement({
  currentWorkers,
  minWorkers: 2,
  miners: lives.map((remainingLife) => ({ remainingLife })),
  minerSlots,
  leadTime,
}).spawn;

test('reposição: vida menor ou igual à antecedência não conta como ativo', () => {
  assert.strictEqual(replace([51]), 0);
  assert.strictEqual(replace([50]), 1);
  assert.strictEqual(replace([1]), 1);
  assert.strictEqual(replace([0], 1, 0), 1);
});

test('reposição: minerador nascendo conta como ativo', () => {
  assert.strictEqual(replace([undefined]), 0);
  assert.strictEqual(replace([30, undefined]), 0);
});

test('reposição: um substituto por vaga com o antigo ainda vivo', () => {
  assert.strictEqual(replace([30, 1500]), 0);
  assert.strictEqual(replace([30, 20], 2), 2);
  assert.strictEqual(replace([30, 20, undefined], 2), 1);
  assert.strictEqual(replace([30, 20, undefined, undefined], 2), 0);
});

test('reposição: antecedência maior que a vida não gera pedidos sem fim', () => {
  assert.strictEqual(replace([1400], 1, 2000), 1);
  assert.strictEqual(replace([1400, 1500], 1, 2000), 0);
});

test('reposição: nada antes do mínimo de trabalhadores', () => {
  assert.strictEqual(replace([10], 1, 50, 1), 0);
});

test('reposição: rejeita entradas inválidas', () => {
  for (const value of [-1, 1.5, NaN, '10', null]) {
    assert.throws(() => replace([value]), TypeError);
    assert.throws(() => replace([100], 1, value), TypeError);
  }
  for (const list of [undefined, [null], [5]]) {
    assert.throws(() => planMinerReplacement({
      currentWorkers: 2, minWorkers: 2, miners: list, minerSlots: 1, leadTime: 50,
    }), TypeError);
  }
});
