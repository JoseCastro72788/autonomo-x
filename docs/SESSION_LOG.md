# SESSION LOG — Autômato X

## 2027-01-02 — CONTA 3 — Sessão 10 (etapa 3): QA — PASS

- Revisão por leitura da etapa 2: nenhum defeito bloqueante.
- PC do usuário: `node --test` 120 pass, 0 fail; `build.js` sem erros e `dist/` com o cache — PASS.
- Simulation (1 container, 7 casas, antecedência 23): pedido único do minerador no tick 1671.
- Antigo colhe até 1693; novo colhe no 1695 (1 tick sem colheita, 1694). Espera ao lado: inferida do log.
- `Memory.creeps` só com os 3 vivos; `miner-186` apagado. Sem erros no trecho enviado (1612–1706).
- CPU: 0.00 na Simulation, ganho não medido. Menos chamadas de `findPathTo` comprovado só por teste.
- Não testado na Simulation: 2 containers e pântano.
- `core/` e código intocados nesta etapa; sem commit.
- Próximo passo: commit a cargo do usuário (sem `adapters/pokemon/`); depois, definir a próxima sessão.

## 2027-01-01 — CONTA 2 — Sessão 10 (etapa 2): cache da antecedência — testes PASS

- `roles/miner.js`: `createLeadTimeCache(game)`, criado a cada tick, sem estado no módulo.
- `main.js` cria o cache e o passa ao mapper e à reposição; `buildObservation(game)` segue funcionando.
- `mappers/observationMapper.js` usa o cache; comentário de `replenish` corrigido em `main.js`.
- Criado `tests/adapters/leadTimeCache.test.js` (5 casos). Comportamento da reposição igual; `core/` intocado; sem commit.
- PC do usuário: `node --test` 120 pass — PASS. Build ainda não rodado.
- Como testar: `node --test` (esperado: 120 pass, 0 fail); depois `node adapters/screeps/build.js`.
- Simulation: colar `dist/screeps/main.js`; a troca do minerador deve ocorrer como na Sessão 09.
- Próximo passo: CONTA 3 faz a etapa 3 (build e regressão da troca).

## 2027-01-01 — CONTA 1 — Sessão 10: plano (aguarda OK)

- Escopo: calcular a antecedência do minerador no máximo 1x por container por tick. `core/` sem mudança.
- Etapa 1 (usuário): `node --test` da auditoria da CONTA 3 (esperado: 115 pass).
- Etapa 2 (CONTA 2): cache por tick em `roles/miner.js`, usado pelo mapper e por `main.js`, com teste que conta `findPathTo`.
- Etapa 3 (CONTA 3): build e regressão da troca de minerador na Simulation.
- Fora do escopo: `leadTime` por container no core (caso de 2 containers).
- Alterado: só este log. Testes não rodados. Próximo passo: etapa 1.

## 2027-01-01 — CONTA 3 — Sessão 10: auditoria de QA — PARCIAL (aguarda `node --test`)

- A Sessão 10 não tinha escopo no log; foi feita como auditoria de resiliência e CPU, sem funcionalidade nova. Código e `core/` intocados; sem commit.
- Revisão por leitura do adaptador: nenhum defeito bloqueante em alvo nulo, Creep morto, Memory ausente/corrompida ou energia zerada.
- CPU (não bloqueia): com minerador vivo, `findPathTo` roda até 2x por container por tick (`main.js` e mapper); o comentário em `replenish` diz que só calcula perto do fim, mas não é o que o código faz. Não medido.
- Criado `tests/adapters/resilience.test.js` (5 casos). NÃO rodado pela IA.
- Como testar: `node --test` (esperado: 115 pass, 0 fail). Build e Simulation não são necessários.
- Próximo passo: usuário roda os testes; depois, decidir a Sessão 11 (proposta: calcular a antecedência uma vez por container e reutilizar, com teste).

## 2027-01-01 — CONTA 3 — Sessão 09 (etapa 4): QA — PASS

- Revisão por leitura: nenhum defeito bloqueante nos critérios; código não alterado.
- CPU (não bloqueia): `findPathTo` roda até 2x por container por tick (`main.js` e mapper), mesmo longe da troca.
- 2 containers: `main.js` usa o maior `leadTime`; o substituto do mais próximo pode nascer cedo e esperar ocioso.
- PC do usuário: `node --test` 110 pass, 0 fail — PASS.
- PC do usuário: `build.js` gerou `dist/screeps/main.js` sem erros — PASS.
- Simulation (console do usuário, ticks 2094–2192): pedido no 2166, antigo colhe até 2186, novo colhe no 2188 — PASS.
- No trecho: um único `spawn=spawning`, sem erros — PASS. Ticks iguais aos do aceite da etapa 3.
- Tick 2203: `Memory.creeps` só com os 3 vivos; `miner-679` apagado — PASS.
- Próximo passo: commit a cargo do usuário (sem `adapters/pokemon/`); depois, definir a próxima sessão.

## 2027-01-01 — CONTA 2 — Sessão 09 (etapa 3): reposição ligada — ACEITA

- Simulation (logs do usuário): pedido no tick 2166; substituto anda no 2175; antigo colhe até o 2186; novo colhe no 2188.
- 1 tick sem colheita (2187); sem segundo pedido nem erros no trecho. Não vistos: pântano, 2 containers, CPU.

- Proposta aprovada. `roles/miner.js`: `replacementLeadTime` = 9 de spawn + viagem (2 por casa; 10 no pântano).
- Mapper: `mine` tem `maxAgents` 2 só enquanto o minerador do container tem `ticksToLive` <= `leadTime`.
- `main.js`: usa `planMinerReplacement` (maior `leadTime`); `spawnManager.js` usa `MINER_BODY`.
- Criado `tests/adapters/minerReplacement.test.js` (7 casos). `core/` intocado, sem commit. A IA não rodou os testes.
- Como testar: `node --test` (esperado: 110 pass, 0 fail); depois `node adapters/screeps/build.js`.
- Simulation: colar `dist/screeps/main.js`; com minerador no container, `Game.creeps['<nome>'].suicide()` NÃO testa a antecedência.
- Validar: esperar `ticksToLive` <= 9 + 2 × casas; surge `spawn=spawning`, o novo espera ao lado e entra.
- Riscos: estradas ignoradas; energia < 250 ou Spawn ocupado atrasam; CPU do caminho não medida.
- PC do usuário: `node --test` 110 pass, 0 fail.
- Próximo passo: commit a cargo do usuário; depois, definir a próxima sessão.

