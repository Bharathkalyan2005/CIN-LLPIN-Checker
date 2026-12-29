import type { CharacterDiagnostic, Issue } from '../types';
import { countProblem, describeDiagnostics, invalidCharacters } from './characterDiagnostics.ts';

export const LLPIN_PATTERN = /^[A-Z]{3}-[0-9]{4}$/;

export function validateLlpin(identifier: string): Issue[] {
  if (identifier.length === 8 && LLPIN_PATTERN.test(identifier)) return [];
  // A complete prefix and numeric suffix with a missing separator is one
  // specific error, not three apparent errors caused by shifted positions.
  const chars = Array.from(identifier);
  if (chars.length === 7 && !/[-\u2010-\u2015\u2212\uFF0D]/u.test(identifier) && /^[0-9]{4}$/.test(chars.slice(3).join(''))) {
    const prefixErrors = invalidCharacters(chars.slice(0,3), 0, /^[A-Z]$/, 'an ASCII letter (A-Z)');
    return [
      ...(prefixErrors.length ? [{ code: 'LLPIN_PREFIX', field: 'Prefix', severity: 'error' as const, message: describeDiagnostics(prefixErrors), characters: prefixErrors }] : []),
      { code: 'LLPIN_HYPHEN', field: 'Separator', severity: 'error', message: `Position 4: missing a hyphen (-) after the first three letters (expected format AAA-1234). LLPIN must be 8 characters; received ${chars.length} characters.`, characters: [{ position: 4, actual: null, expected: 'a hyphen (-)' }] },
    ];
  }
  const issues: Issue[] = [];
  const error = (code: string, field: string, message: string, characters: CharacterDiagnostic[] = []) =>
    issues.push({ code, field, message: [message, describeDiagnostics(characters)].filter(Boolean).join(' '), severity: 'error', ...(characters.length ? { characters } : {}) });
  if (chars.length !== 8) error('LLPIN_LENGTH', 'Length', `LLPIN must be 8 characters including its hyphen; received ${chars.length} characters. ${countProblem(chars.length, 8)}`);
  // If a literal separator is present, split at it to avoid cascading
  // diagnostics when the prefix or suffix has the wrong length.
  const hyphen = chars.indexOf('-');
  const prefixEnd = hyphen === -1 ? Math.min(chars.length, 3) : hyphen;
  const suffixStart = hyphen === -1 ? Math.min(chars.length, 4) : hyphen + 1;
  const prefix = chars.slice(0, prefixEnd);
  const suffix = chars.slice(suffixStart);
  const prefixErrors = invalidCharacters(prefix, 0, /^[A-Z]$/, 'an ASCII letter (A–Z)');
  if (prefix.length !== 3 || prefixErrors.length) error('LLPIN_PREFIX', 'Prefix', prefix.length !== 3 ? `Prefix must contain three letters; received ${prefix.length}. ${countProblem(prefix.length, 3)}` : '', prefixErrors);
  if (hyphen === -1) error('LLPIN_HYPHEN', 'Separator', '', [{ position: 4, actual: chars[3] ?? null, expected: 'a hyphen (-)' }]);
  else if (hyphen !== 3) error('LLPIN_HYPHEN', 'Separator', 'Check the prefix length.', [{position: hyphen + 1, actual: '-', expected: 'the hyphen only at position 4'}]);
  const suffixErrors = invalidCharacters(suffix, suffixStart, /^[0-9]$/, 'a digit (0–9)');
  if (suffix.length !== 4 || suffixErrors.length) error('LLPIN_SUFFIX', 'Number', suffix.length !== 4 ? `Numeric suffix must contain four digits; received ${suffix.length}. ${countProblem(suffix.length, 4)}` : '', suffixErrors);
  return issues;
}
