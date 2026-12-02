import { normalizeTags } from '../types/kanban.ts';
import type { Priority, Task } from '../types/kanban.ts';

export interface ParsedIcsEvent {
  uid: string;
  summary: string;
  description?: string;
  dueDate: string;
  courseCategory?: string;
}

export type IcsParseResult =
  | { ok: true; events: ParsedIcsEvent[]; skippedCount: number }
  | { ok: false; error: string };

export interface LmsImportSettings {
  targetColumnId: string;
  skipPastDue: boolean;
  horizonDays: number | null;
  autoPriority: boolean;
  highPriorityDays: number;
  mediumPriorityDays: number;
}

export interface LmsImportTaskDraft {
  externalId: string;
  title: string;
  description?: string;
  dueDate: string;
  priority: Priority;
  tags: string[];
  source: 'lms';
}

export interface LmsImportSummary {
  toAdd: LmsImportTaskDraft[];
  toUpdate: LmsImportTaskDraft[];
  filteredOutCount: number;
}

export const DEFAULT_LMS_SETTINGS: Omit<LmsImportSettings, 'targetColumnId'> = {
  skipPastDue: true,
  horizonDays: 30,
  autoPriority: true,
  highPriorityDays: 2,
  mediumPriorityDays: 5,
};

const MS_PER_DAY = 1000 * 60 * 60 * 24;

function unescapeIcsText(value: string): string {
  return value.replace(/\\([nN,;\\])/g, (_, ch: string) =>
    ch === 'n' || ch === 'N' ? '\n' : ch,
  );
}

