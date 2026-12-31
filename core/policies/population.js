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

// Mineradores faltando: 1 por vaga, e só com o mínimo de trabalhadores já atendido.
function planMiners({ currentWorkers, minWorkers, currentMiners, minerSlots }) {
  assertCount(currentWorkers, 'currentWorkers');
  assertCount(minWorkers, 'minWorkers');
  assertCount(currentMiners, 'currentMiners');
  assertCount(minerSlots, 'minerSlots');
  if (currentWorkers < minWorkers) return { spawn: 0 };
  return { spawn: Math.max(0, minerSlots - currentMiners) };
}

module.exports = { planPopulation, planMiners };
