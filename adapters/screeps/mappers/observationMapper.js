'use strict';

// Traduz o estado do Screeps para os contratos do core. Não executa ações.

// Parte do corpo do Creep -> capacidade abstrata
const CAPABILITY_BY_PART = { move: 'move', work: 'harvest', carry: 'carry' };
const GATHER_CAPABILITIES = ['harvest', 'carry', 'move'];
const DELIVER_CAPABILITIES = ['deliver', 'carry', 'move'];
const BASE_PRIORITY = 100;
const MAX_RANGE_PENALTY = 99;
const SPAWN_DELIVERY_PRIORITY = 110;
const EXTENSION_DELIVERY_PRIORITY = 105;

// Estado de trabalho: vazio -> coleta; cheio -> entrega; parcial -> mantém o anterior.
// Memory ausente ou inválida conta como "coletando".
function isDelivering(creep) {
  if (creep.store.getUsedCapacity(RESOURCE_ENERGY) === 0) return false;
  if (creep.store.getFreeCapacity(RESOURCE_ENERGY) === 0) return true;
  return Boolean(creep.memory) && creep.memory.working === true;
}

function toAgent(creep) {
  const capabilities = [];
  creep.body.forEach((part) => {
    const capability = CAPABILITY_BY_PART[part.type];
    // parte destruída (hits 0) não conta
    if (capability && part.hits > 0 && !capabilities.includes(capability)) {
      capabilities.push(capability);
    }
  });
  // Entregando: troca a capacidade de colher pela de entregar (o core não muda).
  const current = isDelivering(creep)
    ? capabilities.filter((capability) => capability !== 'harvest').concat('deliver')
    : capabilities;
  const status = creep.spawning ? 'unavailable' : 'available';
  return { id: creep.name, status, capabilities: current };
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

// Só vira destino o que ainda tem espaço para energia.
function hasRoom(structure) {
  return Boolean(structure.store) && structure.store.getFreeCapacity(RESOURCE_ENERGY) > 0;
}

function toDeliverTask(structure, priority) {
  return {
    id: `deliver-${structure.id}`,
    type: 'deliver',
    targetId: structure.id,
    priority,
    requiredCapabilities: DELIVER_CAPABILITIES,
  };
}

function toDeliverTasks(game, spawns) {
  const extensions = Object.values(game.structures || {})
    .filter((structure) => structure.structureType === STRUCTURE_EXTENSION);
  return [
    ...spawns.filter(hasRoom).map((s) => toDeliverTask(s, SPAWN_DELIVERY_PRIORITY)),
    ...extensions.filter(hasRoom).map((s) => toDeliverTask(s, EXTENSION_DELIVERY_PRIORITY)),
  ];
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
    tasks: [
      ...sources
        .filter((source) => source.energy > 0)
        .map((source) => toGatherTask(source, spawns)),
      ...toDeliverTasks(game, spawns),
    ],
  };
}

module.exports = { buildObservation };
