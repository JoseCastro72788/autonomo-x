# PROJETO AUTÔMATO X — DOSSIÊ TÉCNICO

> Transcrição em texto de `PROJECT_DOSSIER.pdf`. Cabeçalhos e rodapés repetidos foram omitidos e os diagramas foram convertidos em texto.
> Em conflito de arquitetura ou roadmap, o **Adendo 1.1** (final do documento) prevalece.

Dossiê técnico, plano de execução e manual de referência
Versão 1.1 · 29 de dezembro de 2026
Jogo-alvo: Screeps: World
Linguagem principal: JavaScript
Orçamento inicial: R$ 0

Documento-base para desenvolvimento autônomo, aprendizado e portfólio.

## Índice
0. Como usar este dossiê
1. Visão geral e objetivos
2. Entender o Screeps antes de programar
3. Escopo funcional e requisitos
4. Arquitetura proposta
5. Ambiente de desenvolvimento
6. Roadmap detalhado por sessões
7. Regras de engenharia e padrões de código
8. Estratégia de testes e critérios globais
9. Economia e análise de rentabilidade
10. Claude Code, IA e MCP
11. Riscos, limitações e mitigação
12. Git, documentação e organização
13. Checklist de início e manutenção
14. Glossário
15. Fontes oficiais e links de consulta
16. Estado inicial do projeto

## 0. Como usar este dossiê
Este documento é a fonte principal de orientação do Projeto Autômato X. Ele foi escrito para permitir que o desenvolvimento avance por etapas sem depender de explicações repetidas em conversas. Consulte primeiro o índice, depois a sessão atual e, por fim, a documentação oficial indicada no capítulo de referências.

Regra de ouro: não avance apenas porque o código foi escrito. Avance quando o comportamento tiver sido executado, observado, testado e registrado. O Claude Code é um assistente de implementação; você continua sendo responsável por compreender, revisar e aprovar o que entra no projeto.

Limite de completude: Nenhum documento consegue antecipar todas as mudanças futuras do jogo, da API ou do ambiente. Este dossiê define uma arquitetura, requisitos, critérios de aceite e um roteiro robusto. Quando a documentação oficial mudar, a fonte oficial prevalece e o dossiê deve ser atualizado.

## 1. Visão geral e objetivos
### 1.1 Visão
Construir dois resultados integrados: (1) um bot completo e autônomo para Screeps: World; e (2) uma arquitetura modular reutilizável, capaz de compartilhar políticas e lógica de decisão entre jogos distintos por meio de adaptadores específicos. Screeps será o primeiro adaptador e o primeiro produto funcional. O primeiro alvo posterior será um jogo/servidor de Pokémon, ainda a identificar.

### 1.2 Objetivos principais
- Desenvolver um sistema autônomo para Screeps e, simultaneamente, estabelecer um núcleo reutilizável de decisões, tarefas, prioridades, inventário abstrato e métricas.
- Aprender fundamentos de JavaScript, arquitetura em camadas, contratos entre módulos, depuração, testes e controle de versão.
- Manter uma colônia funcional com intervenção humana mínima, respeitando os limites de CPU do jogo.
- Medir produção, consumo, eficiência, falhas e evolução da colônia.
- Preparar um repositório público apresentável como projeto de portfólio, com documentação da arquitetura multi-jogo, testes e demonstração do adaptador Screeps; remover tokens, credenciais e dados privados.

### 1.3 O que o projeto não promete
- Não promete gerar dinheiro real. Os Credits do Screeps são moeda interna do jogo; não são equivalentes a reais e não há conversão oficial garantida.
- Não promete rentabilidade, vantagem competitiva ou crescimento rápido.
- Não começa com mineração avançada, guerra, expansão multi-room ou trading automático. Esses recursos dependem de pré-requisitos do jogo.
- Não usa automação externa de teclado/mouse para controlar o cliente. O código do jogador é executado pelo runtime oficial do Screeps, que foi concebido para receber scripts.

### 1.4 Definição de sucesso
O projeto será considerado funcional quando conseguir, na simulação e depois em uma conta online adequada: manter uma população mínima de trabalhadores, colher e entregar energia, criar unidades de reposição, construir/repair estruturas prioritárias, continuar após reinicialização do script e registrar erros e métricas sem exceder de forma recorrente o orçamento de CPU.

## 2. Entender o Screeps antes de programar
Screeps é um jogo de programação em tempo real. O jogador escreve JavaScript que é executado em ciclos chamados ticks. Em cada tick, o script lê o estado atual e envia comandos para Creeps e estruturas. Os comandos são processados pelo jogo após a execução dos scripts dos jogadores; não se deve imaginar que uma chamada JavaScript move instantaneamente uma unidade.

### 2.1 Simulation e mundo online — diferença essencial
| Ambiente | Onde o código roda | Uso recomendado | Limitação |
|---|---|---|---|
| Simulation Room | No navegador do próprio jogador | Aprender, prototipar e depurar | Não mantém uma colônia online persistente quando você fecha a simulação. |
| Mundo online | Nos servidores do Screeps | Operação persistente da colônia | Tem limite de CPU por tick e regras/condições da conta. |
| Public Test Realm (PTR) | Servidor de teste separado, quando disponível | Validar mudanças em ambiente paralelo | Disponibilidade e estado podem variar. |

Correção importante: A Simulation usa a mesma API de jogo, mas executa localmente no navegador. Ela tem limite de execução diferente/ilimitado conforme a documentação, porém não substitui uma colônia online rodando enquanto você está offline. Para persistência online, é necessário usar o mundo online.

### 2.2 O que é um tick
Game.time representa o número do tick atual. O script principal é executado repetidamente. O tempo real de cada tick varia conforme a carga do servidor; portanto, não codifique assumindo que um tick equivale a um segundo.

