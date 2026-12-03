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
text to the internal async `extractProfileFields(text)` function. The result is
shown as profile-fields JSON below the résumé text and in an editable review
step where the user can include or exclude each suggestion and save selected
values to the local dev-session mock. No
profile-save API or persistent storage is connected. Pasted biography and
credit-list text is also passed through the internal extractor. There is no
second API request for profile extraction. The function can later be extended
to call an LLM service; no LLM call is currently implemented.

`extractProfileFieldsWithModel(text)` is a separate placeholder for that future
work. It currently rejects with a not-implemented error and is not used by the
dev harness.

Run `npm run eval:extractor` to score the current rule-based extractor against
the checked-in evaluation cases. `npm run eval -- <predictions-file>` scores
an external predictions file using the same evaluator.
