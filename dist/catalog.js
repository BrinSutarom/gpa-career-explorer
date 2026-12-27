const families=['Wealth & Family Office','Investment Professional','Capital and Debt Market Specialist','Quant Skill','AI / ML Professional'];
const topics=[
['Financial Planning','Identify household goals and prepare a cash flow plan.'],
['Risk & Return','Compare volatility and drawdowns across assets.'],
['Asset Allocation','Assign portfolio weights to meet liquidity and risk objectives.',[0,1]],
['Portfolio Construction','Build a diversified portfolio under investment constraints.',[2]],
['Investment Policy Statement','Translate client objectives into portfolio limits.',[0,2]],
['Family Governance','Define decision rights in a family investment committee.',[4]],
['Estate Planning','Map beneficiaries and succession objectives.',[0]],
['Retirement Planning','Model income needs and retirement cash flows.',[0,1]],
['Financial Accounting','Interpret financial statements and reconcile cash flow.'],
['Equity Valuation','Estimate enterprise value from operating forecasts.',[8]],
['Investment Research','Develop an investment thesis supported by evidence.',[9]],
['Portfolio Attribution','Explain returns by allocation and security selection.',[3]],
['Fixed Income','Price bond cash flows and estimate duration.'],
['Credit Analysis','Evaluate issuer leverage and repayment capacity.',[8,12]],
['Debt Capital Markets','Compare issuance structures and borrowing costs.',[12,13]],
['Derivatives Pricing','Value contingent cash flows under model assumptions.',[1,16]],
['Statistics','Estimate uncertainty and interpret regression results.'],
['Python','Clean data and automate repeatable analysis.'],
['Financial Time Series','Evaluate serial dependence in market data.',[16,17]],
['Backtesting','Test a trading signal with chronological evaluation.',[18]],
['SQL','Query and aggregate relational data.'],
['Machine Learning','Validate predictive models out of sample.',[16,17]],
['Model Monitoring','Track model performance and distribution shifts.',[21]],
['Liquidity Management','Forecast liquidity needs under stressed conditions.',[0,12]],
['Fund Selection','Assess a fund mandate, fees and portfolio exposures.',[2,11]],
['Market Microstructure','Analyse spreads, execution and liquidity.',[1,16]],
['Data Engineering','Build reliable pipelines for market data.',[17,20]],
['Scenario Analysis','Estimate portfolio impact under alternative assumptions.',[1,3]],
['AI Evaluation','Evaluate accuracy and failure modes on a validation set.',[21]],
['Structured Products','Decompose payoff profiles and issuer risks.',[12,15]]
];
const roles=[
['Financial Planner',0,[0,7,6,2],'Build a household financial plan.'],['Wealth Advisor',0,[2,4,24,0],'Explain portfolio choices to a client.'],['Family Office Management',0,[5,4,23,2],'Coordinate liquidity, governance and family investments.'],['Private Investment Advisor',0,[4,24,3],'Review investment proposals against client objectives.'],
['Investment Analyst',1,[8,9,10],'Research issuers and present investment cases.'],['Portfolio Analyst',1,[3,11,2,16],'Explain portfolio exposures and performance.'],['Fund Analyst',1,[24,11,10],'Compare fund managers and investment mandates.'],['Multi-Asset Analyst',1,[2,27,18],'Evaluate asset classes and allocation scenarios.'],
['Credit Analyst',2,[13,8,12],'Assess issuer credit quality.'],['DCM Analyst',2,[14,13,12],'Evaluate corporate funding alternatives.'],['Rates Analyst',2,[12,18,15],'Analyse rates and bond sensitivity.'],['Structuring Analyst',2,[29,15,27],'Design and evaluate investment payoffs.'],
['Quantitative Researcher',3,[16,17,18,19],'Research signals and evaluate their performance.'],['Quantitative Developer',3,[17,26,15],'Implement research and pricing tools.'],['Risk Manager',3,[27,16,23],'Stress test portfolios and monitor exposures.'],['Algorithmic Trader',3,[25,19,17],'Evaluate trading signals and execution.'],
['Financial Data Scientist',4,[21,16,18],'Develop predictive models using financial data.'],['ML Engineer',4,[22,21,26],'Deploy and monitor machine learning systems.'],['Market Data Engineer',4,[20,26,17],'Deliver reliable datasets to investment teams.'],['AI Research Analyst',4,[28,21,10],'Evaluate AI tools for investment research.']
];
const firms=['Aster','Banyan','Cedar','Elm','Finch','Harbor','Meridian','North','Orchid','Vale'].flatMap(n=>['Capital','Advisory','Securities','Analytics'].map(s=>n+' '+s));
const jobs=Array.from({length:300},(_,i)=>({id:i+1,r:i%roles.length,firm:firms[(i*7+Math.floor(i/20))%40],city:['Bangkok','Singapore','Chiang Mai'][Math.floor(i/20)%3],type:['Internship','Graduate','Analyst programme'][Math.floor(i/60)%3]}));
const aliases={Python:['programming in python'],Statistics:['probability and statistics','statistical inference'], 'Portfolio Construction':['portfolio theory'], 'Asset Allocation':['จัดสรรสินทรัพย์','จัดพอร์ต'], 'Financial Accounting':['การบัญชีการเงิน'],'Fixed Income':['ตราสารหนี้']};
const applications=Array.from({length:3000},(_,i)=>({job:i%2===0?1+(Math.floor(i/2)%24):25+(Math.floor(i/2)%276),score:i%2===0?(Math.floor(i/24)*7+i)%4:null}));
