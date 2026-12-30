'use strict';

function assertCount(value, field) {
  if (!Number.isInteger(value) || value < 0) {
    throw new TypeError(`${field} deve ser um inteiro maior ou igual a zero`);
  }
}

// Quantos agentes faltam para o mínimo. Quem chama conta em currentAgents os que ainda estão em criação.
function planPopulation({ currentAgents, minAgents }) {
  assertCount(currentAgents, 'currentAgents');
  assertCount(minAgents, 'minAgents');
  return { spawn: Math.max(0, minAgents - currentAgents) };
}

module.exports = { planPopulation };
