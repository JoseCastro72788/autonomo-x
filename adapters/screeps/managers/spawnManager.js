'use strict';

// Executa um pedido de reposição: monta o corpo, calcula o custo e chama o Spawn.
// Quantos agentes criar NÃO é decidido aqui (política de população do core).

const { isMinerBody, MINER_BODY } = require('../roles/miner');

const MAX_UNITS = 3; // limite do corpo: 3x [WORK, CARRY, MOVE]

function unitParts() {
  return [WORK, CARRY, MOVE];
}

function bodyCost(body) {
  return body.reduce((total, part) => total + BODYPART_COST[part], 0);
}

// Maior corpo que cabe na energia informada; [] se nem uma unidade couber.
function buildBody(energy) {
  const units = Math.min(MAX_UNITS, Math.floor(energy / bodyCost(unitParts())));
  const body = [];
  for (let i = 0; i < units; i += 1) body.push(...unitParts());
  return body;
}

// Sem nenhum trabalhador (minerador não abastece o Spawn) a energia pode não voltar a subir:
// usa só o que já existe.
// Caso contrário, espera encher até a capacidade da sala para criar o corpo maior.
function chooseBody(game, room) {
  const noWorkers = Object.values(game.creeps).every(isMinerBody);
  const budget = noWorkers ? room.energyAvailable : room.energyCapacityAvailable;
  const body = buildBody(Math.max(budget, bodyCost(unitParts())));
  return { body };
}

function statusFrom(code) {
  if (code === OK) return 'spawning';
  if (code === ERR_BUSY) return 'busy';
  if (code === ERR_NOT_ENOUGH_ENERGY) return 'waiting_energy';
  if (code === ERR_NAME_EXISTS) return 'name_exists';
  return `error_${code}`;
}

function requestCreep(game, spawn, prefix, body) {
  if (spawn.spawning) return { status: 'busy' };
  const cost = bodyCost(body);
  if (spawn.room.energyAvailable < cost) return { status: 'waiting_energy', cost };
  const name = `${prefix}-${game.time}-${spawn.name}`;
  return { status: statusFrom(spawn.spawnCreep(body, name)), name, cost };
}

// Tenta criar um único trabalhador neste Spawn.
function spawnWorker(game, spawn) {
  return requestCreep(game, spawn, 'worker', chooseBody(game, spawn.room).body);
}

// Minerador estático: corpo fixo, sem CARRY.
function spawnMiner(game, spawn) {
  return requestCreep(game, spawn, 'miner', MINER_BODY.slice());
}

module.exports = { spawnWorker, spawnMiner, buildBody, bodyCost };
