import {nearest} from './intelligence.mjs';

const cases = [
  {
    title:'The school fee deadline', supervisor:'Private wealth director',
    memo:'A client has $100,000 available and a $35,000 tuition payment due in six months. They want to invest everything in a five-year locked fund. What would you check first?',
    rows:[['Tuition due','$35,000'],['Cash reserve required','$15,000'],['Early redemptions','None']],
    paths:[
      ['Liquidity Management',['liquidity','cash reserve','withdrawal','tuition payment','สภาพคล่อง','เงินสด'],'The fund cannot be redeemed early. Protect the tuition payment and the reserve.'],
      ['Risk Profiling',['risk tolerance','investment horizon','risk appetite','ความเสี่ยง'],'The client tolerates volatility, but both cash commitments are fixed.']
    ],
    ask:'After ring-fencing both commitments, how much remains available in dollars?', answer:50000,
    math:'100,000 − 35,000 − 15,000 = 50,000.',
    choices:['Commit the full account now','Reserve the cash and review suitability before committing','Ignore the reserve because it is discretionary'], correct:1,
    reason:'The lock-up matters even when the client can tolerate losses.'
  },
  {
    title:'The earnings surprise',supervisor:'Head of research',
    memo:'An issuer reports a jump in earnings. Management wants us to raise our forecast. Which assumption would you challenge first?',
    rows:[['Reported profit','$120m'],['One-off property gain, net','$30m'],['Prior recurring profit','$100m']],
    paths:[
      ['Financial Accounting',['one time gain','one-off','recurring earnings','property','กำไรพิเศษ'],'The gain came from selling a building. There is no repeat transaction in the forecast.'],
      ['Equity Valuation',['valuation multiple','earnings forecast','target price','มูลค่า'],'The valuation model applies a fixed multiple to recurring earnings. Remove the asset sale first.']
    ],
    ask:'What recurring profit, in millions, should enter the model?',answer:90,math:'120 − 30 = 90 million.',
    choices:['Raise the forecast on headline profit','Assume the property sale repeats','Flag a 10% decline in recurring profit'],correct:2,
    reason:'Recurring profit fell from 100 to 90 million. The asset sale masked the decline.'
  },
  {
    title:'A rate shock before close',supervisor:'Rates desk lead',
    memo:'We hold a long bond position. Yields jump before the close. Which exposure would you check first?',
    rows:[['Position DV01','$1,200 per bp'],['Yield move','+15 bp'],['Loss limit','$15,000']],
    paths:[
      ['Fixed Income Risk',['duration','dv01','sensitivity','rate risk','ความไว'],'DV01 is quoted as a positive magnitude. Higher yields reduce the long position’s value.'],
      ['Yield Curve Analysis',['yield curve','parallel shift','curve shape','เส้นอัตรา'],'Assume the curve shift is parallel and ignore convexity for this first estimate.']
    ],
    ask:'Estimate the loss in dollars as a positive number.',answer:18000,math:'1,200 × 15 = 18,000.',
    choices:['Escalate the limit breach and review the hedge','Report a gain','Wait for another rate move'],correct:0,
    reason:'The estimated loss exceeds the limit by $3,000.'
  },
  {
    title:'Can we trust the backtest?',supervisor:'Systematic portfolio manager',
    memo:'A momentum strategy reports a Sharpe ratio of 2.3 before costs. The team wants a live trial. What would you investigate first?',
    rows:[['Universe','Current index members'],['Signal inputs','Quarter-end accounts'],['Execution','Same day at close'],['Daily turnover','180% of NAV'],['Cost per dollar traded','5 bp']],
    paths:[
      ['Transaction Cost Analysis',['transaction costs','trading costs','turnover','slippage','fees','ต้นทุน','ค่าธรรมเนียม'],'Daily turnover measures total traded value divided by NAV. Estimate the drag before we review the signal.'],
      ['Look-ahead Bias',['look ahead bias','future information','release date','publication','timing','ข้อมูลอนาคต'],'The accounts were released 45 days after quarter end. Lag the inputs, then include execution costs.'],
      ['Survivorship Bias',['survivorship bias','index members','delisted','universe','หุ้นที่ถูกถอด'],'Delisted names are missing. Rebuild historical membership and include trading costs in the rerun.']
    ],
    ask:'How many basis points of NAV does trading cost per day?',answer:9,math:'1.8 × 5 bp = 9 bp of NAV per day.',
    choices:['Use current constituents and add costs','Rebuild point-in-time inputs, lag releases and rerun net of costs','Keep the original backtest and raise the Sharpe threshold'],correct:1,
    reason:'The trial needs historical members, information available on each trade date and realistic execution costs.'
  },
  {
    title:'The misleading accuracy score',supervisor:'Model review lead',
    memo:'A team claims 99% accuracy for a fraud detector. Before a release, what would you investigate?',
    rows:[['Transactions','10,000'],['Actual fraud cases','100'],['Fraud cases detected','60'],['False alerts','60']],
    paths:[
      ['Class Imbalance',['class imbalance','rare fraud','base rate','majority','สัดส่วน'],'A model that always predicts legitimate would also report 99% accuracy. Focus on the detected fraud cases.'],
      ['Precision and Recall',['recall','precision','false negative','missed','ตรวจพบ'],'Forty fraud cases were missed. Use actual fraud cases as the denominator for recall.']
    ],
    ask:'What is the recall percentage?',answer:60,math:'60 ÷ 100 × 100 = 60%.',
    choices:['Review missed fraud and validate on a later time period','Release on the accuracy figure alone','Use false alerts as the recall denominator'],correct:0,
    reason:'The model misses 40% of fraud cases. Evaluate errors and drift before release.'
  }
];

