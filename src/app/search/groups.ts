import type { IndexEntry } from './types';

// The kinds a reader filters by. Every index entry belongs to exactly one group.
export type SearchGroup = 'help' | 'docs' | 'releases' | 'devices' | 'external';

export const SEARCH_GROUPS: readonly SearchGroup[] = ['help', 'docs', 'releases', 'devices', 'external'];

export interface SearchFilter {
  groups?: readonly SearchGroup[];
  sections?: readonly string[];
}

export function groupOf(entry: IndexEntry): SearchGroup {
  if (entry.kind === 'external') return 'external';
  if (entry.kind === 'release') return 'releases';
  if (entry.kind === 'device') return 'devices';
  if (entry.kind === 'anchor' && entry.path.startsWith('/guide/help#') && entry.text.trim() !== '') return 'help';
  return 'docs';
}

export function matchesFilter(entry: IndexEntry, filter: SearchFilter | undefined): boolean {
  if (!filter) return true;
  if (filter.groups && filter.groups.length > 0 && !filter.groups.includes(groupOf(entry))) return false;
  if (filter.sections && filter.sections.length > 0 && !filter.sections.includes(entry.section)) return false;
  return true;
}
