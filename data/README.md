# GPA Venture Career Explorer raw data

The data is synthetic. It represents the input to the V3 pipeline. Each JSONL line is one posting, document, course offering, or assessment attempt. Employer names and student references are fictional. All capture timestamps are fixture metadata and all source URLs are null.

Run `node scripts/check-raw.mjs` from the project root. Node 24 was used. The check reads the files in place and has no package dependencies.

## Fixture files

| File | Contents |
| --- | --- |
| `raw/synthetic/job-postings.jsonl` | 1,500 finance and applied AI postings across six cities, including the original 20 records. Contains employer wording, free-text locations, job descriptions and some optional timing and work arrangement fields. |
| `raw/synthetic/education-documents.jsonl` | Curriculum, transcript and syllabus text in Thai and English. Covers a reused course code across institutions, an ambiguous special-topics course, a withdrawn course and a redacted institution. |
| `raw/synthetic/course-offerings.jsonl` | Partner-style course descriptions and delivery details. |
| `raw/synthetic/assessment-attempts.jsonl` | One row per attempt, with qualifier cohorts of 30 and 29, tied scores, a retake, a withdrawal, practice and an alternate test version. |

Each row has `schemaVersion`, `synthetic`, `source`, and `payload`. Source provides channel, external ID, original URL where applicable, and capture time. The synthetic channels simulate acquisition routes and do not claim to match specific vendor payloads.

For real feeds, retain the permitted original payload in restricted storage. Keep capture time distinct from publication and update times. Keep provider IDs scoped to the board or institution, save versions when the content changes, and preserve unknown fields as missing. Parsed records, skill mappings, source evidence offsets, and computed counts belong downstream. Thai Buddhist Era year conversion belongs in parsing so raw source strings survive intact.

## Real inputs to acquire

| Input | Candidate source and expected raw record | Project status |
| --- | --- | --- |
| Job postings | Begin with an employer partner's approved CSV/JSON export or submissions through GPA. Greenhouse and Lever provide documented job board endpoints for employer-specific postings. Import through an agreed employer board with permission for the intended storage and display. | No real export included. The handoff mentions 138 quant postings from 18 firms. Verify with the original rows, capture dates and source rights before use. |
| Curriculum and syllabus | University partner or registrar export. Each record needs institution, programme, curriculum version and course code. Keep the original syllabus and its outcomes text. | No partner curriculum imported. |
| Transcript | A student-controlled upload. Record consent and minimize retained student fields. Keep private originals out of this workspace and source control. Use an approved restricted document store for pilot data. | Examples contain educational rows only and grant no external AI consent. |
| Partner courses | GPA or a partner's catalog export with provider, offering identifier and edition or effective date. | No real course offering imported. |
| Assessment attempts | GPA backend or authorized provider export keyed by pseudonymous student, requisition, cycle, assessment version and scoring policy. | No real student results imported. |

[Greenhouse Job Board API](https://docs.greenhouse.io/job-board.html) · [Lever Postings API](https://github.com/lever/postings-api)

## Local setup

The V2 baseline is in `dist/`. Open `dist/index.html` through a local static server, for example `python3 -m http.server 4173 --bind 127.0.0.1` from the project root, then navigate to `http://127.0.0.1:4173/dist/`. Open `http://127.0.0.1:4173/dist/#jobs` for the Job Portal. It imports the job JSONL directly from the project root over HTTP. The Explorer, Map, What-if and Planner share this catalog. The 50 career profiles and sample courses live in `dist/pathways.mjs` and `dist/intelligence.mjs`. Numeric legacy posting URLs and the separate V2 recruitment demo retain the historical fixtures.

The 1,480 additional JDs use seeded combinations of role-specific responsibilities, requirements and synthetic firms. The expansion script accepts only the original 20-row file. The 1,500 rows already in the workspace need no generation step. These fixtures exercise navigation and retrieval. Their distribution reflects design choices, so they cannot establish market trends or model quality.

Use `#import` to confirm completed coursework, `#map/Backtesting` to inspect connections, `#whatif/12` to try electives and `#sim/12` to try the quant case. English goal matching uses TF–IDF fitted locally on the loaded descriptions. The elective recommender maximizes marginal coverage greedily. Five practice cases use local character-trigram similarity and a scripted scoring rubric. Profile and planner changes persist in browser storage on this origin.

The importer preserves each original posting and derives a searchable record. Location facets use the fixture’s `city, region` format or a single location value for both facets. Work arrangement uses the wording when present, with an explicit “Not specified” option. Skill matching uses a small curated keyword and phrase vocabulary. Evidence stores exact character ranges in `payload.descriptionText` so the UI can quote and highlight the source. This stage uses no model or external service.

Run `node --test scripts/job-catalog.test.mjs` to check import, filtering and evidence offsets.

Impeccable 4.13.20 is installed as a project-local Codex skill in `.agents/skills/impeccable`, from upstream commit `a6ee310ec2cd7dd51334d47a111dd25fc38ecdef`. The project-local copy uses no design hook. [Impeccable](https://github.com/pbakaus/impeccable)
