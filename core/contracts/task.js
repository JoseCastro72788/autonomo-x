'use strict';

const { assertNonEmptyString, assertFiniteNumber, copyStringList } = require('./validation');

// requiredCapabilities é opcional: sem ele, qualquer agente disponível serve.
function createTask(data) {
  assertNonEmptyString(data.id, 'task.id');
  assertNonEmptyString(data.type, 'task.type');
  assertNonEmptyString(data.targetId, 'task.targetId');
  assertFiniteNumber(data.priority, 'task.priority');
  return {
    id: data.id,
    type: data.type,
    targetId: data.targetId,
    priority: data.priority,
    requiredCapabilities: copyStringList(data.requiredCapabilities || [], 'task.requiredCapabilities'),
  };
}

module.exports = { createTask };
