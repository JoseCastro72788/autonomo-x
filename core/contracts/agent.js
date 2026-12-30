'use strict';

const { assertNonEmptyString, copyStringList } = require('./validation');

// currentTaskId é opcional (null ou ausente = sem tarefa em andamento).
function createAgent(data) {
  assertNonEmptyString(data.id, 'agent.id');
  assertNonEmptyString(data.status, 'agent.status');
  const agent = {
    id: data.id,
    status: data.status,
    capabilities: copyStringList(data.capabilities, 'agent.capabilities'),
  };
  if (data.currentTaskId !== undefined && data.currentTaskId !== null) {
    assertNonEmptyString(data.currentTaskId, 'agent.currentTaskId');
    agent.currentTaskId = data.currentTaskId;
  }
  return agent;
}

module.exports = { createAgent };
