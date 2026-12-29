export type IdentifierType = 'CIN' | 'LLPIN' | 'Unknown';
export type Severity = 'error' | 'warning';
export type Status = 'valid' | 'warning' | 'invalid';

export interface Issue {
  code: string;
  field: string;
  message: string;
  severity: Severity;
}

export interface CinDetails {
  listingStatus: 'Listed' | 'Unlisted';
  industryCode: string;
  stateCode: string;
  state: string | null;
  incorporationYear: number;
  companyTypeCode: string;
  companyType: string | null;
  registrationNumber: string;
}

export interface ValidationResult {
  line: number;
  original: string;
  identifier: string;
  type: IdentifierType;
  status: Status;
  issues: Issue[];
  details: CinDetails | null;
  duplicateOf?: number;
}

export interface Summary {
  total: number;
  valid: number;
  warning: number;
  invalid: number;
  duplicates: number;
}
