'use strict';

// Observar (Screeps) -> decidir (core) -> executar (adaptador).
// Para o jogo, gere o arquivo único com: node adapters/screeps/build.js

const { decide } = require('../../core/services/decisionService');
const { buildObservation } = require('./mappers/observationMapper');
const { executeAll } = require('./managers/actionManager');
const { planPopulation } = require('../../core/policies/population');
const { spawnWorker } = require('./managers/spawnManager');

const LOG_INTERVAL = 1; // após o aceite, aumentar (ex.: 10) para reduzir o log
const MIN_AGENTS = 2;

// Na Simulation, getUsed() sempre devolve 0.
function cpuUsed() {
  return Game.cpu ? Game.cpu.getUsed().toFixed(2) : 'n/d';
}

// Repõe a população: no máximo 1 pedido por tick. Retorna null se não falta ninguém.
function replenish() {
  // Game.creeps já inclui os Creeps ainda nascendo.
  const { spawn: missing } = planPopulation({
    currentAgents: Object.keys(Game.creeps).length,
    minAgents: MIN_AGENTS,
  });
  if (missing === 0) return null;
  const spawns = Object.values(Game.spawns);
  if (spawns.length === 0) return 'no_spawn';
  const spawn = spawns.find((candidate) => !candidate.spawning) || spawns[0];
  return spawnWorker(Game, spawn).status;
}

function tick() {
  const observation = buildObservation(Game);
  const results = executeAll(decide(observation), Game);
  const spawnStatus = replenish();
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
