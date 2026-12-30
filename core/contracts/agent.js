'use strict';

const { assertNonEmptyString, copyStringList } = require('./validation');

function createAgent(data) {
  assertNonEmptyString(data.id, 'agent.id');
  assertNonEmptyString(data.status, 'agent.status');
  return {
    id: data.id,
    status: data.status,
    capabilities: copyStringList(data.capabilities, 'agent.capabilities'),
  };
}

module.exports = { createAgent };
