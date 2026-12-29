// MCA state abbreviations table, plus historical CIN codes documented
// in MCA strike-off notices and publicly filed company returns.
export const STATES: Readonly<Record<string, string>> = Object.freeze({
  AN: 'Andaman and Nicobar Islands', AP: 'Andhra Pradesh',
  AR: 'Arunachal Pradesh', AS: 'Assam', BR: 'Bihar',
  CG: 'Chhattisgarh', CT: 'Chhattisgarh', CH: 'Chandigarh',
  DD: 'Daman and Diu (legacy)', DH: 'Dadra and Nagar Haveli (legacy)',
  DN: 'Dadra and Nagar Haveli (legacy)', DL: 'Delhi', GA: 'Goa',
  GJ: 'Gujarat', HR: 'Haryana', HP: 'Himachal Pradesh',
  JK: 'Jammu and Kashmir', JH: 'Jharkhand', KA: 'Karnataka',
  KL: 'Kerala', LA: 'Ladakh', LD: 'Lakshadweep', MP: 'Madhya Pradesh',
  MH: 'Maharashtra', MN: 'Manipur', ML: 'Meghalaya', MZ: 'Mizoram',
  NL: 'Nagaland', OD: 'Odisha', OR: 'Odisha (legacy code)',
  PB: 'Punjab', PY: 'Puducherry', RJ: 'Rajasthan', SK: 'Sikkim',
  TN: 'Tamil Nadu', TG: 'Telangana', TS: 'Telangana',
  TR: 'Tripura', UK: 'Uttarakhand', UR: 'Uttarakhand (legacy code)',
  UP: 'Uttar Pradesh', WB: 'West Bengal',
});
