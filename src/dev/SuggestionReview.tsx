import { useState } from 'react';
import type { ExtractedProfileFieldItem, ExtractedProfileFields, SuggestionField } from '../components/profile/suggest/types';
import type {
  AwardValue,
  CreditValue,
  ExperienceValue,
  RepresentationValue,
} from '../components/profile/suggest/types';

type EditableValue = string | Record<string, string>;

interface ReviewItem {
  id: string;
  field: SuggestionField;
  value: EditableValue;
  selected: boolean;
  needsConfirmation: boolean;
}

const FIELD_LABELS: Record<SuggestionField, string> = {
  bio: 'Biography',
  headline: 'Headline',
  location: 'Location',
  experience: 'Experience',
  skills: 'Skills',
  credits: 'Credits',
  representation: 'Representation',
  awards: 'Awards',
};

const FIELD_ORDER = [
  'bio', 'headline', 'location', 'experience', 'skills', 'credits', 'representation', 'awards',
] as const satisfies readonly SuggestionField[];

function editableValue(value: unknown): EditableValue {
  if (typeof value === 'string') return value;
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('An extracted suggestion has an unsupported value.');
  }
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, item == null ? '' : String(item)]),
  );
}

function makeReviewItems(fields: ExtractedProfileFields): ReviewItem[] {
  const groups: Array<[SuggestionField, readonly ExtractedProfileFieldItem<unknown>[]]> = [
    ['bio', fields.bio],
    ['headline', fields.headline],
    ['location', fields.location],
    ['experience', fields.experience],
    ['skills', fields.skills],
    ['credits', fields.credits],
    ['representation', fields.representation],
    ['awards', fields.awards],
  ];
  return groups.flatMap(([field, entries]) => entries.map((entry, index) => ({
    id: `${field}-${index}`,
    field,
    value: editableValue(entry.value),
    selected: true,
    needsConfirmation: Boolean(entry.needsConfirmation),
  })));
}

function emptyFields(): ExtractedProfileFields {
  return {
    bio: [],
    headline: [],
    location: [],
    experience: [],
    skills: [],
    credits: [],
    representation: [],
    awards: [],
  };
}

function recordValue(item: ReviewItem, key: string): string {
  if (typeof item.value === 'string') throw new Error(`The ${FIELD_LABELS[item.field]} suggestion is invalid.`);
  return item.value[key] ?? '';
}

function requiredText(item: ReviewItem, key: string): string {
  const value = recordValue(item, key).trim();
  if (!value) throw new Error(`${FIELD_LABELS[item.field]}: ${key.replaceAll('_', ' ')} is required.`);
  return value;
}

function nullableText(item: ReviewItem, key: string): string | null {
  return recordValue(item, key).trim() || null;
}

function nullableYear(item: ReviewItem): number | null {
  const value = recordValue(item, 'year').trim();
  if (!value) return null;
  if (!/^(?:19|20)\d{2}$/.test(value)) throw new Error(`${FIELD_LABELS[item.field]}: enter a valid four-digit year.`);
  return Number(value);
}

function savedFields(items: ReviewItem[]): ExtractedProfileFields {
  const fields = emptyFields();
  for (const item of items.filter(entry => entry.selected)) {
    if (typeof item.value === 'string') {
      const value = item.value.trim();
      if (!value) throw new Error(`${FIELD_LABELS[item.field]} cannot be blank.`);
      switch (item.field) {
        case 'bio':
          if (fields.bio.length) throw new Error('Only one biography suggestion can be saved.');
          fields.bio = [{ value }];
          break;
        case 'headline':
          if (fields.headline.length) throw new Error('Only one headline suggestion can be saved.');
          fields.headline = [{ value }];
          break;
        case 'location':
          if (fields.location.length) throw new Error('Only one location suggestion can be saved.');
          fields.location = [{ value }];
          break;
        case 'skills':
          fields.skills.push({ value });
          break;
        default:
          throw new Error(`${FIELD_LABELS[item.field]} requires structured values.`);
      }
      continue;
    }

    switch (item.field) {
      case 'experience': {
        const value: ExperienceValue = {
          company: requiredText(item, 'company'),
          job_title: requiredText(item, 'job_title'),
          start_date: nullableText(item, 'start_date'),
          end_date: nullableText(item, 'end_date'),
          description: nullableText(item, 'description'),
        };
        fields.experience.push({ value });
        break;
      }
      case 'credits': {
        const value: CreditValue = {
          department: requiredText(item, 'department'),
          title: requiredText(item, 'title'),
          year: nullableYear(item),
          role: nullableText(item, 'role'),
          work_type: nullableText(item, 'work_type'),
        };
        fields.credits.push({ value });
        break;
      }
      case 'representation': {
        const value: RepresentationValue = {
          name: requiredText(item, 'name'),
          company: requiredText(item, 'company'),
          role: requiredText(item, 'role'),
        };
        const email = nullableText(item, 'email');
        const phone = nullableText(item, 'phone');
        if (email) value.email = email;
        if (phone) value.phone = phone;
        fields.representation.push({ value });
        break;
      }
      case 'awards': {
        const result = requiredText(item, 'result');
        if (result !== 'Won' && result !== 'Nominated') {
          throw new Error('Awards: result must be Won or Nominated.');
        }
        const value: AwardValue = {
          award_name: requiredText(item, 'award_name'),
          category: nullableText(item, 'category'),
          year: nullableYear(item),
          result,
          project: nullableText(item, 'project'),
        };
        fields.awards.push({ value });
        break;
      }
      default:
        throw new Error(`${FIELD_LABELS[item.field]} requires a text value.`);
    }
  }
  return fields;
}

