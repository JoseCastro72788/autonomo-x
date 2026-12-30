'use strict';

const { createObservation } = require('../contracts/observation');
const { createAction } = require('../contracts/action');
const { sortTasksByPriority, selectAgent } = require('../policies/prioritization');

// Distribuição gulosa: cada agente recebe no máximo uma tarefa; cada tarefa, até maxAgents.
// Primeiro a continuidade (currentTaskId), depois a distribuição livre por prioridade.
function decide(rawObservation) {
  const observation = createObservation(rawObservation);
  const tasks = sortTasksByPriority(observation.tasks);
  const assigned = new Map(tasks.map((task) => [task.id, []]));
  let freeAgents = observation.agents;

  const fill = (task, isCandidate) => {
    const chosen = assigned.get(task.id);
    while (chosen.length < task.maxAgents) {
      const agent = selectAgent(task, freeAgents.filter(isCandidate));
      if (!agent) return;
      chosen.push(agent);
      freeAgents = freeAgents.filter((candidate) => candidate.id !== agent.id);
    }
  };

  tasks.forEach((task) => fill(task, (agent) => agent.currentTaskId === task.id));
  tasks.forEach((task) => fill(task, () => true));

  const actions = [];
  tasks.forEach((task) => {
    assigned.get(task.id).forEach((agent) => {
      actions.push(createAction({
        agentId: agent.id,
        taskId: task.id,
        actionType: task.type,
        targetId: task.targetId,
      }));
    });
  });

  return actions;
}

module.exports = { decide };
