// Teki Solves React Lab runtime.
// Bundles React 19 + a tiny JSX compiler (acorn + acorn-jsx) into one file the browser can load.
// Rebuild with:  node lab-src/build.mjs   (writes source/lab/lab-runtime.js)
import * as React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import * as acorn from 'acorn';
import jsx from 'acorn-jsx';

const Parser = acorn.Parser.extend(jsx());

// Turn JSX text into a string child the same way React does: trim lines, drop blank ones.
function jsxText(raw) {
  const lines = raw.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').split(/\r?\n/);
  let out = '';
  lines.forEach((line, i) => {
    let l = line.replace(/\t/g, ' ');
    if (i > 0) l = l.replace(/^\s+/, '');
    if (i < lines.length - 1) l = l.replace(/\s+$/, '');
    if (!l) return;
    out += (out && i > 0 ? ' ' : '') + l;
  });
  return out;
}

// Compile one piece of source: every outermost JSX node becomes a h(...) call.
export function compile(src) {
  const ast = Parser.parse(src, { ecmaVersion: 'latest', sourceType: 'module' });
  const nodes = [];
  (function walk(n) {
    if (!n || typeof n.type !== 'string') return;
    if (n.type === 'JSXElement' || n.type === 'JSXFragment') nodes.push(n);
    for (const k in n) {
      const v = n[k];
      if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v.type === 'string' && k !== 'loc') walk(v);
    }
  })(ast);

  // Rewrite the text between start and end, replacing outermost JSX nodes inside it.
  function range(start, end) {
    const inner = nodes.filter(n => n.start >= start && n.end <= end)
      .filter((n, _, all) => !all.some(o => o !== n && o.start <= n.start && o.end >= n.end));
    inner.sort((a, b) => a.start - b.start);
    let out = '', pos = start;
    for (const n of inner) { out += src.slice(pos, n.start) + gen(n); pos = n.end; }
    return out + src.slice(pos, end);
  }
  function name(n) {
    if (n.type === 'JSXIdentifier') return /^[a-z]/.test(n.name) ? JSON.stringify(n.name) : n.name;
    if (n.type === 'JSXMemberExpression') return name(n.object).replace(/"/g, '') + '.' + n.property.name;
    return JSON.stringify(n.namespace.name + ':' + n.name.name);
  }
  function children(list) {
    const out = [];
    for (const c of list) {
      if (c.type === 'JSXText') { const t = jsxText(c.value); if (t) out.push(JSON.stringify(t)); }
      else if (c.type === 'JSXExpressionContainer') { if (c.expression.type !== 'JSXEmptyExpression') out.push(range(c.expression.start, c.expression.end)); }
      else if (c.type === 'JSXSpreadChild') out.push('...' + range(c.expression.start, c.expression.end));
      else out.push(gen(c));
    }
    return out;
  }
  function gen(n) {
    if (n.type === 'JSXFragment') return `h(Fragment, null${children(n.children).map(c => ', ' + c).join('')})`;
    const open = n.openingElement;
    const props = open.attributes.map(a => {
      if (a.type === 'JSXSpreadAttribute') return '...' + range(a.argument.start, a.argument.end);
      const key = JSON.stringify(a.name.type === 'JSXNamespacedName' ? a.name.namespace.name + ':' + a.name.name.name : a.name.name);
      const v = a.value;
      if (!v) return key + ': true';
      if (v.type === 'Literal') return key + ': ' + JSON.stringify(v.value);
      if (v.type === 'JSXExpressionContainer') return key + ': ' + range(v.expression.start, v.expression.end);
      return key + ': ' + gen(v);
    });
    const p = props.length ? `{${props.join(', ')}}` : 'null';
    return `h(${name(open.name)}, ${p}${children(n.children).map(c => ', ' + c).join('')})`;
  }
  return range(0, src.length);
}

// Turn the reader's code into a real component. Imports/exports are allowed and ignored.
export function makeComponent(code, componentName, extras) {
  extras = extras || {};
  const clean = code
    .replace(/^\s*import[^;\n]*;?\s*$/gm, '')
    .replace(/export\s+default\s+/g, '')
    .replace(/export\s+(function|const|let|class)/g, '$1');
  const js = compile(clean);
  const hooks = ['useState', 'useEffect', 'useRef', 'useMemo', 'useCallback', 'useReducer', 'useContext', 'useLayoutEffect', 'useId', 'useTransition', 'useDeferredValue', 'useOptimistic', 'useActionState', 'use', 'createContext', 'memo', 'forwardRef', 'Fragment', 'startTransition'];
  const extraNames = Object.keys(extras);
  const fn = new Function('React', 'h', ...hooks, ...extraNames, `"use strict";\n${js}\n;return (typeof ${componentName} !== 'undefined') ? ${componentName} : null;`);
  const comp = fn(React, React.createElement, ...hooks.map(k => React[k]), ...extraNames.map(k => extras[k]));
  if (typeof comp !== 'function' && !(comp && comp.$$typeof)) throw new Error(`Couldn't find a component called ${componentName}. Keep its name the same.`);
  return comp;
}

window.TekiLab = { React, createRoot, flushSync, compile, makeComponent };
