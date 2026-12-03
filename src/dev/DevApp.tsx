import { useEffect, useState } from 'react';
import type { MockProfileFixture } from '../../mocks/types';
import { extractResumeText } from '../components/profile/suggest/api';
import { extractProfileFields } from '../components/profile/suggest/extractProfileFields';
import { PopulateProfile } from '../components/profile/suggest/PopulateProfile';
import type { PopulateSubmission } from '../components/profile/suggest/PopulateProfile';
import type { ExtractedProfileFields, ExtractTextResponse } from '../components/profile/suggest/types';
import { SuggestionReview } from './SuggestionReview';

interface Received {
  id: number;
  submission: Omit<PopulateSubmission, 'resumeFile'> & { resumeFile: string | null };
  resume: ExtractTextResponse | null;
  profileFields: ExtractedProfileFields;
}

type Key = MockProfileFixture['key'];

/**
 * Dev harness only: lets us load a mock profile and mount feature components
 * against it. Not part of the feature; never copied into the company codebase.
 */
export function DevApp() {
  const [key, setKey] = useState<Key>('empty');
  const [fixture, setFixture] = useState<MockProfileFixture | null>(null);
  const [error, setError] = useState('');
  const [received, setReceived] = useState<Received | null>(null);
  const [savedFields, setSavedFields] = useState<ExtractedProfileFields | null>(null);
  const [reviewId, setReviewId] = useState(0);

  const handleSubmit = async (submission: PopulateSubmission) => {
    const [resume, bioFields, creditFields] = await Promise.all([
      submission.resumeFile ? extractResumeText(submission.resumeFile) : null,
      submission.bioText ? extractProfileFields(`PROFILE\n${submission.bioText}`) : null,
      submission.creditListText ? extractProfileFields(`CREDITS\n${submission.creditListText}`) : null,
    ]);
    const resumeFields = resume ? await extractProfileFields(resume.text) : null;
    const profileFields: ExtractedProfileFields = {
      bio: bioFields?.bio.length ? bioFields.bio : resumeFields?.bio ?? [],
      headline: resumeFields?.headline ?? [],
      location: resumeFields?.location ?? [],
      experience: [...(resumeFields?.experience ?? []), ...(bioFields?.experience ?? []), ...(creditFields?.experience ?? [])],
      skills: [...(resumeFields?.skills ?? []), ...(bioFields?.skills ?? []), ...(creditFields?.skills ?? [])],
      credits: [...(resumeFields?.credits ?? []), ...(bioFields?.credits ?? []), ...(creditFields?.credits ?? [])],
      representation: [...(resumeFields?.representation ?? []), ...(bioFields?.representation ?? []), ...(creditFields?.representation ?? [])],
      awards: [...(resumeFields?.awards ?? []), ...(bioFields?.awards ?? []), ...(creditFields?.awards ?? [])],
    };
    const nextReviewId = reviewId + 1;
    setReviewId(nextReviewId);
    setReceived({
      id: nextReviewId,
      submission: { ...submission, resumeFile: submission.resumeFile?.name ?? null },
      resume,
      profileFields,
    });
    setSavedFields(null);
  };

  useEffect(() => {
    let cancelled = false;
    setError('');
    fetch(`/api/dev/mock-profile?key=${key}`)
      .then(res => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then((json: MockProfileFixture) => { if (!cancelled) setFixture(json); })
      .catch((err: Error) => { if (!cancelled) setError(err.message); });
    return () => { cancelled = true; };
  }, [key]);

  const data = fixture?.data;

  return (
    <main className="dev-shell">
      <header className="dev-bar">
        <strong>Profile Auto-Populate · dev harness</strong>
        <label>
          Mock profile{' '}
          <select value={key} onChange={e => setKey(e.target.value as Key)}>
            <option value="empty">Empty professional sections</option>
            <option value="populated">Fully populated, manually edited</option>
          </select>
        </label>
      </header>

      {error && <p className="dev-error">Could not load mock profile: {error}</p>}

      {data && (
        <section className="dev-card">
          <div className="dev-profile-head">
            {data.profile.avatar_url && <img src={data.profile.avatar_url} alt="" width={64} height={64} />}
            <div>
              <h1>{data.profile.display_name}</h1>
              <p>{data.profile.headline} · {data.profile.location}</p>
            </div>
          </div>
          <p className="dev-muted">{fixture.useCase}</p>
          <ul className="dev-counts">
            <li>Bio: {data.profile.bio ? 'filled' : 'empty'}</li>
            <li>Credits: {data.credits.length}</li>
            <li>Experience: {data.experience.length}</li>
            <li>Skills: {data.profile.skills.length}</li>
            <li>Representation: {data.profile.representation.length}</li>
            <li>Awards: {data.awards.length}</li>
          </ul>
          <div className="dev-actions">
            <PopulateProfile onSubmit={handleSubmit} photoSlot={<p className="dev-muted">Photo upload (Photos team) plugs in here.</p>} />
          </div>
        </section>
      )}

      {received && (
        <section className="dev-card">
          <h2 className="dev-h2">Review submitted profile suggestions</h2>
          <p className="dev-muted">
            Suggestions were extracted from the submitted materials. Review and edit them before saving.
            Saving here is local to this dev session; no profile-save API is connected.
          </p>
          {savedFields ? (
            <>
              <p className="review-saved" role="status">
                Saved {Object.values(savedFields).reduce((count, values) => count + values.length, 0)} suggestion(s) in this dev harness session.
              </p>
              <h3 className="dev-h3">Saved profile fields</h3>
              <pre className="dev-pre">{JSON.stringify(savedFields, null, 2)}</pre>
            </>
          ) : (
            <SuggestionReview key={received.id} fields={received.profileFields} onSave={setSavedFields} />
          )}
          {received.resume && (
            <>
              <h3 className="dev-h3">
                Résumé text · {received.resume.kind.toUpperCase()} · {received.resume.charCount.toLocaleString()} chars
                {received.resume.truncated && ' · truncated'}
              </h3>
              <pre className="dev-pre">{received.resume.text}</pre>
            </>
          )}
          {(received.submission.bioText || received.submission.creditListText) && (
            <details className="review-source">
              <summary>Show pasted source material</summary>
              {received.submission.bioText && <pre className="dev-pre">{received.submission.bioText}</pre>}
              {received.submission.creditListText && <pre className="dev-pre">{received.submission.creditListText}</pre>}
            </details>
          )}
          <h3 className="dev-h3">Extracted profile fields JSON (before review)</h3>
          <pre className="dev-pre">{JSON.stringify(received.profileFields, null, 2)}</pre>
        </section>
      )}
    </main>
  );
}
