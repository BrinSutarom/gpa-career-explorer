import {careers, foundations, vocabulary} from './pathways.mjs';

export const courses = [
  ['FIN318','Portfolio Theory',['Portfolio Construction','Portfolio Risk','Asset Allocation']],
  ['FIN329','Fixed Income Lab',['Fixed Income','Fixed Income Risk','Yield Curve Analysis']],
  ['STA220','Applied Statistics',['Statistics','Probability','Regression']],
  ['QF301','Python for Finance',['Python','Financial Time Series','Data Engineering']],
  ['QF402','Testing a Trading Signal',['Backtesting','Look-ahead Bias','Survivorship Bias','Model Evaluation']],
  ['FIN210','Investments',['Risk & Return','Investment Research','Equity Valuation']],
  ['CS205','Financial Databases',['SQL','Data Engineering','Data Quality']],
  ['AI311','Applied Machine Learning',['Machine Learning','Model Evaluation','Experimental Design']],
  ['EC330','Financial Econometrics',['Regression','Financial Time Series','Statistics']],
  ['FIN422','Financial Engineering',['Derivatives','Derivatives Pricing','Numerical Methods']],
  ['LAB01','Fixed Income Desk Lab',['Fixed Income Risk','Bond Pricing']],
  ['LAB02','Portfolio Data Practicum',['Portfolio Attribution','Reconciliation']],
  ...careers.flatMap(role => [
    ['GPA'+(100+role.id),role.name+' practicum',role.skills.slice(0,2)],
    ['LAB'+(100+role.id),role.skills[3]+' lab',role.skills.slice(2)]
  ]),
  ...['Excel','R','Spreadsheets'].map(name => [name,name+' workshop',[name]])
].map(([id,name,skills])=>({id,name,skills}));

const prior = {
  'Covenant Analysis':['Financial Accounting','Fixed Income','Credit Analysis'],
  'Currency Hedging':['Financial Accounting','Fixed Income','FX Forwards'],
  'Bond Pricing':['Financial Accounting','Fixed Income','Yield Curve Analysis'],
  'Execution Analysis':['Statistics','Python','Market Microstructure'],
  'Slippage Analysis':['Statistics','Python','Execution Analysis'],
  'Tail Risk':['Statistics','Python','Monte Carlo Simulation'],
  'Time Series Forecasting':['Statistics','Python','Financial Time Series'],
  'Model Monitoring':['Statistics','Python','Machine Learning'],
  'Named Entity Recognition':['Statistics','Python','Tokenization'],
  'Anomaly Detection':['Statistics','Python','Machine Learning'],
  'Precision and Recall':['Statistics','Python','Anomaly Detection'],
  'Fairness Testing':['Statistics','Python','Model Evaluation'],
  Backtesting:['Statistics','Python','Financial Time Series'],
  'Survivorship Bias':['Backtesting'], 'Look-ahead Bias':['Backtesting'],
  'Model Evaluation':['Statistics','Backtesting'],
  'Portfolio Construction':['Risk & Return','Statistics'],
  'Asset Allocation':['Portfolio Construction'],
  'Portfolio Optimization':['Portfolio Construction','Python'],
  'Portfolio Attribution':['Asset Allocation'],
  'Financial Time Series':['Regression','Python'],
  'Fixed Income Risk':['Fixed Income','Yield Curve Analysis'],
  'Yield Curve Analysis':['Fixed Income'],
  'Machine Learning':['Regression','Python'],
  'Regression':['Statistics'], Statistics:['Probability'],
  'Equity Valuation':['Financial Accounting'], 'DCF Valuation':['Equity Valuation'],
  'Risk & Return':['Statistics']
};
export function parents(skill) {
  if (prior[skill]) return prior[skill];
  if (foundations.flat().includes(skill) || skill === 'Probability') return [];
  const role = careers.find(role=>role.skills.includes(skill));
  return role ? foundations[role.family].slice(0,2) : [];
}
export const children = skill => vocabulary.filter(name=>parents(name).includes(skill));

export function buildMarket(rows) {
  return careers.map(role => {
    const jobs = rows.filter(job=>job.career === role);
    const mentions = new Map();
    for (const job of jobs) {
      for (const name of job.values.skill) mentions.set(name,(mentions.get(name)||0)+1);
    }
    const weights = [...mentions].sort((a,b)=>b[1]-a[1]);
    return {...role,jobs,weights, total:weights.reduce((sum,[,n])=>sum+n,0)};
  });
}