function stripBasicHtml(value: string): string {
  return value
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:p|div|li|tr|h[1-6])>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function hashString(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= code + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(36)}${(h2 >>> 0).toString(36)}`;
}

function findPropertyColonIndex(line: string): number {
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ':' && !inQuotes) {
      return i;
    }
  }
  return -1;
}

function splitUnescapedCommas(value: string): string[] {
  const parts: string[] = [];
  let current = '';
  let escaped = false;
  for (let i = 0; i < value.length; i += 1) {
    const ch = value[i];
    if (escaped) {
      current += `\\${ch}`;
      escaped = false;
    } else if (ch === '\\') {
      escaped = true;
    } else if (ch === ',') {
      parts.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  if (escaped) {
    current += '\\';
  }
  parts.push(current);
  return parts;
}

function parseIcsDateToIso(rawValue: string): string | null {
  const trimmed = rawValue.trim();
  const dateTimeMatch = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z)?$/i.exec(
    trimmed,
  );
  if (dateTimeMatch) {
    const year = Number(dateTimeMatch[1]);
    const month = Number(dateTimeMatch[2]);
    const day = Number(dateTimeMatch[3]);
    const hour = Number(dateTimeMatch[4]);
    const minute = Number(dateTimeMatch[5]);
    const second = Number(dateTimeMatch[6]);
    const isUtc = Boolean(dateTimeMatch[7]);

    if (isUtc) {
      const date = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
      if (
        date.getUTCFullYear() !== year ||
        date.getUTCMonth() !== month - 1 ||
        date.getUTCDate() !== day ||
        date.getUTCHours() !== hour ||
        date.getUTCMinutes() !== minute ||
        date.getUTCSeconds() !== second
      ) {
        return null;
      }
      return date.toISOString();
    }

    const date = new Date(year, month - 1, day, hour, minute, second);
    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day ||
      date.getHours() !== hour ||
      date.getMinutes() !== minute ||
      date.getSeconds() !== second
    ) {
      return null;
    }
    return date.toISOString();
  }

  const dateOnlyMatch = /^(\d{4})(\d{2})(\d{2})$/.exec(trimmed);
  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const month = Number(dateOnlyMatch[2]);
    const day = Number(dateOnlyMatch[3]);
    const date = new Date(year, month - 1, day, 23, 59, 0);
    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day
    ) {
      return null;
    }
    return date.toISOString();
  }

  return null;
}

interface RawVEvent {
  uid?: string;
  summary?: string;
  description?: string;
  dtEnd?: string;
  dtStart?: string;
  categories?: string;
}

function finalizeVEvent(raw: RawVEvent): ParsedIcsEvent | null {
  const summary = raw.summary ? unescapeIcsText(raw.summary).trim() : '';
  if (!summary) return null;

  const dueDate =
    (raw.dtEnd ? parseIcsDateToIso(raw.dtEnd) : null) ??
    (raw.dtStart ? parseIcsDateToIso(raw.dtStart) : null);
  if (!dueDate) return null;

  const cleanedDesc = raw.description
    ? stripBasicHtml(unescapeIcsText(raw.description))
    : '';
  const firstCategory = raw.categories
    ? unescapeIcsText(splitUnescapedCommas(raw.categories)[0] ?? '').trim()
    : '';

  const rawUid = raw.uid ? unescapeIcsText(raw.uid).trim() : '';
  const uid = rawUid || `fallback-${hashString(`${summary}\0${dueDate}`)}`;

  return {
    uid,
    summary,
    ...(cleanedDesc ? { description: cleanedDesc } : {}),
    dueDate,
    ...(firstCategory ? { courseCategory: firstCategory } : {}),
  };
}

/**
 * Parses an RFC 5545 iCalendar (.ics) string exported from Moodle / LMS.
 */
export function parseIcsCalendar(icsText: string): IcsParseResult {
  if (typeof icsText !== 'string' || icsText.trim().length === 0) {
    return {
      ok: false,
      error: 'The selected file is empty or not valid iCalendar text.',
    };
  }

  const unfolded = icsText.replace(/\r?\n[ \t]/g, '');
  const lines = unfolded.split(/\r?\n/);

  const hasCalendarHeader = lines.some(
    (line) => line.trim().toUpperCase() === 'BEGIN:VCALENDAR',
  );
  if (!hasCalendarHeader) {
    return {
      ok: false,
      error: 'Invalid iCalendar file: missing BEGIN:VCALENDAR header.',
    };
  }

  const events: ParsedIcsEvent[] = [];
  let skippedCount = 0;
  let currentEvent: RawVEvent | null = null;
  let subcomponentDepth = 0;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    const upper = trimmed.toUpperCase();
    if (currentEvent === null) {
      if (upper === 'BEGIN:VEVENT') {
        currentEvent = {};
        subcomponentDepth = 0;
      }
      continue;
    }

    if (upper.startsWith('BEGIN:')) {
      subcomponentDepth += 1;
      continue;
    }

    if (upper === 'END:VEVENT' && subcomponentDepth === 0) {
      const parsed = finalizeVEvent(currentEvent);
      if (parsed) {
        events.push(parsed);
      } else {
        skippedCount += 1;
      }
      currentEvent = null;
      continue;
    }

    if (upper.startsWith('END:')) {
      if (subcomponentDepth > 0) {
        subcomponentDepth -= 1;
      }
      continue;
    }

    if (subcomponentDepth > 0) continue;

    const colonIdx = findPropertyColonIndex(trimmed);
    if (colonIdx === -1) continue;

    const propPart = trimmed.slice(0, colonIdx);
    const propName = (propPart.split(';')[0] ?? '').trim().toUpperCase();
    const rawValue = trimmed.slice(colonIdx + 1);

    switch (propName) {
      case 'UID':
        currentEvent.uid = rawValue;
        break;
      case 'SUMMARY':
        currentEvent.summary = rawValue;
        break;
      case 'DESCRIPTION':
        currentEvent.description = rawValue;
        break;
      case 'DTEND':
        currentEvent.dtEnd = rawValue;
        break;
      case 'DTSTART':
        currentEvent.dtStart = rawValue;
        break;
      case 'CATEGORIES':
        currentEvent.categories = rawValue;
        break;
      default:
        break;
    }
  }

  return { ok: true, events, skippedCount };
}

export function computeAutoPriority(
  dueDateIso: string,
  highDays: number,
  mediumDays: number,
  now?: Date,
): Priority {
  const refNow = now ?? new Date();
  const remainingDays =
    (new Date(dueDateIso).getTime() - refNow.getTime()) / MS_PER_DAY;
  if (remainingDays <= highDays) return 'high';
  if (remainingDays <= mediumDays) return 'medium';
  return 'low';
}

export function mapEventsToLmsDrafts(
  events: ParsedIcsEvent[],
  settings: LmsImportSettings,
  now?: Date,
): { drafts: LmsImportTaskDraft[]; filteredOutCount: number } {
  const refNow = now ?? new Date();
  const nowMs = refNow.getTime();
  const horizonMs =
    settings.horizonDays !== null ? nowMs + settings.horizonDays * MS_PER_DAY : null;

  const drafts: LmsImportTaskDraft[] = [];
  let filteredOutCount = 0;

  for (const event of events) {
    const dueMs = new Date(event.dueDate).getTime();
    if (Number.isNaN(dueMs)) {
      filteredOutCount += 1;
      continue;
    }
    if (settings.skipPastDue && dueMs < nowMs) {
      filteredOutCount += 1;
      continue;
    }
    if (horizonMs !== null && dueMs > horizonMs) {
      filteredOutCount += 1;
      continue;
    }

    const priority: Priority = settings.autoPriority
      ? computeAutoPriority(
          event.dueDate,
          settings.highPriorityDays,
          settings.mediumPriorityDays,
          refNow,
        )
      : 'medium';

    const courseTag = event.courseCategory
      ? event.courseCategory.trim().slice(0, 24).trim()
      : '';
    const tags = normalizeTags(courseTag ? [courseTag, 'lms'] : ['lms']);

    drafts.push({
      externalId: event.uid,
      title: event.summary,
      ...(event.description ? { description: event.description } : {}),
      dueDate: event.dueDate,
      priority,
      tags,
      source: 'lms',
    });
  }

  return { drafts, filteredOutCount };
}

export function summarizeLmsImport(
  existingTasks: Task[],
  drafts: LmsImportTaskDraft[],
  filteredOutCount: number,
): LmsImportSummary {
  const existingExternalIds = new Set<string>();
  for (const task of existingTasks) {
    if (task.externalId) {
      existingExternalIds.add(task.externalId);
    }
  }

  const toAdd: LmsImportTaskDraft[] = [];
  const toUpdate: LmsImportTaskDraft[] = [];

  for (const draft of drafts) {
    if (existingExternalIds.has(draft.externalId)) {
      toUpdate.push(draft);
    } else {
      toAdd.push(draft);
    }
  }

  return { toAdd, toUpdate, filteredOutCount };
}