## 2027-01-01 — CONTA 2 — Sessão 09 (etapa 3): proposta (aguarda OK)

- `leadTime` = spawn (3 partes × 3 = 9) + viagem (casas do Spawn ao container × 2 no plano, × 10 no pântano).
- Confirmado por leitura do código: com `mine` `maxAgents` 1, o antigo mantém a tarefa; o substituto fica ocioso até a morte dele.
- Proposta: `maxAgents` 2 só no container cujo minerador tem `ticksToLive` <= `leadTime`; depois volta a 1.
- O substituto anda até o lado do container e entra quando o antigo morre.
- Alterado: só este log. Código, testes e `core/` intocados; sem commit.
- Como testar (hoje): `node --test` (esperado: 103 pass, 0 fail); nada novo na Simulation.
- Próximo passo: usuário aprova; CONTA 2 implementa `miner.js`, `spawnManager.js`, mapper, `main.js` e testes.

## 2027-01-01 — CONTA 1 — Sessão 09 (etapa 2): reposição antecipada no core — PASS

- `core/policies/population.js`: `planMinerReplacement({ currentWorkers, minWorkers, miners, minerSlots, leadTime }) -> { spawn }`.
- `miners` = `[{ remainingLife }]`; `<= leadTime` não conta; `undefined` (nascendo) conta. Total máximo de 2 por vaga.
- Mantém a exigência do mínimo de trabalhadores; `planMiners` e `planPopulation` sem mudança.
- `tests/core/population.test.js`: +6 casos; IA: 6 pass em cópia isolada (suíte completa não rodada).
- Como testar: `node --test` (esperado: 103 pass, 0 fail). `adapters/` intocado, sem commit.
- Próximo passo: etapa 3 (CONTA 2): ligar no `main.js`, com `remainingLife` = `ticksToLive` e `leadTime` >= tempo de spawn (9 ticks) + viagem.
- Atenção p/ etapa 3: a tarefa `mine` tem `maxAgents` 1; o substituto não a recebe enquanto o antigo vive.
- PC do usuário: `node --test` 103 pass, 0 fail. Etapa 2 ACEITA.

## 2027-01-01 — CONTA 2 — Sessão 09 (etapa 1): limpeza de `Memory.creeps` — PASS

- Proposta aprovada pelo usuário.
- `adapters/screeps/main.js`: `cleanDeadCreeps()` no início do tick apaga entradas sem Creep em `Game.creeps`.
- Criado `tests/adapters/memoryCleanup.test.js` (4 casos: vivo, nascendo, morto, `Memory.creeps` ausente).
- PC do usuário: `node --test` 97 pass, 0 fail. Simulation (tick 44): `fantasma` apagado; só `worker-10-Spawn1` (vivo) em `Memory.creeps`. Etapa 1 ACEITA.
- Como testar: `node --test` (esperado: 97 pass, 0 fail) e `node adapters/screeps/build.js`.
- Simulation (colar `dist/screeps/main.js` em `main`): `Memory.creeps['fantasma'] = {}`; 1 tick depois, `Memory.creeps['fantasma']` = `undefined`; os vivos continuam.
- `core/` intocado. Sem dependências. Commit a cargo do usuário; `adapters/pokemon/` fora.
- Próximo passo: etapa 2 (CONTA 1, reposição antecipada do minerador no core).

## 2026-12-31 — CONTA 1 — Proposta: Sessão 09, manutenção da colônia (aguarda OK)

- Etapas (1 por turno): (1) CONTA 2 limpa `Memory.creeps` de Creeps mortos; (2) CONTA 1 cria no core a regra de reposição antecipada do minerador; (3) CONTA 2 liga no adaptador; (4) CONTA 3 faz build e Simulation.
- Fonte: pendências deste log; o roteiro do dossiê não foi consultado.
- Alterado: só este log. Testes não rodados. Próximo passo: confirmar commit da Sessão 08; usuário aprova; etapa 1.

## 2026-12-31 — CONTA 4 — Sessão 08 (etapa 5): Simulation PASS

- 1º teste usou `dist/` antigo (30/12); após novo build, container ao lado da fonte gerou `mine`.
- Tick 2216 `spawn=spawning`; 2225 `miner-2216-Spawn1:mine=moving`; 2240 a 2255 `mine=harvesting`. Sem erros no trecho.
- Sem 2º pedido de minerador. `tarefas` 7 -> 8 no 2241 (compatível com o `withdraw` criado).
- `withdraw=withdrawn` nos ticks 2272, 2277 e 2288, seguido de `deliver`/`upgrade`.
- Sessão 08 ACEITA. CPU sem medição (0.00 na Simulation). Commit a cargo do usuário; `adapters/pokemon/` fora.
- Próximo passo: commit e push; depois, definir a próxima sessão.

## 2026-12-31 — CONTA 4 — Sessão 08 (etapa 4): população do minerador (testes PASS)

- `planMiners` em `population.js`: 1 por tarefa `mine`, só com o mínimo de trabalhadores; `planPopulation` sem mudança.
- `spawnMiner` ([WORK, WORK, MOVE]); `main.js` faz no máximo 1 pedido por tick, trabalhador primeiro.
- `isMinerBody` (WORK sem CARRY) tira mineradores do mínimo e das vagas de build/upgrade.
- Só com mineradores vivos, o trabalhador usa a energia disponível (evita travar).
- Testes: +3 core, +7 em `tests/adapters/minerPopulation.test.js`. NÃO rodados pela IA. Sem commit, sem build.
- Riscos: sem reposição antecipada; coletor de `gather` pode ocupar a casa do container; container cheio derruba energia.
- PC do usuário: `node --test` 93 pass. Etapa 4 ACEITA nos testes.
- Próximo passo: etapa 5 (build e Simulation).

