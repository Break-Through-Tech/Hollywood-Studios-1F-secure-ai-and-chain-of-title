import type {
  CreditValue,
  ExperienceValue,
  ExtractedProfileFields,
  RepresentationValue,
} from './types';

type ResumeSection = {
  heading: string;
  lines: string[];
};

const SECTION_NAMES = new Set([
  'ABOUT', 'AFFILIATIONS', 'AWARDS', 'CREDITS', 'EXPERIENCE', 'FILM', 'FILM & TELEVISION',
  'FILM AND TELEVISION', 'PROFILE', 'REPRESENTATION', 'SKILLS', 'SPECIAL SKILLS',
  'SUMMARY', 'TELEVISION', 'VOICE',
]);

const MONTHS: Record<string, string> = {
  jan: '01', january: '01', feb: '02', february: '02', mar: '03', march: '03',
  apr: '04', april: '04', may: '05', jun: '06', june: '06', jul: '07',
  july: '07', aug: '08', august: '08', sep: '09', sept: '09', september: '09',
  oct: '10', october: '10', nov: '11', november: '11', dec: '12', december: '12',
};

function isSectionHeading(line: string): boolean {
  const heading = line.trim().replace(/:$/, '').toUpperCase();
  return SECTION_NAMES.has(heading)
    || /^(CREDITS?|SELECTED CREDITS|CASTING CREDITS|EQUIPMENT & SKILLS)(?:\s*\([^)]*\))?$/.test(heading);
}

function splitSections(lines: string[]): { header: string[]; sections: ResumeSection[] } {
  const header: string[] = [];
  const sections: ResumeSection[] = [];
  let current: ResumeSection | undefined;

  for (const line of lines) {
    if (isSectionHeading(line)) {
      current = { heading: line.trim().replace(/:$/, ''), lines: [] };
      sections.push(current);
    } else if (current) {
      current.lines.push(line);
    } else {
      header.push(line);
    }
  }
  return { header, sections };
}

function isContactLine(line: string): boolean {
  return /@|\+?\d[\d\s().-]{7,}/.test(line) || /\b(?:SAG|AFTRA|SAG-AFTRA|AEA|CSA|DGA|WGA|IATSE)\b/.test(line);
}

