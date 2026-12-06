// Prints both labs' challenges as JSON for build.py (the challenge pages Google can read).
// Usage: node lab-src/export-challenges.cjs source/lab
const fs = require('fs'), path = require('path');
const dir = process.argv[2] || 'source/lab';
const pick = (c, lab) => ({ lab, id: c.id, num: c.num, title: c.title, topic: c.topic, brief: c.brief,
  starter: c.starter, hints: c.hints || [], quiz: c.quiz, seniorNote: c.seniorNote || '', juniorNote: c.juniorNote || '',
  checks: (c.checks || c.runtime || []).map(k => k.label).concat((c.typeTests || []).map(k => k.label)),
  unlock: c.unlock || null, xmas: !!c.xmas });

// React Lab: the array sits inside lab.js, so evaluate just that slice with the helpers it uses.
const src = fs.readFileSync(path.join(dir, 'lab.js'), 'utf8');
const start = src.indexOf('var CHALLENGES = [') + 'var CHALLENGES = '.length;
const end = src.indexOf('\n  }];', start) + '\n  }]'.length;
const helpers = 'var lines=function(a){return a.join("\\n")};var num=function(){};var wait=function(){};var updater=function(){return /x/};';
const react = new Function(helpers + 'return ' + src.slice(start, end) + ';')();
const ts = require(path.resolve(dir, 'ts-challenges.js'));
process.stdout.write(JSON.stringify([...react.map(c => pick(c, 'react')), ...ts.map(c => pick(c, 'ts'))]));