## 2026-12-31 — CONTA 4 — Sessão 08 (etapa 3): minerador e tarefa `mine` (aguarda `node --test`)

- Mapper: Creep com WORK e MOVE vivas e sem parte CARRY recebe só `move`/`mine`; tarefa `mine` por container vizinho a uma fonte (`maxAgents` 1, prioridade 100, mesmo com a fonte vazia).
- Criado `roles/miner.js` (vai à casa do container e colhe a fonte vizinha); runner `mine` no `actionManager`; `harvester.js` exporta `moveToTarget`.
- Criado `tests/adapters/mine.test.js` (8 casos); mock de container em `withdraw.test.js` ganhou `pos`. `core/` intocado. Sem commit, sem build.
- A IA não rodou os testes. Como testar: `node --test` (esperado: 83 pass, 0 fail).
- Spawn do minerador NÃO criado. Riscos p/ etapa 4: minerador conta em `MIN_AGENTS`; coletor de `gather` pode ocupar a casa do container; container cheio deixa a energia no chão.
- Próximo passo: rodar os testes; depois, etapa 4 (população e corpo do minerador).

## 2026-12-31 — CONTA 2 — Sessão 08 (etapa 2): mapper cria `withdraw` (aguarda `node --test`)

- `observationMapper.js`: tarefa `withdraw` por container com energia > 0 (prioridade 101; `maxAgents` = ceil(energia / `CARRY_CAPACITY`)).
- Capacidade `withdraw` só em Creep fora do modo de entrega.
- Testes: +4 em `withdraw.test.js`; mocks de `screeps`, `upgrade` e `construction` com `FIND_STRUCTURES`/`STRUCTURE_CONTAINER`. `core/` intocado. Sem commit, sem build.
- A IA não rodou os testes. Como testar: `node --test` (esperado: 75 pass, 0 fail).
- Simulation (após `node adapters/screeps/build.js`): canteiro de Container à mão; pronto, com um Creep carregado ao lado, no console `Game.creeps['NOME'].transfer(Game.getObjectById('ID'), RESOURCE_ENERGY)`; ver `withdraw=moving`/`withdrawn`.
- Atenção: Creep com `gather` em andamento termina a carga antes de usar o container (continuidade do core). Nada deposita no container até a etapa 3.
- Próximo passo: rodar os testes; depois, etapa 3 (minerador estático e tarefa `mine`).

## 2026-12-31 — CONTA 3 — Sessão 08 (etapa 1): execução de `withdraw` — PASS

- Proposta aprovada pelo usuário.
- `roles/harvester.js`: `withdraw` (`creep.withdraw`, `moveTo` se longe). `managers/actionManager.js`: runner `withdraw`; fora de `SPENDING_ACTIONS` (`working=false`).
- Criado `tests/adapters/withdraw.test.js` (6 casos: códigos da API, container destruído, Creep morto, Memory inválida).
- IA (Node 22): 6 pass, em cópia reduzida. Suíte completa não rodada. `core/` intocado. Sem commit, sem build.
- Como testar: `node --test` (esperado: 71 pass, 0 fail). Na Simulation nada muda: o mapper ainda não cria a tarefa.
- PC do usuário: `node --test` 71 pass. Etapa 1 ACEITA.
- Próximo passo: etapa 2 (mapper cria `withdraw`), quando pedida.

## 2026-12-31 — CONTA 1 — Proposta: Sessão 08, containers e hauling (aguarda OK)

- Etapas (1 por turno): (1) executar `withdraw` + teste; (2) mapper cria a tarefa `withdraw` para containers com energia; (3) minerador estático: papel e tarefa `mine`; (4) política de população e corpo do minerador; (5) build e Simulation.
- Etapa 2: capacidade `withdraw` só em Creep coletando; prioridade 101 (acima de `gather`); `maxAgents` = ceil(energia / `CARRY_CAPACITY`).
- Etapa 3: `harvester.run` devolve `full` sem CARRY; o minerador precisa de papel próprio.
- Container: canteiro criado à mão; o `build` atual já o constrói. Reparo (decay) fora do escopo.
- Limpeza de `Memory.creeps` (antes anotada para a Sessão 08) fica para depois.
- Roteiro do dossiê não lido. Alterado: só este log. Próximo passo: usuário aprova; depois, etapa 1.

## 2026-12-30 — CONTA 3 (QA) — Sessão 07 (etapa 4): build e Simulation — PASS

- Build no PC do usuário OK (`dist/screeps/main.js` contém `planEconomy`).
- Canteiro de Road: `build=moving` (tick 161) e `building` (180), sem `upgrade` no trecho; `build` sumiu no 520 (obra concluída).
- Obra concluída: `upgrade=moving` (546) e `upgrading` (565).
- Novo canteiro + `suicide()` (602): `spawn=spawning` (603); com espaço no Spawn, `deliver` (637 a 686); Spawn cheio, volta a `build` (687).
- Ticks 683-686: um entrega e outro constrói. Esperado: vagas de entrega = ceil(espaço livre / 50).
- Sem erros nos trechos enviados. Valor numérico do progresso não anotado (avanço inferido pela conclusão da obra). Urgência de downgrade: só testes unitários.
- Sessão 07 ACEITA. Código sem alteração nesta etapa; `adapters/pokemon/` fora do commit.
- Próximo passo: commit e push; depois, definir a próxima sessão (hauling/containers segue pendente).

## 2026-12-30 — CONTA 2 — Sessão 07 (etapa 3): mapper cria a tarefa `build` — PASS

