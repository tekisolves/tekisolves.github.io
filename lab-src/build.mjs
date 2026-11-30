// Bundles lab-src/runtime.js into source/lab/lab-runtime.js (minified, production React).
// Run from the repo root:  node lab-src/build.mjs
// Needs esbuild, react@19, react-dom@19, acorn@8 and acorn-jsx reachable through NODE_PATH.
import { createRequire } from 'module';
const paths = (process.env.NODE_PATH || '').split(':').filter(Boolean);
const require = createRequire(import.meta.url);
const { build } = require(require.resolve('esbuild', { paths }));
const acornPath = require.resolve('acorn', { paths });   // one acorn copy for us and acorn-jsx
await build({
  entryPoints: ['lab-src/runtime.js'],
  bundle: true, minify: true, format: 'iife', target: ['es2019'],
  outfile: 'source/lab/lab-runtime.js',
  define: { 'process.env.NODE_ENV': '"production"' },
  nodePaths: paths, alias: { acorn: acornPath },
  legalComments: 'eof',
});
console.log('built source/lab/lab-runtime.js');
