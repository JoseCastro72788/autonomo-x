'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { buildObservation, loop } = require('../../adapters/screeps/main');
const { createObservation } = require('../../core/contracts/observation');

global.FIND_SOURCES = 105;

const fakeGame = {
  time: 42,
  spawns: { Spawn1: {} },
  creeps: {
    w1: {
      name: 'w1',
      spawning: false,
      body: [{ type: 'work', hits: 100 }, { type: 'carry', hits: 0 }, { type: 'move', hits: 100 }],
    },
  },
  rooms: { W1N1: { find: () => [{ id: 's1', energy: 3000 }] } },
};

test('observação Screeps respeita o contrato do core', () => {
  const observation = buildObservation(fakeGame);
  assert.deepStrictEqual(observation.agents[0].capabilities, ['harvest', 'move']);
  assert.deepStrictEqual(observation.resources, [{ id: 's1', type: 'energy', amount: 3000 }]);
  assert.strictEqual(createObservation(observation).tickOrFrame, 42);
});

test('loop registra o tick atual', (t) => {
  const log = t.mock.method(console, 'log', () => {});
  global.Game = fakeGame;
  loop();
  delete global.Game;
  assert.match(log.mock.calls[0].arguments[0], /tick 42/);
});
