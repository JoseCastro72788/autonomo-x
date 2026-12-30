'use strict';

// Sessão 01: ler o estado do tick e montar a observação normalizada mínima.
// Autocontido de propósito: basta colar no módulo "main" da Simulation.

const LOG_INTERVAL = 1; // após o aceite, aumentar (ex.: 10) para reduzir o log

// Parte do corpo do Creep -> capacidade abstrata
const CAPABILITY_BY_PART = { move: 'move', work: 'harvest', carry: 'carry' };

function toAgent(creep) {
  const capabilities = [];
  creep.body.forEach((part) => {
    const capability = CAPABILITY_BY_PART[part.type];
    // parte destruída (hits 0) não conta
    if (capability && part.hits > 0 && !capabilities.includes(capability)) {
      capabilities.push(capability);
    }
  });
  return {
    id: creep.name,
    status: creep.spawning ? 'unavailable' : 'available',
    capabilities,
  };
}

function toResource(source) {
  return { id: source.id, type: 'energy', amount: source.energy };
}

function buildObservation(game) {
  const resources = [];
  Object.values(game.rooms).forEach((room) => {
    room.find(FIND_SOURCES).forEach((source) => resources.push(toResource(source)));
  });
  return {
    gameId: 'screeps',
    tickOrFrame: game.time,
    agents: Object.values(game.creeps).map(toAgent),
    resources,
    tasks: [], // tarefas entram na Sessão 03
  };
}

function loop() {
  const observation = buildObservation(Game);
  if (Game.time % LOG_INTERVAL === 0) {
    console.log(`[tick ${observation.tickOrFrame}] spawns=${Object.keys(Game.spawns).length}`
      + ` agentes=${observation.agents.length} recursos=${observation.resources.length}`);
  }
}

module.exports = { loop, buildObservation };