- `observationMapper.js`: tarefa `build` por canteiro próprio em sala com Controller `my=true`; prioridades e `upgradeMaxAgents` via `planEconomy` (removida `UPGRADE_PRIORITY`).
- `build`: `maxAgents` = max(1, Creeps); capacidade só em estado de entrega com WORK viva; nunca vira `currentTaskId`. Entregas seguem em 110/105.
- Regra aprovada: com canteiro o upgrade para; se urgente, 1 Creep faz upgrade e os demais constroem.
- `tests/adapters/construction.test.js`: +7 casos. `upgrade.test.js`: mocks com `ticksToDowngrade` e `FIND_MY_CONSTRUCTION_SITES`. `core/` intocado.
- A IA não rodou os testes. PC do usuário: `node --test` 65 pass. Etapa 3 ACEITA.
- Simulation: só na etapa 4 (o `dist/` atual não tem esta mudança). Sem build. Commit a cargo do usuário.
- Próximo passo: etapa 4 (build + Simulation: criar um canteiro e ver `build=moving`/`building`).

## 2026-12-30 — CONTA 1 — Sessão 07 (etapa 2): política de economia no core

- Criados `core/policies/economy.js` (`planEconomy`) e `tests/core/economy.test.js` (5 casos).
- Normal: build 50, upgrade 10, `upgradeMaxAgents` = max(1, workers). `ticksToDowngrade` < 4000: upgrade 60 com 1 agente.
- IA (Node 22): 5 pass, em cópia condensada no ambiente isolado.
- PC do usuário: `node --test` 58 pass. Etapa 2 ACEITA. Commit das etapas 1 e 2 a cargo do usuário.
- Como testar: `node --test` (esperado: 58 pass, 0 fail). Na Simulation nada muda ainda. `adapters/` intocado. Sem commit, sem build.
- Próximo passo: etapa 3 (mapper usa a política e cria a tarefa `build`), quando pedida.

## 2026-12-30 — CONTA 1 — Sessão 07 (etapa 1): execução de `build` — PASS

- Proposta aprovada pelo usuário.
- PC do usuário: `node --test` 53 pass. Etapa 1 ACEITA. Sem commit.
- `roles/harvester.js`: `build` (`creep.build`, `moveTo` se longe). `managers/actionManager.js`: runner `build` e `working = true`.
- Criado `tests/adapters/construction.test.js` (5 casos). Na IA: 5 pass, em cópia reduzida.
- Como testar: `node --test` (esperado: 53 pass, 0 fail). Na Simulation nada muda ainda: o mapper não cria a tarefa. `core/` intocado. Sem commit, sem build.
- Próximo passo: etapa 2 (`core/policies/economy.js` + teste): entrega > build (50) > upgrade (10); upgrade urgente (60) com 1 Creep.

## 2026-12-30 — CONTA 1 — Proposta: Sessão 07, builder e economia (aguarda OK)

- Etapas (1 por turno): (1) executar `build`; (2) política de economia no core; (3) mapper cria a tarefa `build`; (4) build e Simulation.
- Roteiro: a Sessão 06 do dossiê (hauling/containers) NÃO foi feita; a 06 executada foi o upgrade. Fica pendente.
- Código sem alteração; testes não rodados. Próximo passo: usuário aprova; depois, etapa 1.

## 2026-12-30 — CONTA 3 (QA) — Sessão 06 (etapa 3): build e Simulation — PASS

- Build no PC do usuário OK (`dist/screeps/main.js` contém `UPGRADE_PRIORITY`).
- Spawn cheio: `upgrade=moving` (tick 5297) e `upgrading` (5308); progresso do Controller 0 -> 6.
- Após `suicide()` de 1 Creep: `spawn=spawning` (5328), o outro volta a `deliver=moving` (5329) e `transferred` (5330).
- Sem erros no trecho enviado. `tired` alternado é fadiga com carga. CPU sem medição (0.00 na Simulation).
- Sessão 06 ACEITA. Código sem alteração nesta etapa; `adapters/pokemon/` fora do commit.
- Próximo passo: commit e push deste log; depois, definir a próxima sessão.

## 2026-12-30 — CONTA 3 — Sessão 06 (etapa 2): tarefa `upgrade` — PASS

- `observationMapper.js`: tarefa `upgrade` só com Controller `my=true`; prioridade 10; `maxAgents` = max(1, Creeps); nunca vira `currentTaskId`.
- Capacidade `upgrade`: WORK viva e Creep no estado de entrega (cheio, ou parcial com `working=true`). Parcial coletando não recebe.
- `tests/adapters/upgrade.test.js`: +7 casos. `core/` intocado. Sem commit, sem build.
- IA (Node 22): verificação em cópia reduzida (mapper + decisão simplificada), OK. O arquivo de teste real NÃO foi rodado.
- Risco: com mais de uma sala própria, um Creep pode ser enviado ao Controller de outra sala.
- PC do usuário: `node --test` 48 pass. Etapa 2 ACEITA.
- Commit `128877b` em `main` e push FEITO (`7635a46..128877b`).
- Próximo passo: etapa 3 (build + Simulation), quando pedida.

## 2026-12-30 — CONTA 3 — Sessão 06 (etapa 1): execução de `upgrade` — PASS

- Aprovada pelo usuário; etapa 1 feita pela CONTA 3 a pedido dele.
- `roles/harvester.js`: `upgrade` (`upgradeController`, `moveTo` se longe). `managers/actionManager.js`: runner `upgrade` e `working = true` em `deliver`/`upgrade`.
- Criado `tests/adapters/upgrade.test.js` (6 casos). Na IA (Node 22): 6 pass, em cópia com mapper e role reduzidos. No PC: `node --test` (esperado: 41 pass).
- QA coberto: execução, fora de alcance, energia zerada, ocupado/erro da API, alvo nulo, Creep morto, Memory ausente, carga parcial/zerada.
- QA pendente (etapa 2): sem Controller ou `my=false` sem tarefa; sem `currentTaskId` para `upgrade`; `maxAgents` = max(1, Creeps); capacidade `upgrade` só com WORK viva e energia; Spawn com espaço volta a `deliver`.
- Ainda nada muda no jogo: o mapper não cria a tarefa. `core/` intocado. Sem commit, sem build.
- PC do usuário: `node --test` 41 pass. Etapa 1 ACEITA. Commit `7635a46` em `main` (4 arquivos) e push FEITO (`563229d..7635a46`).
- Próximo passo: etapa 2 (mapper + teste), quando pedida.

