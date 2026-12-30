'use strict';

const { assertNonEmptyString, assertFiniteNumber, copyStringList } = require('./validation');

// requiredCapabilities é opcional: sem ele, qualquer agente disponível serve.
// maxAgents é opcional: quantos agentes a tarefa aceita ao mesmo tempo (padrão 1).
function createTask(data) {
  const maxAgents = data.maxAgents === undefined ? 1 : data.maxAgents;
  if (!Number.isInteger(maxAgents) || maxAgents < 1) {
    throw new TypeError('task.maxAgents deve ser um inteiro maior ou igual a 1');
  }
  assertNonEmptyString(data.id, 'task.id');
  assertNonEmptyString(data.type, 'task.type');
  assertNonEmptyString(data.targetId, 'task.targetId');
  assertFiniteNumber(data.priority, 'task.priority');
  return {
    id: data.id,
    type: data.type,
    targetId: data.targetId,
    priority: data.priority,
    maxAgents,
    requiredCapabilities: copyStringList(data.requiredCapabilities || [], 'task.requiredCapabilities'),
  };
}

module.exports = { createTask };
