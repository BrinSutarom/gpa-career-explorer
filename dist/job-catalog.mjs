import {careerFor, families, vocabulary} from './pathways.mjs';
// Pilot vocabulary based on phrases in the source material. Labels remain stable
// when employers use a spelling variant or a narrower term.
const skillAliases = {
  'Backtesting': ['backtest'],
  'Client Communication': ['client communication', 'client-facing writing'],
  'Corporate Governance': ['proxy voting', 'governance disclosures'],
  'Credit Analysis': ['bond covenants', 'credit thesis', 'borrower ratings'],
  'Data Engineering': ['market-data ingestion', 'market data feeds'],
  'Debt Capital Markets': ['issuance comparables'],
  'Derivatives': ['derivatives', 'payoff profiles', 'principal-protected notes'],
  'Education Planning': ['education and retirement goals'],
  'Equity Valuation': ['changes in valuation', 'earnings models'],
  'Execution Analysis': ['execution simulations', 'realised fills'],
  'Excel': ['Excel'],
  'Experimental Design': ['experimental design'],
  'Financial Accounting': ['financial statements', 'EBITDA'],
  'Financial Planning': ['household cash-flow scenarios'],
  'Fixed Income Risk': ['DV01'],
  'Fund Due Diligence': ['manager questionnaires', 'due diligence on funds', 'valuation policies'],
  'Investment Research': ['investment research'],
  'Liquidity Management': ['liquidity assumptions'],
  'Machine Learning': ['document classifiers', 'deploying models'],
  'Market Data Analysis': ['timestamped market data', 'out-of-order messages'],
  'Market Microstructure': ['order-book replays', 'queue position', 'fill probability'],
  'Model Evaluation': ['designing evaluation sets', 'out-of-sample evaluation'],
  'Model Monitoring': ['changes in class balance', 'uncertain items to reviewers'],
  'Portfolio Attribution': ['performance attribution'],
  'Portfolio Construction': ['portfolio construction', 'portfolio allocations'],
  'Portfolio Risk': ['benchmark-relative exposure', 'equity factor exposures', 'historical drawdowns'],
  'Python': ['Python'],
  'R': ['R'],
  'Reconciliation': ['reconcile', 'settlement exceptions'],
  'Regression': ['regression'],
  'Retirement Planning': ['education and retirement goals'],
  'SQL': ['SQL'],
  'Scenario Analysis': ['scenario notes', 'downside assumptions', 'cash-flow scenarios'],
  'Spreadsheets': ['spreadsheet', 'spreadsheets'],
  'Survivorship Bias': ['survivorship-aware'],
  'Structured Products': ['principal-protected notes', 'issuer term sheets'],
  'TypeScript': ['TypeScript'],
  'Yield Curve Analysis': ['yield curves'],
  'C++': ['C++']
};

const segmenter = new Intl.Segmenter('en', { granularity: 'sentence' });
const escapePattern = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const phrases = new Map();
for (const name of vocabulary) {
  for (const phrase of [name, ...skillAliases[name] || []]) {
    const key = phrase.toLowerCase();
    if (!phrases.has(key)) phrases.set(key, new Set());
    phrases.get(key).add(name);
  }
}
const alternatives = [...phrases.keys()].sort((a,b) => b.length-a.length).map(escapePattern).join('|');
const matcher = new RegExp(`(?<![\\p{L}\\p{N}_])(?:${alternatives})(?![\\p{L}\\p{N}_])`, 'giu');

export function extractSkills(description) {
  const matches = new Map();
  let heading = 'Job description';
  for (const line of description.matchAll(/[^\r\n]+/g)) {
    const text = line[0].trim();
    if (/^(What you will do|What we look for)$/i.test(text)) {
      heading = text;
      continue;
    }
    for (const sentence of segmenter.segment(line[0])) {
      const quote = sentence.segment.trim();
      const quoteStart = line.index + sentence.index + sentence.segment.indexOf(quote);
      for (const match of quote.matchAll(matcher)) {
        if (match[0] === 'r') continue;
        const start = quoteStart + match.index;
        const evidence = {
          field: 'descriptionText',
          section: heading,
          quote,
          quoteStart,
          start,
          end: start + match[0].length
        };
        for (const skill of phrases.get(match[0].toLowerCase())) {
          if (!matches.has(skill)) matches.set(skill, []);
          matches.get(skill).push(evidence);
        }
      }
    }
  }
  return Array.from(matches, ([name, evidence]) => ({ name, evidence }))
    .sort((a, b) => a.name.localeCompare(b.name, 'en'));
}

export const facets = [
  { key: 'region', label: 'Country / region' },
  { key: 'career', label: 'Career' },
  { key: 'family', label: 'Career family' },
  { key: 'city', label: 'City' },
  { key: 'employment', label: 'Employment type' },
  { key: 'arrangement', label: 'Work arrangement' },
  { key: 'employer', label: 'Company' },
  { key: 'skill', label: 'Matched skill' }
];

const requiredFields = ['title', 'employerName', 'locationText', 'employmentText', 'descriptionText'];
const hasText = value => typeof value === 'string' && Boolean(value.trim());

export function importPostings(jsonl) {
  const ids = new Set();
  const postings = [];
  for (const [index, line] of jsonl.split(/\r?\n/).entries()) {
    if (!line.trim()) continue;
    try {
      const row = JSON.parse(line);
      if (row.schemaVersion !== 1 || row.synthetic !== true || row.source?.channel !== 'mock_employer_export' ||
          !/^SIM-JOB-\d+$/.test(row.source.externalId) || !requiredFields.every(field => hasText(row.payload?.[field]))) {
        throw new Error('Invalid synthetic posting');
      }
      const id = row.source.externalId;
      if (ids.has(id)) throw new Error(`Duplicate posting ID ${id}`);
      ids.add(id);

      const raw = row.payload;
      const [city, region = city] = raw.locationText.split(',').map(part => part.trim());
      const skills = extractSkills(raw.descriptionText);
      const arrangement = raw.workArrangementText?.trim().match(/^(Hybrid|Remote|Onsite)\b/i)?.[0];
      const career = careerFor(id,raw.title);
      const values = {
        career: [career?.name || 'Unclassified'],
        family: [families[career?.family] || 'Unclassified'],
        region: [region],
        city: [city],
        employment: [raw.employmentText.trim()],
        arrangement: [arrangement ? arrangement[0].toUpperCase() + arrangement.slice(1).toLowerCase()
          : raw.workArrangementText?.trim() || 'Not specified'],
        employer: [raw.employerName.trim()],
        skill: skills.map(skill => skill.name)
      };
      const searchText = [...Object.values(raw).filter(hasText), ...values.skill, ...values.career, ...values.family].join(' ').toLowerCase();
      postings.push({ id, career, source: row.source, raw, skills, values, searchText });
    } catch (error) {
      throw new Error(`Job postings, line ${index + 1}: ${error.message}`, { cause: error });
    }
  }
  return postings;
}

export function filterPostings(postings, params) {
  const tokens = (params.get('q') || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
  const filters = facets.map(({ key }) => [key, new Set(params.getAll(key))]);
  return postings.filter(posting =>
    tokens.every(token => posting.searchText.includes(token)) &&
    filters.every(([key, selected]) => !selected.size || posting.values[key].some(value => selected.has(value)))
  );
}
