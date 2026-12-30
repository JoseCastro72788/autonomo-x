'use strict';

const { assertNonEmptyString, assertFiniteNumber, assertArray } = require('./validation');
const { createAgent } = require('./agent');
const { createTask } = require('./task');

function createResource(data) {
  assertNonEmptyString(data.id, 'resource.id');
  assertNonEmptyString(data.type, 'resource.type');
  assertFiniteNumber(data.amount, 'resource.amount');
  return { id: data.id, type: data.type, amount: data.amount };
}

function assertUniqueIds(items, field) {
  const seen = new Set();
  items.forEach((item) => {
    if (seen.has(item.id)) {
      throw new Error(`${field}: id duplicado "${item.id}"`);
    }
    seen.add(item.id);
  });
}

// Valida e devolve uma cópia da observação recebida do adaptador.
function createObservation(data) {
  assertNonEmptyString(data.gameId, 'observation.gameId');
  assertFiniteNumber(data.tickOrFrame, 'observation.tickOrFrame');
  ['agents', 'resources', 'tasks'].forEach((field) => {
    assertArray(data[field], `observation.${field}`);
  });
  const observation = {
    gameId: data.gameId,
    tickOrFrame: data.tickOrFrame,
    agents: data.agents.map(createAgent),
    resources: data.resources.map(createResource),
    tasks: data.tasks.map(createTask),
  };
  assertUniqueIds(observation.agents, 'observation.agents');
  assertUniqueIds(observation.resources, 'observation.resources');
  assertUniqueIds(observation.tasks, 'observation.tasks');
  return observation;
}

module.exports = { createObservation };
