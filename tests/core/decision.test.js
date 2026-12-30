'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { sortTasksByPriority } = require('../../core/policies/prioritization');
const { decide } = require('../../core/services/decisionService');

const agent = (id, capabilities, status = 'available') => ({ id, status, capabilities });
const task = (id, priority, requiredCapabilities = []) => (
  { id, type: 'gather', targetId: 'r1', priority, requiredCapabilities }
);
const observe = (agents, tasks) => ({ gameId: 'fake', tickOrFrame: 1, agents, resources: [], tasks });
const pairs = (actions) => actions.map((a) => `${a.agentId}:${a.taskId}`);

test('ordena por prioridade e id sem alterar a entrada', () => {
  const tasks = [task('b', 10), task('c', 50), task('a', 10)];
  assert.deepStrictEqual(sortTasksByPriority(tasks).map((t) => t.id), ['c', 'a', 'b']);
  assert.deepStrictEqual(tasks.map((t) => t.id), ['b', 'c', 'a']);
});

test('tarefa mais prioritária é atendida primeiro', () => {
  const actions = decide(observe([agent('a1', [])], [task('low', 1), task('high', 9)]));
  assert.deepStrictEqual(pairs(actions), ['a1:high']);
});

test('ignora agente indisponível ou sem capacidade', () => {
  const agents = [agent('a1', ['harvest'], 'unavailable'), agent('a2', ['move'])];
  assert.deepStrictEqual(decide(observe(agents, [task('t1', 1, ['harvest'])])), []);
});

test('preserva o agente mais versátil', () => {
  const agents = [agent('a1', ['move', 'harvest']), agent('a2', ['move'])];
  const tasks = [task('walk', 9, ['move']), task('mine', 1, ['harvest'])];
  assert.deepStrictEqual(pairs(decide(observe(agents, tasks))), ['a2:walk', 'a1:mine']);
});

test('sem agentes ou sem tarefas não há ações', () => {
  assert.deepStrictEqual(decide(observe([], [task('t1', 1)])), []);
  assert.deepStrictEqual(decide(observe([agent('a1', [])], [])), []);
});

const slots = (id, priority, maxAgents) => Object.assign(task(id, priority), { maxAgents });
const busy = (id, currentTaskId, capabilities = [], status = 'available') => (
  Object.assign(agent(id, capabilities, status), { currentTaskId })
);

test('maxAgents preenche vagas em ordem de prioridade', () => {
  const agents = [agent('a1', []), agent('a2', []), agent('a3', [])];
  const actions = decide(observe(agents, [slots('low', 1, 2), slots('high', 9, 2)]));
  assert.deepStrictEqual(pairs(actions), ['a1:high', 'a2:high', 'a3:low']);
});

test('agente mantém a tarefa atual antes da distribuição livre', () => {
  const agents = [busy('a1', 'low'), agent('a2', [])];
  const actions = decide(observe(agents, [task('low', 1), task('high', 9)]));
  assert.deepStrictEqual(pairs(actions), ['a2:high', 'a1:low']);
});

test('continuidade respeita maxAgents e realoca o excedente', () => {
  const agents = [busy('a1', 'low'), busy('a2', 'low')];
  const actions = decide(observe(agents, [task('low', 1), task('high', 9)]));
  assert.deepStrictEqual(pairs(actions), ['a2:high', 'a1:low']);
});

test('tarefa atual inexistente ou incompatível cai na distribuição livre', () => {
  assert.deepStrictEqual(pairs(decide(observe([busy('a1', 'gone')], [task('t1', 1)]))), ['a1:t1']);
  const tasks = [task('mine', 9, ['harvest']), task('walk', 1)];
  assert.deepStrictEqual(pairs(decide(observe([busy('a1', 'mine')], tasks))), ['a1:walk']);
  const off = [busy('a1', 't1', [], 'unavailable')];
  assert.deepStrictEqual(decide(observe(off, [task('t1', 1)])), []);
});
