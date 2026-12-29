# GPA Venture · System workflow and AI architecture

[Try the demo](https://brinsutarom.github.io/gpa-career-explorer/dist/#whatif/12) · [Explore 20 guided scenarios](https://brinsutarom.github.io/gpa-career-explorer/dist/#walks) · [Project overview](../README.md)

**Student question — “Why does one elective bring my coverage to 48%?”**

GPA connects a student’s coursework to the language employers use. Atlas shows the calculation, points to supporting evidence and lets the student try a different plan.

## 1. System workflow and key features

```mermaid
flowchart LR
  Jobs[Job postings] --> Evidence[Quoted skill matches]
  Evidence --> Role[Career profile]
  Study[Course records] --> Review[Student review]
  Review --> Plan[What-if comparison]
  Role --> Plan
  Plan --> Map[Knowledge Map]
  Map --> Case[Practice case]
  Case --> Plan
```

| Student action | What GPA shows |
| --- | --- |
| Explore a role | Skill frequency and links to individual job descriptions |
| Review a transcript | Suggested course matches and completion status for confirmation |
| Try an elective | A comparison of current and projected coverage across careers |
| Ask Atlas | A short explanation anchored to the relevant number, passage or control |
| Practise | A guided walk, a decision and feedback, with a link back to planning |

### Follow one result back to its source

On a fresh profile, open [Quantitative Researcher](https://brinsutarom.github.io/gpa-career-explorer/dist/#whatif/12), choose **Testing a Trading Signal** alone and click the percentage.

| Skill newly covered by QF402 | Matching postings for this role |
| --- | ---: |
| Survivorship Bias | 21 |
| Model Evaluation | 20 |
| Backtesting | 19 |
| **Total new skill mentions** | **60** |

The 31 simulated postings contain 125 distinct posting–skill pairs. A repeated skill in one posting counts once. The projected share is **60 ÷ 125 = 48%**. This measures exposure to topics. It does not estimate hiring probability or proficiency.

Open [SIM-JOB-012](https://brinsutarom.github.io/gpa-career-explorer/dist/#opening/SIM-JOB-012) to inspect one of the 19 matches. The word **backtest** in “Explain how you prevent future information from entering a strategy backtest.” links to Backtesting.

## 2. AI architecture

### Running today · browser prototype

```mermaid
flowchart TD
  A[1,500 synthetic postings] --> B[Phrase matching and source offsets]
  B --> C[Role weights and skill graph]
  D[Confirmed courses and trial selections] --> E[Coverage calculator]
  C --> E
  F[Question and recent selection] --> G[Atlas rules]
  E --> G
  G --> H[Target and explanation steps]
  H --> I[Scroll, highlight and animate]
```

The browser already knows which row was clicked, which courses are checked and where the supporting text lives. Atlas can point to those elements without a screen capture. English career search uses TF–IDF. Course matching uses codes, aliases and character similarity. Chat and profile state stay in browser storage.

### Proposed pilot · institution-hosted language model

```mermaid
flowchart TD
  Sources[Approved employer and university feeds] --> Parse[Parse, redact and version]
  Parse --> Store[PostgreSQL and pgvector]
  UI[Question and selected object IDs] --> API[FastAPI orchestrator]
  API --> Model[Local Thai-English LLM via vLLM]
  Model --> Tools[Retrieval, graph and calculation tools]
  Store --> Tools
  Tools --> Check[Validate evidence, numbers and allowed actions]
  Check --> UI2[Atlas explanation or clarification]
```

The model would interpret a question and propose tool calls. GPA would calculate results, verify source references and resolve approved targets on the current page. An ambiguous question would trigger a clarification. Saving a plan would stay under student control.

## 3. Performance and evaluation

**Prototype checks on synthetic data**

- All 20 walks have valid graph edges and a relevant posting at the destination.
- The fixture contains 6,292 evidence spans. Tests check each quote and highlight against its original description.
- An exploratory course-title check matched four familiar titles, missed three paraphrases and left one ambiguous title unresolved. The eight examples illustrate a failure mode and are too few to estimate accuracy.

[Inspect the data](../data/README.md) · [Run the checks](../README.md#run-locally)

**Proposed pilot targets** — the language model has yet to be evaluated.

| Measure | Target | How to score |
| --- | ---: | --- |
| Skill extraction | F1 ≥ 85% | Exact skill spans against expert labels |
| Taxonomy mapping | ≥ 90% | Correct top choice across all labelled cases |
| Transcript accuracy | ≥ 95% | Rows with correct code, title and status |
| Course relevance | Precision@5 ≥ 80% | Expert-approved courses among the first five |
| Screen targeting | ≥ 95% | Correct target across 200 labelled questions |
| Guided completion | ≥ 90% | Students completing the assigned task unaided |
| Numerical accuracy | ≥ 99% | Answers matching the calculator and rounding rule |
| Evidence attribution | ≥ 95% | Claims supported by the cited source passage |
| Review time | ≥ 70% reduction | Median time versus manual review on matched tasks |
| Response time | ≤ 3 seconds | Median time to first visible answer on pilot hardware |

Compare the same held-out cases across today’s rules, a standalone model and a model with retrieval and tools. Report sample sizes, uncertainty, language, scanned versus digital inputs and cases sent for review. Record hardware, concurrent users and p95 latency alongside medians.

## 4. Future plan

**Months 1–2 · Collect and label.** Seek two university partners and employer participation. Aim for 1,000 licensed postings, 300 syllabi and 100 de-identified transcripts. Separate service consent from training permission. Keep originals in access-controlled storage with deletion schedules. Have two reviewers label evidence, skill IDs and ambiguous cases, then resolve disagreements.

**Months 3–4 · Specialize.** Deduplicate and split data 70/15/15 by source and template to reduce leakage. Evaluate a multilingual 7–9B model with retrieval. If repeat errors remain, train a LoRA adapter on reviewed training examples and select it on validation results. Keep the test set sealed.

**Months 5–6 · Pilot and reduce cost.** Route exact calculations and navigation directly to tools. Send only relevant IDs, short evidence excerpts and a compact conversation summary to the model. Cache versioned public evidence, run animations in the browser and measure quality after each optimization.

Track input and output tokens, GPU seconds, latency and **cost per successful guided task**. Divide serving costs for the measurement window by completed tasks. Compare against a full-context baseline at the same workload and quality threshold before claiming savings.