### 2.3 Creeps
Creeps são unidades construídas pelo Spawn. Seus corpos são compostos por partes como WORK, MOVE, CARRY, ATTACK, RANGED_ATTACK, HEAL, CLAIM e TOUGH. Para a primeira versão, concentre-se em WORK, MOVE e CARRY. Cada Creep tem vida útil limitada (a documentação atual indica 1.500 ticks), então reposição automática é requisito central.

### 2.4 Recursos
- Energy: recurso fundamental para gerar Creeps, construir e executar a economia inicial.
- Minerals: depósitos específicos por sala; a extração requer Extractor e nível de controlador adequado (a documentação atual indica RCL 6).
- Power: recurso de sistemas avançados.
- Commodities: produtos processados, usados em cadeias de produção e comércio.

### 2.5 Estruturas relevantes
| Estrutura | Papel no projeto | Prioridade |
|---|---|---|
| Spawn | Cria Creeps e mantém a população | Essencial desde o início |
| Extension | Aumenta energia disponível para Spawn | Progressiva |
| Container | Armazena recursos perto de fontes/rotas | Após fundamentos |
| Storage | Armazenamento central de maior capacidade | Fase intermediária |
| Tower | Defesa, reparo e cura conforme situação | Defesa |
| Terminal | Envia recursos e participa do mercado | Economia avançada |
| Extractor | Permite extrair o mineral da sala | Avançado; requer RCL apropriado |
| Factory | Produz commodities | Avançado; requer RCL alto |

## 3. Escopo funcional e requisitos
### 3.1 Requisitos funcionais (RF)
- RF-01: executar um loop principal seguro a cada tick.
- RF-02: identificar Spawn, fontes de energia, construções e Creeps próprios.
- RF-03: atribuir papel a cada Creep e manter esse papel em Memory.
- RF-04: harvesters devem colher energia de uma fonte e entregar em um destino válido.
- RF-05: haulers (quando implementados) devem transportar energia entre containers e estruturas.
- RF-06: o gerenciador de Spawn deve criar unidades conforme população, energia e prioridade.
- RF-07: builders devem priorizar construction sites válidos.
- RF-08: repairers/upgraders devem executar tarefas de manutenção e evolução.
- RF-09: o sistema deve sobreviver a nomes ausentes, alvos destruídos, unidades mortas e memória incompleta.
- RF-10: registrar erros e métricas úteis sem inundar o console.
- RF-11: monitorar CPU e manter margem de segurança.
- RF-12: fases avançadas podem analisar mercado e executar operações apenas após validação explícita de limites e custos.

### 3.2 Requisitos não funcionais (RNF)
- Modularidade: cada papel e gerente deve ter responsabilidade clara.
- Legibilidade: nomes explícitos, funções pequenas e comentários para decisões não óbvias.
- Resiliência: nenhuma referência persistida pode pressupor que o objeto ainda exista.
- Eficiência: evitar buscas repetidas, loops desnecessários e pathfinding caro a cada tick.
- Segurança: não publicar tokens, senhas, credenciais, e-mails ou dados privados.
- Reprodutibilidade: registrar versão, mudanças, testes e comportamento observado.
- Compatibilidade: validar APIs e sintaxe no runtime atual do Screeps, não assumir Node.js completo dentro do jogo.

### 3.3 Fora do escopo da versão inicial
- Combate PvP, conquista de salas, operações militares e power creep.
- Multi-room, mineração remota e logística inter-regional.
- Automação de trading sem histórico de preços e limites testados.
- Dashboard web complexo, banco de dados externo ou integração MCP na primeira fase.

## 4. Arquitetura proposta
A arquitetura usa duas camadas principais: um núcleo independente de jogo (core), que decide o que fazer, e adaptadores (adapters), que traduzem o estado e as ações de cada jogo. O adaptador Screeps observa Game/Memory e executa comandos por meio da API oficial. O core não deve importar Game, Memory, Creep, Source nem qualquer API específica de jogo. O adaptador converte o estado do jogo em dados normalizados, solicita decisões ao core e traduz as decisões em ações válidas. O estado persistente específico do Screeps continua sob responsabilidade do adaptador/runtime.

Diagrama 1 — arquitetura lógica:
- Screeps runtime (Game API · tick · CPU budget)
- → main.js / Orquestrador (lê estado, chama gestores e papéis)
- → Roles (harvester, hauler, builder, upgrader) | Managers (spawn, economy, room, task) | Utilities (movement, targeting, logging, constants) | Memory (estado persistente, IDs e configurações)
- → Qualidade e observabilidade (testes, logs, métricas, documentação, Git)

### 4.1 Módulos
| Módulo | Responsabilidade | Exemplos |
|---|---|---|
| main | Orquestração por tick | inicializar memória, chamar managers e roles |
| roles | Comportamento individual | harvester, hauler, builder, upgrader |
| managers | Decisões globais | spawn, população, economia, tarefas |
| utils | Funções reutilizáveis | movimento, seleção de alvos, logging |
| config | Constantes e limites | nomes de papéis, prioridades, thresholds |
| tests | Testes locais e cenários | funções puras, decisões e regressões |
| docs | Documentação do projeto | decisões, setup, sessões e changelog |

### 4.2 Fluxo de um tick
Diagrama 2 — ciclo de execução recomendado:
1. Ler o estado do tick
2. Validar memória e unidades
3. Decidir papéis e prioridades
4. Emitir comandos
5. Registrar métricas, erros e consumo de CPU

As ações são planejadas no script e processadas pelo jogo conforme o ciclo de ticks.

