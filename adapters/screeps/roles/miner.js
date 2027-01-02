'use strict';

// Executa a ação abstrata "mine": o minerador (sem CARRY) fica sobre o container
// e colhe a fonte vizinha; a energia cai direto no container.

const { moveToTarget } = require('./harvester');

const MINER_BODY = ['work', 'work', 'move'];
// Ticks por casa com este corpo (2 WORK, 1 MOVE). Estradas são ignoradas (chega antes).
const PLAIN_TICKS = 2;
const SWAMP_TICKS = 10;

// Antecedência da reposição: tempo de spawn + viagem do Spawn da sala até o container.
function replacementLeadTime(game, container) {
  const spawnTime = MINER_BODY.length * CREEP_SPAWN_TIME;
  const spawn = Object.values(game.spawns)
    .find((candidate) => candidate.pos.roomName === container.pos.roomName);
  if (!spawn) return spawnTime; // sem Spawn na sala, a viagem é desconhecida
  const terrain = spawn.room.getTerrain();
  // ignoreCreeps: o minerador antigo está em cima do container.
  return spawn.pos.findPathTo(container, { ignoreCreeps: true }).reduce((total, step) => (
    total + ((terrain.get(step.x, step.y) & TERRAIN_MASK_SWAMP) ? SWAMP_TICKS : PLAIN_TICKS)
  ), spawnTime);
}

// Cache de um tick: calcula a antecedência no máximo 1x por container, só quando pedida.
// Crie um novo a cada tick e não guarde em variável de módulo nem em Memory.
function createLeadTimeCache(game) {
  const byContainerId = new Map();
  return (container) => {
    if (!byContainerId.has(container.id)) {
      byContainerId.set(container.id, replacementLeadTime(game, container));
    }
    return byContainerId.get(container.id);
  };
}

function mine(creep, container) {
  if (!creep.pos.isEqualTo(container.pos)) return moveToTarget(creep, container);
  const [source] = container.pos.findInRange(FIND_SOURCES, 1);
  if (!source) return { status: 'no_source' };
  const code = creep.harvest(source);
  switch (code) {
    case OK:
      return { status: 'harvesting', code };
    case ERR_NOT_ENOUGH_RESOURCES: // espera a fonte regenerar em cima do container
      return { status: 'source_empty', code };
    case ERR_BUSY:
      return { status: 'busy', code };
    default: // ERR_NOT_OWNER, ERR_NOT_IN_RANGE, ERR_INVALID_TARGET, ERR_NO_BODYPART...
      return { status: 'harvest_error', code };
  }
}

// Para contar população: pelo corpo (WORK sem CARRY), mesmo com partes destruídas.
function isMinerBody(creep) {
  const types = (creep.body || []).map((part) => part.type);
  return types.includes('work') && !types.includes('carry');
}

module.exports = {
  mine, isMinerBody, replacementLeadTime, createLeadTimeCache, MINER_BODY,
};