// A posting contributes at most once per skill, independent of repeated phrases.
export function coverage(role, skills) {
  const covered = role.weights.reduce((sum,[name,count])=>sum+(skills.has(name)?count:0),0);
  return role.total ? Math.round(100*covered/role.total) : 0;
}
export function recommend(role, known, available=courses) {
  return available.map(course=>({
    course,
    gain:coverage(role,new Set([...known,...course.skills]))-coverage(role,known)
  })).filter(item=>item.gain>0).sort((a,b)=>b.gain-a.gain);
}

// Local nearest-neighbour classification for short answers and course names.
function features(text) {
  const normalized = text.toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{M}\d]+/gu,' ').trim();
  const grams = new Set();
  for (let i=0;i<normalized.length-2;i++) grams.add(normalized.slice(i,i+3));
  return grams;
}
export function nearest(text, examples) {
  const query = features(text);
  let best = {score:0};
  for (const [label, phrases] of examples) {
    for (const phrase of phrases) {
      const terms = features(phrase);
      const common = [...terms].filter(term=>query.has(term)).length;
      const score = common / Math.sqrt(terms.size*query.size);
      if (score>best.score) best={label,score};
    }
  }
  return best;
}
const synonyms = {
  EC330:['Econometric methods II','econometrics','เศรษฐมิติ'],
  FIN422:['financial eng','วิศวกรรมการเงิน'],
  FIN329:['การวิเคราะห์ตราสารหนี้','fixed income analysis'],
  FIN210:['การวิเคราะห์การลงทุน'],FIN318:['ทฤษฎีพอร์ตการลงทุน'],
  QF301:['programming in python'],STA220:['สถิติประยุกต์','statistics']
};
export function parseCourses(text) {
  return text.replace(/[ \t]+(?=[A-Z]{2,5}\s?\d{3}\b)/g,'\n').split(/\r?\n/).map(row=>row.trim())
    .filter(row=>row && !/course code|รหัสวิชา|^university:|^redacted course/i.test(row)).map(row=>{
      const code = row.match(/\b[A-Z]{2,5}\s?\d{3}\b/i)?.[0].replace(/ /g,'').toUpperCase();
      const direct = courses.find(course=>course.id===code);
      const match = nearest(row,courses.map(c=>[c.id,[c.name,...synonyms[c.id]||[]]]));
      const candidate = direct?.id || (match.score>=.48 ? match.label : '');
      const status = /withdraw|in progress|กำลัง|ถอน|failed|enrolled/i.test(row) ? 'exclude'
        : /completed|ผ่าน/i.test(row) ? 'completed' : 'review';
      return {row,candidate,status};
    });
}

// Fit a sparse TF–IDF model on the loaded JD corpus. Each career is represented
// by its mean document vector. Unknown words contribute no evidence.
export function fitCareerSearch(market) {
  const tokenize = text => text.toLowerCase().match(/[a-z][a-z+#-]{2,}/g)?.map(word=>word.replace(/s$/,'')) || [];
  const df = new Map();
  const counts = new Map();
  let size=0;
  for (const role of market) {
    const terms=new Map();
    for(const job of role.jobs) {
      const tokens=new Set(tokenize(job.raw.title+' '+job.raw.descriptionText));
      size++;
      for(const token of tokens) {
        df.set(token,(df.get(token)||0)+1);
        terms.set(token,(terms.get(token)||0)+1);
      }
    }
    counts.set(role,terms);
  }
  const idf = word=>Math.log((size+1)/((df.get(word)||0)+1));
  const norms=new Map();
  for(const [role,terms] of counts){
    const weights=Array.from(terms,([token,count])=>count*idf(token));
    norms.set(role,Math.hypot(...weights));
  }
  return text=>{
    const query=[...new Set(tokenize(text))].filter(word=>df.has(word) && df.get(word)<size*.25);
    return market.map(role=>{
      const terms=counts.get(role);
      const hits=query.filter(word=>terms.has(word));
      const score=hits.reduce((sum,word)=>sum+terms.get(word)*idf(word)**2,0)/norms.get(role);
      return {role,score,hits};
    }).filter(result=>result.score>0).sort((a,b)=>b.score-a.score).slice(0,3);
  };
}
