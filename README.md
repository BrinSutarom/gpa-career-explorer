# GPA Venture · Career Explorer V4

[**Try the live demo**](https://brinsutarom.github.io/gpa-career-explorer/) · [Play 20 Career Walks](https://brinsutarom.github.io/gpa-career-explorer/dist/#walks) · [Explore the Knowledge Map](https://brinsutarom.github.io/gpa-career-explorer/dist/#map/Backtesting)

**A career and learning platform for students exploring finance and applied AI.**

A student can start with a course they have taken, see which jobs use that knowledge, and decide what to study next. GPA brings job descriptions, coursework, skill relationships and practice cases into one workspace. Atlas, a conversational companion, helps students move between them.

## Try Atlas in one minute

1. Open [Career What-if](https://brinsutarom.github.io/gpa-career-explorer/dist/#whatif/12) and select **Testing a Trading Signal**. With an empty profile and only that course selected, coverage reaches **48%**.
2. Click the percentage or ask Atlas **“เลขนี้มาจากไหน?”** Follow the calculation back to a quoted job requirement.
3. Open the posting and ask **“Backtesting อยู่ตรงไหน?”** Atlas points to the exact phrase.
4. Try a [guided career walk](https://brinsutarom.github.io/gpa-career-explorer/dist/#walks) and make a decision at the destination.

The public prototype uses browser-side rules and synthetic data covering **50 careers and 1,500 postings**. Atlas remembers recent visits on this device. Use **Clear history** to reset chat memory.

[System workflow, AI architecture and performance targets](docs/architecture.md) · [Dataset and provenance](data/README.md)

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

## Future plan

The proposed pilot adds an institution-hosted Thai–English language model to interpret unfamiliar course titles and follow-up questions. GPA will continue to compute the numbers and link each explanation to evidence.

[Data collection, model training and token cost plan](docs/architecture.md#4-future-plan)