## 2026-12-30 — CONTA 3 (QA) — Sessão 05: PASS; Sessão 06 (upgrade) definida com critérios de QA

- Sessão 05: aceite informado pela CONTA 2 (commit `563229d`, push feito, 35 pass). Testes não rodados pela CONTA 3.
- `adapters/pokemon/discovery/`: origem confirmada pelos cabeçalhos (CONTA 4, Sessão 11, pesquisa; alvo não confirmado pelo usuário). Manter fora dos commits do Screeps.
- Sessão 06 = proposta da CONTA 2, com 4 exigências (vistas por leitura do código):
  1. `memory.working` deve ser true também em `upgrade`; hoje o Creep voltaria a coletar após 1 tick de upgrade.
  2. Não enviar `currentTaskId` para `upgrade`; senão a continuidade prende o Creep mesmo com Spawn vazio.
  3. `maxAgents` do upgrade = max(1, nº de Creeps); o padrão 1 deixa o outro parado.
  4. Exigir parte WORK viva (capacidade `upgrade`, só em Creep com energia).
- Testes obrigatórios: energia zerada não recebe `upgrade`; sem Controller ou `my=false` não gera tarefa; alvo nulo = `target_missing`; Memory ausente; carga parcial continua em `upgrade`; Spawn com espaço volta a `deliver`; fora de alcance usa `moveTo`.
- CPU: sem medição útil na Simulation. Alterado: este log. Próximo passo: usuário dá o OK; CONTA 2 faz a etapa 1 (`actionManager`/role + teste), incluindo a exigência 1.

## 2026-12-30 — CONTA 2 — Proposta: Sessão 06, upgrade do Controller (aguarda OK do usuário)

- Motivo: com Spawn/Extensions cheios, o Creep carregado fica parado.
- Etapas (1 por turno): (1) `actionManager.js`/role executam `upgrade`, com teste; (2) mapper cria a tarefa `upgrade` (Controller próprio, prioridade abaixo das entregas, `requiredCapabilities` de entrega), com teste; (3) build e Simulation.
- Critério de aceite: com Spawn cheio o Creep faz `upgrade`; com espaço e Creep livre, volta a `deliver`. `core/` sem mudança prevista.
- Numeração não conferida com o roteiro do dossiê (não lido).
- `adapters/pokemon/discovery/` (2 arquivos `.md`): cabeçalhos indicam CONTA 4, Sessão 11 (pesquisa/checklist). Segue untracked.
- Arquivos alterados: apenas este log. Nada a testar. Próximo passo: usuário aprova; CONTA 2 faz a etapa 1.

## 2026-12-30 — CONTA 2 — Sessão 05 (etapa 3): reposição ligada no `main.js` (validada)

- `main.js`: `planPopulation` (`MIN_AGENTS = 2`, conta `Game.creeps`, inclusive nascendo) e `spawnWorker` (máx. 1 pedido por tick). Log ganha `spawn=<status>` quando falta Creep.
- Testes: `tests/adapters/screeps.test.js` com Spawn falso completo e 2 casos novos. `build.js` sem mudança (segue os `require`). `core/` intocado.
- Simulation: colar TODO o `dist/screeps/main.js` no módulo `main`; sem Creeps (`_.forEach(Game.creeps, c => c.suicide())`), esperar `spawn=spawning`, depois `busy`, `waiting_energy`, 2º Creep, e o `spawn=` some.
- Simulation (build novo): `worker-3649-Spawn1` criado pelo código; ticks 3659–3698 `agentes=1 spawn=waiting_energy` com gather/deliver; 3699 `spawn=spawning`; 3700–3702 `agentes=2`, sem `spawn=`. Linhas do 1º `spawning` e do `busy` não aparecem no trecho.
- PC do usuário: `node --test` 35 pass, 0 fail. Etapa 3 validada (testes e Simulation).
- Sessão 05 ACEITA. `adapters/pokemon/` ficou fora do commit. Próximo passo: CONTA 1 define a próxima sessão.

## 2026-12-30 — CONTA 1 — Sessão 05 (etapa 2): política de população (falta rodar no PC)

- Criados: `core/policies/population.js` e `tests/core/population.test.js`. Alterado: este log. `adapters/` intocado. Sem commit.
- `planPopulation({ currentAgents, minAgents }) -> { spawn: n }`, com n = max(0, minAgents - currentAgents). Entradas: inteiros >= 0, senão `TypeError`.
- `currentAgents` é contagem e inclui Creeps ainda nascendo (quem chama conta).
- Teste no ambiente da IA (Node 22, só o arquivo novo): 4 pass. No PC: `node --test` (esperado: 33 pass).
- PC do usuário: `node --test` 33 pass, 0 fail (inclui os 5 do `spawnManager`). Core ACEITO; commit `a0292eb` em `main` (5 arquivos). Push FEITO (`b78ed07..a0292eb`). Sessão da CONTA 1 encerrada.
- Próximo passo exato: CONTA 2 liga em `main.js` (se `spawn > 0`, chamar `spawnWorker`, que cria 1 por vez), inclui no build e testa na Simulation.

## 2026-12-30 — CONTA 2 — Sessão 05 (etapa 1): `spawnManager` (PARCIAL)

