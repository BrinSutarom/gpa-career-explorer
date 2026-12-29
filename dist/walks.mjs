import {careers, families} from './pathways.mjs';

const scenarios = [
  [0,'Plan for retirement','Statistics|Risk & Return|Retirement Planning','A client retires at 62. Which input helps estimate the funding gap?','Annual spending','Last month’s return',0,'Compare expected spending with reliable income over the retirement horizon.'],
  [1,'Prepare for a client meeting','Probability|Statistics|Risk & Return|Risk Profiling','A client wants high returns but needs cash next year. What do you clarify first?','Favourite stocks','Timing and size of withdrawals',1,'A near-term cash need limits the losses the client can afford.'],
  [20,'Review a family estate','Statistics|Risk & Return|Estate Planning','Two heirs are named. What should you verify before dividing assets?','Ownership and beneficiary records','The latest index level',0,'Ownership determines which assets are part of the estate.'],
  [23,'Assess a scholarship fund','Statistics|Risk & Return|Impact Measurement','Which measure tracks a scholarship outcome?','Brochures printed','Student completion rate',1,'Completion measures an outcome. Compare cohorts and account for differences in selection.'],
  [4,'Value a company','Financial Accounting|Equity Valuation|DCF Valuation','A company sold a building this year. Should the proceeds recur in every forecast year?','Repeat annually','Isolate the sale',1,'A one-off disposal would inflate recurring cash flows.'],
  [5,'Explain a fund’s return','Statistics|Portfolio Construction|Asset Allocation|Portfolio Attribution','A fund beat its index. What helps separate allocation from selection?','Sector weights and returns for both','Fund return alone',0,'Attribution uses differences in both weights and within-sector performance.'],
  [7,'Rebalance across markets','Probability|Statistics|Risk & Return|Portfolio Construction|Asset Allocation','Equity weight rose from 60% to 72%. What is the drift?','12 percentage points','72 percentage points',0,'Subtract the target weight from the current weight.'],
  [30,'Design a portfolio','Statistics|Portfolio Construction|Portfolio Optimization','A model chooses one stock for the whole portfolio. What can bound this exposure?','More decimal places','A position limit',1,'A maximum holding weight directly constrains concentration.'],
  [8,'Review a borrower','Financial Accounting|Credit Analysis|Covenant Analysis','Net debt is 90 and EBITDA is 30. Is a maximum leverage ratio of 2.5 met?','Yes','No',1,'90 divided by 30 is 3.0, above the covenant limit.'],
  [10,'Stress a bond portfolio','Fixed Income|Yield Curve Analysis|Fixed Income Risk','A long bond loses $800 per basis point. Estimate the loss if yields rise 10 bp.','$8,000','$800',0,'Multiply the per-point exposure by ten for a first-order estimate.'],
  [33,'Hedge an export payment','Fixed Income|FX Forwards|Currency Hedging','An exporter receives USD in three months and reports in THB. Which forward offsets the inflow?','Buy USD','Sell USD',1,'Selling the expected USD receipt forward locks the conversion rate for the matched amount.'],
  [36,'Price a bond','Fixed Income|Yield Curve Analysis|Bond Pricing','A fixed coupon bond’s yield rises. What happens to its price, all else equal?','Falls','Rises',0,'A higher discount rate reduces the present value of the same payments.'],
  [12,'Test a trading signal','Python|Financial Time Series|Backtesting','A signal uses today’s closing price. Which execution avoids trading before the signal is known?','Today’s open','Tomorrow’s open',1,'The closing price becomes available after today’s open.'],
  [15,'Investigate trading costs','Python|Market Microstructure|Execution Analysis|Slippage Analysis','A buy order fills at 101 against a reference of 100. What is the adverse slippage per share?','1','101',0,'The fill exceeds the reference by one unit.'],
  [39,'Simulate a loss distribution','Probability|Statistics|Monte Carlo Simulation|Tail Risk','Which statistic focuses on extreme losses?','Median loss','99th percentile loss',1,'The high quantile marks a threshold exceeded by roughly 1% of simulated losses.'],
  [43,'Forecast a time series','Statistics|Regression|Financial Time Series|Time Series Forecasting','How should a forecast of next month be tested?','Hold out later months','Shuffle all months',0,'Forward testing preserves the information available at each forecast date.'],
  [17,'Monitor a deployed model','Statistics|Regression|Machine Learning|Model Monitoring','A feature distribution shifts. What would you check before retraining?','Input pipeline and recent errors','Dashboard colours',0,'Drift can reflect a broken feed. Compare validated errors as well as inputs.'],
  [45,'Read job descriptions','Python|Tokenization|Named Entity Recognition','Which task extracts an employer name from a sentence?','Sentiment scoring','Entity recognition',1,'Entity recognition locates and labels spans such as organisations.'],
  [46,'Investigate fraud alerts','Python|Machine Learning|Anomaly Detection|Precision and Recall','Of 40 flagged transactions, 10 are confirmed fraud. What is precision?','25%','40%',0,'Precision is confirmed positives divided by all alerts, or 10 out of 40.'],
  [48,'Audit model fairness','Probability|Statistics|Model Evaluation|Fairness Testing','Two groups have equal accuracy. What could still differ?','False negative rates','Nothing',0,'Overall accuracy can conceal different error rates across groups.']
];

export const walks=scenarios.map(([id,title,route,question,a,b,correct,reason])=>({
  role:careers[id],title,path:route.split('|'),question,choices:[a,b],correct,reason
}));

export function walkLibrary(view, start){
  view.innerHTML=`<div class="walk-heading"><h1>Career Walks</h1>
    <button class="primary" id="shuffle">Surprise me</button></div>
    <div class="walk-intro"><img alt="" width="76" height="76">
    <p>Follow your companion through the map, then make a decision on the job.</p></div>
    <div class="walk-filters"></div><div class="walk-list"></div>`;
  view.querySelector('img').src=document.querySelector('#pet img').src;
  const filters=view.querySelector('.walk-filters');
  const list=view.querySelector('.walk-list');
  function show(family){
    const visible=walks.filter(w=>family===-1||w.role.family===family);
    filters.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',i===family+1));
    view.querySelector('#shuffle').onclick=()=>start(visible[Math.floor(Math.random()*visible.length)]);
    list.replaceChildren();
    for(const walk of visible){
      const button=document.createElement('button');
      button.innerHTML=`<span><small>${walk.role.name}</small><strong>${walk.title}</strong>
        <span>${walk.path.join(' → ')}</span></span><span>Walk →</span>`;
      button.onclick=()=>start(walk);
      list.append(button);
    }
  }
  ['All 20',...families].forEach((name,i)=>{
    const button=document.createElement('button');
    button.textContent=name;
    button.onclick=()=>show(i-1);
    filters.append(button);
  });
  show(-1);
}