### 4.3 Memória
Use Memory para estado simples e serializável: papel, ID do alvo, modo de trabalho, timestamps/ticks de última ação, contadores e configuração. Nunca grave diretamente referências a objetos do jogo, funções, classes ou estruturas circulares. Valide sempre dados antigos, pois atualizações de código podem mudar o formato da memória.

```js
// Exemplo conceitual de memória de um Creep
creep.memory = {
  role: 'harvester',
  sourceId: 'ID_DA_FONTE',
  working: false
};

// Recuperar o alvo a cada tick
const source = Game.getObjectById(creep.memory.sourceId);
if (!source) {
  // procurar nova fonte e atualizar sourceId
}
```

### 4.4 Estrutura de pastas sugerida
```
autonomo-x/
├── core/                 # lógica independente de jogos
│   ├── domain/           # entidades e tipos normalizados
│   ├── policies/         # prioridades e seleção de tarefas
│   ├── services/         # planejamento e decisões
│   └── contracts/        # contratos de observação/ação
├── adapters/
│   ├── screeps/          # integração com Game, Memory e API
│   │   ├── main.js
│   │   ├── roles/
│   │   ├── managers/
│   │   └── mappers/
│   └── pokemon/          # futuro; só após identificar jogo e regras
│       ├── discovery/
│       └── [implementação após validação]
├── shared/               # logging, validação e utilitários neutros
├── tests/
│   ├── core/
│   └── adapters/
├── docs/
│   ├── PROJECT_DOSSIER.md
│   ├── ARCHITECTURE.md
│   ├── DECISIONS.md
│   └── SESSION_LOG.md
├── README.md
├── package.json
└── .gitignore
```

### 4.5 CommonJS e módulos
O Screeps oferece um sistema de módulos com `require` e `module.exports`, semelhante ao estilo CommonJS. A organização em módulos é suportada pelo runtime do jogo. Não presuma que todos os recursos do Node.js estejam disponíveis dentro do script do jogo; ferramentas de build/teste executadas no PC são uma camada separada.

## 5. Ambiente de desenvolvimento
### 5.1 Ferramentas
| Ferramenta | Uso | Custo inicial |
|---|---|---|
| Conta Screeps / navegador | Simulation e, se desejado, mundo online | Começar pela opção gratuita disponível |
| Visual Studio Code | Editar arquivos | Gratuito |
| Node.js LTS | Ferramentas locais, testes e scripts auxiliares | Gratuito |
| Git | Versionamento local | Gratuito |
| GitHub | Repositório remoto/portfólio | Plano gratuito suficiente para começar |
| Claude Code | Assistência de implementação e revisão | Verificar plano e limites da conta; não presumir uso gratuito |

### 5.2 Preparação
18. Crie/accesse sua conta em https://screeps.com/ e confirme que consegue abrir o cliente web.
19. Abra a Simulation Room para aprender a interface e testar sem depender de uma colônia online.
20. Instale Visual Studio Code: https://code.visualstudio.com/.
21. Instale Node.js LTS: https://nodejs.org/.
22. Instale Git: https://git-scm.com/.
23. Crie uma pasta local `autonomo-x` e inicialize Git com `git init`.
24. Crie um README com objetivo, requisitos, como executar e estado atual.
25. Não instale dependências aleatórias antes de haver uma necessidade concreta.

### 5.3 Desenvolvimento local e envio
A primeira versão pode ser criada diretamente no editor do jogo para reduzir atrito. Quando o código crescer, adote um fluxo local com ferramentas de sincronização/commit compatíveis com Screeps. Consulte a página oficial External Script Commit e a documentação de ferramentas de terceiros antes de escolher uma integração; não cole tokens de autenticação em repositórios ou prompts.

### 5.4 Segurança de credenciais
- Use autenticação de dois fatores quando disponível.
- Tokens do Screeps e chaves de API são segredos: nunca os envie em chats, issues públicas ou commits.
- Se um token for exposto, revogue-o e gere outro.
- Guarde segredos em variáveis de ambiente ou arquivos ignorados pelo Git, nunca no código-fonte.
- Para compartilhar o projeto, publique apenas código e documentação sem dados de conta.

## 6. Roadmap detalhado por sessões
> Roadmap da versão 1.0, mantido como histórico. O roadmap revisado está no Adendo 1.1, seção E.

Cada sessão deve produzir um incremento pequeno, verificável e documentado. A estimativa de duração é deliberadamente flexível: o critério de conclusão é o aceite, não o relógio.

Diagrama 3 — visão macro (não pular etapas):
Fundação (ambiente, JavaScript, primeiro tick) → Operação (harvesters, haulers, spawn) → Colônia (build/upgrade, memória, resiliência) → Economia (terminal, mercado, métricas) → Produto (testes, MCP opcional, portfólio).
Cada fase só avança após critérios de aceite, testes e registro no README.

### Sessão 00 — Preparação
- Objetivo: abrir a Simulation Room, reconhecer a interface, localizar Spawn, fontes, Controller e editor.
- Entregáveis: ambiente acessível, captura de tela para registro privado, pasta local e README inicial.
- Critério de aceite: o usuário consegue abrir a simulação e localizar os elementos básicos.
- Não fazer: tentar construir todos os sistemas ou comprar recursos/CPU antes de entender a necessidade.

### Sessão 01 — Primeiro script e loop
- Objetivo: criar `main.js` válido e confirmar execução a cada tick.
- Implementar: função principal, `console.log` controlado e leitura de `Game.time`, `Game.spawns`, `Game.creeps`.
- Testes: script carrega sem erro; log não cresce descontroladamente; tick avança.
- Critério de aceite: confirmar no console/IDE que o script executa e lê o estado atual.

