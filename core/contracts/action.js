'use strict';

const { assertNonEmptyString } = require('./validation');

// Decisão abstrata: o core propõe; o adaptador valida de novo e executa.
function createAction(data) {
  ['agentId', 'taskId', 'actionType', 'targetId'].forEach((field) => {
    assertNonEmptyString(data[field], `action.${field}`);
  });
  return {
    agentId: data.agentId,
    taskId: data.taskId,
    actionType: data.actionType,
    targetId: data.targetId,
    parameters: Object.assign({}, data.parameters),
  };
}

module.exports = { createAction };
