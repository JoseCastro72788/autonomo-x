'use strict';

const DOWNGRADE_URGENT_THRESHOLD = 4000;

// Manter abaixo das prioridades de entrega, definidas por quem cria as tarefas (hoje 110/105).
const BUILD_PRIORITY = 50;
const UPGRADE_PRIORITY = 10;
const URGENT_UPGRADE_PRIORITY = 60;

function assertCount(value, field) {
  if (!Number.isInteger(value) || value < 0) {
    throw new TypeError(`${field} deve ser um inteiro maior ou igual a zero`);
  }
}

// Urgente: o upgrade passa na frente da construção, mas ocupa um agente só.
function planEconomy({ workers, ticksToDowngrade }) {
  assertCount(workers, 'workers');
  assertCount(ticksToDowngrade, 'ticksToDowngrade');
  const urgent = ticksToDowngrade < DOWNGRADE_URGENT_THRESHOLD;
  return {
    buildPriority: BUILD_PRIORITY,
    upgradePriority: urgent ? URGENT_UPGRADE_PRIORITY : UPGRADE_PRIORITY,
    upgradeMaxAgents: urgent ? 1 : Math.max(1, workers),
  };
}

module.exports = { DOWNGRADE_URGENT_THRESHOLD, planEconomy };