- Criados: `adapters/screeps/managers/spawnManager.js` (corpo, custo, `spawnCreep`, códigos de retorno) e `tests/adapters/spawnManager.test.js`. Alterado: este log. `core/` intocado. Sem commit.
- `spawnWorker(game, spawn)` cria no máximo 1 trabalhador e NÃO decide a população. Corpo: 1 a 3x [WORK,CARRY,MOVE]; sem Creeps, usa a energia disponível.
- Teste no ambiente da IA (Node 22, só o arquivo novo): 5 pass. No PC: `node --test` (esperado: 29 pass).
- Simulation Room: ainda nada a testar; o módulo não é chamado por `main.js` (nem entra no build).
- Próximo passo exato: CONTA 1 cria a política pura em `core/policies/population.js` (proposta: `planPopulation({ currentAgents, minAgents }) -> { spawn: n }`, contando Creeps ainda nascendo) com teste. Depois, CONTA 2 liga em `main.js`, gera o build e testa na Simulation (Spawn1 sem Creeps deve criar sozinho).
- Pendência para a Sessão 08: limpar `Memory.creeps` de Creeps mortos.

## 2026-12-30 — CONTA 1 — Adaptador Screeps: `currentTaskId` e `maxAgents` (falta validar)

- `currentTaskId` = `creep.memory.taskId`, só se a tarefa existe no tick e o Creep pode fazê-la (`canPerform`).
- `maxAgents`: coleta = casas sem parede em volta da fonte; entrega = ceil(espaço livre / `CARRY_CAPACITY`).
- Alterados: `adapters/screeps/mappers/observationMapper.js`, `tests/adapters/screeps.test.js`, este log. `core/` intocado.
- NÃO rodado. No PC: `node --test` (esperado: 24 pass), `node adapters/screeps/build.js`, Simulation com 2+ Creeps. Sem commit.
- Limites: vagas ignoram estruturas bloqueando casas e o tamanho do CARRY; `no_path` mantém a mesma tarefa no tick seguinte.
- Próximo passo exato: usuário roda os testes e envia o resultado; aceite e commit antes da Sessão 05.
- PC do usuário: `node --test` 24 pass, 0 fail. Falta build e Simulation com 2+ Creeps antes do aceite.
- ACEITA (PASS com ressalvas). Build OK; tick 1235: 3 `deliver` simultâneos; Memory: 3 Creeps na mesma fonte, `Temp` em `deliver` com `working=true`.
- Ressalva: continuidade não distinguida da prioridade na Simulation (coberta só por teste). Próximo passo: commit e push; depois Sessão 05.
- Commit `b78ed07` em `main` (3 arquivos) e push FEITO (`a27b39d..b78ed07`). Sessão encerrada. Próximo passo exato: Sessão 05, quando pedido.

## 2026-12-30 — CONTA 1 — Core: `task.maxAgents` e `agent.currentTaskId`

- `maxAgents`: inteiro >= 1, padrão 1. `currentTaskId`: opcional; atendido antes da distribuição livre (mesmo havendo tarefa mais prioritária).
- Ambiente da IA (cópia do core, Node 22): 14 pass. Falta rodar no PC (esperado: 22 pass). Testes de adapters não rodados aqui.
- Alterados: `core/contracts/{agent,task}.js`, `core/services/decisionService.js`, `tests/core/{contracts,decision}.test.js`, este log.
- `adapters/` intocado: o mapper ainda não envia os campos novos. Sem commit.
- PC do usuário: `node --test` 22 pass, 0 fail. ACEITA (PASS). Commit FEITO: `a27b39d` em `main` (6 arquivos). Push FEITO (`db780de..a27b39d` em `origin/main`). Sessão encerrada.
- Próximo passo exato: quando pedido, ligar no adaptador `currentTaskId` (de `creep.memory.taskId`) e `maxAgents`, antes da Sessão 05.

## 2026-12-30 — CONTA 1 — Sessão 04: ACEITA (PASS com ressalvas)

- Evidência do usuário: `node --test` 16 pass; Simulation ticks 228–229 `deliver=moving/transferred`, 277–291 volta ao `gather`.
- Revisão por leitura: adaptador e testes coerentes; Memory recebe só IDs e o booleano `working`.
- Ressalvas (não bloqueiam): entrega em Extension sem teste nem observação; CPU sem medição útil na Simulation; README pendente.
- Limite conhecido: 1 agente por tarefa; com 1 Spawn, só 1 Creep entrega por tick.
- Commit: FEITO. `db780de` em `main` (6 arquivos), `core/` sem mudanças. Push FEITO (`21f50b9..db780de` em `origin/main`). Sessão 04 encerrada.
- `adapters/pokemon/` está não rastreada, fora deste commit e sem registro neste log.
- Próximo passo exato: quando o usuário pedir, sessão curta do core (`task.maxAgents` e `agent.currentTaskId`), antes da Sessão 05.

## 2026-12-30 — CONTA 2 — Sessão 04: ciclo observado na Simulation (aguarda aceite da CONTA 1)

- Build novo (com `cpu=`): tick 228 `Temp:deliver=moving`; 229 `deliver=transferred`; 230–233 `acoes=0` com `tarefas=4` (Spawn cheio, Creep aguarda).
- Depois de gastar energia do Spawn: ticks 277–279 `Temp:gather=moving`, 288–291 `gather=harvesting` (voltou a coletar). A transferência final, antes do 277, não aparece no trecho.
- O `cancel()` não impediu o nascimento do `Temp2`; com 2 Creeps, ambos agiram sem erro no trecho.
- `node --test` no PC do usuário, com os 3 testes novos: 16 pass.
- Próximo passo exato: CONTA 1 avalia o aceite e faz o commit. Antes da Sessão 05, sessão curta do core (ver proposta da CONTA 1).

## 2026-12-30 — CONTA 2 — Sessão 04: coleta e entrega (PARCIAL, falta validar na Simulation)

