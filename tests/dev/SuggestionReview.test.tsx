// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import type { ExtractedProfileFields } from '../../src/components/profile/suggest/types';
import { SuggestionReview } from '../../src/dev/SuggestionReview';

afterEach(cleanup);

const fields: ExtractedProfileFields = {
  bio: [{ value: 'A producer.' }],
  headline: [],
  location: [],
  experience: [],
  skills: [{ value: 'Editing' }],
  credits: [{
    value: { department: 'Producing', title: 'Harbor Lights', year: 2020, role: 'Producer', work_type: 'Film' },
  }],
  representation: [],
  awards: [],
};

it('lets the user edit suggestions and save only selected values', async () => {
  const user = userEvent.setup();
  const onSave = vi.fn();
  render(<SuggestionReview fields={fields} onSave={onSave} />);

  await user.clear(screen.getByRole('textbox', { name: 'Biography suggestion 1' }));
  await user.type(screen.getByRole('textbox', { name: 'Biography suggestion 1' }), 'An award-winning producer.');
  await user.clear(screen.getByRole('textbox', { name: 'Credits Title 1' }));
  await user.type(screen.getByRole('textbox', { name: 'Credits Title 1' }), 'Harbor Lights (edited)');
  await user.click(screen.getByRole('checkbox', { name: 'Include Skills suggestion 1' }));
  await user.click(screen.getByRole('button', { name: 'Save selected suggestions' }));

  expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
    bio: [{ value: 'An award-winning producer.' }],
    skills: [],
    credits: [{
      value: { department: 'Producing', title: 'Harbor Lights (edited)', year: 2020, role: 'Producer', work_type: 'Film' },
    }],
  }));
});

it('requires a valid year before saving a selected credit', async () => {
  const user = userEvent.setup();
  const onSave = vi.fn();
  render(<SuggestionReview fields={fields} onSave={onSave} />);
  await user.clear(screen.getByRole('textbox', { name: 'Credits Year 1' }));
  await user.type(screen.getByRole('textbox', { name: 'Credits Year 1' }), '20x0');
  await user.click(screen.getByRole('button', { name: 'Save selected suggestions' }));

  expect(onSave).not.toHaveBeenCalled();
  expect(screen.getByRole('alert')).toHaveTextContent(/valid four-digit year/i);
});

it('explains when extraction found no suggestions', () => {
  const onSave = vi.fn();
  render(<SuggestionReview
    fields={{ bio: [], headline: [], location: [], experience: [], skills: [], credits: [], representation: [], awards: [] }}
    onSave={onSave}
  />);

  expect(screen.getByText(/no profile suggestions were found/i)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Save selected suggestions' })).toBeDisabled();
});
