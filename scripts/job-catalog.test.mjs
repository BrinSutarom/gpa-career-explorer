import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { extractSkills, filterPostings, importPostings } from '../dist/job-catalog.mjs';

const source = readFileSync(new URL('../data/raw/synthetic/job-postings.jsonl', import.meta.url), 'utf8');
const postings = importPostings(source);
const pilot = postings.slice(0,20);
const ids = params => filterPostings(pilot, new URLSearchParams(params)).map(row => row.id);

test('imports the current source verbatim and rejects duplicate or malformed records', () => {
  const originals = source.trim().split('\n').map(line => JSON.parse(line));
  assert.equal(postings.length, originals.length);
  assert.deepEqual(postings.map(row => row.raw), originals.map(row => row.payload));
  assert.throws(() => importPostings(source + source), /Duplicate posting ID/);
  assert.throws(() => importPostings(source + '{invalid}'), /Job postings, line \d+/);
});

test('searches original wording and normalized skill labels', () => {
  assert.deepEqual(ids({ q: 'PYTHON survivorship-aware' }), ['SIM-JOB-012']);
  assert.deepEqual(ids({ q: 'yield curve analysis' }), ['SIM-JOB-007']);
  assert.deepEqual(ids({ q: 'Nacre Point Hong Kong' }), ['SIM-JOB-014']);
  assert.deepEqual(ids({ q: 'does not exist' }), []);
});

test('combines facets using OR within a facet and AND between facets', () => {
  const params = [
    ['region', 'Thailand'], ['region', 'Singapore'],
    ['employment', 'Internship'], ['skill', 'Python']
  ];
  assert.deepEqual(ids(params), ['SIM-JOB-007', 'SIM-JOB-012']);
  assert.deepEqual(ids({ arrangement: 'Hybrid' }), ['SIM-JOB-002', 'SIM-JOB-006', 'SIM-JOB-016']);
  assert.ok(ids({ arrangement: 'Not specified' }).includes('SIM-JOB-001'));
  assert.deepEqual(ids({ city: 'Hong Kong', skill: 'SQL' }), []);
});

test('every displayed evidence quote and highlighted phrase resolves to its original source', () => {
  assert.ok(postings.every(row => row.skills.length > 0));
  for (const { raw, skills } of postings) {
    for (const { evidence } of skills) {
      for (const { field, quote, quoteStart, start, end } of evidence) {
        assert.equal(field, 'descriptionText');
        assert.equal(raw[field].slice(quoteStart, quoteStart + quote.length), quote);
        assert.ok(quoteStart <= start && start < end && end <= quoteStart + quote.length);
      }
    }
  }
  const { raw, skills } = postings.find(row => row.id === 'SIM-JOB-012');
  const [python] = skills.find(skill => skill.name === 'Python').evidence;
  assert.equal(raw.descriptionText.slice(python.start, python.end), 'Python');
  assert.equal(python.section, 'What we look for');
  assert.match(python.quote, /Probability and Python/);
});

test('tokens are matched independently from surrounding text', () => {
  assert.deepEqual(extractSkills('Research sources for Pythonista or RStudio.'), []);
  assert.deepEqual(extractSkills('R or C++ accepted.').map(skill => skill.name), ['C++', 'R']);
});

import {buildMarket,coverage,recommend,parseCourses,nearest} from '../dist/intelligence.mjs';
import {vocabulary} from '../dist/pathways.mjs';
test('expanded corpus links every posting, skill filter and career',()=>{
  assert.equal(postings.length,1500);
  assert.equal(new Set(postings.map(j=>j.raw.employerName)).size,120);
  const market=buildMarket(postings);
  assert.equal(market.length,50);
  assert.deepEqual([0,1,2,3,4].map(f=>postings.filter(j=>j.career.family===f).length),[240,420,300,300,240]);
  for(const role of market){
    assert.ok(role.jobs.length);
    assert.deepEqual(filterPostings(postings,new URLSearchParams({career:role.name})),role.jobs);
  }
  for(const skill of new Set(postings.flatMap(j=>j.values.skill))){
    assert.ok(vocabulary.includes(skill));
    const hits=filterPostings(postings,new URLSearchParams({skill}));
    assert.deepEqual(hits,postings.filter(j=>j.skills.some(s=>s.name===skill)));
  }
  const results=filterPostings(postings,new URLSearchParams({employment:'Internship',region:'Singapore',skill:'Python'}));
  assert.ok(results.length>2);
  assert.ok(results.every(j=>j.raw.employmentText==='Internship'&&j.raw.locationText==='Singapore'&&j.values.skill.includes('Python')));
});
test('projections count unique skill mentions and separate incomplete coursework',()=>{
  const role=buildMarket(postings)[12];
  const known=new Set(['Python']);
  const best=recommend(role,known)[0];
  assert.ok(best.gain>0);
  assert.equal(coverage(role,new Set([...known,...best.course.skills])),coverage(role,known)+best.gain);
  const rows=parseCourses('Econometric Methods II\nSTA220,Withdrawn\nFIN399 Special Topics');
  assert.equal(rows[0].candidate,'EC330');
  assert.equal(rows[1].status,'exclude');
  assert.equal(rows[2].candidate,'');
  assert.equal(nearest('check the release date',[['timing',['release date']],['cost',['fees']]]).label,'timing');
});

import {fitCareerSearch} from '../dist/intelligence.mjs';
test('career search learns role-specific language from raw descriptions',()=>{
  const search=fitCareerSearch(buildMarket(postings));
  assert.equal(search('I want to test momentum signals and control turnover')[0].role.id,12);
  assert.deepEqual(search('zzzzzzz'),[]);
});
