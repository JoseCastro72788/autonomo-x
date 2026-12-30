'use strict';

const { createObservation } = require('../contracts/observation');
const { createAction } = require('../contracts/action');
const { sortTasksByPriority, selectAgent } = require('../policies/prioritization');

// Distribuição gulosa: cada agente recebe no máximo uma tarefa e vice-versa.
function decide(rawObservation) {
  const observation = createObservation(rawObservation);
  let freeAgents = observation.agents;
  const actions = [];

  sortTasksByPriority(observation.tasks).forEach((task) => {
    const agent = selectAgent(task, freeAgents);
    if (!agent) return;
    freeAgents = freeAgents.filter((candidate) => candidate.id !== agent.id);
    actions.push(createAction({
      agentId: agent.id,
      taskId: task.id,
      actionType: task.type,
      targetId: task.targetId,
    }));
  });

  return actions;
}

module.exports = { decide };