export function simulation({view,role,saveResult,escape,skillLink}) {
  const scenario = cases[role.family];
  const {paths} = scenario;
  let branch, response, calculated, problem;
  const followUps = {
    'Look-ahead Bias': {
      ask:'The signal uses accounts published 45 days after quarter end. What is the minimum lag in days before these inputs are public?',
      answer:45, math:'The release occurs on day 45. Use the publication timestamp before scheduling the next trade.'
    },
    'Survivorship Bias': {
      ask:'The historical index held 500 names. Only 410 remain in the current universe. How many historical names would the test omit?',
      answer:90, math:'500 − 410 = 90 missing names. Restoring the historical membership avoids conditioning on survival.'
    }
  };
  view.innerHTML = `<a href="#role/${role.id}">${role.name}</a>
    <h1>${scenario.title}</h1><p>Career Simulator · Practice case · Synthetic data</p>
    <div class="split"><div class="paper"><strong>${scenario.supervisor}</strong><p>${scenario.memo}</p>
      <dl>${scenario.rows.map(([k,v])=>`<div class="pair"><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></div>
      <div id="decision" class="paper"></div></div>`;
  const panel = view.querySelector('#decision');
  function show(content) {
    panel.innerHTML=content;
    panel.querySelector('h2').tabIndex=-1;
    panel.querySelector('h2').focus({preventScroll:true});
    if (innerWidth<780) panel.scrollIntoView({block:'nearest'});
  }
  function start() {
    show(`<h2>1 / 3 · Your first check</h2>
      <form><label for="reply">Explain your approach in English or Thai</label>
      <textarea id="reply" required maxlength="600"></textarea>
      <p class="meta">A local text classifier suggests the closest case topic. You can correct its choice.</p>
      <button class="primary">Review my response</button></form>
      <div id="match"></div>`);
    panel.querySelector('form').onsubmit=event=>{
      event.preventDefault();
      response=panel.querySelector('textarea').value.trim();
      const match=nearest(response,paths.map(([name,examples])=>[name,[name,...examples]]));
      const suggestion=match.score>.22 ? match.label : null;
      const select=panel.querySelector('#match');
      select.innerHTML=`<p>${suggestion?'Closest topic: '+suggestion:'No confident match.'} Choose your follow-up.</p>`+
        paths.map(([name],i)=>`<button class="${name===suggestion?'selected':''}" data-path="${i}">${name}</button>`).join(' ');
      select.onclick=e=>{
        if (!e.target.dataset.path) return;
        branch=paths[e.target.dataset.path];
        calculation();
      };
      panel.querySelector('textarea').oninput=()=>select.replaceChildren();
    };
  }
  function calculation() {
    problem=followUps[branch[0]]||scenario;
    show(`<h2>2 / 3 · ${branch[0]}</h2><p>${branch[2]}</p>
      <form><label for="value">${problem.ask}</label>
      <input id="value" type="number" step="any" required><button class="primary">Check calculation</button></form>`);
    panel.querySelector('form').onsubmit=event=>{
      event.preventDefault();
      calculated=panel.querySelector('#value').valueAsNumber;
      show(`<h2>3 / 3 · Your recommendation</h2>
        <p>${calculated===problem.answer?'Correct.':'You entered '+calculated+'.'} ${problem.math}</p>
        ${scenario.choices.map((choice,i)=>`<button data-choice="${i}">${choice}</button>`).join('')}`);
      for (const button of panel.querySelectorAll('button')) button.onclick=()=>finish(Number(button.dataset.choice));
    };
  }
  function finish(choice) {
    const correct=choice===scenario.correct;
    const score=Number(correct)+Number(calculated===problem.answer);
    saveResult({role:role.id,skill:branch[0],score,calculation:calculated===problem.answer,decision:correct});
    show(`<h2>Practice review · ${score}/2</h2><p>You chose ${skillLink(branch[0])} after writing “${escape(response)}”.</p>
      <p>Calculation · ${calculated===problem.answer?'Correct':'Review needed'}<br>${problem.math}</p>
      <p>Decision · ${correct?'Correct':'Review needed'}<br>${scenario.reason}</p>
      <p>Only the calculation and decision are scored. Practice is recorded separately from completed courses.</p>
      <div class="tools"><a href="#whatif/${role.id}">Adjust my plan</a><a href="#plan">Practice history</a><button>Try again</button></div>`);
    panel.querySelector('button').onclick=start;
  }
  start();
}
