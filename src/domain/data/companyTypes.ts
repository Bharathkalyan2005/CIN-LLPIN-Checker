// Government ASI Instruction Manual ownership code table; OPC from MCA notices.
export const COMPANY_TYPES: Readonly<Record<string, string>> = Object.freeze({
  PLC: 'Public Limited Company',
  PTC: 'Private Limited Company',
  OPC: 'One Person Company',
  GOI: 'Union Government Company',
  SGC: 'State Government Company',
  FLC: 'Public Limited Foreign Company Incorporated in India',
  FTC: 'Private Limited Foreign Company Incorporated in India',
  ULL: 'Public Company with Unlimited Liability',
  ULT: 'Private Company with Unlimited Liability',
  GAP: 'Guarantee & Association Public',
  GAT: 'Guarantee & Association Private',
  NPL: 'Non-profit Company (Section 8 / former Section 25)',
});