### Sessão 02 — Primeiro Creep e papel
- Objetivo: identificar Creeps e atribuir papel em `creep.memory.role`.
- Implementar: dispatcher por papel, fallback para papel ausente e nomes previsíveis.
- Testes: Creep com papel válido é despachado; papel desconhecido gera aviso controlado; memória ausente é inicializada.
- Critério de aceite: cada Creep tem exatamente um papel reconhecido e comportamento isolado em módulo próprio.

### Sessão 03 — Harvester
- Objetivo: colher energia de uma Source e entregar energia a um destino válido.
- Implementar: alternância entre modo coleta e entrega; busca de fonte; busca de destino; tratamento de ERR_NOT_IN_RANGE e ERR_FULL.
- Testes: inventário vazio vai colher; cheio vai entregar; alvo inexistente é substituído; destino cheio não causa loop infinito.
- Critério de aceite: energia é colhida e entregue repetidamente na Simulation.

### Sessão 04 — Spawn Manager
- Objetivo: manter população mínima de harvesters e evitar criação duplicada.
- Implementar: contagem por papel, custo do corpo, disponibilidade de energia, nome único e prioridade.
- Testes: energia insuficiente não causa erro; Spawn ocupado aguarda; população-alvo atingida interrompe criação.
- Critério de aceite: o sistema repõe trabalhadores sem criar unidades ilimitadamente.

### Sessão 05 — Hauler e logística
- Objetivo: separar coleta e transporte quando houver containers/rotas adequadas.
- Implementar: hauler busca energia em ponto de coleta e entrega em Spawn/Extensions/Storage; política de destino por prioridade.
- Testes: container vazio, destino cheio, unidade sem carga, rota bloqueada.
- Critério de aceite: transporte funciona sem retirar recursos essenciais de estruturas de alta prioridade.

### Sessão 06 — Builder e Upgrader
- Objetivo: construir sites e evoluir Room Controller.
- Implementar: prioridades de construção, manutenção de energia, fallback para upgrade quando não houver construção.
- Testes: nenhum construction site, vários sites, site inválido, falta de energia.
- Critério de aceite: builders não ficam sem tarefa e o Controller recebe upgrade quando apropriado.

### Sessão 07 — Resiliência e manutenção
- Objetivo: sobreviver a perdas, alvos destruídos e memória antiga.
- Implementar: validação de IDs, limpeza de memória de Creeps mortos, logs com contexto, defaults e recuperação.
- Testes: remover/invalidar alvo, simular Creep morto, limpar memória parcial, reiniciar script.
- Critério de aceite: falhas localizadas não derrubam todo o loop principal.

### Sessão 08 — Métricas e eficiência
- Objetivo: medir CPU, produção e desempenho.
- Implementar: `Game.cpu.getUsed()`, `Game.cpu.limit`, `Game.cpu.bucket`, contadores e logs periódicos.
- Testes: comparar CPU com diferentes populações; confirmar que métricas não consomem CPU excessiva.
- Critério de aceite: existe um relatório simples de produção, população, erros e CPU.

### Sessão 09 — Minerais e infraestrutura avançada
- Objetivo: planejar extração de mineral apenas quando a sala e o nível do Controller permitirem.
- Implementar depois de verificar requisitos atuais: Extractor, transporte, armazenamento e processamento.
- Critério de aceite: mineral é extraído sem prejudicar a economia básica de energia.

### Sessão 10 — Mercado interno
- Objetivo: analisar ordens e realizar negociação controlada no mercado do jogo.
- Implementar: coleta de ordens, filtro por recurso, quantidade, preço, taxa de criação de ordens, custo energético de transferência e limite de risco.
- Começar em modo somente leitura/simulação de decisão; só habilitar `Game.market.deal` após testes e aprovação humana.
- Critério de aceite: o sistema explica por que uma operação é vantajosa e não executa negócios fora dos limites configurados.

### Sessão 11 — Integração externa/MCP (opcional)
- Objetivo: permitir consulta externa de métricas e estado, sem dar ao modelo controle irrestrito da conta.
- Arquitetura: serviço local separado lê dados por mecanismo documentado/permitido; servidor MCP expõe ferramentas de leitura primeiro.
- Ferramentas iniciais: get_status, get_population, get_resource_summary, get_cpu_metrics, get_recent_errors.
- Ferramentas de escrita/ação só depois, com confirmação explícita, limites, logs e botão de parada.
- Não usar endpoints não documentados como dependência crítica; a documentação do Screeps informa que não existe uma Web API pública documentada geral.

### Sessão 12 — Empacotamento e portfólio
- Objetivo: transformar o trabalho em demonstração técnica.
- Entregáveis: README completo, diagrama, vídeo curto, screenshots próprias, testes, changelog, licença adequada e instruções de execução.
- Remover credenciais, nomes de conta e dados sensíveis.
- Critério de aceite: outra pessoa consegue entender o propósito, arquitetura, limitações e como executar o projeto.

## 7. Regras de engenharia e padrões de código
### 7.1 Padrões
- Use `const` por padrão e `let` quando precisar reatribuir; evite `var` em código novo, salvo compatibilidade comprovada.
- Use nomes explícitos: `harvester`, `sourceId`, `spawnManager`.
- Evite números mágicos: centralize limites em `config.js`.
- Uma função deve ter uma responsabilidade principal.
- Trate códigos de retorno das ações do jogo; não presuma sucesso.
- Não armazene objetos do jogo em Memory; armazene IDs.
- Evite buscar todos os objetos repetidamente dentro de loops aninhados.
- Não use APIs de navegador/Node não suportadas pelo runtime de jogo.

