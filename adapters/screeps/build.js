'use strict';

// Junta core/ e adapters/screeps/ em um único dist/screeps/main.js
// (o editor do Screeps não tem pastas). Roda no PC: node adapters/screeps/build.js

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const ENTRY = 'adapters/screeps/main';
const OUTPUT = path.join(ROOT, 'dist', 'screeps', 'main.js');

// Segue os require relativos a partir da entrada.
function collect(id, modules) {
  if (modules.has(id)) return modules;
  const source = fs.readFileSync(path.join(ROOT, `${id}.js`), 'utf8');
  const rewritten = source.replace(/require\('(\.[^']+)'\)/g, (match, relative) => {
    const target = path.posix.join(path.posix.dirname(id), relative);
    collect(target, modules);
    return `require('${target}')`;
  });
  return modules.set(id, rewritten);
}

function bundle() {
  const blocks = Array.from(collect(ENTRY, new Map()), ([id, source]) => (
    `__modules['${id}'] = function (module, exports, require) {\n${source}\n};`
  ));
  return [
    '// ARQUIVO GERADO por adapters/screeps/build.js. Não editar.',
    "'use strict';",
    'const __modules = {};',
    'const __cache = {};',
    'function __require(id) {',
    '  if (!__cache[id]) {',
    '    const module = { exports: {} };',
    '    __modules[id](module, module.exports, __require);',
    '    __cache[id] = module;',
    '  }',
    '  return __cache[id].exports;',
    '}',
    ...blocks,
    `module.exports = __require('${ENTRY}');`,
    '',
  ].join('\n');
}

if (require.main === module) {
  fs.mkdirSync(path.dirname(OUTPUT), { recursive: true });
  fs.writeFileSync(OUTPUT, bundle());
  console.log(`Gerado: ${OUTPUT}`);
}

module.exports = { bundle };