- `main.js`, mapper e `actionManager.js` já tinham a implementação no disco (origem não registrada neste log). CONTA 2 ajustou `roles/harvester.js` (`run` e `deliver`) e adicionou 3 testes de entrega.
- Atenção: o `harvester.js` anterior foi sobrescrito sem releitura (se preciso, ver o histórico de versões do OneDrive). `core/` não foi alterado.
- `node --test` no PC: 13 pass, ANTES dos 3 testes novos (esperado agora: 16 pass).
- Simulation ticks 33–109: rodava o build antigo (sem `cpu=`, sem tarefa de entrega). Não vale como evidência.
- Como testar: `node --test`; `node adapters/screeps/build.js`; colar TODO o `dist/screeps/main.js` no módulo `main`; com 1 Creep, esperar `cpu=` no log, `gather=harvesting`, `deliver=moving/transferred` e volta ao `gather`.
- Próximo passo exato: usuário roda os passos acima e envia o console; depois, aceite da CONTA 1 e commit.

## 2026-12-30 — CONTA 1 — Sessão 03: ACEITA (PASS com ressalvas)

- Evidência do usuário: `node --test` 13 pass; build OK; Simulation ticks 73–77 `gather=harvesting`; ticks 268–279 Creep cheio e parado (esperado).
- Revisão por leitura do código: `core/` só importa arquivos do próprio `core/`; Memory recebe apenas IDs.
- Ressalvas (não bloqueiam): `gather=moving` e `creep.memory` não observados na Simulation (cobertos por teste com `Game` falso); CPU não observada (DoD 8.3); README segue pendente.
- Commit: FEITO. `6883ac0` em `main` (8 arquivos), `feat: sessao 03 - ciclo ponta a ponta no Screeps`. Branch acompanha `origin/main` (o registro anterior citava `master`). Push FEITO (`c0f070d..21f50b9` em `origin/main`). Sessão 03 encerrada.

### Avaliação do core (proposta, NÃO implementada)
1. `decide` dá 1 agente por tarefa. Propor `task.maxAgents` (inteiro >= 1, padrão 1), preenchido em ordem de prioridade. O adaptador calcula o número de vagas.
2. Sem continuidade: a decisão é refeita a cada tick. Com 2 Creeps e 2 fontes, quando um enche, o outro pode trocar para a fonte prioritária. Propor `agent.currentTaskId` opcional (mapeado de `creep.memory.taskId`), atendido antes da distribuição livre.
- Quando: sessão curta do core depois da Sessão 04 e antes da Sessão 05. Testar a Sessão 04 com 1 Creep.
- Arquivos alterados: apenas este log.
- Próximo passo exato: Sessão 04 (coleta e entrega), somente quando o usuário pedir; testar com 1 Creep. Este log tem uma alteração ainda sem commit, que entra no próximo commit.

## 2026-12-30 — CONTA 2 — Sessão 03: ciclo ponta a ponta comprovado (aguarda aceite da CONTA 1)

- PC do usuário: `node --test` 13 pass, 0 fail; `build.js` gerou `dist/screeps/main.js`.
- Simulation: ticks 1–4 `agentes=0 tarefas=4 acoes=0`; após `spawnCreep` manual, ticks 73–77 `agentes=1 tarefas=4 acoes=1 Agente1:gather=harvesting`. O trecho enviado não mostra erros.
- Ticks 268–279: `agentes=1 tarefas=4 acoes=0`, compatível com o Creep cheio parado (esperado até a Sessão 04).
- Não observado (coberto só por teste com `Game` falso): `gather=moving` e conteúdo de `creep.memory`.
- Arquivos alterados: apenas este log.
- Próximo passo exato: CONTA 1 avalia o aceite e faz o commit; depois, Sessão 04 (coleta e entrega) quando o usuário pedir.

## 2026-12-30 — CONTA 2 — Sessão 03: código implementado, falta validar na Simulation

### Status
- PARCIAL. Ciclo observar -> decide (core) -> executar testado com `Game` falso (5 testes do adaptador, 5 pass, no ambiente da IA com cópia do core). Não rodado no PC do usuário nem na Simulation.

### Decisão de módulos
- O Screeps usa `require` por nome de módulo, sem pastas. `adapters/screeps/build.js` junta core + adaptador em `dist/screeps/main.js` (um único arquivo, sem dependências). `dist/` é gerado e está no `.gitignore`.

### Arquivos
- Criados: `adapters/screeps/build.js`, `mappers/observationMapper.js`, `managers/actionManager.js`, `roles/harvester.js`, `.gitignore`.
- Alterados: `adapters/screeps/main.js`, `tests/adapters/screeps.test.js`, este log.
- `core/` não foi alterado.

### Como testar
1. Na pasta do projeto: `node --test` (esperado: 13 pass, 0 fail).
2. `node adapters/screeps/build.js`.
3. Colar TODO o `dist/screeps/main.js` no módulo `main` da Simulation (apagar o anterior).
4. Com um Spawn chamado `Spawn1` e 200 de energia, no console: `Game.spawns['Spawn1'].spawnCreep([WORK, CARRY, MOVE], 'Agente1')` (esperado: `0`). Criação manual; o gerenciador de Spawn é a Sessão 05.
5. Esperado no console: `agentes=1 tarefas=N acoes=1 Agente1:gather=moving`, depois `harvesting`; com 50 de energia, `acoes=0`.
6. No console: `JSON.stringify(Game.creeps['Agente1'].memory)` deve mostrar só `taskId` e `targetId` (textos).

### Limitações
- Sem entrega (Sessão 04): o Creep cheio fica parado.
- O core dá 1 agente por tarefa; há 1 tarefa por fonte, então com mais Creeps que fontes sobram ociosos. CONTA 1: avaliar vagas por tarefa antes da Sessão 05.
- `memory.targetId` é gravado, mas ainda não lido (decisão é refeita a cada tick).

### Próximo passo exato
1. Usuário roda os passos acima e envia o console.
2. CONTA 1: revisar a evidência e aceitar ou não a Sessão 03; commit.
3. Só depois, Sessão 04 (coleta e entrega).

## 2026-12-30 — CONTA 1 — Commit das Sessões 01 e 02

