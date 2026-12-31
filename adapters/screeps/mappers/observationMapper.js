'use strict';

// Traduz o estado do Screeps para os contratos do core. Não executa ações.

const { canPerform } = require('../../../core/policies/prioritization');
const { planEconomy } = require('../../../core/policies/economy');

// Parte do corpo do Creep -> capacidade abstrata
const CAPABILITY_BY_PART = { move: 'move', work: 'harvest', carry: 'carry' };
const GATHER_CAPABILITIES = ['harvest', 'carry', 'move'];
const DELIVER_CAPABILITIES = ['deliver', 'carry', 'move'];
const BASE_PRIORITY = 100;
const MAX_RANGE_PENALTY = 99;
const SPAWN_DELIVERY_PRIORITY = 110;
const EXTENSION_DELIVERY_PRIORITY = 105;
const UPGRADE_CAPABILITIES = ['upgrade', 'carry', 'move'];
const BUILD_CAPABILITIES = ['build', 'carry', 'move'];
// Tarefas que gastam a carga e nunca são retomadas via currentTaskId.
const SPENDING_TYPES = ['upgrade', 'build'];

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
  // Só nesse estado (que exige energia) e com WORK viva o Creep também pode fazer upgrade e build.
  let current = capabilities;
  if (isDelivering(creep)) {
    current = capabilities.filter((capability) => capability !== 'harvest').concat('deliver');
    if (capabilities.includes('harvest')) current.push('upgrade', 'build');
  }
  const status = creep.spawning ? 'unavailable' : 'available';
  return { id: creep.name, status, capabilities: current };
}

function toResource(source) {
  return { id: source.id, type: 'energy', amount: source.energy };
}

// Vagas de coleta: casas vizinhas da fonte que não são parede (mínimo 1).
function countOpenTiles(source, terrain) {
  let open = 0;
  for (let dx = -1; dx <= 1; dx += 1) {
    for (let dy = -1; dy <= 1; dy += 1) {
      if ((dx !== 0 || dy !== 0)
        && (terrain.get(source.pos.x + dx, source.pos.y + dy) & TERRAIN_MASK_WALL) === 0) {
        open += 1;
      }
    }
  }
  return Math.max(1, open);
}

// Fontes mais perto de um Spawn da mesma sala ganham prioridade maior.
function toGatherTask(source, spawns, terrain) {
  const ranges = spawns
    .filter((spawn) => spawn.pos.roomName === source.pos.roomName)
    .map((spawn) => spawn.pos.getRangeTo(source));
  const penalty = Math.min(MAX_RANGE_PENALTY, ...ranges);
  return {
    id: `gather-${source.id}`,
    type: 'gather',
    targetId: source.id,
    priority: BASE_PRIORITY - penalty,
    maxAgents: countOpenTiles(source, terrain),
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
    // Vagas de entrega: cargas de 1 parte CARRY necessárias para encher o destino.
    maxAgents: Math.ceil(structure.store.getFreeCapacity(RESOURCE_ENERGY) / CARRY_CAPACITY),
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

// Upgrade e build só em sala com Controller próprio; a política define prioridades e vagas.
function toRoomTasks(room, workers) {
  const { controller } = room;
  const plan = planEconomy({ workers, ticksToDowngrade: controller.ticksToDowngrade });
  const upgrade = {
    id: `upgrade-${controller.id}`,
    type: 'upgrade',
    targetId: controller.id,
    priority: plan.upgradePriority,
    maxAgents: plan.upgradeMaxAgents,
    requiredCapabilities: UPGRADE_CAPABILITIES,
  };
  const builds = room.find(FIND_MY_CONSTRUCTION_SITES).map((site) => ({
    id: `build-${site.id}`,
    type: 'build',
    targetId: site.id,
    priority: plan.buildPriority,
    maxAgents: Math.max(1, workers),
    requiredCapabilities: BUILD_CAPABILITIES,
  }));
  return [upgrade, ...builds];
}

function toOwnedRoomTasks(game) {
  const workers = Object.keys(game.creeps).length;
  return Object.values(game.rooms)
    .filter((room) => Boolean(room.controller) && room.controller.my === true)
    .reduce((tasks, room) => tasks.concat(toRoomTasks(room, workers)), []);
}

// Continuidade: só envia o taskId salvo se a tarefa existe neste tick e o agente ainda pode fazê-la.
// Upgrade e build ficam de fora, para o Creep voltar a entregar assim que houver espaço.
function toAgentWithTask(creep, tasksById) {
  const agent = toAgent(creep);
  const task = creep.memory ? tasksById.get(creep.memory.taskId) : undefined;
  if (!task || SPENDING_TYPES.includes(task.type) || !canPerform(agent, task)) return agent;
  return Object.assign(agent, { currentTaskId: task.id });
}

function buildObservation(game) {
  const sources = [];
  Object.values(game.rooms).forEach((room) => {
    room.find(FIND_SOURCES).forEach((source) => sources.push(source));
  });
  const spawns = Object.values(game.spawns);
  const tasks = [
    ...sources
      .filter((source) => source.energy > 0)
      .map((source) => toGatherTask(source, spawns, game.rooms[source.pos.roomName].getTerrain())),
    ...toDeliverTasks(game, spawns),
    ...toOwnedRoomTasks(game),
  ];
  const tasksById = new Map(tasks.map((task) => [task.id, task]));
  return {
    gameId: 'screeps',
    tickOrFrame: game.time,
    agents: Object.values(game.creeps).map((creep) => toAgentWithTask(creep, tasksById)),
    resources: sources.map(toResource),
    tasks,
  };
}

module.exports = { buildObservation };
