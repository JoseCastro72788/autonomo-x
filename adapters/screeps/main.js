'use strict';

// Sessão 03: observar (Screeps) -> decidir (core) -> executar (adaptador).
// Para o jogo, gere o arquivo único com: node adapters/screeps/build.js

const { decide } = require('../../core/services/decisionService');
const { buildObservation } = require('./mappers/observationMapper');
const { executeAll } = require('./managers/actionManager');

const LOG_INTERVAL = 1; // após o aceite, aumentar (ex.: 10) para reduzir o log

function loop() {
  const observation = buildObservation(Game);
  const results = executeAll(decide(observation), Game);
  if (Game.time % LOG_INTERVAL === 0) {
    const summary = results
      .map((r) => `${r.action.agentId}:${r.action.actionType}=${r.status}`)
      .join(' ');
    console.log(`[tick ${observation.tickOrFrame}] agentes=${observation.agents.length}`
      + ` tarefas=${observation.tasks.length} acoes=${results.length} ${summary}`);
  }
}

module.exports = { loop, buildObservation };
