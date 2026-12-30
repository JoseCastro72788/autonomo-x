'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { createObservation } = require('../../core/contracts/observation');
const { createAction } = require('../../core/contracts/action');

const base = () => ({
  gameId: 'fake',
  tickOrFrame: 1,
  agents: [{ id: 'a1', status: 'available', capabilities: ['move'] }],
  resources: [{ id: 'r1', type: 'energy', amount: 10 }],
  tasks: [{ id: 't1', type: 'gather', targetId: 'r1', priority: 1 }],
});

test('observação válida é copiada e requiredCapabilities recebe padrão', () => {
  const input = base();
  const result = createObservation(input);
  assert.deepStrictEqual(result.tasks[0].requiredCapabilities, []);
  result.agents[0].capabilities.push('carry');
  assert.deepStrictEqual(input.agents[0].capabilities, ['move']);
});

test('observação inválida é rejeitada', () => {
  assert.throws(() => createObservation(Object.assign(base(), { gameId: '' })), TypeError);
  assert.throws(() => createObservation(Object.assign(base(), { agents: null })), TypeError);
  const duplicated = base();
  duplicated.agents.push(duplicated.agents[0]);
  assert.throws(() => createObservation(duplicated), /duplicado/);
});

test('ação exige os campos obrigatórios', () => {
  assert.throws(() => createAction({ agentId: 'a1' }), TypeError);
});
