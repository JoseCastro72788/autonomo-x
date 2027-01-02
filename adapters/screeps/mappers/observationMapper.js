'use strict';

// Traduz o estado do Screeps para os contratos do core. Não executa ações.

const { canPerform } = require('../../../core/policies/prioritization');
const { planEconomy } = require('../../../core/policies/economy');
const { isMinerBody, createLeadTimeCache } = require('../roles/miner');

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
const WITHDRAW_CAPABILITIES = ['withdraw', 'carry', 'move'];
// Acima de qualquer gather (máximo BASE_PRIORITY).
const WITHDRAW_PRIORITY = 101;
// Só o minerador tem a capacidade mine, então a prioridade só ordena as tarefas mine entre si.
const MINE_PRIORITY = 100;
const MINE_CAPABILITIES = ['mine', 'move'];
// Tarefas que gastam a carga e nunca são retomadas via currentTaskId.
const SPENDING_TYPES = ['upgrade', 'build'];

// Estado de trabalho: vazio -> coleta; cheio -> entrega; parcial -> mantém o anterior.
// Memory ausente ou inválida conta como "coletando".
function isDelivering(creep) {
  if (creep.store.getUsedCapacity(RESOURCE_ENERGY) === 0) return false;
  if (creep.store.getFreeCapacity(RESOURCE_ENERGY) === 0) return true;
  return Boolean(creep.memory) && creep.memory.working === true;
}

// Minerador: WORK e MOVE vivas e corpo sem CARRY (CARRY destruída não faz um minerador).
function isMiner(creep, capabilities) {
  return !creep.body.some((part) => part.type === 'carry')
    && capabilities.includes('harvest') && capabilities.includes('move');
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
  // Coletando: também pode retirar de container.
  // Entregando: troca a capacidade de colher pela de entregar (o core não muda).
  // Só nesse estado (que exige energia) e com WORK viva o Creep também pode fazer upgrade e build.
  let current = capabilities;
  if (isMiner(creep, capabilities)) {
    current = ['move', 'mine'];
  } else if (isDelivering(creep)) {
    current = capabilities.filter((capability) => capability !== 'harvest').concat('deliver');
    if (capabilities.includes('harvest')) current.push('upgrade', 'build');
  } else {
    current = capabilities.concat('withdraw');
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

// Containers não têm dono (não aparecem em game.structures): busca sala a sala.
function findContainers(game) {
  return Object.values(game.rooms)
    .reduce((found, room) => found.concat(room.find(FIND_STRUCTURES)), [])
    .filter((structure) => structure.structureType === STRUCTURE_CONTAINER);
}

function isAdjacent(a, b) {
  return a.roomName === b.roomName && Math.abs(a.x - b.x) <= 1 && Math.abs(a.y - b.y) <= 1;
}

// O minerador da tarefa está perto de morrer: abre uma vaga para o substituto ir antes.
function hasExpiringMiner(game, taskId, container, leadTimeOf) {
  const holders = Object.values(game.creeps).filter((creep) => isMinerBody(creep)
    && creep.memory && creep.memory.taskId === taskId && creep.ticksToLive !== undefined);
  if (holders.length === 0) return false;
  const leadTime = leadTimeOf(container);
  return holders.some((creep) => creep.ticksToLive <= leadTime);
}

// Uma vaga por container vizinho a uma fonte, mesmo com a fonte vazia (o minerador espera nele).
// Duas vagas só durante a troca de minerador.
function toMineTasks(game, sources, leadTimeOf) {
  return findContainers(game)
    .filter((container) => sources.some((source) => isAdjacent(source.pos, container.pos)))
    .map((container) => ({
      id: `mine-${container.id}`,
      type: 'mine',
      targetId: container.id,
      priority: MINE_PRIORITY,
      maxAgents: hasExpiringMiner(game, `mine-${container.id}`, container, leadTimeOf) ? 2 : 1,
      requiredCapabilities: MINE_CAPABILITIES,
    }));
}

function toWithdrawTasks(game) {
  return findContainers(game)
    .filter((container) => container.store.getUsedCapacity(RESOURCE_ENERGY) > 0)
    .map((container) => ({
      id: `withdraw-${container.id}`,
      type: 'withdraw',
      targetId: container.id,
      priority: WITHDRAW_PRIORITY,
      // Vagas: cargas de 1 parte CARRY necessárias para esvaziar o container.
      maxAgents: Math.ceil(container.store.getUsedCapacity(RESOURCE_ENERGY) / CARRY_CAPACITY),
      requiredCapabilities: WITHDRAW_CAPABILITIES,
    }));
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
  const workers = Object.values(game.creeps).filter((creep) => !isMinerBody(creep)).length;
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

// leadTimeOf: cache do tick, partilhado com o main; sem ele, cria um só para esta chamada.
function buildObservation(game, leadTimeOf = createLeadTimeCache(game)) {
  const sources = [];
  Object.values(game.rooms).forEach((room) => {
    room.find(FIND_SOURCES).forEach((source) => sources.push(source));
  });
  const spawns = Object.values(game.spawns);
  const tasks = [
    ...sources
      .filter((source) => source.energy > 0)
      .map((source) => toGatherTask(source, spawns, game.rooms[source.pos.roomName].getTerrain())),
    ...toMineTasks(game, sources, leadTimeOf),
    ...toWithdrawTasks(game),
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