function parseHeader(header: string[], sections: ResumeSection[]): Pick<ExtractedProfileFields, 'headline' | 'location'> {
  let headlineValue: string | undefined;
  let locationValue: string | undefined;
  const firstLine = header[0]?.trim() ?? '';

  const titleInNameLine = firstLine.match(/^[^—–|]+[—–]\s*(.+)$/);
  const candidateLines = [titleInNameLine?.[1], ...header.slice(1)].filter((line): line is string => Boolean(line));
  const titleLine = candidateLines.find(line =>
    !/[@\d]{3,}/.test(line)
    && !/\b(?:based in|available worldwide|height)\b/i.test(line)
    && !/\b(?:greater |los angeles|new york|atlanta|toronto|london|vancouver|chicago|austin|boston|georgia|california|ontario)\b/i.test(line)
  );
  if (titleLine) headlineValue = titleLine.trim();

  for (const line of header) {
    const based = line.match(/\bBased in\s+([^|·]+)/i);
    if (based) {
      locationValue = based[1].trim();
      break;
    }

    const candidate = line
      .split(/[|·]/)[0]
      .replace(/\s*[—–-]\s*$/, '')
      .trim();
    if (candidate && !isContactLine(candidate) && !/\b(?:height|available worldwide|SAG-AFTRA)\b/i.test(candidate)
      && /\b(?:Greater .+ Area|[A-Z][a-zA-Z .'-]+,\s*[A-Z]{2})$/.test(candidate)
      && candidate !== titleLine) {
      locationValue = candidate;
      break;
    }
  }

  if (!locationValue) {
    const locationLine = sections
      .flatMap(section => section.lines.slice(0, 1))
      .find(line => /\bBased in\s+([^|·]+)/i.test(line));
    const based = locationLine?.match(/\bBased in\s+([^|·]+)/i);
    if (based) locationValue = based[1].trim();
  }

  return {
    headline: headlineValue ? [{ value: headlineValue }] : [],
    location: locationValue ? [{ value: locationValue }] : [],
  };
}

function parseBio(sections: ResumeSection[]): ExtractedProfileFields['bio'] {
  const section = sections.find(item => /^(PROFILE|SUMMARY|ABOUT)$/i.test(item.heading.trim()));
  const text = section?.lines.map(line => line.trim()).filter(Boolean).join(' ');
  return text ? [{ value: text }] : [];
}

function parseSkills(sections: ResumeSection[]): ExtractedProfileFields['skills'] {
  const section = sections.find(item => /^(SKILLS|SPECIAL SKILLS|EQUIPMENT & SKILLS)$/i.test(item.heading.trim()));
  if (!section) return [];
  return section.lines
    .join(', ')
    .split(/[,;·•]|\s+\|\s+/)
    .map(value => value.trim())
    .filter(Boolean)
    .reduce<string[]>((skills, skill) => {
      if (/^dialects?:/i.test(skill)) {
        skills.push(skill[0].toUpperCase() + skill.slice(1));
      } else if (/^Dialects?:/i.test(skills[skills.length - 1] ?? '')) {
        skills[skills.length - 1] = `${skills[skills.length - 1]}, ${skill}`;
      } else {
        skills.push(skill[0].toUpperCase() + skill.slice(1));
      }
      return skills;
    }, [])
    .map(value => ({ value }));
}

function parseDateToken(token: string): string | null {
  const value = token.trim().replace(/\.$/, '');
  if (/^(present|current|now)$/i.test(value)) return null;
  const monthYear = value.match(/^([A-Za-z]+)\s+(\d{4})$/);
  if (monthYear) {
    const month = MONTHS[monthYear[1].toLowerCase()];
    return month ? `${monthYear[2]}-${month}` : null;
  }
  return /^\d{4}$/.test(value) ? value : null;
}

function dateTokens(line: string): string[] {
  return [...line.matchAll(/\b(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\.?\s+\d{4}\b|\b(?:19|20)\d{2}\b|\b(?:present|current|now)\b/gi)]
    .map(match => match[0]);
}

function parseDateRange(line: string): { start: string | null; end: string | null } | null {
  const tokens = dateTokens(line);
  if (tokens.length === 0) return null;
  return {
    start: parseDateToken(tokens[0]),
    end: tokens.length > 1 ? parseDateToken(tokens[1]) : null,
  };
}

function isJobTitle(value: string): boolean {
  return /\b(?:producer|production|executive|director|assistant|coordinator|intern|manager|owner|editor|writer|actor|casting|cinematographer|composer|designer|supervisor|president|vp|vice president|artist|publicist|agent|attorney|consultant)\b/i.test(value);
}

function splitCompanyAndTitle(value: string): { company: string; jobTitle: string } | null {
  const parts = value.split(/\s*,\s*/).map(part => part.trim()).filter(Boolean);
  if (parts.length >= 2) {
    if (isJobTitle(parts[0]) && !isJobTitle(parts[1])) {
      return { jobTitle: parts[0], company: parts.slice(1).join(', ') };
    }
    if (isJobTitle(parts[1])) {
      return { company: parts[0], jobTitle: parts.slice(1).join(', ') };
    }
    return { jobTitle: parts[0], company: parts.slice(1).join(', ') };
  }

  const split = value.match(/^(.+?)\s+[—–]\s+(.+)$/);
  if (split) {
    if (isJobTitle(split[1])) return { jobTitle: split[1].trim(), company: split[2].trim() };
    if (isJobTitle(split[2])) return { company: split[1].trim(), jobTitle: split[2].trim() };
  }
  return null;
}

function parseExperience(sections: ResumeSection[]): ExtractedProfileFields['experience'] {
  const section = sections.find(item => /^EXPERIENCE$/i.test(item.heading.trim()));
  if (!section) return [];

  const result: ExperienceValue[] = [];
  let company = '';
  let pendingTitle = '';

  for (let index = 0; index < section.lines.length; index += 1) {
    const raw = section.lines[index];
    const line = raw.trim();
    if (!line) continue;

    const dates = parseDateRange(line);
    if (dates) {
      const dateStart = dateTokens(line)[0];
      const beforeDate = line.slice(0, line.indexOf(dateStart)).replace(/[\s—–-]+$/, '').trim();
      const inlineParts = splitCompanyAndTitle(beforeDate);
      if (inlineParts) {
        company = inlineParts.company;
        result.push({
          company: inlineParts.company,
          job_title: inlineParts.jobTitle,
          start_date: dates.start,
          end_date: dates.end,
          description: null,
        });
      } else if (pendingTitle && company) {
        result.push({
          company,
          job_title: pendingTitle,
          start_date: dates.start,
          end_date: dates.end,
          description: null,
        });
        pendingTitle = '';
      } else if (beforeDate) {
        const parts = splitCompanyAndTitle(beforeDate);
        if (parts) {
          company = parts.company;
          result.push({
            company: parts.company,
            job_title: parts.jobTitle,
            start_date: dates.start,
            end_date: dates.end,
            description: null,
          });
        }
      }
      continue;
    }

    if (/^\s{2,}\S/.test(raw) && result.length > 0) {
      const previous = result[result.length - 1];
      if (!previous.description) previous.description = line;
      continue;
    }

    const next = section.lines[index + 1]?.trim() ?? '';
    const afterNext = section.lines[index + 2]?.trim() ?? '';
    if (!line.includes(',') && !/—|–/.test(line) && parseDateRange(afterNext)) {
      company = line;
      continue;
    }
    if (company && parseDateRange(next)) {
      pendingTitle = line;
    }
  }

  return result.map(value => ({ value }));
}

function sectionDepartment(heading: string, role: string): string {
  if (/^(TELEVISION|FILM|VOICE)$/i.test(heading) || /\bactor\b/i.test(role)) return 'Acting';
  if (/dp\b/i.test(heading) || /\b(?:camera|cinematograph|photograph|photography|dp)\b/i.test(role)) return 'Camera';
  if (/\b(?:cast|casting|production design|art direction)\b/i.test(role)) return 'Other';
  if (/\b(?:producer|production)\b/i.test(role)) return 'Producing';
  if (/\b(?:director|1st ad|assistant director)\b/i.test(role)) return 'Directing';
  if (/\b(?:writer|writing|screenplay)\b/i.test(role)) return 'Writing';
  if (/\b(?:composer|music|songwriter)\b/i.test(role)) return 'Music';
  if (/\b(?:editor|editing)\b/i.test(role)) return 'Editing';
  return 'Other';
}

function workTypeFor(text: string, heading: string): CreditValue['work_type'] {
  if (/music video/i.test(text)) return 'Music Video';
  if (/\bshort\b/i.test(text)) return 'Short';
  if (/\b(?:web series|web-series)\b/i.test(text)) return 'Web Series';
  if (/\b(?:tv|television|series|episode|season|miniseries|docuseries|tv movie)\b/i.test(text)
    || /^TELEVISION$/i.test(heading) || /^VOICE$/i.test(heading)) return 'TV';
  if (/\b(?:feature|film)\b/i.test(text) || /^FILM$/i.test(heading)) return 'Film';
  return null;
}

function cleanTitle(value: string): string {
  return value
    .replace(/\s*\((?:animated series|music video|tv(?:, [^)]*)?|feature|short|film)[^)]*\)/ig, '')
    .replace(/\s*\((?:19|20)\d{2}(?:\s*[–-]\s*(?:19|20)\d{2})?\)/g, '')
    .replace(/^\s*[-–—:]+\s*|\s*[-–—:]+\s*$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function parseCreditLine(line: string, heading: string, defaultRole: string | null): CreditValue | null {
  const trimmed = line.trim().replace(/^[•*]\s*/, '');
  if (!trimmed || /^\(Formerly\b/i.test(trimmed)) return null;

  let year: number | null = null;
  const yearTokens = dateTokens(trimmed);
  if (yearTokens.length) year = Number(yearTokens[0].match(/\d{4}/)?.[0] ?? 0) || null;

  let role = defaultRole;
  let title = '';
  let descriptor = trimmed;
  const leadingYear = descriptor.match(/^((?:19|20)\d{2})\s{2,}(.+)$/);

  if (leadingYear) {
    year = Number(leadingYear[1]);
    descriptor = leadingYear[2].trim();
    const quoted = descriptor.match(/"([^"]+)"/);
    if (quoted && /music video/i.test(descriptor)) {
      title = quoted[1];
    } else {
      const explicitRole = descriptor.match(/\s+[—–]\s+(.+)$/);
      if (explicitRole && !/^(?:music video|feature|film|short|tv|series)\b/i.test(explicitRole[1])) {
        role = explicitRole[1].trim();
        descriptor = descriptor.slice(0, explicitRole.index).trim();
      }
      const workTypeSuffix = descriptor.match(/\s{2,}(.+)$/);
      const body = workTypeSuffix ? descriptor.slice(0, workTypeSuffix.index) : descriptor;
      title = cleanTitle(body);
    }
  } else {
    const chunks = descriptor.split(/\s+[—–]\s+/).map(part => part.trim()).filter(Boolean);
    if (chunks.length >= 2 && isJobTitle(chunks[0])) {
      role = chunks[0].replace(/,\s*seasons?\b.*$/i, '').trim();
      descriptor = chunks.slice(1).join(' — ');
      const yearMatch = descriptor.match(/\((?:19|20)\d{2}(?:\s*[–-]\s*(?:19|20)\d{2})?\)/);
      title = cleanTitle(yearMatch ? descriptor.slice(0, yearMatch.index) : descriptor.split(/,\s*(?:feature|film|tv|short)\b/i)[0]);
    } else {
      const quoted = descriptor.match(/"([^"]+)"/);
      if (quoted && /music video/i.test(descriptor)) {
        title = quoted[1];
      } else if (chunks.length >= 3 && /^["“]/.test(chunks[1])) {
        title = chunks[0];
        const character = chunks[1].match(/["“](.+?)["”]/)?.[1];
        if (character) role = `${character}${/\(voice\)/i.test(chunks[1]) ? ' (voice)' : ''}`;
      } else if (chunks.length >= 2) {
        title = chunks[0];
        const characterChunk = chunks.find(chunk => /["“].+?["”]/.test(chunk));
        if (characterChunk) {
          const character = characterChunk.match(/["“](.+?)["”]/)?.[1];
          if (character) role = `${character}${/\(voice\)/i.test(characterChunk) ? ' (voice)' : ''}`;
        } else if (!/^(?:recurring|guest star|supporting|lead)$/i.test(chunks[1])) {
          role = chunks[1];
        }
      } else {
        const separatorRole = descriptor.match(/^(.+?)\s+[—–]\s+(.+)$/);
        if (separatorRole && !role) {
          title = separatorRole[1];
          role = separatorRole[2];
        } else {
          title = descriptor;
        }
      }
    }
  }

  const combined = `${trimmed} ${heading}`;
  if (!year) return null;
  if (role) role = role.replace(/,\s*seasons?\b.*$/i, '').trim();
  title = cleanTitle(title);
  if (!title) return null;

  if (!role && /DP unless noted/i.test(heading)) role = 'Director of Photography';
  return {
    department: sectionDepartment(heading, role ?? ''),
    title,
    year,
    role,
    work_type: workTypeFor(combined, heading),
  };
}

function parseCredits(sections: ResumeSection[]): ExtractedProfileFields['credits'] {
  const creditSections = sections.filter(section =>
    /^(CREDITS|SELECTED CREDITS|CASTING CREDITS|TELEVISION|FILM|VOICE|FILM & TELEVISION|FILM AND TELEVISION)/i.test(section.heading.trim())
  );
  const result: CreditValue[] = [];

  for (const section of creditSections) {
    const defaultRole = section.heading.match(/\(([^)]*unless noted[^)]*)\)/i)?.[1]
      ? 'Director of Photography'
      : null;
    for (const line of section.lines) {
      const value = parseCreditLine(line, section.heading, defaultRole);
      if (value) result.push(value);
    }
  }
  return result.map(value => ({ value }));
}

function parseRepresentation(sections: ResumeSection[]): ExtractedProfileFields['representation'] {
  const section = sections.find(item => /^REPRESENTATION$/i.test(item.heading.trim()));
  if (!section) return [];
  const result: RepresentationValue[] = [];

  for (const raw of section.lines) {
    const line = raw.trim();
    if (!line || /^\(Formerly\b/i.test(line)) continue;
    const match = line.match(/^([^:]+):\s*(.+)$/);
    if (!match) continue;
    const label = match[1].trim();
    const parts = match[2].split(/\s+[—–]\s+/).map(part => part.trim());
    const contactParts = parts.slice(1);
    const contact = contactParts.join(' ');
    const email = contact.match(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/)?.[0];
    const phone = contact.match(/\+?[\d(][\d\s().-]{7,}\d/)?.[0]?.trim();
    const identity = parts[0].split(/\s*,\s*/).map(part => part.trim()).filter(Boolean);
    if (identity.length < 2) continue;
    const role = /^publicity$/i.test(label) ? 'Publicist' : label;
    const value: RepresentationValue = {
      name: identity[0],
      company: identity.slice(1).join(', '),
      role,
    };
    if (email) value.email = email;
    if (phone) value.phone = phone;
    result.push(value);
  }

  return result.map(value => ({ value }));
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

export async function extractProfileFields(text: string): Promise<ExtractedProfileFields> {
  const { header, sections } = splitSections(text.replace(/\r\n?/g, '\n').split('\n'));
  const fields = emptyFields();
  const headerFields = parseHeader(header, sections);

  fields.bio = parseBio(sections);
  fields.headline = headerFields.headline;
  fields.location = headerFields.location;
  fields.experience = parseExperience(sections);
  fields.skills = parseSkills(sections);
  fields.credits = parseCredits(sections);
  fields.representation = parseRepresentation(sections);
  return fields;
}

/** Placeholder for future model-backed extraction; the dev harness still uses extractProfileFields. */
export async function extractProfileFieldsWithModel(_text: string): Promise<ExtractedProfileFields> {
  throw new Error('Model-backed profile extraction is not implemented.');
}
