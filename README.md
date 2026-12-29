# GPA Venture · Career Explorer V3

[**Try the live demo**](https://brinsutarom.github.io/gpa-career-explorer/) · [Play 20 Career Walks](https://brinsutarom.github.io/gpa-career-explorer/dist/#walks) · [Explore the Knowledge Map](https://brinsutarom.github.io/gpa-career-explorer/dist/#map/Backtesting)

**A career and learning platform for students exploring finance and applied AI.**

A student can start with a course they have taken, see which jobs use that knowledge, and decide what to study next. GPA brings job descriptions, coursework, skill relationships and practice cases into one workspace. Atlas, a conversational companion, helps students move between them.

## How it works

1. **Explore a role.** Search 50 career profiles and filter 1,500 simulated job postings. Open a posting to see the exact passage behind each skill match.
2. **Connect coursework to skills.** Review transcript matches in My Profile. Follow prerequisites, related courses and jobs on the interactive Knowledge Map.
3. **Compare choices.** What-if estimates how an elective changes coverage of skills mentioned in the selected role's postings. Save courses to the planner and practise with a career simulation.
4. **Ask Atlas.** Click the bull in the lower right. Ask “How do I get from Python to Backtesting?” and select **Show my path**. Atlas walks through Financial Time Series and links to relevant jobs. Ask about a single semester to explore a course recommendation.

## Where specialized AI fits

The product direction is a **domain-specialized career assistant** with a friendly interface and a shared knowledge base. A future LLM would interpret ambiguous course titles and follow-up questions, call the platform's search and planning tools, and explain recommendations with evidence from the underlying records.

V3 is a working local prototype. Atlas uses rules, recent visits and graph traversal. Career search uses TF–IDF, skill extraction uses curated phrases, and elective ranking uses marginal skill coverage. The prototype runs without an API key. Chat history and profile changes stay in browser storage. Use **Clear history** in Atlas to reset its memory.

The included data is synthetic. Coverage estimates describe this sample only. [Data format and provenance](data/README.md)

## Run locally

From the repository root, serve the project with Python 3 so the browser can load the raw JSONL files.

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

Open the [Career Explorer](http://127.0.0.1:4173/dist/) or [Knowledge Map](http://127.0.0.1:4173/dist/#map/Backtesting).

Validate the fixtures and run the tests with Node.js 24.

```sh
node scripts/check-raw.mjs
node --test scripts/*.test.mjs
```
