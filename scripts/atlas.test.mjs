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
