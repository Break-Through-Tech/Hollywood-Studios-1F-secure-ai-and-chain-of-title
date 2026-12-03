import { loadEvalCases } from './gold.ts';
import { extractProfileFields } from '../../src/components/profile/suggest/extractProfileFields.ts';
import type { ExtractedProfileFields } from '../../api/profile/suggest/_types.ts';
import { evaluate, FIELDS, parsePredictions } from './metrics.ts';

async function extractCase(texts: Record<string, string | undefined>): Promise<ExtractedProfileFields> {
  const resume = texts.resume ? await extractProfileFields(texts.resume) : null;
  const bio = texts.bio ? await extractProfileFields(`PROFILE\n${texts.bio}`) : null;
  const creditList = texts.creditList ? await extractProfileFields(`CREDITS\n${texts.creditList}`) : null;

  return {
    bio: bio?.bio.length ? bio.bio : resume?.bio ?? [],
    headline: resume?.headline ?? [],
    location: resume?.location ?? [],
    experience: [...(resume?.experience ?? []), ...(bio?.experience ?? []), ...(creditList?.experience ?? [])],
    skills: [...(resume?.skills ?? []), ...(bio?.skills ?? []), ...(creditList?.skills ?? [])],
    credits: [...(resume?.credits ?? []), ...(bio?.credits ?? []), ...(creditList?.credits ?? [])],
    representation: [...(resume?.representation ?? []), ...(bio?.representation ?? []), ...(creditList?.representation ?? [])],
    awards: [...(resume?.awards ?? []), ...(bio?.awards ?? []), ...(creditList?.awards ?? [])],
  };
}

async function main() {
  const cases = loadEvalCases();
  const predictions: Record<string, unknown> = {};
  for (const { gold, texts } of cases) {
    const fields = await extractCase(texts);
    predictions[gold.id] = Object.fromEntries(
      FIELDS.map(field => [field, fields[field].map(item => item.value)]),
    );
  }
  console.log(JSON.stringify(evaluate(cases, parsePredictions(predictions)), null, 2));
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
