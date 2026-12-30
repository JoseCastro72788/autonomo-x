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

test('maxAgents tem padrão 1 e rejeita valores inválidos', () => {
  assert.strictEqual(createObservation(base()).tasks[0].maxAgents, 1);
  [0, 1.5, '2', null].forEach((value) => {
    const input = base();
    input.tasks[0].maxAgents = value;
    assert.throws(() => createObservation(input), TypeError);
  });
});

test('currentTaskId é opcional e não aceita texto vazio', () => {
  assert.strictEqual('currentTaskId' in createObservation(base()).agents[0], false);
  const input = base();
  input.agents[0].currentTaskId = 't1';
  assert.strictEqual(createObservation(input).agents[0].currentTaskId, 't1');
  input.agents[0].currentTaskId = '';
  assert.throws(() => createObservation(input), TypeError);
});
