// The first 20 identifiers preserve the original career links.
export const families = ['Wealth & Family Office','Investment Professional','Capital and Debt Markets','Quantitative Finance','AI & Machine Learning'];
const definitions = `0|Financial Planner|Build a household cash-flow plan for a family with two children|model a change in school fees|Financial Planning,Retirement Planning,Education Planning,Insurance Needs Analysis,Cash Flow Forecasting
0|Wealth Advisor|Prepare investment reviews for business owners|explain a change in risk appetite|Client Communication,Risk Profiling,Asset Allocation,Client Discovery,Investment Suitability
0|Family Office Management|Consolidate assets across family trusts|trace distributions to custodian records|Family Governance,Reconciliation,Trust Administration,Consolidated Reporting,Capital Call Planning
0|Private Investment Advisor|Compare discretionary mandates for private clients|flag breaches of client restrictions|Investment Policy Statement,Fund Selection,Portfolio Construction,Client Reporting,Mandate Review
1|Investment Analyst|Update earnings estimates for listed consumer stocks|defend a revised target price|Equity Valuation,Financial Accounting,Investment Research,DCF Valuation,Earnings Forecasting
1|Portfolio Analyst|Explain the return gap against an equity index|separate allocation effects from stock selection|Portfolio Attribution,Portfolio Risk,Tracking Error,Exposure Analysis,Benchmark Selection
1|Fund Analyst|Review external managers for a fund platform|challenge a manager’s valuation assumptions|Fund Due Diligence,Fund Selection,Manager Research,Fee Analysis,Style Analysis
1|Multi-Asset Analyst|Compare regional portfolios through inflation shocks|explain changes in cross-asset correlations|Asset Allocation,Scenario Analysis,Portfolio Construction,Macro Research,Regime Analysis
2|Credit Analyst|Assess a corporate borrower ahead of refinancing|stress the interest coverage ratio|Credit Analysis,Financial Accounting,Covenant Analysis,Recovery Analysis,Debt Capacity
2|DCM Analyst|Compare funding alternatives for a new bond issue|update the spread table after book building|Debt Capital Markets,Fixed Income,Issuance Pricing,Book Building,Prospectus Review
2|Rates Analyst|Track local government bond curves|estimate the impact of a parallel rate shock|Yield Curve Analysis,Fixed Income Risk,Fixed Income,Duration Hedging,Curve Construction
2|Structuring Analyst|Design payoff illustrations for structured notes|check barrier events against a term sheet|Structured Products,Derivatives Pricing,Derivatives,Payoff Analysis,Barrier Options
3|Quantitative Researcher|Test a momentum signal on a point-in-time universe|measure the effect of turnover on returns|Statistics,Python,Backtesting,Survivorship Bias,Model Evaluation
3|Quantitative Developer|Build reproducible pricing services for the trading desk|profile latency under a market replay|C++,Python,Data Engineering,Parallel Computing,Numerical Methods
3|Risk Manager|Stress portfolio limits under adverse market moves|investigate the largest daily exceptions|Portfolio Risk,Scenario Analysis,Liquidity Management,Value at Risk,Expected Shortfall
3|Algorithmic Trader|Replay order flow to compare execution policies|trace missed fills to queue position|Market Microstructure,Execution Analysis,Backtesting,Order Routing,Slippage Analysis
4|Financial Data Scientist|Estimate delinquency from loan payment histories|check the model on a later vintage|Regression,Statistics,Machine Learning,Feature Engineering,Missing Data Analysis
4|ML Engineer|Deploy financial document classifiers|trace production drift to its source|Machine Learning,Model Monitoring,Model Evaluation,Model Deployment,Inference Optimization
4|Market Data Engineer|Maintain intraday quote pipelines|locate gaps after a vendor restart|Data Engineering,SQL,Market Data Analysis,Stream Processing,Data Lineage
4|AI Research Analyst|Evaluate language models on earnings transcripts|inspect unsupported claims against filings|AI Evaluation,Investment Research,Experimental Design,Prompt Evaluation,Document Retrieval
0|Estate Planning Associate|Map ownership across family entities|review beneficiary changes with legal counsel|Estate Planning,Succession Planning,Ownership Mapping,Beneficiary Review,Trust Structures
0|Retirement Specialist|Model retirement income over several decades|assess the effect of a delayed pension|Retirement Planning,Annuity Analysis,Longevity Risk,Pension Modelling,Withdrawal Planning
0|Private Banking Associate|Prepare client onboarding files|resolve gaps in source-of-funds documentation|Client Onboarding,Identity Verification,Client Communication,Account Documentation,Source of Wealth Review
0|Philanthropy Advisor|Plan annual grants for a family foundation|compare grant outcomes across programmes|Grant Evaluation,Impact Measurement,Endowment Planning,Donor Reporting,Charity Research
0|Wealth Operations Analyst|Reconcile private client accounts with custodian statements|track missing cash distributions|Reconciliation,Spreadsheets,Cash Matching,Asset Servicing,Settlement Controls
0|Wealth Product Analyst|Compare investment products for a private bank|check fee disclosures against approved terms|Product Governance,Product Screening,Fee Disclosure,Product Suitability,Distribution Analysis
1|Stewardship Analyst|Review issuer disclosures ahead of shareholder meetings|prepare a vote recommendation|Corporate Governance,Proxy Research,Issuer Engagement,Board Analysis,ESG Reporting
1|Investment Operations Associate|Resolve trade settlement breaks across custodians|verify corporate action entitlements|Reconciliation,Trade Settlement,Corporate Actions,Position Control,Trade Confirmation
1|Private Equity Analyst|Screen acquisition opportunities in regional healthcare|model an exit at a lower multiple|LBO Modelling,Deal Screening,Exit Analysis,Transaction Comparables,Commercial Due Diligence
1|Real Estate Analyst|Underwrite income-producing properties|stress occupancy assumptions for a refinancing|Lease Analysis,Property Valuation,Cap Rate Analysis,Occupancy Forecasting,Real Estate Modelling
1|Portfolio Manager|Review active allocations against mandate constraints|present rebalancing trades to the committee|Portfolio Construction,Asset Allocation,Portfolio Optimization,Rebalancing,Risk Budgeting
1|Investment Banking Analyst|Prepare acquisition materials for corporate clients|review a merger model before the client meeting|Merger Modelling,Accretion Analysis,Deal Execution,Pitchbook Preparation,Synergy Analysis
2|Credit Portfolio Risk Analyst|Monitor borrower migrations in a loan book|diagnose sector concentration changes|Credit Analysis,SQL,Rating Migration,Concentration Risk,Default Modelling
2|FX Strategist|Study currency carry across Asian markets|compare hedged and unhedged returns|FX Forwards,Currency Hedging,Carry Analysis,Balance of Payments,Macro Forecasting
2|Treasury Analyst|Project the daily cash position across currencies|identify a funding shortfall before settlement|Liquidity Management,Cash Management,Funding Analysis,Treasury Operations,FX Exposure
2|Syndicated Loans Analyst|Review loan terms for corporate borrowers|compare lender allocations across facilities|Loan Syndication,Facility Structuring,Term Sheet Review,Loan Documentation,Lender Reporting
2|Fixed Income Trader|Monitor liquidity around bond auctions|compare dealer quotes and executed prices|Bond Pricing,Inventory Management,Spread Trading,Auction Analysis,Trade Capture
2|Derivatives Analyst|Validate swap cash flows against counterparties|reprice a position after an unexpected reset|Swap Pricing,Collateral Management,Counterparty Risk,Option Greeks,Discount Curves
3|Market Microstructure Researcher|Estimate fill probability from order book events|test the sensitivity to timestamp alignment|Market Microstructure,Execution Analysis,Experimental Design,Order Book Analysis,Market Impact
3|Quantitative Risk Analyst|Estimate losses from correlated shocks|validate tail assumptions on stressed dates|Monte Carlo Simulation,Copula Modelling,Tail Risk,Stress Testing,Correlation Analysis
3|Systematic Portfolio Analyst|Construct factor portfolios within trading limits|compare turnover under alternative constraints|Factor Investing,Portfolio Optimization,Transaction Cost Analysis,Factor Neutralization,Constraint Modelling
3|Volatility Researcher|Fit implied volatility surfaces for listed options|inspect unstable short-dated quotes|Volatility Modelling,Surface Calibration,Options Data,Stochastic Processes,Implied Volatility
3|Model Validation Analyst|Replicate model outputs independently|document weaknesses in parameter choices|Model Validation,Sensitivity Analysis,Parameter Estimation,Model Governance,Challenger Models
3|Time Series Researcher|Forecast intraday market activity|compare rolling estimates across trading sessions|Financial Time Series,Stationarity Testing,Time Series Forecasting,Autocorrelation Analysis,Seasonal Adjustment
4|Forward Deployed Engineer|Integrate an investment workflow at a client site|debug mismatched client records|TypeScript,Python,API Integration,Entity Resolution,Workflow Design
4|NLP Engineer|Extract risk disclosures from annual reports|inspect errors on bilingual filings|Text Classification,Named Entity Recognition,Tokenization,Semantic Search,Language Modelling
4|Fraud Data Scientist|Detect unusual transfer patterns|investigate false positives with operations|Anomaly Detection,Graph Analytics,Precision and Recall,Class Imbalance,Fraud Analytics
4|AI Product Analyst|Measure adoption of a research assistant|review user feedback after a release|Product Analytics,Experiment Design,User Research,Metric Design,Funnel Analysis
4|Responsible AI Analyst|Review automated credit decisions for bias|trace disputed predictions to input fields|Fairness Testing,Explainable AI,AI Governance,Data Privacy,Audit Documentation
4|Analytics Engineer|Build reporting tables from transaction feeds|reconcile dashboard totals with source records|SQL,Data Modelling,Data Quality,Pipeline Testing,Dashboard Design`;

export const careers = definitions.split('\n').map((line, id) => {
  const [family, name, task, check, skills] = line.split('|');
  return { id, family: Number(family), name, task, check, skills: skills.split(',') };
});
export const foundations = [
  ['Financial Planning','Risk & Return','Client Communication','Excel'],
  ['Financial Accounting','Risk & Return','Investment Research','Excel'],
  ['Financial Accounting','Fixed Income','Risk & Return','Excel'],
  ['Statistics','Python','Financial Time Series','Regression'],
  ['Statistics','Python','SQL','Machine Learning']
];
export const pilotCareers = [4,5,26,0,24,1,10,11,9,8,32,12,38,13,17,44,16,27,7,6];
export const vocabulary = [...new Set([...foundations.flat(), ...careers.flatMap(role => role.skills), 'R', 'Probability', 'Look-ahead Bias'])];
export function careerFor(id, title) {
  const original = pilotCareers[Number(id.slice(8)) - 1];
  return careers[original] ?? careers.find(role => title.startsWith(role.name));
}