### 7.2 Modelo de estados
Papéis como harvester e hauler devem usar estados explícitos (por exemplo, `working: true/false`) e transições previsíveis. Não deduza estado apenas de uma única condição se isso criar alternância rápida. Valide estado e inventário a cada tick.

### 7.3 Movimento
Use `moveTo` inicialmente. Evite recalcular caminhos caros sem necessidade; avalie cache de rota e reutilização de opções quando houver ganho comprovado. A quantidade de partes MOVE em relação às partes que geram fadiga afeta a velocidade. A escolha de corpo é um compromisso entre custo, capacidade, força e mobilidade.

### 7.4 CPU
O limite base documentado para contas sem CPU Unlock é 20 CPU por tick. CPU não utilizada alimenta um bucket que pode acumular até 10.000; o bucket permite picos controlados. A execução pode ser interrompida quando o limite efetivo é excedido. Não projete o sistema para consumir 100% do orçamento constantemente.
- Meça CPU com `Game.cpu.getUsed()` em pontos de controle.
- Use `Game.cpu.limit`, `Game.cpu.tickLimit` e `Game.cpu.bucket` para entender orçamento e reserva.
- Execute tarefas caras em intervalos ou quando houver bucket suficiente.
- Evite logs por Creep em todos os ticks em produção.
- Estabeleça alerta quando o consumo médio ultrapassar um limite definido no projeto (começar com meta conservadora, por exemplo 50–60% do limite, e ajustar por medição).

### 7.5 Tratamento de erros
Cada chamada de ação deve tratar os retornos relevantes, como OK, ERR_NOT_IN_RANGE, ERR_FULL, ERR_NOT_ENOUGH_RESOURCES, ERR_INVALID_TARGET e ERR_BUSY, conforme o método. Consulte a API atual para a lista exata de cada função. Erro esperado deve gerar recuperação; erro inesperado deve gerar log com tick, nome da unidade, papel, ação e alvo.

## 8. Estratégia de testes e critérios globais
### 8.1 Pirâmide de testes
- Testes unitários locais para funções puras: escolha de prioridade, cálculo de população, validação de configuração.
- Testes de integração na Simulation: interação entre papéis, Spawn e estruturas.
- Testes de regressão: repetir cenários conhecidos após mudanças.
- Teste de resistência: executar por muitos ticks, observar CPU, memória e estabilidade.
- Teste online/PTR: somente depois de a simulação estar estável e com entendimento dos custos/limites.

### 8.2 Matriz mínima de cenários
| Cenário | Comportamento esperado |
|---|---|
| Sem energia no Spawn | Não tenta spawn inválido; trabalhadores continuam recuperando energia. |
| Creep sem role | Inicializa ou sinaliza estado inválido sem quebrar o loop. |
| Source removida/inacessível | Procura novo alvo e atualiza ID. |
| Destino cheio | Procura outro destino ou aguarda sem ficar preso. |
| Creep morre | Memória órfã é limpa; Spawn repõe se necessário. |
| Script reinicia | Memory mantém estado válido e o bot retoma. |
| Construction sites vazios | Builder muda para upgrade/repair conforme política. |
| CPU perto do limite | Adia tarefas caras e mantém funções críticas. |
| Mercado sem ordem adequada | Não negocia; registra ausência de oportunidade. |

### 8.3 Definição de pronto (Definition of Done)
- Critérios da sessão cumpridos e evidenciados.
- Sem erros não tratados no cenário testado.
- Logs suficientes para diagnosticar falhas.
- CPU observada e dentro de margem.
- README/changelog atualizados.
- Commit Git com mensagem clara.
- Backup do último estado funcional.

## 9. Economia e análise de rentabilidade
O mercado do Screeps usa Credits internos e Terminals. Ordens de mercado têm taxa de criação de 5% segundo a documentação atual. Transferências também consomem energia e dependem de cooldown; NPC Terminals em cruzamentos de highway oferecem uma opção de compra/venda, mas podem ter estoque limitado e preços menos competitivos.

### 9.1 Antes de negociar
- Calcular custo de produção e custo de oportunidade do recurso.
- Consultar ordens concorrentes e profundidade/quantidade disponível.
- Calcular taxa de ordem e custo energético da transferência.
- Definir preço mínimo aceitável e quantidade máxima por operação.
- Manter reserva de energia para Spawn, manutenção e logística.
- Registrar preço observado, decisão, resultado e tick.

### 9.2 Guardrails obrigatórios
- Modo padrão: somente análise; não executar compra/venda.
- Limite por operação e por dia/sessão.
- Lista de recursos permitidos e proibidos.
- Preço mínimo/máximo configurável.
- Confirmação humana para a primeira execução de cada tipo de operação.
- Interruptor global para desativar trading.

### 9.3 Dinheiro real
Credits são moeda de jogo. Este projeto não deve assumir que podem ser convertidos em dinheiro real, vendidos fora do jogo ou transferidos por um mecanismo oficial. Não baseie decisões financeiras em especulação sobre mercados de terceiros.

## 10. Claude Code, IA e MCP
### 10.1 Papel da IA
Claude Code pode ajudar a planejar, criar, revisar, explicar e testar módulos. A IA não substitui a leitura da documentação oficial nem a validação no jogo. O usuário deve revisar cada diff e compreender o que está sendo alterado.

### 10.2 Fluxo recomendado com Claude Code
26. Abra o repositório `autonomo-x` no Claude Code.
27. Peça para ler `README.md`, `docs/PROJECT_DOSSIER.md` e a sessão atual.
28. Informe o objetivo exato da sessão e os critérios de aceite.
29. Peça primeiro um plano curto e a lista de arquivos que serão alterados.
30. Autorize implementação pequena; não permita refatoração geral sem necessidade.
31. Peça testes e explique os resultados.
32. Revise o diff; execute a simulação; registre evidências.
33. Atualize changelog e marque a sessão concluída somente após aceite.

