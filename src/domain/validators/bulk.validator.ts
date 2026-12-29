import type { IdentifierType, Summary, ValidationResult } from '../types';
import { normalizeIdentifier } from '../../utils/normalize.ts';
import { validateCin } from './cin.validator.ts';
import { validateLlpin } from './llpin.validator.ts';
import { inspectInput, MAX_LINE_CHARACTERS } from '../inputLimits.ts';
import { describeDiagnostics, invalidCharacters } from './characterDiagnostics.ts';

// Heuristics choose a useful diagnostic, never establish validity.
export function detectType(value: string): IdentifierType {
  const length = Array.from(value).length;
  // A CIN-like digit block is stronger evidence than length or a stray dash.
  if (/^.[0-9]{5}/u.test(value)) return 'CIN';
  if (length >= 16 && /[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{5,7}$/.test(value)) return 'CIN';
  // Recognize a separator even when the prefix is too short or contains typos.
  if (/^.{1,5}[-\u2010-\u2015\u2212\uFF0D]/u.test(value)) return 'LLPIN';
  if (/^[A-Z]{3}[0-9]+$/.test(value) || (/^[A-Z]{3}[0-9]/.test(value) && length <= 15)) return 'LLPIN';
  if (length === 21 || length >= 16) return 'CIN';
  if (length >= 6 && length <= 10 && /^[A-Z0-9]{2,4}/.test(value)) return 'LLPIN';
  return 'Unknown';
}

export function validateIdentifier(original: string, line = 1, currentYear = new Date().getFullYear()): ValidationResult {
  const identifier = normalizeIdentifier(original);
  if (identifier.length > MAX_LINE_CHARACTERS) return {
    line, original, identifier, type: 'Unknown', status: 'invalid', details: null,
    issues: [{ code: 'LINE_LIMIT', field: 'Length', severity: 'error', message: `Identifier exceeds the ${MAX_LINE_CHARACTERS}-character safety limit. Shorten the input to run character-level checks.` }],
  };
  const type = detectType(identifier);
  const unexpected = type === 'Unknown' ? invalidCharacters(Array.from(identifier), 0, /^[A-Z0-9-]$/, 'an ASCII letter, digit or hyphen') : [];
  const outcome = type === 'CIN'
    ? validateCin(identifier, currentYear)
    : type === 'LLPIN'
      ? { issues: validateLlpin(identifier), details: null }
      : { details: null, issues: [{ code: 'UNKNOWN_FORMAT', field: 'Identifier', severity: 'error' as const, message: `Expected a 21-character CIN or an 8-character LLPIN in AAA-1234 format; received ${Array.from(identifier).length} characters. ` + describeDiagnostics(unexpected), ...(unexpected.length ? { characters: unexpected } : {}) }] };
  return { line, original, identifier, type, ...outcome, status: outcome.issues.some(i => i.severity === 'error') ? 'invalid' : outcome.issues.length ? 'warning' : 'valid' };
}

export function validateBulk(input: string, currentYear = new Date().getFullYear()): ValidationResult[] {
  const { error } = inspectInput(input);
  if (error) throw new RangeError(error);
  const results: ValidationResult[] = [];
  const firstSeen = new Map<string, number>();
  input.split(/\r\n|\n|\r/).forEach((original, index) => {
    if (!original.trim()) return;
    const result = validateIdentifier(original, index + 1, currentYear);
    const firstLine = firstSeen.get(result.identifier);
    if (firstLine !== undefined) {
      result.duplicateOf = firstLine;
      result.issues.push({ code: 'DUPLICATE', field: 'Input', severity: 'warning', message: `Duplicate of line ${firstLine}.` });
      if (result.status === 'valid') result.status = 'warning';
    } else firstSeen.set(result.identifier, result.line);
    results.push(result);
  });
  return results;
}

export function summarize(results: ValidationResult[]): Summary {
  return results.reduce((summary, result) => {
    summary.total++;
    summary[result.status]++;
    if (result.duplicateOf !== undefined) summary.duplicates++;
    return summary;
  }, { total: 0, valid: 0, warning: 0, invalid: 0, duplicates: 0 });
}
