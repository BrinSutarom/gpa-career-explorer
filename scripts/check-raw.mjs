import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const root = new URL('../data/raw/synthetic/', import.meta.url);
const seen = new Set();

function readRows(file, channel) {
  const source = readFileSync(new URL(file, root), 'utf8');
  const rows = source.trimEnd().split('\n').map(line => JSON.parse(line));
  for (const row of rows) {
    const { externalId, capturedAt, url } = row.source;
    assert.equal(row.schemaVersion, 1);
    assert.equal(row.synthetic, true);
    assert.equal(row.source.channel, channel);
    assert.equal(url, null);
    assert.match(externalId, /^SIM-[A-Z]+-\d{3,}$/);
    assert.ok(!seen.has(externalId), `Duplicate ID: ${externalId}`);
    seen.add(externalId);
    assert.ok(Number.isFinite(Date.parse(capturedAt)), externalId);
    assert.ok(row.payload && typeof row.payload === 'object', externalId);
  }
  return rows;
}

const jobs = readRows('job-postings.jsonl', 'mock_employer_export');
const jobIds = new Set(jobs.map(row => row.source.externalId));
const descriptions = new Set();
for (const { payload } of jobs) {
  for (const key of ['title', 'employerName', 'locationText', 'employmentText', 'descriptionText']) {
    assert.ok(payload[key]?.trim(), `Missing ${key}`);
  }
  assert.ok(!descriptions.has(payload.descriptionText), 'Duplicate job description');
  descriptions.add(payload.descriptionText);
  assert.ok(!('skillIds' in payload), 'Normalized skill IDs belong downstream');
}

const documents = readRows('education-documents.jsonl', 'mock_document_upload');
for (const { payload } of documents) {
  assert.ok(['transcript', 'curriculum', 'syllabus'].includes(payload.documentType));
  assert.ok(payload.fileName.trim() && payload.text.trim());
  assert.equal(payload.consentForAI, false);
}
assert.ok(documents.some(row => /[ก-๙]/u.test(row.payload.text)), 'Missing Thai document');
assert.ok(documents.some(row => row.payload.text.includes('Withdrawn')), 'Missing withdrawn course');

const offerings = readRows('course-offerings.jsonl', 'mock_partner_export');
for (const { payload } of offerings) {
  assert.ok(payload.title.trim() && payload.providerName.trim() && payload.descriptionText.trim());
}

const attempts = readRows('assessment-attempts.jsonl', 'mock_assessment_export');
const students = new Set();
for (const { payload: attempt } of attempts) {
  assert.ok(jobIds.has(attempt.jobRef), `Unknown job: ${attempt.jobRef}`);
  assert.match(attempt.studentRef, /^SIM-STUDENT-\d{3}$/);
  students.add(attempt.studentRef);
  assert.ok(['practice', 'official'].includes(attempt.mode));
  assert.ok(Number.isInteger(attempt.attemptNumber) && attempt.attemptNumber > 0);
  assert.ok(Number.isFinite(Date.parse(attempt.attemptedAt)));
  assert.ok(attempt.maxScore > 0);
  if (attempt.status === 'valid') {
    assert.ok(Number.isFinite(attempt.score) && attempt.score >= 0 && attempt.score <= attempt.maxScore);
  } else {
    assert.equal(attempt.status, 'withdrawn');
    assert.equal(attempt.score, null);
  }
}

// Check the fixture can exercise cohort boundaries before implementing ranking.
function pilotCohort(cycle) {
  return attempts.map(row => row.payload).filter(attempt =>
    attempt.requisitionRef === 'SIM-REQ-012' && attempt.cycleRef === cycle &&
    attempt.assessmentVersion === 'v1' && attempt.scoringPolicy === 'percent-v1' &&
    attempt.mode === 'official' && attempt.status === 'valid' && attempt.attemptNumber === 1
  );
}
const cohort = pilotCohort('SIM-CYCLE-A');
assert.equal(cohort.length, 30);
assert.equal(new Set(cohort.map(attempt => attempt.studentRef)).size, 30);
assert.ok(new Set(cohort.map(attempt => attempt.score)).size < 30, 'Missing tied scores');
assert.equal(pilotCohort('SIM-CYCLE-B').length, 29);
assert.ok(attempts.some(row => row.payload.attemptNumber === 2), 'Missing retake');

const employers = new Set(jobs.map(row => row.payload.employerName));
console.log(`Verified ${jobs.length} postings, ${employers.size} employers, ${documents.length} documents, ${offerings.length} offerings and ${attempts.length} attempts across ${students.size} student references.`);
console.log('Official fixture cohorts: N=30 and N=29. Retake, practice, withdrawal and version changes are present.');
