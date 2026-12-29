import type { ValidationResult } from '../domain/types';

// RFC 4180 escaping and mitigation for spreadsheet formula injection.
export function csvCell(value: string | number | null | undefined): string {
  let text = String(value ?? '');
  if (/^[\s\uFEFF]*[=+@-]/.test(text) || /^[\t\r\n]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}

export function resultsToCsv(results: ValidationResult[]): string {
  const headers = ['Line', 'Original input', 'Identifier', 'Identifier type', 'Validation status', 'Company type', 'Listing status', 'State', 'State code', 'Incorporation year', 'Industry code', 'Registration number', 'Duplicate of line', 'Issues'];
  return [headers, ...results.map(r => {
    const d = r.details;
    const llp = r.type === 'LLPIN' && r.status !== 'invalid';
    return [r.line, r.original, r.identifier, r.type, r.status, llp ? 'Limited Liability Partnership' : d?.companyType, llp ? 'Not applicable' : d?.listingStatus, llp ? 'Not encoded' : d?.state, d?.stateCode, llp ? 'Not encoded' : d?.incorporationYear, d?.industryCode, d?.registrationNumber, r.duplicateOf, r.issues.map(i => i.message).join(' | ')];
  })].map(row => row.map(csvCell).join(',')).join('\r\n');
}

export function downloadCsv(results: ValidationResult[]): void {
  const url = URL.createObjectURL(new Blob(['\uFEFF', resultsToCsv(results)], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'corporate-id-results.csv';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
