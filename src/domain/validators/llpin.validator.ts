import type { Issue } from '../types';

export const LLPIN_PATTERN = /^[A-Z]{3}-[0-9]{4}$/;

export function validateLlpin(identifier: string): Issue[] {
  if (identifier.length === 8 && LLPIN_PATTERN.test(identifier)) return [];
  // A complete prefix and numeric suffix with a missing separator is one
  // specific error, not three apparent errors caused by shifted positions.
  if (/^[A-Z]{3}[0-9]{4}$/.test(identifier) && identifier.length === 7) {
    return [{ code: 'LLPIN_HYPHEN', field: 'Separator', severity: 'error', message: 'Missing hyphen after the first three letters (expected format AAA-1234).' }];
  }
  const issues: Issue[] = [];
  const error = (code: string, field: string, message: string) => issues.push({ code, field, message, severity: 'error' });
  if (identifier.length !== 8) error('LLPIN_LENGTH', 'Length', `LLPIN must be 8 characters including its hyphen; received ${identifier.length}.`);
  if (!/^[A-Z]{3}/.test(identifier)) error('LLPIN_PREFIX', 'Prefix', 'Positions 1–3 must contain three ASCII letters.');
  if (identifier[3] !== '-') error('LLPIN_HYPHEN', 'Separator', 'Position 4 must be a normal hyphen (-).');
  if (!/^[0-9]{4}$/.test(identifier.slice(4))) error('LLPIN_SUFFIX', 'Number', 'Positions 5–8 must contain four digits.');
  return issues;
}
