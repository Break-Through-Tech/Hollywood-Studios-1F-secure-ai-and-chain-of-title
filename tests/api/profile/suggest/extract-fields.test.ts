import { describe, expect, it } from 'vitest';
import { extractProfileFields, extractProfileFieldsWithModel } from '../../../../src/components/profile/suggest/extractProfileFields';
import { loadEvalCases } from '../../../../scripts/eval/gold.js';

const resumeCases = loadEvalCases().filter(item => item.texts.resume);
const fields = ['bio', 'headline', 'location', 'experience', 'skills', 'credits', 'representation', 'awards'] as const;

describe('extractProfileFields', () => {
  it.each(resumeCases.map(item => [item.gold.id, item] as const))(
    'extracts the labeled résumé fields for %s',
    async (_id, item) => {
      const actual = await extractProfileFields(item.texts.resume ?? '');
      for (const field of fields) {
        expect(actual[field].map(entry => entry.value), field)
          .toEqual(item.gold.expected[field].map(entry => entry.value));
      }
    },
  );

  it('returns every field as an empty list for empty text', async () => {
    const result = await extractProfileFields('');
    expect(Object.keys(result).sort()).toEqual([...fields].sort());
    for (const field of fields) expect(result[field]).toEqual([]);
  });

  it('fails explicitly until model-backed extraction is implemented', async () => {
    await expect(extractProfileFieldsWithModel('resume text'))
      .rejects.toThrow('Model-backed profile extraction is not implemented.');
  });
});
