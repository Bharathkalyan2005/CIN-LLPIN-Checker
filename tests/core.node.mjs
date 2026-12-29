import test from 'node:test';
import assert from 'node:assert/strict';
import { validateIdentifier, validateBulk, summarize } from '../src/domain/validators/bulk.validator.ts';
import { validateCin, CIN_PATTERN } from '../src/domain/validators/cin.validator.ts';
import { validateLlpin, LLPIN_PATTERN } from '../src/domain/validators/llpin.validator.ts';
import { csvCell, resultsToCsv } from '../src/utils/exportCsv.ts';

const CIN = 'U72200TG2024PTC123456';
const check = id => validateIdentifier(id, 1, 2026);
const cases = [
  ['valid CIN', () => { const r = check(CIN); assert.equal(r.status, 'valid'); assert.deepEqual(r.details, {listingStatus:'Unlisted',industryCode:'72200',stateCode:'TG',state:'Telangana',incorporationYear:2024,companyTypeCode:'PTC',companyType:'Private Limited Company',registrationNumber:'123456'}); }],
  ['listed CIN, leading zeros', () => { const r = check('L74140MH2001PLC012345'); assert.equal(r.details.listingStatus, 'Listed'); assert.equal(r.details.registrationNumber,'012345'); }],
  ['historical state codes', () => { assert.equal(check('U40109UR2001SGC025867').details.state,'Uttarakhand (legacy code)'); assert.equal(check('U72200OR2024PTC123456').status,'valid'); }],
  ['OPC code', () => assert.equal(check('U72200TG2024OPC123456').details.companyType,'One Person Company')],
  ['valid LLPIN never exposes details', () => { const r=check('AAA-1234'); assert.equal(r.status,'valid'); assert.equal(r.type,'LLPIN'); assert.equal(r.details,null); }],
  ['normalizes ASCII lowercase and outer space', () => assert.equal(check('  u72200tg2024ptc123456  ').identifier,CIN)],
  ['internal whitespace is rejected', () => assert.equal(check('U72200 TG2024PTC123456').status,'invalid')],
  ['Unicode lookalikes rejected', () => assert.equal(check('ＡAA-1234').status,'invalid')],
  ['Unicode expansion not silently accepted', () => assert.equal(check('ßA-1234').status,'invalid')],
  ['invalid listing', () => assert.equal(check('X72200TG2024PTC123456').issues[0].code,'CIN_LISTING')],
  ['precise industry error', () => assert.equal(check('U72A00TG2024PTC123456').issues[0].code,'CIN_INDUSTRY')],
  ['precise state error', () => assert.equal(check('U72200T12024PTC123456').issues[0].code,'CIN_STATE')],
  ['precise year format error', () => assert.equal(check('U72200TG20A4PTC123456').issues[0].code,'CIN_YEAR_FORMAT')],
  ['precise company type error', () => assert.equal(check('U72200TG2024P1C123456').issues[0].code,'CIN_COMPANY_TYPE')],
  ['precise registration error', () => assert.equal(check('U72200TG2024PTC12345A').issues[0].code,'CIN_REGISTRATION')],
  ['future year', () => assert.equal(check('U72200TG2027PTC123456').issues[0].code,'CIN_YEAR_RANGE')],
  ['year 0000', () => assert.equal(check('U72200TG0000PTC123456').issues[0].code,'CIN_YEAR_RANGE')],
  ['current year accepted', () => assert.equal(check('U72200TG2026PTC123456').status,'valid')],
  ['pre-2000 year accepted', () => assert.equal(check('U72200TG1885PTC123456').status,'valid')],
  ['unmapped state and company warn without guessing', () => {const r=check('U72200ZZ2024ABC123456'); assert.equal(r.status,'warning'); assert.equal(r.details.state,null); assert.equal(r.details.companyType,null); assert.equal(r.issues.length,2);}],
  ['invalid CIN length', () => assert.equal(check(CIN.slice(0,-1)).issues[0].code,'CIN_LENGTH')],
  ['missing LLPIN hyphen reports exactly one root cause', () => assert.deepEqual(check('ABC1234').issues.map(i=>i.code),['LLPIN_HYPHEN'])],
  ['LLPIN invalid prefix', () => assert.ok(validateLlpin('A1C-1234').some(i=>i.code==='LLPIN_PREFIX'))],
  ['LLPIN non-ASCII dash rejected', () => assert.ok(validateLlpin('ABC–1234').some(i=>i.code==='LLPIN_HYPHEN'))],
  ['LLPIN suffix error', () => assert.ok(validateLlpin('ABC-12A4').some(i=>i.code==='LLPIN_SUFFIX'))],
  ['LLPIN raw trailing newline is not valid', () => assert.ok(validateLlpin('ABC-1234\n').some(i=>i.code==='LLPIN_LENGTH'))],
  ['overlong LLPIN remains an LLPIN candidate', () => { const r=check('ABC-12345678901234567');assert.equal(r.type,'LLPIN');assert.equal(r.status,'invalid');assert.ok(r.issues.some(i=>i.code==='LLPIN_LENGTH')); }],
  ['mixed line endings, blanks and duplicates', () => {const r=validateBulk(CIN+'\r\n\rAAA-1234\n'+CIN.toLowerCase()+'\rBAD',2026);assert.deepEqual(r.map(x=>x.line),[1,3,4,5]);assert.equal(r[2].duplicateOf,1);assert.deepEqual(summarize(r),{total:4,valid:2,warning:1,invalid:1,duplicates:1});}],
  ['duplicates of invalid input stay invalid', () => {const r=validateBulk('BAD\nBAD',2026); assert.equal(r[1].status,'invalid'); assert.equal(r[1].duplicateOf,1);}],
  ['empty bulk', () => assert.deepEqual(validateBulk(' \r\n\t'),[])],
  ['multi-field errors', () => assert.ok(validateCin('X72A00T120A4P1C12345A',2026).issues.length>=6)],
  ['strict regexes', () => {assert.ok(CIN_PATTERN.test(CIN)); assert.ok(LLPIN_PATTERN.test('AAA-1234')); assert.ok(!LLPIN_PATTERN.test('AAA-1234 '));}],
  ['CSV quote escaping', () => assert.equal(csvCell('a,"b"'),'"a,""b"""')],
  ['CSV formula injection protection', () => {for (const input of ['=1+1',' +1','@SUM(A1)','-2','\t=1']) assert.ok(csvCell(input).startsWith('"\''));}],
  ['CSV includes all rows and explicit LLPIN limits', () => {const csv=resultsToCsv(validateBulk(CIN+'\nAAA-1234\nBAD',2026)); assert.equal(csv.split('\r\n').length,4); assert.ok(csv.includes('Not encoded')); assert.ok(csv.includes('Not applicable')); assert.ok(csv.includes('012345')===false);}],
  ['large batch of 5000', () => {const r=validateBulk(Array(5000).fill(CIN).join('\n'),2026); assert.equal(r.length,5000); assert.equal(summarize(r).duplicates,4999);}],
];
for (const [name, run] of cases) test(name,run);
