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

// Reposição antecipada: minerador com remainingLife <= leadTime não conta como ativo.
// Sem remainingLife (ainda nascendo), conta. O total nunca passa de 2 por vaga.
function planMinerReplacement({ currentWorkers, minWorkers, miners, minerSlots, leadTime }) {
  if (!Array.isArray(miners)) throw new TypeError('miners deve ser um array');
  assertCount(leadTime, 'leadTime');

  let activeMiners = 0;
  for (const miner of miners) {
    if (miner === null || typeof miner !== 'object') {
      throw new TypeError('cada minerador deve ser um objeto');
    }
    const { remainingLife } = miner;
    if (remainingLife !== undefined) assertCount(remainingLife, 'remainingLife');
    if (remainingLife === undefined || remainingLife > leadTime) activeMiners += 1;
  }

  const { spawn } = planMiners({
    currentWorkers, minWorkers, currentMiners: activeMiners, minerSlots,
  });
  // Evita pedidos sem fim se leadTime for maior que a vida do substituto.
  return { spawn: Math.min(spawn, Math.max(0, 2 * minerSlots - miners.length)) };
}

module.exports = { planPopulation, planMiners, planMinerReplacement };
