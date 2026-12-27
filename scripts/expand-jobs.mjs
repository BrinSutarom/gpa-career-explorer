import {readFileSync, writeFileSync, renameSync} from 'node:fs';
import {careers, foundations, pilotCareers} from '../dist/pathways.mjs';

const file = new URL('../data/raw/synthetic/job-postings.jsonl', import.meta.url);
const seed = readFileSync(file, 'utf8').trim().split('\n');
if (seed.length !== 20) throw Error('Run once on the 20 original pilot records');
let randomState = 70612;
function random() {
  randomState = randomState * 16807 % 2147483647;
  return randomState / 2147483647;
}
const pick = options => options[Math.floor(random() * options.length)];
const names = ['Ash','Bay','Elm','Lotus','Coral','River','Amber','Crown','North','Silver','Copper','Jade'];
const suffixes = ['Quay','Bridge','Hill','Lane','Vale','Harbour','Cove','Gate','Point','Grove'];
const sectors = [
  ['Private Office','Wealth Partners','Family Advisory'],
  ['Capital','Investment Partners','Asset Management'],
  ['Markets','Securities','Capital Markets'],
  ['Systematic','Quantitative Strategies','Trading'],
  ['Financial Systems','Data Labs','Analytics']
];
const locations = ['Bangkok, Thailand','Singapore','Hong Kong','Kuala Lumpur, Malaysia','Singapore','Bangkok, Thailand','Sydney, Australia','Mumbai, India'];
const contexts = [
  ['a family preparing for succession','clients with assets in multiple currencies','a recently established family office','founders following a liquidity event','families with overseas education commitments'],
  ['a regional endowment','the Asia investment committee','a pension mandate','our institutional research desk','a long-horizon investment team'],
  ['a regional bank','a cross-border funding programme','the balance sheet committee','our institutional markets desk','a multi-currency treasury team'],
  ['the systematic strategies desk','our Asia research pod','the risk committee','a multi-strategy portfolio','our electronic trading team'],
  ['a regional lender','a digital banking partner','the platform engineering group','our financial research platform','the enterprise data office']
];
const instructions = [
  'Keep a log of unresolved exceptions and record the owner of each follow-up.',
  'Separate changes in the source data from changes in your assumptions.',
  'Submit a one-page decision memo with a reproducible appendix.',
  'Work with a second reviewer to reproduce any figure that changes materially.',
  'Bring one counterexample to the weekly review and explain its implications.',
  'Document any limitations before circulating the results to stakeholders.',
  'Prepare a short walkthrough for colleagues outside the team.',
  'Escalate missing inputs before the reporting cut-off and quantify their impact.'
];
const examples = [
  'a course assignment','an internship deliverable','an independent project','a short case study'
];
const outputs = [
  'a weekly exception report','a decision brief','a revised set of working papers',
  'an annotated comparison table','a review pack with supporting calculations','a short presentation to the team'
];
const counts = [240,420,300,300,240];
const records = [];
for (const family of counts.keys()) {
  const pool = careers.filter(role => role.family === family);
  const firms = Array.from({length: family < 3 ? 23 : 22}, (_, i) => {
    const n = i * 5 + family;
    return names[n % names.length] + ' ' + suffixes[Math.floor(n / names.length)] + ' ' + pick(sectors[family]);
  });
  const pilotCount = pilotCareers.filter(id => careers[id].family === family).length;
  for (let n = 0; n < counts[family] - pilotCount; n++) {
    const role = pool[n % pool.length];
    const employerName = pick(firms);
    const locationText = pick(locations);
    const employmentText = pick(['Internship','Graduate programme','Full-time','Full-time','Full-time','Part-time']);
    const junior = employmentText !== 'Full-time';
    const title = role.name + (junior ? ' — ' + employmentText : pick(['',' II',' · Associate',' · Senior']));
    const experience = junior ? 'Bring ' + pick(examples) + ' that shows how you checked your work.'
      : title.includes('Senior') ? 'We expect five years of relevant experience and a track record of reviewing junior work.'
      : pick(['Two years of related work is preferred.','Please walk us through a recent decision you supported.','We welcome candidates with experience in a comparable team.']);
    const shuffled = [...role.skills];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i+1));
      [shuffled[i],shuffled[j]] = [shuffled[j],shuffled[i]];
    }
    const [a,b,c] = shuffled;
    const base = pick(foundations[family].filter(name => ![a,b,c].includes(name)));
    const context = pick(contexts[family]);
    const output = pick(outputs);
    const task = role.task;
    const follow = role.check;
    const note = pick(instructions);
    const variants = [
      `What you will do\n${task} for ${context}. You will ${follow} and deliver ${output}. ${note}\n\nWhat we look for\nHands-on experience with ${a} and ${b}. Familiarity with ${base} or ${c} is a plus. ${experience}`,
      `Assignment\nOur team supports ${context}. The next review calls for ${output}.\n• ${task}.\n• Use ${a} and ${base} to ${follow}.\n• ${note}\n\nRequirements\nWorking knowledge of ${b}. Exposure to ${c} is helpful. ${experience}`,
      `${employerName} is hiring in ${locationText}. In your first month, you will work alongside a specialist in ${a} to support ${context}.\n\n${task}. Before sign-off, ${follow}. ${note}\n\nWe will discuss ${base} and ${b} in the interview. You can also present an example involving ${c}. ${experience}`,
      `Your first deliverable will be ${output} for ${context}. ${task} and ${follow}. Explain where ${a} changes the interpretation of the results.\n\nCore skills\n${base}, ${b} and ${c}. ${experience} ${note}`,
      `The team works with ${context} on assignments involving ${a}.\n\nResponsibilities\n${task}. At each review, ${follow} and discuss the implications with your supervisor. ${note}\n\nQualifications\nShow how you use ${b} and ${c} in practice. We provide additional training in ${base}. ${experience}`
    ];
    let descriptionText = pick(variants);
    if (locationText.startsWith('Bangkok') && random() < .4) descriptionText += '\n\nกรุณาแนบตัวอย่างผลงานที่อธิบายวิธีวิเคราะห์และข้อจำกัดของข้อมูล สามารถนำเสนอเป็นภาษาไทยหรืออังกฤษได้';
    const payload = {title, employerName, employmentText, locationText, descriptionText};
    if (random() < .77) payload.workArrangementText = pick(['Hybrid','Onsite','Onsite','Remote']);
    if (employmentText === 'Internship') payload.workTermText = pick(['12 weeks from May 2027','June–August 2027','January–June 2027']);
    if (random() < .6) payload.applicationDeadlineText = (25 + Math.floor(random()*3)) + ' ' + (payload.workTermText?.startsWith('January') ? 'December 2026' : 'February 2027');
    records.push({payload, order:random()});
  }
}
records.sort((a,b) => a.order-b.order);
for (const {payload} of records) {
  const source = {channel:'mock_employer_export',externalId:'SIM-JOB-' + String(seed.length+1).padStart(3,'0'),url:null,capturedAt:'2026-12-24T06:00:00Z'};
  seed.push(JSON.stringify({schemaVersion:1, synthetic:true, source, payload}));
}
writeFileSync(new URL('jobs.tmp',file),seed.join('\n')+'\n');
renameSync(new URL('jobs.tmp',file),file);
