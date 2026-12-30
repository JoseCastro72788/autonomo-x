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