function propertyLabel(key: string): string {
  return key.replaceAll('_', ' ').replace(/\b\w/g, char => char.toUpperCase());
}

export function SuggestionReview({
  fields,
  onSave,
}: {
  fields: ExtractedProfileFields;
  onSave: (fields: ExtractedProfileFields) => void;
}) {
  const [items, setItems] = useState(() => makeReviewItems(fields));
  const [error, setError] = useState('');
  const selectedCount = items.filter(item => item.selected).length;

  const updateItem = (id: string, update: (item: ReviewItem) => ReviewItem) => {
    setItems(current => current.map(item => item.id === id ? update(item) : item));
    setError('');
  };

  const save = () => {
    try {
      onSave(savedFields(items));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save these suggestions.');
    }
  };

  return (
    <section className="review-panel" aria-labelledby="review-title">
      <header className="review-header">
        <div>
          <h2 id="review-title">Review profile suggestions</h2>
          <p>Edit any value and uncheck suggestions you don't want to save.</p>
        </div>
        <span className="review-count">{selectedCount} selected</span>
      </header>

      {items.length === 0 ? (
        <p className="dev-muted">No profile suggestions were found in the submitted materials.</p>
      ) : (
        FIELD_ORDER.map(field => {
          const fieldItems = items.filter(item => item.field === field);
          if (!fieldItems.length) return null;
          return (
            <section className="review-field" key={field} aria-label={FIELD_LABELS[field]}>
              <h3>{FIELD_LABELS[field]}</h3>
              {fieldItems.map((item, index) => (
                <article className="review-item" key={item.id}>
                  <label className="review-select">
                    <input
                      type="checkbox"
                      checked={item.selected}
                      aria-label={`Include ${FIELD_LABELS[field]} suggestion ${index + 1}`}
                      onChange={event => updateItem(item.id, current => ({ ...current, selected: event.target.checked }))}
                    />
                    <span>Save this suggestion</span>
                  </label>
                  {item.needsConfirmation && <p className="review-warning">Please confirm this extracted value.</p>}
                  {typeof item.value === 'string' ? (
                    field === 'bio' ? (
                      <label className="review-edit">
                        <span>Biography</span>
                        <textarea
                          value={item.value}
                          aria-label={`${FIELD_LABELS[field]} suggestion ${index + 1}`}
                          onChange={event => updateItem(item.id, current => ({ ...current, value: event.target.value }))}
                        />
                      </label>
                    ) : (
                      <label className="review-edit">
                        <span>{FIELD_LABELS[field]}</span>
                        <input
                          value={item.value}
                          aria-label={`${FIELD_LABELS[field]} suggestion ${index + 1}`}
                          onChange={event => updateItem(item.id, current => ({ ...current, value: event.target.value }))}
                        />
                      </label>
                    )
                  ) : (
                    <div className="review-properties">
                      {Object.entries(item.value).map(([key, value]) => (
                        <label className="review-edit" key={key}>
                          <span>{propertyLabel(key)}</span>
                          {key === 'description' ? (
                            <textarea
                              value={value}
                              aria-label={`${FIELD_LABELS[field]} ${propertyLabel(key)} ${index + 1}`}
                              onChange={event => updateItem(item.id, current => ({
                                ...current,
                                value: typeof current.value === 'string'
                                  ? current.value
                                  : { ...current.value, [key]: event.target.value },
                              }))}
                            />
                          ) : (
                            <input
                              value={value}
                              inputMode={key === 'year' ? 'numeric' : undefined}
                              aria-label={`${FIELD_LABELS[field]} ${propertyLabel(key)} ${index + 1}`}
                              onChange={event => updateItem(item.id, current => ({
                                ...current,
                                value: typeof current.value === 'string'
                                  ? current.value
                                  : { ...current.value, [key]: event.target.value },
                              }))}
                            />
                          )}
                        </label>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </section>
          );
        })
      )}

      {error && <p className="pp-error" role="alert">{error}</p>}
      <div className="review-actions">
        <button type="button" className="pp-btn pp-btn--primary" disabled={!selectedCount} onClick={save}>
          Save selected suggestions
        </button>
      </div>
    </section>
  );
}