### 10.3 Prompt-base para cada sessão
```
Você está trabalhando no Projeto Autômato X.
Leia o README e o dossiê do projeto antes de alterar qualquer arquivo.
Trabalhe somente na Sessão [NÚMERO] e respeite seu objetivo e critérios de aceite.
Antes de codar, apresente: (1) entendimento, (2) arquivos que pretende alterar,
(3) plano, (4) riscos e testes.
Não implemente funcionalidades de sessões futuras.
Não reescreva arquivos sem necessidade. Preserve código funcional.
Use a API oficial atual do Screeps e sinalize qualquer dúvida de compatibilidade.
Explique o código em português claro. Ao terminar, informe arquivos alterados,
testes executados, resultados, limitações e próximos passos.
Não declare a sessão concluída se não houver evidência de teste.
```

### 10.4 MCP: quando e como
MCP é uma camada opcional para disponibilizar ferramentas a um cliente de IA. Não é necessário para o bot funcionar. Só implemente depois de haver métricas estáveis e uma fonte de dados segura. Comece com ferramentas somente leitura. Não exponha credenciais nem ofereça ao modelo comandos irrestritos para gastar Credits, destruir estruturas ou alterar a colônia.

### 10.5 API externa do Screeps
A documentação consultada informa que não existe uma Web API pública documentada geral; existem endpoints internos não documentados e um sistema de auth tokens para facilitar o uso de endpoints não documentados. Não transforme esses endpoints em dependência central do projeto. Prefira mecanismos documentados e integrações oficialmente suportadas.

## 11. Riscos, limitações e mitigação
| Risco | Impacto | Mitigação |
|---|---|---|
| Mudança na API/jogo | Código deixa de funcionar | Consultar changelog/API; testar em Simulation/PTR. |
| CPU excedida | Script interrompido no tick | Medir CPU, adiar tarefas caras, simplificar loops. |
| Memory inválida/antiga | Comportamento inconsistente | Versionar schema e validar dados ao iniciar. |
| Creep preso ou sem alvo | Perda de produtividade | Timeout, reatribuição de alvo e fallback. |
| Spawn sem energia | População cai | Priorizar energia e evitar corpos caros. |
| Dependência de endpoint não documentado | Integração quebra | Não usar como requisito central. |
| Segredo publicado no Git | Comprometimento da conta | .gitignore, variáveis de ambiente, revogação. |
| Expectativa de lucro real | Decisão baseada em premissa falsa | Tratar Credits como moeda interna; não prometer conversão. |
| IA altera código demais | Regressões | Escopo por sessão, diff review e commits pequenos. |

## 12. Git, documentação e organização
### 12.1 Fluxo Git
```
git init
git add .
git commit -m "chore: initialize Projeto Automato X"
# Depois de cada sessão aprovada:
git status
git diff
git add screeps docs README.md
git commit -m "feat: implement basic harvester role"
```

### 12.2 Branches
No início, commits pequenos na branch main são suficientes. Quando houver mais módulos e testes, use branches como `feature/harvester`, `feature/spawn-manager` e `fix/memory-validation`. Faça merge apenas após testes.

### 12.3 Arquivos de documentação obrigatórios
- README.md: apresentação, requisitos, instalação, execução e status.
- docs/PROJECT_DOSSIER.md: este documento.
- docs/SESSION_LOG.md: registro breve de cada sessão, evidências e decisão.
- docs/ARCHITECTURE.md: diagrama e responsabilidades dos módulos.
- docs/CHANGELOG.md: alterações relevantes por versão.
- docs/DECISIONS.md: decisões técnicas e justificativas.

### 12.4 Modelo de registro de sessão
```
## Sessão NN — Nome
Data:
Objetivo:
Arquivos alterados:
Implementado:
Testes executados:
Resultado observado:
CPU observada:
Problemas conhecidos:
Commit:
Critérios de aceite: PASS/FAIL
Próxima sessão:
```

## 13. Checklist de início e manutenção
### 13.1 Checklist antes da primeira linha de código
- Consigo abrir o site/cliente e a Simulation Room.
- Entendo a diferença entre Simulation e mundo online.
- Tenho VS Code, Node.js LTS e Git instalados (se for usar fluxo local).
- Criei pasta e repositório Git.
- Li as seções 1 a 5 deste dossiê.
- Não comprei CPU Unlock nem Steam apenas para começar a aprender.

### 13.2 Checklist antes de cada sessão
- Sei qual é o objetivo único desta sessão.
- Li os critérios de aceite.
- Tenho backup/commit do último estado funcional.
- Não há mudanças não relacionadas pendentes.
- Sei como testar o resultado.

### 13.3 Checklist antes de colocar online
- A Simulation passou nos cenários relevantes.
- O script reinicia sem perder estado essencial.
- CPU foi medida em população representativa.
- Há limite de segurança para Spawn e trading.
- Credenciais estão protegidas.
- Sei como pausar/desativar o script e restaurar a versão anterior.

## 14. Glossário
| Termo | Significado |
|---|---|
| Screeps | Jogo de programação/estratégia no qual o jogador controla unidades por scripts. |
| Creep | Unidade controlada pelo script. |
| Tick | Ciclo de execução do jogo. |
| Spawn | Estrutura que cria Creeps. |
| Source | Fonte natural de energia. |
| Room Controller / RCL | Controlador e nível de desenvolvimento da sala. |
| Harvest | Ação de coletar recurso de uma fonte/mineral. |
| Carry | Capacidade de transportar recursos. |
| Memory | Objeto persistente serializado entre ticks. |
| Game | Objeto global que expõe o estado do jogo no tick atual. |
| CPU | Orçamento de execução do script por tick. |
| Bucket | Reserva acumulada de CPU não utilizada. |
| Terminal | Estrutura para transferências e mercado. |
| Credits | Moeda interna do mercado Screeps. |
| MCP | Protocolo para expor ferramentas/contexto a clientes de IA. |
| PTR | Public Test Realm, ambiente de teste separado quando disponível. |

