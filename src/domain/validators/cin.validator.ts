import { STATES } from '../data/states.ts';
import { COMPANY_TYPES } from '../data/companyTypes.ts';
import type { CinDetails, Issue } from '../types';

export const CIN_PATTERN = /^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$/;

export function validateCin(identifier: string, currentYear = new Date().getFullYear()): { issues: Issue[]; details: CinDetails | null } {
  const issues: Issue[] = [];
  const error = (code: string, field: string, message: string) => issues.push({ code, field, message, severity: 'error' });
  const warning = (code: string, field: string, message: string) => issues.push({ code, field, message, severity: 'warning' });
  if (identifier.length !== 21) {
    error('CIN_LENGTH', 'Length', `CIN must be exactly 21 characters; received ${identifier.length}.`);
    if (!/^[A-Z0-9]*$/.test(identifier)) error('CIN_CHARACTERS', 'Characters', 'Use only ASCII letters and digits; no internal spaces or punctuation.');
    return { issues, details: null };
  }
  const listing = identifier.slice(0, 1);
  const industryCode = identifier.slice(1, 6);
  const stateCode = identifier.slice(6, 8);
  const year = identifier.slice(8, 12);
  const companyTypeCode = identifier.slice(12, 15);
  const registrationNumber = identifier.slice(15);
  if (!/^[LU]$/.test(listing)) error('CIN_LISTING', 'Listing status', 'Position 1 must be L (listed) or U (unlisted).');
  if (!/^[0-9]{5}$/.test(industryCode)) error('CIN_INDUSTRY', 'Industry code', 'Positions 2–6 must contain exactly five digits.');
  if (!/^[A-Z]{2}$/.test(stateCode)) error('CIN_STATE', 'State code', 'Positions 7–8 must contain two ASCII letters.');
  if (!/^[0-9]{4}$/.test(year)) error('CIN_YEAR_FORMAT', 'Incorporation year', 'Positions 9–12 must contain four digits.');
  else if (Number(year) === 0 || Number(year) > currentYear) error('CIN_YEAR_RANGE', 'Incorporation year', `Incorporation year must be between 0001 and ${currentYear}.`);
  if (!/^[A-Z]{3}$/.test(companyTypeCode)) error('CIN_COMPANY_TYPE', 'Company type', 'Positions 13–15 must contain three ASCII letters.');
  if (!/^[0-9]{6}$/.test(registrationNumber)) error('CIN_REGISTRATION', 'Registration number', 'Positions 16–21 must contain six digits.');
  if (issues.length) return { issues, details: null };
  const state = STATES[stateCode] ?? null;
  const companyType = COMPANY_TYPES[companyTypeCode] ?? null;
  if (!state) warning('UNKNOWN_STATE', 'State code', `State code "${stateCode}" is not in the reference mapping; state cannot be decoded.`);
  if (!companyType) warning('UNKNOWN_COMPANY_TYPE', 'Company type', `Company type code "${companyTypeCode}" is not in the reference mapping; type cannot be decoded.`);
  return { issues, details: { listingStatus: listing === 'L' ? 'Listed' : 'Unlisted', industryCode, stateCode, state, incorporationYear: Number(year), companyTypeCode, companyType, registrationNumber } };
}
