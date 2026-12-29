import { STATES } from '../data/states.ts';
import { COMPANY_TYPES } from '../data/companyTypes.ts';
import type { CharacterDiagnostic, CinDetails, Issue } from '../types';
import { countProblem, describeDiagnostics, invalidCharacters } from './characterDiagnostics.ts';

export const CIN_PATTERN = /^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$/;
// Application plausibility policy, not a published MCA minimum.
// India's earliest legislation for registered joint-stock companies dates to 1850.
export const MIN_INCORPORATION_YEAR = 1850;

export function validateCin(identifier: string, currentYear = new Date().getFullYear()): { issues: Issue[]; details: CinDetails | null } {
  const issues: Issue[] = [];
  const error = (code: string, field: string, message: string, characters: CharacterDiagnostic[] = []) =>
    issues.push({ code, field, message: [message, describeDiagnostics(characters)].filter(Boolean).join(' '), severity: 'error', ...(characters.length ? { characters } : {}) });
  const warning = (code: string, field: string, message: string) => issues.push({ code, field, message, severity: 'warning' });
  const chars = Array.from(identifier);
  if (chars.length !== 21) {
    error('CIN_LENGTH', 'Length', `CIN must be exactly 21 characters; received ${chars.length}. ${countProblem(chars.length, 21)} The exact insertion or deletion position cannot be determined from length alone.`);
    const unexpected = invalidCharacters(chars, 0, /^[A-Z0-9]$/, 'an ASCII letter or digit');
    if (unexpected.length) error('CIN_CHARACTERS', 'Characters', '', unexpected);
    return { issues, details: null };
  }
  const segment = (start: number, end: number) => chars.slice(start, end).join('');
  const listing = segment(0, 1);
  const industryCode = segment(1, 6);
  const stateCode = segment(6, 8);
  const year = segment(8, 12);
  const companyTypeCode = segment(12, 15);
  const registrationNumber = segment(15, 21);
  const check = (code: string, field: string, start: number, end: number, allowed: RegExp, expected: string) => {
    const incorrect = invalidCharacters(chars.slice(start, end), start, allowed, expected);
    if (incorrect.length) error(code, field, '', incorrect);
    return incorrect.length === 0;
  };
  check('CIN_LISTING', 'Listing status', 0, 1, /^[LU]$/, 'L (listed) or U (unlisted)');
  check('CIN_INDUSTRY', 'Industry code', 1, 6, /^[0-9]$/, 'a digit (0–9)');
  check('CIN_STATE', 'State code', 6, 8, /^[A-Z]$/, 'an ASCII letter (A–Z)');
  if (check('CIN_YEAR_FORMAT', 'Incorporation year', 8, 12, /^[0-9]$/, 'a digit (0-9)') && (Number(year) < MIN_INCORPORATION_YEAR || Number(year) > currentYear))
    error('CIN_YEAR_RANGE', 'Incorporation year', `Positions 9–12: year "${year}" is outside the permitted range ${MIN_INCORPORATION_YEAR}-${currentYear} (inclusive). The checker uses ${MIN_INCORPORATION_YEAR} as its historical plausibility cutoff and rejects future years.`);
  check('CIN_COMPANY_TYPE', 'Company type', 12, 15, /^[A-Z]$/, 'an ASCII letter (A–Z)');
  check('CIN_REGISTRATION', 'Registration number', 15, 21, /^[0-9]$/, 'a digit (0–9)');
  if (issues.length) return { issues, details: null };
  const state = STATES[stateCode] ?? null;
  const companyType = COMPANY_TYPES[companyTypeCode] ?? null;
  if (!state) warning('UNKNOWN_STATE', 'State code', `State code "${stateCode}" is not in the reference mapping; state cannot be decoded.`);
  if (!companyType) warning('UNKNOWN_COMPANY_TYPE', 'Company type', `Company type code "${companyTypeCode}" is not in the reference mapping; type cannot be decoded.`);
  return { issues, details: { listingStatus: listing === 'L' ? 'Listed' : 'Unlisted', industryCode, stateCode, state, incorporationYear: Number(year), companyTypeCode, companyType, registrationNumber } };
}
