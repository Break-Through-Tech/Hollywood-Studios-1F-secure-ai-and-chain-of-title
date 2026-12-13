# Hollywood Studios — Profile Auto-Population

A member-controlled prototype that turns supplied biographies, résumé documents, and credit lists into editable professional profile suggestions. Developed with **Hollywood Studios** through **Break Through Tech AI Studio**, the project establishes an interpretable extraction baseline and a reproducible evaluation workflow.

**Status:** local development prototype; no production profile database is connected. Documentation and evaluation assets are published on `main`; the evaluated application is available on `kate` at commit `a96256f` ([implementation](https://github.com/Break-Through-Tech/Hollywood-Studios-1F-secure-ai-and-chain-of-title/tree/a96256f8197066aa9874499f2d1050ec1cfe92a4)). Source links below point to that evaluated revision. Follow the branch-switch step in setup to run it.

## Contents

- [Team members](#team-members)
- [Project highlights](#project-highlights)
- [Setup and installation](#setup-and-installation)
- [Project overview and business value](#project-overview-and-business-value)
- [Data exploration and preparation](#data-exploration-and-preparation)
- [Technical approach](#technical-approach)
- [Code highlights](#code-highlights)
- [Results and key findings](#results-and-key-findings)
- [Discussion and reflection](#discussion-and-reflection)
- [Recommendations and next steps](#recommendations-and-next-steps)
- [License](#license)
- [References and acknowledgments](#references-and-acknowledgments)

## Team members

| Member | GitHub | Contributions |
|---|---|---|
| Ryan Lyncee | [@ryanlyn29](https://github.com/ryanlyn29) | Extraction evaluation CLI, whole-entry scoring, per-field metrics and coverage reporting, and evaluator tests. |
| Emily Hsu | [@hsu-emily](https://github.com/hsu-emily) | Member input and document extraction foundation; shared suggestion schema and identity helpers; synthetic labeled cases, fictional profile fixtures, and associated validation and interface tests. |
| Kate Lu | [@katelu1](https://github.com/katelu1) | Rule-based structured field extraction; editable suggestion review and session-local saving; full-dataset extractor evaluation integration, extractor/review tests, and development JSON inspection. |
| Zeynep Bezeklioglu | [@zeynepbezeklioglu](https://github.com/zeynepbezeklioglu) | Project documentation; communication of architecture, workflow, and business use cases; final presentation delivery, recommendations, and future development priorities. |

Implementation attribution follows repository commits; presentation and communication contributions reflect team-confirmed context. These descriptions recognize complementary work rather than treating commit counts as a complete record of collaboration.

## Project highlights

- Built a permission-confirmed input flow for biographies, separate credits, and PDF/DOCX résumés, with document validation and editable suggestions.
- Defined eight shared profile field categories and 30 manually labeled synthetic cases covering role distinctions, ambiguous titles, conflicting years, and unsupported-claim traps.
- Evaluated the actual deterministic extractor on **30/30 cases**: **65.60% precision, 38.68% recall, and 48.66% F1**, identifying credit and narrative extraction as the largest gaps.
- Verified **222 passing tests across 10 test files**, plus successful build and type checks; the review-before-save workflow is intended to reduce manual entry while retaining member control.

## Setup and installation

### Prerequisites

Use Git, npm, and **Node.js 22.17.0 or a newer compatible Node 22 release**. Verification used Node 22.17.0 and npm 11.11.0. Vitest requires Node `^22.12.0 || ^24.0.0 || >=26.0.0`; evaluation scripts also use Node's experimental TypeScript stripping. Other compatible versions have not been verified here. No Python runtime or model service is required.

```sh
git clone https://github.com/Break-Through-Tech/Hollywood-Studios-1F-secure-ai-and-chain-of-title.git
cd Hollywood-Studios-1F-secure-ai-and-chain-of-title
# Until the implementation is integrated into main:
git switch kate
npm ci
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`). `npm ci` installs versions from the committed lockfile. No environment variables, credentials, paid integrations, or external AI inference are needed. [.env.example](https://github.com/Break-Through-Tech/Hollywood-Studios-1F-secure-ai-and-chain-of-title/blob/a96256f8197066aa9874499f2d1050ec1cfe92a4/.env.example) contains reserved LLM settings for future work; they are unused by the current extractor. Do not commit credentials.

### Try the prototype

1. Select **Empty professional sections** (Marisol Teague) or **Fully populated, manually edited** (Sir Julian Ashcombe). These fictional fixtures represent the client scenarios without exposing real member profiles.
2. Open **Populate Profile**. Paste a biography and/or credit list, or upload a text-bearing PDF/DOCX résumé. Use [case 01's biography](https://github.com/Break-Through-Tech/Hollywood-Studios-1F-secure-ai-and-chain-of-title/blob/a96256f8197066aa9874499f2d1050ec1cfe92a4/data/eval/cases/01-director-empty-profile/bio.txt) or [case 07's credits](https://github.com/Break-Through-Tech/Hollywood-Studios-1F-secure-ai-and-chain-of-title/blob/a96256f8197066aa9874499f2d1050ec1cfe92a4/data/eval/cases/07-imdb-style-credit-list/credits.txt) as fictional pasted inputs. The [case 03 résumé text](https://github.com/Break-Through-Tech/Hollywood-Studios-1F-secure-ai-and-chain-of-title/blob/a96256f8197066aa9874499f2d1050ec1cfe92a4/data/eval/cases/03-producer-resume-ep-vs-producer/resume.txt) illustrates the section layout for a document-upload example; `.txt` itself is not an accepted upload format.
3. Confirm permission to use the materials, then submit. Optional LinkedIn/IMDb links are references only and are never fetched.
4. Inspect the extracted JSON, edit suggestions, and uncheck entries you do not want. Save selected entries to view the session-local result.

Saving updates React state only. It does not merge entries into the displayed fixture, persist across reloads, or enforce gap-only updates against an existing account. Existing-profile preservation and repeated-import reconciliation remain integration requirements.

Input limits: biography **10,000 characters**, credit list **20,000 characters**, résumé **3 MiB**. Legacy `.doc` and scanned documents requiring OCR are unsupported. Parsed document text is capped at **50,000 characters**, with truncation reported.

### Verify and reproduce

```sh
npm test
npm run typecheck
npm run build
npm run eval:extractor
# Score independently generated predictions from another extractor:
npm run eval -- path/to/predictions.json
# Bring the documentation analysis script from main into the kate checkout:
git restore --source origin/main -- scripts/docs/analyze.mjs
# Regenerate the README figures and machine-readable reports:
node scripts/docs/analyze.mjs
```

`eval:extractor` runs the implemented extractor on every case. `eval` only scores a supplied file; its format and missing-case behavior are documented in [scripts/eval/README.md](https://github.com/Break-Through-Tech/Hollywood-Studios-1F-secure-ai-and-chain-of-title/blob/a96256f8197066aa9874499f2d1050ec1cfe92a4/scripts/eval/README.md). Type-stripping warnings on the verified Node version are expected. The analysis command invokes the existing extractor CLI, then derives descriptive statistics from gold labels; it never generates predictions from those labels. It needs no additional dependencies.

Use `npm run dev` for the working demo: the Vite development plugin serves both mock profiles and the document API. `npm run preview` serves a static build without those development API routes. Production hosting needs separate API routing and authentication integration.

### Repository organization

```text
api/profile/suggest/       Document API, cleaning, schema, identity helpers
src/components/profile/
  suggest/                Member inputs, validation, API client, field extraction
src/dev/                  Development harness and suggestion review
src/styles/               Profile input styles
dev/                      Vite development API adapter
mocks/                    Fictional profiles and existing entity fixtures
public/mock/              Fictional profile avatars
data/eval/cases/           30 synthetic source/label case folders
scripts/eval/             Dataset loader, scorer, extractor evaluation CLI
scripts/docs/             Reproducible documentation analysis
docs/analysis/            Generated EDA figures, results, dataset summary
tests/                    API, UI, extractor, dataset, evaluator tests
notebooks/                Reserved directory; no training notebook
```

## Project overview and business value

Hollywood Studios needs complete, reliable professional profiles without requiring members to retype career information. The client scenarios define two complementary goals:

| Client scenario | Desired behavior | Prototype representation |
|---|---|---|
| **TJ O'Donnell**: existing profile with missing professional sections | Propose professional details from member-supplied material. | Marisol Teague fixture with empty professional sections; evaluation case 01. |
| **Sir Steven Saxton**: established, curated profile | Fill gaps while preserving approved text, credits, and images. | Sir Julian Ashcombe populated fixture; evaluation case 30. A production merge policy is still needed. |

The implemented scope is collection, document-to-text conversion, deterministic extraction, review/edit/selection, and session-local output. It establishes interfaces for later matching and saving. The broader original challenge is recorded in [Challenge-Project-Overview.md](https://github.com/Break-Through-Tech/Hollywood-Studios-1F-secure-ai-and-chain-of-title/blob/a96256f8197066aa9874499f2d1050ec1cfe92a4/Challenge-Project-Overview.md); this deliverable focuses on profile auto-population rather than claiming completion of the entire challenge.

The intended business value is less manual entry, more complete profiles, and better data integrity through review. Members can reject incorrect claims before saving; preserving exact roles avoids misrepresenting responsibility. No time savings, adoption gains, or revenue impact have been measured. External profile scraping and paid third-party data integrations are outside this solution.

## Data exploration and preparation

### Source and structure

The checked-in [evaluation dataset](https://github.com/Break-Through-Tech/Hollywood-Studios-1F-secure-ai-and-chain-of-title/blob/a96256f8197066aa9874499f2d1050ec1cfe92a4/data/eval/README.md) contains **30 manually labeled synthetic cases**, **32 text input files**, and **212 expected profile entries**. People, productions, companies, and contact details are fictional; example emails use `.invalid` and phone numbers use `555`. This is a development benchmark, not a sample of production members or a training corpus.

Each case directory contains `gold.json` and one or more of `bio.txt`, `resume.txt`, and `credits.txt`. Input combinations are **17 biography-only, 5 résumé-only, 6 credit-list-only, and 2 biography-plus-credit-list** cases. Gold metadata includes case ID, summary, tags, input paths, reviewer notes, and an `expected` object containing all eight field arrays.

| Field | Gold entries | Value structure |
|---|---:|---|
| `bio` | 22 | Supplied narrative or résumé Summary/About text |
| `headline` | 5 | Explicit professional title line |
| `location` | 17 | Current professional location |
| `experience` | 14 | Company, job title, start/end dates, description |
| `skills` | 20 | Explicit skill-list items |
| `credits` | 122 | Department, title, year, exact role, work type |
| `representation` | 6 | Representative name, company, role; optional email/phone |
| `awards` | 6 | Award name, category, year, win/nomination, project |

Gold entries wrap values as `{ "value": ... }`, optionally with `needsConfirmation` and a reviewer `note`. Absent fields are `[]`; biography, headline, and location contain at most one entry. This illustrative field fragment follows the shared schema:

```json
{
  "credits": [{
    "value": {
      "department": "Producing", "title": "Harbor Lights", "year": 2022,
      "role": "Executive Producer", "work_type": "Film"
    }
  }]
}
```

See case files for complete labels and confirmation reasons. Prediction files passed to the scorer contain raw values without the `value` wrapper.

### EDA findings

![Evaluation cases by mutually exclusive input format](docs/analysis/input-formats.svg)

**Figure 1.** Biographies appear in 19/30 cases, including the two combined-input cases; only five cases are structured résumés. This matters because section-based parsing succeeds on organized résumés but leaves many narrative facts unextracted. These text fixtures do not measure PDF/DOCX parsing reliability.

![Expected entries across all eight profile categories](docs/analysis/expected-fields.svg)

**Figure 2.** Credits account for **122/212 expected entries (57.5%)**. Micro metrics therefore depend heavily on recovering complete credits, not just copying biographies or recognizing headings. Awards and representation each have only six labels, limiting conclusions about those fields. Both figures annotate actual counts; [dataset-summary.json](docs/analysis/dataset-summary.json) records their source statistics.

### Cleaning, assumptions, and edge cases

Document preprocessing uses Unicode NFKC normalization, unified line endings, invisible/control-character removal, line-break dehyphenation, page-marker removal, and collapsed blank runs. Up to two spaces are preserved for tabular credits. The structured extractor separately normalizes line endings and detects headings; the text benchmark bypasses document parsing and its cleaning pipeline.

Labels follow explicit rules rather than outside knowledge: missing details remain empty or `null`; dates retain source precision; current location excludes birthplace; skills require an explicit list. Producer, Executive Producer, and Co-Producer remain different roles. Similarly named titles remain distinct by year or media type, and one production can have multiple professional roles. Acting character names preserve voice/uncredited qualifiers. Stage work, education, affiliations, admired films, other people's credits, and in-development projects are excluded; wins and nominations count as awards, while selections and shortlists do not.

Repeated mentions are labeled once. For conflicting biography and credit-list years, gold labels prefer the credit-list value and flag confirmation (case 25). Some labels infer an ambiguous representation role or employer-based location and flag it. These are annotation conventions, not capabilities guaranteed by the extractor. [Dataset tests](https://github.com/Break-Through-Tech/Hollywood-Studios-1F-secure-ai-and-chain-of-title/blob/a96256f8197066aa9874499f2d1050ec1cfe92a4/tests/data/eval-dataset.test.ts) check source grounding, shapes, options, dates, and duplicates; they do not establish independent annotator agreement or real-world representativeness.

## Technical approach

The current extractor is **deterministic and rule-based**. No model was trained, no hyperparameters were tuned, and no external AI inference is performed. `extractProfileFieldsWithModel` explicitly throws an unimplemented error. There is no train/validation/test split: all 30 cases form a known development benchmark, including cases exercised directly by extractor tests.

```mermaid
flowchart TD
    A[Member supplies biography, credits, or résumé] --> B[Input validation and permission confirmation]
    B --> C{Résumé document?}
    C -->|PDF or DOCX| D[Local API validates bytes and size]
    D --> E[pdf-parse or Mammoth extracts text]
    E --> F[Clean and cap document text]
    F --> G[Rule-based structured field extraction]
    C -->|Pasted text| G
    G --> H[Combine fields with source precedence]
    H --> I[Member reviews, edits, and selects]
    I --> J[Save selected fields in React session state]
    J -. planned .-> K[Authenticated matching, conflict-aware merge, database save]
```

React and TypeScript provide the interface and shared types; Vite serves the development application. A Vercel-style API handles document parsing using `pdf-parse` and Mammoth. Vitest and Testing Library verify API behavior and user interactions. The only extraction API action is `extract-text`; structured extraction runs in the development frontend and offline CLI, rather than a deployed model endpoint.

`extractProfileFields` separates headers and recognized sections, then parses biography, headline, location, experience, skills, credits, and representation with patterns and role/date heuristics. Awards remain empty. The harness and evaluation adapter prefer pasted biography over résumé biography; headline/location come from the résumé path; list fields concatenate available sources. This does not yet reconcile duplicates or conflicting claims. The schema supports provenance, confirmation, matching IDs, and review statuses, but development review does not fully implement that production lifecycle. The extractor does not currently emit uncertainty flags for ambiguous values.

The approach provides a transparent, inexpensive, repeatable baseline: rules can be inspected, failures traced to inputs, and alternatives compared against identical labels. Its trade-off is brittle dependence on headings, separators, and phrasing. Narrative relation extraction and title/role disambiguation need broader methods and stronger error analysis.

## Code highlights

| Module | Responsibility |
|---|---|
| [PopulateProfile.tsx](https://github.com/Break-Through-Tech/Hollywood-Studios-1F-secure-ai-and-chain-of-title/blob/a96256f8197066aa9874499f2d1050ec1cfe92a4/src/components/profile/suggest/PopulateProfile.tsx) | `PopulateProfileDialog` collects materials, reference URLs, and permission confirmation. |
| [validateInput.ts](https://github.com/Break-Through-Tech/Hollywood-Studios-1F-secure-ai-and-chain-of-title/blob/a96256f8197066aa9874499f2d1050ec1cfe92a4/src/components/profile/suggest/validateInput.ts) | `resumeFileError`, `referenceUrlError`, and URL normalization validate submissions. |
| [api.ts](https://github.com/Break-Through-Tech/Hollywood-Studios-1F-secure-ai-and-chain-of-title/blob/a96256f8197066aa9874499f2d1050ec1cfe92a4/src/components/profile/suggest/api.ts), [_router.ts](https://github.com/Break-Through-Tech/Hollywood-Studios-1F-secure-ai-and-chain-of-title/blob/a96256f8197066aa9874499f2d1050ec1cfe92a4/api/profile/suggest/_router.ts) | Browser document API client and server action dispatch. |
| [_extract-text.ts](https://github.com/Break-Through-Tech/Hollywood-Studios-1F-secure-ai-and-chain-of-title/blob/a96256f8197066aa9874499f2d1050ec1cfe92a4/api/profile/suggest/_extract-text.ts), [_clean-text.ts](https://github.com/Break-Through-Tech/Hollywood-Studios-1F-secure-ai-and-chain-of-title/blob/a96256f8197066aa9874499f2d1050ec1cfe92a4/api/profile/suggest/_clean-text.ts) | Validate extension/signature/size, parse PDF/DOCX, clean text, report truncation and readable errors. Signature checks are basic format checks, not a full document-security system. |
| [extractProfileFields.ts](https://github.com/Break-Through-Tech/Hollywood-Studios-1F-secure-ai-and-chain-of-title/blob/a96256f8197066aa9874499f2d1050ec1cfe92a4/src/components/profile/suggest/extractProfileFields.ts) | `extractProfileFields`, `splitSections`, and field-specific parsers produce eight field arrays. |
| [_types.ts](https://github.com/Break-Through-Tech/Hollywood-Studios-1F-secure-ai-and-chain-of-title/blob/a96256f8197066aa9874499f2d1050ec1cfe92a4/api/profile/suggest/_types.ts), [types.ts](https://github.com/Break-Through-Tech/Hollywood-Studios-1F-secure-ai-and-chain-of-title/blob/a96256f8197066aa9874499f2d1050ec1cfe92a4/src/components/profile/suggest/types.ts) | Shared suggestion/value schema, frontend re-exports, input limits, and profile options. |
| [_suggestion.ts](https://github.com/Break-Through-Tech/Hollywood-Studios-1F-secure-ai-and-chain-of-title/blob/a96256f8197066aa9874499f2d1050ec1cfe92a4/api/profile/suggest/_suggestion.ts) | `effectiveValue` selects member edits; `suggestionKey` preserves title/year/role identity. Helpers are tested but not wired into repeated-import reconciliation. |
| [DevApp.tsx](https://github.com/Break-Through-Tech/Hollywood-Studios-1F-secure-ai-and-chain-of-title/blob/a96256f8197066aa9874499f2d1050ec1cfe92a4/src/dev/DevApp.tsx), [SuggestionReview.tsx](https://github.com/Break-Through-Tech/Hollywood-Studios-1F-secure-ai-and-chain-of-title/blob/a96256f8197066aa9874499f2d1050ec1cfe92a4/src/dev/SuggestionReview.tsx) | Combine results; edit, validate, select, and save suggestions in session state. |
| [mocks/index.ts](https://github.com/Break-Through-Tech/Hollywood-Studios-1F-secure-ai-and-chain-of-title/blob/a96256f8197066aa9874499f2d1050ec1cfe92a4/mocks/index.ts), [profile fixtures](https://github.com/Break-Through-Tech/Hollywood-Studios-1F-secure-ai-and-chain-of-title/tree/a96256f8197066aa9874499f2d1050ec1cfe92a4/mocks/profiles/) | Fictional empty/populated examples and existing entity references. |
| [gold.ts](https://github.com/Break-Through-Tech/Hollywood-Studios-1F-secure-ai-and-chain-of-title/blob/a96256f8197066aa9874499f2d1050ec1cfe92a4/scripts/eval/gold.ts), [metrics.ts](https://github.com/Break-Through-Tech/Hollywood-Studios-1F-secure-ai-and-chain-of-title/blob/a96256f8197066aa9874499f2d1050ec1cfe92a4/scripts/eval/metrics.ts) | Load source/label pairs and calculate one-to-one whole-entry metrics. |
| [evaluate-extractor.ts](https://github.com/Break-Through-Tech/Hollywood-Studios-1F-secure-ai-and-chain-of-title/blob/a96256f8197066aa9874499f2d1050ec1cfe92a4/scripts/eval/evaluate-extractor.ts), [run.ts](https://github.com/Break-Through-Tech/Hollywood-Studios-1F-secure-ai-and-chain-of-title/blob/a96256f8197066aa9874499f2d1050ec1cfe92a4/scripts/eval/run.ts) | Run the real extractor across all cases or score an independent predictions file. |
| [tests/](https://github.com/Break-Through-Tech/Hollywood-Studios-1F-secure-ai-and-chain-of-title/tree/a96256f8197066aa9874499f2d1050ec1cfe92a4/tests/), [analyze.mjs](scripts/docs/analyze.mjs) | Automated API/UI/data/scorer checks and reproducible documentation figures/reports. |

## Results and key findings

Verified on **December 12, 2026**, against implementation `a96256f`, using Node 22.17.0 and npm 11.11.0. The [full report](docs/analysis/evaluation.json) includes per-case and per-field counts; the [analysis summary](docs/analysis/dataset-summary.json) includes input-format groups.

| Evaluation | Coverage | TP | FP | FN | Precision | Recall | F1 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Full repository extractor CLI | 30/30 (100%) | 82 | 43 | 130 | 65.60% | 38.68% | 48.66% |
| Earlier presentation pilot, team-reported | 4/30 (13.33%) | 18 | 0 | 12 | 100% | 60% | 75% |

The pilot used an adapted execution of extraction logic and reproduced whole-entry scoring; it was not a complete execution of the evaluation CLI. Its case IDs and execution artifact are not available here, so it is historical presentation context, not an independently reproduced comparison. Full coverage exposes errors outside that small subset. Perfect pilot precision does not imply perfect extraction accuracy or production readiness.

**Scoring:** a true positive matches one complete gold entry; unmatched predictions are false positives and unmatched labels are false negatives. Strings ignore case and repeated whitespace; object key order is ignored. All other details—including role, year, work type, nulls, and optional keys—must agree. A partly correct credit can create both an FP and an FN; duplicate predictions can be FPs. Confirmation flags and provenance are not scored.

Precision = TP/(TP+FP), recall = TP/(TP+FN), and F1 = 2TP/(2TP+FP+FN). Overall scores aggregate entries across fields (micro averaging). Undefined ratios return zero. Coverage counts evaluated cases, not correct cases; omitted case IDs are skipped, whereas explicit empty predictions count labels as missed. The report's `falsePositiveShare` is FP/(TP+FP), a false-discovery share rather than a classical false-positive rate. Unsupported source claims are **not independently assessed**; label mismatch is not a factuality audit.

| Field | TP | FP | FN | Precision | Recall | F1 |
|---|---:|---:|---:|---:|---:|---:|
| Biography | 21 | 1 | 1 | 95.45% | 95.45% | 95.45% |
| Headline | 5 | 0 | 0 | 100% | 100% | 100% |
| Location | 4 | 0 | 13 | 100% | 23.53% | 38.10% |
| Experience | 9 | 0 | 5 | 100% | 64.29% | 78.26% |
| Skills | 20 | 0 | 0 | 100% | 100% | 100% |
| Credits | 19 | 42 | 103 | 31.15% | 15.57% | 20.77% |
| Representation | 4 | 0 | 2 | 100% | 66.67% | 80% |
| Awards | 0 | 0 | 6 | 0% | 0% | 0% |

![Per-field whole-entry F1 scores across all 30 cases](docs/analysis/field-f1.svg)

**Figure 3.** Strong copying and section recognition coexist with weak credit recall. Awards score zero because the parser does not implement them; biography F1 largely measures retention of supplied text, not extraction of career facts from prose.

| Input combination | Cases | TP / FP / FN | Precision | Recall | F1 |
|---|---:|---|---:|---:|---:|
| Biography only | 17 | 16 / 1 / 82 | 94.12% | 16.33% | 27.83% |
| Résumé only | 5 | 63 / 0 / 0 | 100% | 100% | 100% |
| Credit list only | 6 | 1 / 32 / 37 | 3.03% | 2.63% | 2.82% |
| Biography + credit list | 2 | 2 / 10 / 11 | 16.67% | 15.38% | 16% |

The five known résumé fixtures match exactly, consistent with their explicit headings and the extractor's résumé-focused tests. This is not evidence of general résumé accuracy. Separate credit-list styles remain difficult despite being structured: role abbreviations, media inference, and title formatting differ from parser expectations. Biography-only results recover text but miss most embedded professional facts.

**Verification:** `npm test` passed **222/222 tests in 10 files**; `npm run typecheck` and `npm run build` succeeded. Tests exercise document parsing/validation, inputs, mock profiles, suggestion identity, résumé extraction, review, dataset validity, and scoring. They establish the checked behaviors, not real-account persistence, extraction generalization, or production security. A fresh dependency installation was not repeated; verification used existing installed dependencies.

## Discussion and reflection

Explicit sections worked well because the parser can identify boundaries before interpreting values. Shared types made extraction output inspectable and reviewable, while isolated API and evaluator modules distinguished document failures, parsing mistakes, and scoring behavior. Review gives members a concrete correction point before a future database write.

The central limitation is semantic interpretation. A biography can describe a film, another person's work, a birthplace, and an award in one paragraph; heading rules cannot reliably identify which facts belong to the member. A credit list can be neatly formatted yet violate expected separators or role conventions. Whole-entry scoring makes these mistakes visible rather than giving full credit to a title with the wrong role or year. Credits produce **42 of 43 FPs** and **103 of 130 FNs**, making them the clearest improvement priority.

Human review remains essential, but a review screen alone does not guarantee preservation of existing information. The harness saves suggestions separately; it does not compare them against the populated fixture. Tested identity helpers and schema fields provide interfaces that need an authenticated, conflict-aware integration before gap filling can be claimed.

The benchmark has limits: 30 synthetic cases, small field-specific samples, no independent holdout, and résumé examples directly asserted by tests. It measures known-case behavior, not deployment accuracy or fairness across member populations. With more time, the team would reserve unseen cases before extending rules, review annotation disagreements, and track error types separately from exact-match totals. Measuring document parsing, semantic extraction, matching, and saving as separate stages would make those comparisons more useful.

## Recommendations and next steps

The following are **planned improvements**, not completed features:

1. **Improve extraction:** prioritize narrative credits, current locations, awards, role abbreviations, media types, and conflicting years. Emit meaningful confirmation reasons for uncertain details.
2. **Expand evaluation:** add unseen document layouts and annotated narratives; assess PDF/DOCX parsing separately; measure duplicates, uncertainty flags, and source grounding. Compare alternative rules, NLP, or model-assisted extraction against the baseline on a reserved holdout, including cost and latency if external inference is introduced.
3. **Integrate identity and data integrity:** match existing person/title records, verify account ownership, prevent duplicates across imports, and preserve member edits and approved posters. Define replacement consent for populated fields and resolve contradictory source details before saving.
4. **Connect production services:** register authenticated API routes, integrate durable database saving, establish document-handling controls, and support administrative correction requests with review/audit workflows.
5. **Complete profile presentation:** implement profile picture management, a responsive ten-photo gallery, and member-controlled Known For title ordering. Coordinate these with matching and save policies; the current photo slot is a placeholder.

## License

No approved project license is present in the repository or reviewed branches. Licensing and reuse remain subject to **Hollywood Studios' authorization**. Public repository visibility does not establish permission to reuse company-related intellectual property. No open-source license has been assigned by this documentation update. Third-party dependencies retain their respective licenses.

## References and acknowledgments

- [Project challenge overview](https://github.com/Break-Through-Tech/Hollywood-Studios-1F-secure-ai-and-chain-of-title/blob/a96256f8197066aa9874499f2d1050ec1cfe92a4/Challenge-Project-Overview.md) and [fellow onboarding](https://github.com/Break-Through-Tech/Hollywood-Studios-1F-secure-ai-and-chain-of-title/blob/a96256f8197066aa9874499f2d1050ec1cfe92a4/Getting-Started-for-Fellows.md).
- [Dataset conventions](https://github.com/Break-Through-Tech/Hollywood-Studios-1F-secure-ai-and-chain-of-title/blob/a96256f8197066aa9874499f2d1050ec1cfe92a4/data/eval/README.md), [evaluation usage](https://github.com/Break-Through-Tech/Hollywood-Studios-1F-secure-ai-and-chain-of-title/blob/a96256f8197066aa9874499f2d1050ec1cfe92a4/scripts/eval/README.md), [API notes](https://github.com/Break-Through-Tech/Hollywood-Studios-1F-secure-ai-and-chain-of-title/blob/a96256f8197066aa9874499f2d1050ec1cfe92a4/api/profile/suggest/README.md), and [input component notes](https://github.com/Break-Through-Tech/Hollywood-Studios-1F-secure-ai-and-chain-of-title/blob/a96256f8197066aa9874499f2d1050ec1cfe92a4/src/components/profile/suggest/README.md).
- Technical documentation: [React](https://react.dev/learn), [TypeScript](https://www.typescriptlang.org/docs/), [Vite](https://vite.dev/guide/), [Node TypeScript support](https://nodejs.org/api/typescript.html), [Vercel Node runtime](https://vercel.com/docs/functions/runtimes/node-js), [pdf-parse](https://github.com/mehmet-kozan/pdf-parse), [Mammoth](https://github.com/mwilliamson/mammoth.js), [Vitest](https://vitest.dev/guide/), and [Testing Library](https://testing-library.com/docs/react-testing-library/intro/).

Thank you to **Hollywood Studios**, **Break Through Tech AI**, AI Studio Coach **Ishan Patwardhan**, Challenge Advisors **Maher Hasan** and **Sir Steven Saxton**, and our teaching assistant and program supporters for their guidance and feedback.