## 15. Fontes oficiais e links de consulta
As fontes abaixo são as referências primárias utilizadas para este dossiê. Consulte-as novamente antes de implementar funcionalidades específicas, pois regras e APIs podem mudar. A documentação oficial do Screeps declara licença CC BY 4.0 para seu conteúdo.
- Documentação geral do Screeps: https://docs.screeps.com/
- Tutorial / Scripting Basics: https://docs.screeps.com/scripting-basics.html
- API Reference: https://docs.screeps.com/api/
- Creeps e partes do corpo: https://docs.screeps.com/creeps.html
- Game e Memory: https://docs.screeps.com/global-objects.html
- Módulos e require: https://docs.screeps.com/modules.html
- CPU limit e bucket: https://docs.screeps.com/cpu-limit.html
- Recursos e mineração: https://docs.screeps.com/resources.html
- Mercado e Terminals: https://docs.screeps.com/market.html
- Debugging: https://docs.screeps.com/debugging.html
- Game loop e ticks: https://docs.screeps.com/game-loop.html
- Public Test Realm: https://docs.screeps.com/ptr.html
- External Script Commit: https://docs.screeps.com/external-commit.html
- Node.js: https://nodejs.org/
- Visual Studio Code: https://code.visualstudio.com/
- Git: https://git-scm.com/
- Claude Code — documentação: https://docs.anthropic.com/en/docs/claude-code/overview
- MCP — documentação oficial: https://modelcontextprotocol.io/introduction

Hierarquia de fontes: Se este dossiê e a documentação oficial divergirem, siga a documentação oficial atual e registre a correção em docs/DECISIONS.md e no changelog. Não copie código de tutoriais antigos sem validar compatibilidade.

## 16. Estado inicial do projeto
| Campo | Estado |
|---|---|
| Nome | Projeto Autômato X |
| Jogo-alvo | Screeps: World |
| Linguagem principal | JavaScript |
| Orçamento inicial | R$ 0; começar pela Simulation e ferramentas gratuitas |
| Objetivo imediato | Preparar ambiente e concluir Sessão 00 |
| Versão do dossiê | 1.0 |
| Código implementado | Ainda não iniciado |
| Próximo marco | Abrir Simulation Room e registrar ambiente |

Fim do dossiê. A partir daqui, o trabalho deve seguir o roadmap e os critérios de aceite. Não é necessário desenvolver todos os módulos antecipadamente. A ordem existe para reduzir retrabalho e permitir aprendizado progressivo.

---

# ATUALIZAÇÃO DE ARQUITETURA — VERSÃO 1.1

## ADENDO 1.1 — Arquitetura multi-jogo
Decisão de produto: o Projeto Autômato X terá os dois resultados: um bot Screeps completo e uma base arquitetural reutilizável. O primeiro jogo posterior será Pokémon. Ainda não foi escolhido um servidor, cliente ou título específico; portanto, nenhuma implementação Pokémon será presumida nesta versão.

### A. Princípio central: decidir separado de executar
O core responde perguntas abstratas: quais tarefas existem, qual tem maior prioridade, que recurso está faltando, qual agente deve receber uma tarefa e quando uma ação deve ser adiada. Ele não sabe o que é um Creep, uma Pokébola, um mapa, uma batalha ou uma API de jogo.

O adaptador conhece o jogo concreto. Ele coleta observações, transforma-as em um modelo normalizado, fornece capacidades disponíveis, recebe uma decisão do core e executa a ação usando somente interfaces permitidas pelo jogo.

Regra de dependência: adapters podem importar core; core nunca importa adapters. A lógica de negócio não deve depender de nomes de API, objetos globais ou formatos exclusivos de um jogo.

### B. Diagrama conceitual
```
JOGO / RUNTIME
 ↓ observação
ADAPTADOR DO JOGO (Screeps ou Pokémon)
 ↓ estado normalizado + capacidades
CORE AUTÔNOMO (tarefas → prioridades → decisão)
 ↓ ação abstrata
ADAPTADOR valida e traduz a ação
 ↓
JOGO / RUNTIME
```

### C. Contratos mínimos entre core e adaptadores
Observação normalizada (exemplo conceitual):
```js
{
  gameId: "screeps",
  tickOrFrame: 12345,
  agents: [{ id: "creep-1", status: "available", capabilities: ["move", "harvest", "carry"] }],
  resources: [{ id: "energy-source-1", type: "energy", amount: 3000 }],
  tasks: [{ id: "harvest-1", type: "gather", targetId: "energy-source-1", priority: 50 }]
}
```

Decisão abstrata (exemplo conceitual): `{ agentId, taskId, actionType, targetId, parameters }`. O adaptador deve validar se agente, alvo, capacidade, pré-condições e custo continuam válidos no momento da execução. O core propõe; o adaptador confirma e executa.

Os nomes acima são exemplos de contrato, não uma API pronta. O formato definitivo será implementado e testado na Sessão 01/02, evitando criar abstrações excessivas antes de existir um caso real.