- Evidência (terminal do usuário): commit `d2ad925` na branch `master`, 13 arquivos. O repositório já existia.
- Avisos de LF/CRLF do Git no Windows: sem erro.
- Arquivos alterados depois do commit: apenas este log.
- Próximo passo exato: Sessão 03 do Adendo 1.1, somente quando o usuário pedir. Começar decidindo como levar `core/` ao Screeps (módulos sem pastas vs. `require('../...')`), verificando a documentação oficial. README (Sessão 00) segue pendente.

## 2026-12-30 — CONTA 1 — Sessão 02: ACEITA (PASS) no PC do usuário

- Evidência (saída de `node --test` enviada pelo usuário): 10 testes, 10 pass, 0 fail.
- Sessões 01 e 02 do Adendo 1.1 aceitas.
- Arquivos alterados: apenas este log.
- Próximo passo exato: commit Git do estado atual (ainda não confirmado). Depois, somente quando o usuário pedir, Sessão 03, começando pela decisão de módulos (Screeps sem pastas vs. `require('../...')` do core). README (Sessão 00) segue pendente.

## 2026-12-30 — CONTA 1 — Sessão 01: ACEITA (PASS)

- Evidência (console da Simulation enviado pelo usuário): ticks 145–149 e 152–156, `spawns=1 agentes=0 recursos=4`, sem erros. Os ticks 150–151 não aparecem no trecho enviado.
- O erro anterior (`Unexpected string`) não aparece mais.
- Não verificado na sala: mapeamento de Creeps (havia 0); coberto só por teste com `Game` falso.
- Sessão 02: PASS só no ambiente da IA; falta rodar no PC do usuário.
- Arquivos alterados: apenas este log.
- Próximo passo exato: (1) usuário roda `node --test` na pasta do projeto (esperado: 10 pass, 0 fail); (2) commit Git; (3) só quando pedido, Sessão 03, começando pela decisão de módulos (Screeps sem pastas vs. `require('../...')` do core).

## 2026-12-30 — CONTA 1 — Sessão 01: 1º teste na Simulation FALHOU

- Resultado observado: console repetiu `Unexpected string` a cada tick (erro de sintaxe no carregamento).
- `adapters/screeps/main.js` no disco conferido por leitura; nenhum código alterado. Hipótese (não confirmada): sobrou código antigo no módulo `main` ou a colagem ficou incompleta/alterada.
- Sessão 01 continua PARCIAL. Arquivos alterados: apenas este log.
- Próximo passo exato: no módulo `main`, selecionar tudo (Ctrl+A), apagar, colar o arquivo inteiro, salvar e enviar o console. Se o erro persistir, pedir o conteúdo do módulo como está no editor.

## 2026-12-30 — CONTA 1 — Sessões 01 e 02 do Adendo 1.1: código implementado

### Status dos critérios de aceite
- Sessão 01: PARCIAL. Código pronto e testado com `Game` falso; FALTA confirmar execução por tick na Simulation.
- Sessão 02: PASS em testes locais (Node 22, Linux, ambiente da IA). Ainda não rodados no PC do usuário.

### O que foi feito
- Sessão 01: entrada do adaptador que lê o estado e monta a observação mínima (`tasks: []`), com 1 log por tick (`LOG_INTERVAL`). Autorizada pelo pedido explícito do usuário.
- Sessão 02: contratos Observation, Agent, Task e Action; priorização/seleção pura; `decide(observation)` (1 tarefa por agente).
- `node --test`: 10 testes, 10 passaram, 0 falhas (inclui 2 do adaptador).

### Arquivos criados
- `core/contracts/`: `validation.js`, `agent.js`, `task.js`, `action.js`, `observation.js`
- `core/policies/prioritization.js`
- `core/services/decisionService.js`
- `adapters/screeps/main.js`
- `tests/core/`: `contracts.test.js`, `decision.test.js`
- `tests/adapters/screeps.test.js`

### Pendências e riscos
- DECIDIR NA SESSÃO 03: o editor do Screeps usa módulos sem pastas; os `require('../...')` do core não devem funcionar lá. Será preciso um passo de build/achatamento antes de o adaptador importar o core. Verificar na documentação de módulos. Por isso `main.js` é autocontido hoje.
- CPU não observada. Sem commit Git. README não existe (entregável da Sessão 00).

### Próximo passo exato
1. Usuário cola `adapters/screeps/main.js` no módulo `main` da Simulation, avança alguns ticks e informa o console (esperado: `[tick N] spawns=1 agentes=0 recursos=2`, com N crescendo; os números dependem da sala).
2. Com essa evidência, marcar a Sessão 01 como aceita.
3. Só então iniciar a Sessão 03 (começando pela decisão de módulos acima).

## 2026-12-30 — CONTA 1 — Sessões 01 e 02 do Adendo 1.1: NÃO INICIADAS (bloqueio resolvido)

### O que foi feito
- Log criado; estrutura de pastas conferida. Não há arquivos de código.
- O PDF não pôde ser lido pelo MCP filesystem (`read_media_file` recusa PDF; `read_text_file` corrompe os blocos comprimidos).
- O PDF foi anexado no chat e transcrito para `docs/PROJECT_DOSSIER.md` (usar este arquivo daqui em diante).

### Arquivos alterados
- `docs/PROJECT_DOSSIER.md` (criado)
- `docs/SESSION_LOG.md`
- Nenhum arquivo em `core/`, `adapters/` ou `tests/`.

### Escopo lido (Adendo 1.1, seção E)
- Sessão 01: entrada do adaptador Screeps, leitura do estado, observação normalizada mínima, confirmar execução por tick.
- Sessão 02: contratos simples de Observation, Agent, Task e Action; funções puras de priorização/seleção e testes locais.
- Este roadmap substitui as Sessões 01 e 02 do capítulo 6.

### Próximo passo exato
1. Executar a Sessão 01 (em `adapters/screeps/`), com autorização explícita do usuário por estar fora de `core/`.
2. Executar a Sessão 02 (`core/` e `tests/core/`).
3. A confirmação "por tick" da Sessão 01 depende de o usuário rodar o script na Simulation; não marcar como aceita sem essa evidência.
