'use strict';

// Observar (Screeps) -> decidir (core) -> executar (adaptador).
// Para o jogo, gere o arquivo único com: node adapters/screeps/build.js

const { decide } = require('../../core/services/decisionService');
const { buildObservation } = require('./mappers/observationMapper');
const { executeAll } = require('./managers/actionManager');
const { planPopulation, planMinerReplacement } = require('../../core/policies/population');
const { spawnWorker, spawnMiner } = require('./managers/spawnManager');
const { isMinerBody, replacementLeadTime } = require('./roles/miner');

const LOG_INTERVAL = 1; // após o aceite, aumentar (ex.: 10) para reduzir o log
const MIN_AGENTS = 2;

// Na Simulation, getUsed() sempre devolve 0.
function cpuUsed() {
  return Game.cpu ? Game.cpu.getUsed().toFixed(2) : 'n/d';
}

// O core aceita um só leadTime: usa o do container mais demorado de alcançar.
function longestLeadTime(mineTasks) {
  return mineTasks.reduce((longest, task) => {
    const container = Game.getObjectById(task.targetId);
    return container ? Math.max(longest, replacementLeadTime(Game, container)) : longest;
  }, 0);
}

// Repõe a população: no máximo 1 pedido por tick, trabalhadores antes de mineradores.
// Retorna null se não falta ninguém.
function replenish(mineTasks) {
  // Game.creeps já inclui os Creeps ainda nascendo (sem ticksToLive).
  const creeps = Object.values(Game.creeps);
  const miners = creeps.filter(isMinerBody)
    .map((creep) => ({ remainingLife: creep.ticksToLive }));
  const workers = creeps.length - miners.length;
  // Só calcula o caminho se há minerador que pode estar perto do fim.
  const leadTime = miners.some((miner) => miner.remainingLife !== undefined)
    ? longestLeadTime(mineTasks) : 0;
  let request = null;
  if (planPopulation({ currentAgents: workers, minAgents: MIN_AGENTS }).spawn > 0) {
    request = spawnWorker;
  } else if (planMinerReplacement({
    currentWorkers: workers, minWorkers: MIN_AGENTS, miners,
    minerSlots: mineTasks.length, leadTime,
  }).spawn > 0) {
    request = spawnMiner;
  }
  if (!request) return null;
  const spawns = Object.values(Game.spawns);
  if (spawns.length === 0) return 'no_spawn';
  const spawn = spawns.find((candidate) => !candidate.spawning) || spawns[0];
  return request(Game, spawn).status;
}

// O jogo não apaga a memória de Creeps mortos. Game.creeps inclui os que estão nascendo.
function cleanDeadCreeps() {
  if (typeof Memory === 'undefined' || !Memory.creeps) return;
  Object.keys(Memory.creeps)
    .filter((name) => !Game.creeps[name])
    .forEach((name) => { delete Memory.creeps[name]; });
}

function tick() {
  cleanDeadCreeps();
  const observation = buildObservation(Game);
  const results = executeAll(decide(observation), Game);
  // Uma vaga de minerador por tarefa mine observada.
  const spawnStatus = replenish(observation.tasks.filter((task) => task.type === 'mine'));
  if (Game.time % LOG_INTERVAL === 0) {
    const summary = results
      .map((r) => `${r.action.agentId}:${r.action.actionType}=${r.status}`)
      .join(' ');
    console.log(`[tick ${observation.tickOrFrame}] agentes=${observation.agents.length}`
      + ` tarefas=${observation.tasks.length} acoes=${results.length} cpu=${cpuUsed()} ${summary}`
      + (spawnStatus ? ` spawn=${spawnStatus}` : ''));
  }
}

// Última barreira: um erro inesperado perde o tick, mas fica registrado com contexto.
function loop() {
  try {
    tick();
  } catch (error) {
    console.log(`[tick ${Game.time}] erro no loop: ${error.stack || error.message}`);
  }
}

module.exports = { loop, buildObservation };
