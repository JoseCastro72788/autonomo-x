'use strict';

// Executa as ações abstratas "gather" (run), "deliver", "upgrade", "build" e "withdraw"
// com a API do Screeps.

function moveToTarget(creep, target) {
  const code = creep.moveTo(target);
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
      return moveToTarget(creep, source);
    case ERR_NOT_ENOUGH_RESOURCES:
      return { status: 'source_empty', code };
    case ERR_BUSY: // ainda nascendo
      return { status: 'busy', code };
    default: // ERR_NOT_OWNER, ERR_NOT_FOUND, ERR_INVALID_TARGET, ERR_TIRED, ERR_NO_BODYPART
      return { status: 'harvest_error', code };
  }
}

function deliver(creep, structure) {
  const code = creep.transfer(structure, RESOURCE_ENERGY);
  switch (code) {
    case OK:
      return { status: 'transferred', code };
    case ERR_NOT_IN_RANGE:
      return moveToTarget(creep, structure);
    case ERR_FULL: // encheu depois da observação: o próximo tick escolhe outro
      return { status: 'target_full', code };
    case ERR_NOT_ENOUGH_RESOURCES:
      return { status: 'empty', code };
    case ERR_BUSY:
      return { status: 'busy', code };
    default: // ERR_NOT_OWNER, ERR_INVALID_TARGET, ERR_INVALID_ARGS
      return { status: 'transfer_error', code };
  }
}

function upgrade(creep, controller) {
  const code = creep.upgradeController(controller);
  switch (code) {
    case OK:
      return { status: 'upgrading', code };
    case ERR_NOT_IN_RANGE:
      return moveToTarget(creep, controller);
    case ERR_NOT_ENOUGH_RESOURCES:
      return { status: 'empty', code };
    case ERR_BUSY:
      return { status: 'busy', code };
    default: // ERR_NOT_OWNER, ERR_INVALID_TARGET, ERR_NO_BODYPART
      return { status: 'upgrade_error', code };
  }
}

function build(creep, site) {
  const code = creep.build(site);
  switch (code) {
    case OK:
      return { status: 'building', code };
    case ERR_NOT_IN_RANGE:
      return moveToTarget(creep, site);
    case ERR_NOT_ENOUGH_RESOURCES:
      return { status: 'empty', code };
    case ERR_BUSY:
      return { status: 'busy', code };
    default: // ERR_NOT_OWNER, ERR_INVALID_TARGET (posição obstruída), ERR_NO_BODYPART
      return { status: 'build_error', code };
  }
}

function withdraw(creep, container) {
  const code = creep.withdraw(container, RESOURCE_ENERGY);
  switch (code) {
    case OK:
      return { status: 'withdrawn', code };
    case ERR_NOT_IN_RANGE:
      return moveToTarget(creep, container);
    case ERR_NOT_ENOUGH_RESOURCES: // esvaziou depois da observação
      return { status: 'target_empty', code };
    case ERR_FULL: // o Creep já está cheio
      return { status: 'full', code };
    case ERR_BUSY:
      return { status: 'busy', code };
    default: // ERR_NOT_OWNER, ERR_INVALID_TARGET, ERR_INVALID_ARGS
      return { status: 'withdraw_error', code };
  }
}

module.exports = { run, deliver, upgrade, build, withdraw, moveToTarget };
