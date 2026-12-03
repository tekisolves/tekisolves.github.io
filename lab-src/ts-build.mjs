// Builds the TypeScript Lab's compiler files from the typescript npm package (version 6.x,
// the last JavaScript build; TypeScript 7 is native code and has no browser build).
//   source/lab/ts-compiler.js  the TypeScript compiler, minified, for the browser
//   source/lab/ts-lib.js       the standard library types the lab needs (ES2023, no DOM)
// Run from the repo root:  node lab-src/ts-build.mjs
// Needs esbuild and typescript@6 reachable through NODE_PATH (for example: npm i esbuild ts6@npm:typescript@6).
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
const paths = (process.env.NODE_PATH || '').split(':').filter(Boolean);
const require = createRequire(import.meta.url);
const { build } = require(require.resolve('esbuild', { paths }));
let tsMain;
try { tsMain = require.resolve('ts6/lib/typescript.js', { paths }); } catch { tsMain = require.resolve('typescript/lib/typescript.js', { paths }); }
const ts = require(tsMain);
if (!ts.version.startsWith('6.')) throw new Error('Expected TypeScript 6.x, got ' + ts.version);
const libDir = path.dirname(tsMain);

await build({
  stdin: { contents: 'self.ts = require(' + JSON.stringify(tsMain) + ');', resolveDir: process.cwd() },
  bundle: true, minify: true, format: 'iife', target: ['es2019'], platform: 'browser',
  outfile: 'source/lab/ts-compiler.js', legalComments: 'eof', logLevel: 'error',
  banner: { js: '/* TypeScript ' + ts.version + ' compiler (Apache-2.0, Microsoft) for the Teki Solves TypeScript Lab. */' },
});

const LIBS = ['es5', 'decorators', 'decorators.legacy',
  'es2015.core', 'es2015.collection', 'es2015.iterable', 'es2015.generator', 'es2015.promise', 'es2015.symbol', 'es2015.symbol.wellknown',
  'es2016.array.include', 'es2017.object', 'es2017.string', 'es2018.promise', 'es2019.array', 'es2019.object', 'es2019.string',
  'es2021.string', 'es2022.array', 'es2022.object', 'es2022.error', 'es2023.array'];
let lib = LIBS.map(n => fs.readFileSync(path.join(libDir, 'lib.' + n + '.d.ts'), 'utf8').replace(/^\/\/\/\s*<reference[^>]*>\s*$/gm, '')).join('\n');
// The lab has no DOM. These are the only browser globals the challenges use.
lib += `
interface Console { log(...data: unknown[]): void; error(...data: unknown[]): void; warn(...data: unknown[]): void; info(...data: unknown[]): void; }
declare var console: Console;
declare function setTimeout(handler: (...args: unknown[]) => void, timeout?: number): number;
declare function clearTimeout(id: number | undefined): void;
`;
fs.writeFileSync('source/lab/ts-lib.js', '/* Standard library types for the TypeScript Lab, from TypeScript ' + ts.version + ' (Apache-2.0). Built by lab-src/ts-build.mjs. */\nself.TekiTsLib = ' + JSON.stringify(lib) + ';\n');
console.log('built source/lab/ts-compiler.js and source/lab/ts-lib.js (TypeScript ' + ts.version + ')');
