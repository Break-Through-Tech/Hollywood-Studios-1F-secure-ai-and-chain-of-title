# Profile auto-populate: UI (feature folder)

Feature components for "Populate My Profile" (spec sections 1, 2, 6) live here.
This folder mirrors `src/components/profile/suggest/` in the company codebase and
is copied there as a unit at integration. Do not import from `mocks/` or `src/dev/`.

## Extraction fields

The generated, field-keyed values use the `ExtractedProfileFields` type exported
from [`api/profile/suggest/_types.ts`](../../../../api/profile/suggest/_types.ts).
Every key is required and contains an array of `{ "value": ... }` entries; an
empty array means the source did not support that field. Entries may set
`needsConfirmation` when the source is ambiguous. `bio`, `headline`, and
`location` allow at most one value. All other fields are lists. The labeled actor résumé example
[`15-actor-resume-representation`](../../../../data/eval/cases/15-actor-resume-representation/gold.json)
is the reference for the field set and the credit, skill, and representation values.

| Field | Value shape |
| --- | --- |
| `bio` | Text string |
| `headline` | Text string |
| `location` | Text string |
| `experience` | Employer, job title, dates, and description |
| `skills` | Text string |
| `credits` | Department, title, year, role, and work type |
| `representation` | Name, company, role, and optional email/phone |
| `awards` | Award name, category, year, result, and optional project |

The UI/API review contract remains the individual `Suggestion` type in the same
shared types module; it adds provenance and review metadata to each field value.

In the dev harness, `extractResumeText(file)` sends one request to
`/api/profile/suggest/extract-text`. After that returns, the harness passes the
text to the internal async `extractProfileFields(text)` function and displays
both the text and the rule-based field JSON. There is no second API request for
profile extraction. The function can later be extended to call an LLM service;
no LLM call is currently implemented.
