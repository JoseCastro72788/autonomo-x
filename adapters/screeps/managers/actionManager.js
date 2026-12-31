'use strict';

// Valida de novo cada ação proposta pelo core e encaminha ao papel correspondente.

const harvester = require('../roles/harvester');
const miner = require('../roles/miner');

const RUNNERS = {
  gather: harvester.run,
  deliver: harvester.deliver,
  upgrade: harvester.upgrade,
  build: harvester.build,
  withdraw: harvester.withdraw,
  mine: miner.mine,
};
// Ações que gastam a carga: mantêm o Creep no estado de entrega enquanto houver energia.
const SPENDING_ACTIONS = ['deliver', 'upgrade', 'build'];

function execute(action, game) {
  const creep = game.creeps[action.agentId];
  if (!creep) return { status: 'agent_missing' };
  const target = game.getObjectById(action.targetId);
  if (!target) return { status: 'target_missing' };
  const runner = RUNNERS[action.actionType];
  if (!runner) return { status: 'unknown_action' };
  // Memory corrompida (null, texto...) é recriada.
  if (typeof creep.memory !== 'object' || creep.memory === null) creep.memory = {};
  // Memory guarda somente IDs e o estado de trabalho, nunca objetos do jogo.
  creep.memory.taskId = action.taskId;
  creep.memory.targetId = action.targetId;
  creep.memory.working = SPENDING_ACTIONS.includes(action.actionType);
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