### D. O que é reutilizável — e o que não é
| Parte | Reutilização esperada | Exemplos |
|---|---|---|
| Core | Alta | prioridades, fila de tarefas, seleção de trabalho, políticas, métricas |
| Modelo normalizado | Média/alta | agentes, recursos, tarefas, capacidades; adaptar ao que cada jogo oferece |
| Adaptador Screeps | Específica | Game, Memory, Creep, Spawn, Source, pathfinding e execução por tick |
| Adaptador Pokémon | Específica e ainda desconhecida | captura, inventário, movimentação, interação e combate, se permitidos |
| Reconhecimento de interface | Baixa/variável | tela, coordenadas, estados visuais; depende do cliente e das regras |

### E. Roadmap revisado
#### Sessão 00 — Preparação
Abrir Screeps Simulation, conhecer a interface, preparar pasta, Git e README. Sem arquitetura prematura.

#### Sessão 01 — Primeiro loop e fronteira do adaptador
Criar a entrada do adaptador Screeps, ler o estado do jogo e produzir uma observação normalizada mínima. Confirmar execução por tick.

#### Sessão 02 — Core mínimo e contratos
Criar contratos simples de Observation, Agent, Task e Action; implementar funções puras de priorização/seleção e testes locais.

#### Sessão 03 — Primeiro agente Screeps
Traduzir observações Screeps para o core, decidir uma tarefa simples e executar via adaptador; provar o ciclo ponta a ponta.

#### Sessão 04 — Harvest e entrega
Implementar coleta/entrega, estados de trabalho e tratamento de alvos/destinos inválidos.

#### Sessão 05 — Spawn e população
Criar política de população no core quando genérica; deixar custo de corpo e chamada de Spawn no adaptador.

#### Sessão 06 — Hauling e logística
Separar política de transporte da execução Screeps; validar containers, prioridades e rotas.

#### Sessão 07 — Builder, upgrader e economia
Adicionar tarefas e políticas; manter detalhes de estruturas e comandos no adaptador.

#### Sessão 08 — Resiliência e persistência
Validar memória, migração de schema, agentes mortos, alvos inválidos e reinício.

#### Sessão 09 — CPU, métricas e otimização
Medir custo real no Screeps; manter no core somente métricas portáveis e no adaptador métricas específicas.

#### Sessão 10 — Bot Screeps completo v1
Consolidar ciclo autônomo, reposição, coleta, logística, construção, upgrade, testes e documentação.

#### Sessão 11 — Descoberta do jogo Pokémon
Identificar título/servidor/cliente, documentação, APIs oficialmente permitidas, regras de automação, escopo e riscos. Não escrever automação antes dessa validação.

#### Sessão 12 — Adaptador Pokémon: prova de conceito
Somente se as regras permitirem: implementar uma integração mínima e isolada, com uma única ação observável e reversível. Caso não haja interface permitida, encerrar ou escolher outro ambiente autorizado.

#### Sessão 13 — Testes cruzados e portfólio
Demonstrar que o core executa políticas em dois adaptadores sem importar APIs específicas; documentar limites e decisões.

### F. Regras de engenharia adicionais
- Não abstrair tudo antecipadamente: criar apenas contratos necessários a um caso real do Screeps.
- Toda decisão do core deve ser testável sem iniciar o jogo sempre que possível.
- O adaptador valida novamente as condições antes de executar uma ação; estado observado pode ficar desatualizado.
- Não compartilhar estado específico de jogo entre adaptadores. Cada runtime mantém seu próprio armazenamento e faz mapeamento para o modelo comum.
- Não colocar chamadas de API, leitura de tela, pathfinding ou comandos específicos dentro do core.
- Cada adaptador deve declarar capacidades reais; o core não pode solicitar ações que o jogo não suporta.
- O primeiro alvo Pokémon ainda não está definido. Não presumir PokéTibia, PokéAlliance ou qualquer servidor até o usuário confirmar o nome e as regras.

### G. Regras, segurança e limites para o adaptador Pokémon
Antes de qualquer automação, identificar o jogo exato e ler seus Termos de Serviço, regras do servidor e políticas do cliente. Usar somente APIs, ferramentas ou interfaces explicitamente permitidas. Não desenvolver recursos para contornar anti-cheat, ocultar automação, burlar limites, explorar protocolos privados ou evitar detecção. Se automação não for permitida, o projeto pode continuar como simulador próprio, ambiente de teste autorizado ou demonstração offline.

A meta é aprendizado técnico e portfólio; não há promessa de lucro, venda de itens ou retorno financeiro. Qualquer possibilidade econômica depende das regras do jogo, do mercado e de fatores externos.

### H. Critérios de sucesso atualizados
- Bot Screeps v1 opera de forma autônoma na Simulation e, após validação, no mundo online.
- Core executa testes sem depender do runtime Screeps.
- Adaptador Screeps é a única camada que importa APIs e estruturas do Screeps.
- Um segundo adaptador pode consumir os mesmos contratos sem alterar regras internas do core.
- A prova de conceito Pokémon só avança após validação das regras e da interface permitida.
- README, arquitetura, decisões, sessões, testes e demonstração tornam o projeto compreensível para terceiros.

### I. Estado e decisões registradas — 1.1
- Visão final: ambos — bot Screeps completo + arquitetura reutilizável multi-jogo.
- Primeiro jogo: Screeps: World.
- Primeiro jogo posterior: Pokémon; título/servidor/cliente ainda não confirmado.
- Linguagem inicial: JavaScript.
- Orçamento inicial: R$ 0.
- Estratégia: sessões pequenas, critérios de aceite, testes e commits; IA auxilia, usuário compreende e aprova.

Fim do adendo 1.1. A versão 1.0 permanece como histórico do plano Screeps; em caso de conflito de arquitetura, este adendo 1.1 prevalece. A documentação oficial atual do jogo sempre prevalece sobre este dossiê.
