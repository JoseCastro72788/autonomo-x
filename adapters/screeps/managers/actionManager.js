'use strict';

// Valida de novo cada ação proposta pelo core e encaminha ao papel correspondente.

const harvester = require('../roles/harvester');

const RUNNERS = { gather: harvester.run };

function execute(action, game) {
  const creep = game.creeps[action.agentId];
  if (!creep) return { status: 'agent_missing' };
  const target = game.getObjectById(action.targetId);
  if (!target) return { status: 'target_missing' };
  const runner = RUNNERS[action.actionType];
  if (!runner) return { status: 'unknown_action' };
  // Memory guarda somente IDs, nunca objetos do jogo.
  creep.memory.taskId = action.taskId;
  creep.memory.targetId = action.targetId;
  return runner(creep, target);
}

// Uma falha em um agente não interrompe os demais.
function executeAll(actions, game) {
  return actions.map((action) => {
    try {
      return Object.assign({ action }, execute(action, game));
    } catch (error) {
      console.log(`[tick ${game.time}] erro agente=${action.agentId}`
        + ` acao=${action.actionType} alvo=${action.targetId}: ${error.stack || error.message}`);
      return { action, status: 'exception' };
    }
  });
}

module.exports = { executeAll };
