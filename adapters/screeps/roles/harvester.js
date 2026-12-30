'use strict';

// Executa a ação abstrata "gather" com a API do Screeps.

function moveToSource(creep, source) {
  const code = creep.moveTo(source);
  switch (code) {
    case OK:
      return { status: 'moving', code };
    case ERR_TIRED: // fadiga: tenta de novo no próximo tick
      return { status: 'tired', code };
    case ERR_NO_PATH:
      return { status: 'no_path', code };
    default: // ERR_NOT_OWNER, ERR_BUSY, ERR_NOT_FOUND, ERR_INVALID_TARGET, ERR_NO_BODYPART
      return { status: 'move_error', code };
  }
}

function run(creep, source) {
  // harvest() não devolve ERR_FULL: com o estoque cheio a energia cai no chão.
  if (creep.store.getFreeCapacity(RESOURCE_ENERGY) === 0) {
    return { status: 'full', code: ERR_FULL };
  }
  const code = creep.harvest(source);
  switch (code) {
    case OK:
      return { status: 'harvesting', code };
    case ERR_NOT_IN_RANGE:
      return moveToSource(creep, source);
    case ERR_NOT_ENOUGH_RESOURCES:
      return { status: 'source_empty', code };
    case ERR_BUSY: // ainda nascendo
      return { status: 'busy', code };
    default: // ERR_NOT_OWNER, ERR_NOT_FOUND, ERR_INVALID_TARGET, ERR_TIRED, ERR_NO_BODYPART
      return { status: 'harvest_error', code };
  }
}

module.exports = { run };
