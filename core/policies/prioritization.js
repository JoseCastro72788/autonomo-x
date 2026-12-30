'use strict';

const AVAILABLE_STATUS = 'available';

function compareIds(a, b) {
  if (a.id === b.id) return 0;
  return a.id < b.id ? -1 : 1;
}

// Maior prioridade primeiro; empate decidido pelo id. Não altera a lista original.
function sortTasksByPriority(tasks) {
  return tasks.slice().sort((a, b) => (b.priority - a.priority) || compareIds(a, b));
}

function canPerform(agent, task) {
  return agent.status === AVAILABLE_STATUS
    && task.requiredCapabilities.every((capability) => agent.capabilities.includes(capability));
}

// Entre os aptos, prefere o menos versátil, para guardar os demais para outras tarefas.
function selectAgent(task, agents) {
  const eligible = agents.filter((agent) => canPerform(agent, task));
  eligible.sort((a, b) => (a.capabilities.length - b.capabilities.length) || compareIds(a, b));
  return eligible.length > 0 ? eligible[0] : null;
}

module.exports = { AVAILABLE_STATUS, sortTasksByPriority, canPerform, selectAgent };
