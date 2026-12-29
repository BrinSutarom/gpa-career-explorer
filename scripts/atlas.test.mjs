import test from 'node:test';
import assert from 'node:assert/strict';
import {mentionedSkills,findPath} from '../dist/atlas-routes.mjs';

test('recognizes mixed Thai and English in order without matching R inside role titles',()=>{
  assert.deepEqual(mentionedSkills('Quant Researcher จาก Python ไป Backtesting'),['Python','Backtesting']);
  assert.deepEqual(mentionedSkills('Researcher เรียน R'),['R']);
  assert.deepEqual(mentionedSkills('Fixed Income ไป Fixed Income Risk'),['Fixed Income','Fixed Income Risk']);
});

test('guides through a requested intermediate skill and back through prerequisites',()=>{
  assert.deepEqual(findPath('Python','Backtesting','Financial Time Series'),['Python','Financial Time Series','Backtesting']);
  assert.deepEqual(findPath('Asset Allocation','Statistics'),['Asset Allocation','Portfolio Construction','Statistics']);
  assert.deepEqual(findPath('Backtesting','Python'),['Backtesting','Python']);
});

test('does not invent connections',()=>{
  assert.deepEqual(findPath('Python','Fixed Income'),[]);
  assert.deepEqual(findPath('invented skill','Python'),[]);
  assert.deepEqual(findPath('Python','Python'),['Python']);
});

import {walks} from '../dist/walks.mjs';
import {children} from '../dist/intelligence.mjs';
import {readFileSync} from 'node:fs';
import {importPostings} from '../dist/job-catalog.mjs';

test('each career walk follows visible graph edges and leads to job evidence',()=>{
  const jobs=importPostings(readFileSync(new URL('../data/raw/synthetic/job-postings.jsonl', import.meta.url),'utf8'));
  assert.equal(new Set(walks.map(w=>w.role.id)).size,20);
  for(const {path,role,choices,correct} of walks){
    for(let i=1;i<path.length;i++)assert.ok(children(path[i-1]).includes(path[i]));
    assert.ok(choices[correct]);
    assert.ok(jobs.some(j=>j.career.id===role.id && j.values.skill.includes(path.at(-1))),role.name);
  }
});
