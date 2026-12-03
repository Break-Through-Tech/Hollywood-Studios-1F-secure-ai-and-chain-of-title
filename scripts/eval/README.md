# Extraction evaluation

The evaluator compares prediction values with the checked-in gold cases. It is
an offline development tool; it does not call an external model or change profile data.

Run the current rule-based extractor over the complete dataset:

```sh
npm run eval:extractor
```

To evaluate a prediction file from another extractor:

```sh
npm run eval -- path/to/predictions.json
```

The input is a JSON object keyed by exact gold case ID. Each case contains
optional field arrays of raw values, for example
`{"case-id":{"skills":["Editing"]}}`. Do not wrap entries in `value`.
Omitted cases are skipped; an explicit `{}` counts all gold entries as missed.
Unknown IDs, fields, and malformed containers are rejected.

The report includes coverage, per-case and per-field counts, overall micro
metrics, and the gold case tags and notes for reviewer context. Tags and notes
are evaluation metadata, not extracted profile fields.

Matching ignores string case and whitespace and object key order. All other
whole-entry details must agree. TP is a one-to-one matched entry, FP an
unmatched prediction, and FN an unmatched label. Precision, recall, F1, and
false-positive share are calculated from those counts; zero denominators
produce zero. `falsePositiveShare` is a false-discovery proxy, not the
classical false-positive rate. Unsupported source claims are not assessed by
label mismatch.

Gold-derived perfect predictions can validate the evaluator, but they are not
evidence of extractor performance. Do not send gold labels to an extractor.
