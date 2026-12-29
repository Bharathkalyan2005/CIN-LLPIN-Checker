import type { IdentifierType, Summary, ValidationResult } from '../types';
import { normalizeIdentifier } from '../../utils/normalize.ts';
import { validateCin } from './cin.validator.ts';
import { validateLlpin } from './llpin.validator.ts';

// Heuristics choose a useful diagnostic, never establish validity.
export function detectType(value: string): IdentifierType {
  if (/^[A-Z]{3}[-–—]/.test(value)) return 'LLPIN';
  if (value.length === 21 || /^[A-Z][0-9]{5}/.test(value) || value.length >= 16) return 'CIN';
  if (/^[A-Z]{3}[0-9]/.test(value) || value.length === 8) return 'LLPIN';
  return 'Unknown';
}

export function validateIdentifier(original: string, line = 1, currentYear = new Date().getFullYear()): ValidationResult {
  const identifier = normalizeIdentifier(original);
  const type = detectType(identifier);
  const outcome = type === 'CIN'
    ? validateCin(identifier, currentYear)
    : type === 'LLPIN'
      ? { issues: validateLlpin(identifier), details: null }
      : { details: null, issues: [{ code: 'UNKNOWN_FORMAT', field: 'Identifier', severity: 'error' as const, message: 'Expected a 21-character CIN or an LLPIN in AAA-1234 format.' }] };
  return { line, original, identifier, type, ...outcome, status: outcome.issues.some(i => i.severity === 'error') ? 'invalid' : outcome.issues.length ? 'warning' : 'valid' };
}

export function validateBulk(input: string, currentYear = new Date().getFullYear()): ValidationResult[] {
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
