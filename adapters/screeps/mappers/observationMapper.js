'use strict';

// Traduz o estado do Screeps para os contratos do core. Não executa ações.

// Parte do corpo do Creep -> capacidade abstrata
const CAPABILITY_BY_PART = { move: 'move', work: 'harvest', carry: 'carry' };
const GATHER_CAPABILITIES = ['harvest', 'carry', 'move'];
const BASE_PRIORITY = 100;
const MAX_RANGE_PENALTY = 99;

function toAgent(creep) {
  const capabilities = [];
  creep.body.forEach((part) => {
    const capability = CAPABILITY_BY_PART[part.type];
    // parte destruída (hits 0) não conta
    if (capability && part.hits > 0 && !capabilities.includes(capability)) {
      capabilities.push(capability);
    }
  });
  // Cheio = indisponível: a entrega é da Sessão 04.
  const busy = creep.spawning || creep.store.getFreeCapacity(RESOURCE_ENERGY) === 0;
  return { id: creep.name, status: busy ? 'unavailable' : 'available', capabilities };
}

function toResource(source) {
  return { id: source.id, type: 'energy', amount: source.energy };
}

// Fontes mais perto de um Spawn da mesma sala ganham prioridade maior.
function toGatherTask(source, spawns) {
  const ranges = spawns
    .filter((spawn) => spawn.pos.roomName === source.pos.roomName)
    .map((spawn) => spawn.pos.getRangeTo(source));
  const penalty = Math.min(MAX_RANGE_PENALTY, ...ranges);
  return {
    id: `gather-${source.id}`,
    type: 'gather',
    targetId: source.id,
    priority: BASE_PRIORITY - penalty,
    requiredCapabilities: GATHER_CAPABILITIES,
  };
}

function buildObservation(game) {
  const sources = [];
  Object.values(game.rooms).forEach((room) => {
    room.find(FIND_SOURCES).forEach((source) => sources.push(source));
  });
  const spawns = Object.values(game.spawns);
  return {
    gameId: 'screeps',
    tickOrFrame: game.time,
    agents: Object.values(game.creeps).map(toAgent),
    resources: sources.map(toResource),
    tasks: sources
      .filter((source) => source.energy > 0)
      .map((source) => toGatherTask(source, spawns)),
  };
}

module.exports = { buildObservation };
