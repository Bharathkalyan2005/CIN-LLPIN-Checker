import test from 'node:test';
import assert from 'node:assert/strict';
import { validateIdentifier, validateBulk, summarize } from '../src/domain/validators/bulk.validator.ts';
import { validateCin, CIN_PATTERN } from '../src/domain/validators/cin.validator.ts';
import { validateLlpin, LLPIN_PATTERN } from '../src/domain/validators/llpin.validator.ts';
import { csvCell, resultsToCsv } from '../src/utils/exportCsv.ts';
import { inspectInput } from '../src/domain/inputLimits.ts';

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

test('character diagnostics name exact CIN position, actual and expected value', () => {
  const r = check('U72A00TG2024PTC123456');
  assert.deepEqual(r.issues[0].characters, [{ position:4, actual:'A', expected:'a digit (0–9)' }]);
  assert.match(r.issues[0].message, /Position 4: found "A"; expected a digit/);
});
test('multiple wrong characters in one segment have independent positions', () => {
  const r = check('U7A2B0TG2024PTC123456');
  assert.deepEqual(r.issues[0].characters.map(c=>[c.position,c.actual]), [[3,'A'],[5,'B']]);
});
test('wrong length CIN locates explicit internal whitespace, not shifted fields', () => {
  const r = check('U72200 TG2024PTC123456');
  assert.deepEqual(r.issues.map(i=>i.code), ['CIN_LENGTH','CIN_CHARACTERS']);
  assert.deepEqual(r.issues[1].characters.map(c=>[c.position,c.actual]), [[7,' ']]);
  assert.match(r.issues[1].message, /Position 7: found a space/);
});
test('Unicode characters are counted as one visible position', () => {
  const r = check('U72200T😀2024PTC123456');
  assert.equal(r.status,'invalid');
  assert.deepEqual(r.issues[0].characters.map(c=>[c.position,c.actual]), [[8,'😀']]);
  assert.match(r.issues[0].message,/U\+1F600/);
});
test('missing LLPIN hyphen is a missing character, not an incorrect digit', () => {
  const r = check('ABC1234');
  assert.deepEqual(r.issues[0].characters,[{position:4,actual:null,expected:'a hyphen (-)'}]);
  assert.match(r.issues[0].message, /received 7 characters/);
});
test('LLPIN wrong prefix, dash and digit each have an exact position', () => {
  const r = check('A1C–12A4');
  assert.deepEqual(r.issues.flatMap(i=>i.characters ?? []).map(c=>[c.position,c.actual]), [[2,'1'],[4,'–'],[7,'A']]);
  assert.match(r.issues[1].message,/U\+2013/);
});
test('ambiguous missing CIN character is not guessed', () => {
  const r = check('U72200TG2024PTC12345');
  assert.match(r.issues[0].message,/1 character missing/);
  assert.match(r.issues[0].message,/received 20 characters/);
  assert.equal(r.issues[0].characters,undefined);
});
test('year range errors identify the actual year and segment', () => {
  const r = check('U72200TG2027PTC123456');
  assert.equal(r.issues[0].message,'Positions 9–12: year 2027 is invalid. Use 1850–2026.');
});

test('wrong-length LLPIN and unknown format report the actual normalized character count', () => {
  assert.match(check('ABC-12345').issues[0].message, /received 9 characters/);
  assert.match(check('  BAD  ').issues[0].message, /received 3 characters/);
  assert.match(check('U72200TG2024PTC1234567').issues[0].message, /received 22 characters/);
});

test('malformed LLPINs use LLPIN diagnostics regardless of nearby lengths', () => {
  for (const id of ['AB-1234', 'A1C-12345', 'ABCD-1234', 'ABC\u201312345678901234567890', 'ABC12345678901234567890']) {
    const r = check(id);
    assert.equal(r.type, 'LLPIN', id);
    assert.equal(r.status, 'invalid');
    assert.ok(r.issues.every(i => i.code.startsWith('LLPIN_')));
  }
});
test('a corrupted CIN retains its CIN diagnosis', () => {
  assert.equal(check('U72-00TG2024PTC123456').type, 'CIN');
  assert.equal(check('U72200TG').type, 'CIN');
});
test('unknown format still identifies forbidden characters', () => {
  const r = check('!?');
  assert.equal(r.type, 'Unknown');
  assert.deepEqual(r.issues[0].characters.map(c => c.position), [1,2]);
});
test('malformed LLPIN with missing separator and wrong prefix reports both root causes', () => {
  const r = check('A1C1234');
  assert.deepEqual(r.issues.flatMap(i => i.characters ?? []).map(c => [c.position,c.actual]), [[2,'1'],[4,null]]);
});
test('oversized batches reject entirely with explicit errors', () => {
  const text = ' '.repeat(250001) + CIN;
  assert.match(inspectInput(text).error, /250,000/);
  assert.throws(() => validateBulk(text), /250,000/);
  assert.throws(() => validateBulk(Array(5001).fill(CIN).join('\n')), /5,000/);
  assert.throws(() => validateBulk(CIN+'\n'+'A'.repeat(257)), /Line 2 exceeds 256/);
  assert.equal(check('A'.repeat(10000)).issues[0].code, 'LINE_LIMIT');
});
test('batch and line limits include the exact boundary', () => {
  assert.equal(inspectInput(' '.repeat(250000)).error, null);
  assert.equal(inspectInput('A'.repeat(256)).error, null);
  assert.equal(inspectInput(Array(5000).fill(CIN).join('\n')).lineCount, 5000);
});
for (const year of ['0000', '0001', '0100', '1700', '1849', '2027', '9999']) {
  test(`year ${year} outside inclusive 1850-2026 range is invalid`, () => {
    const r = check(`U72200TG${year}PTC123456`);
    assert.equal(r.status, 'invalid');
    assert.equal(r.details, null);
    assert.equal(r.issues[0].code, 'CIN_YEAR_RANGE');
    assert.equal(r.issues[0].severity, 'error');
    assert.equal(r.issues[0].message, `Positions 9–12: year ${year} is invalid. Use 1850–2026.`);
  });
}
for (const year of ['1850', '1851', '1885', '2026']) {
  test(`year ${year} inside inclusive range is valid`, () => {
    const r = check(`U72200TG${year}PTC123456`);
    assert.equal(r.status, 'valid');
    assert.equal(r.details.incorporationYear, Number(year));
  });
}
test('invalid years remain invalid even with unknown codes or duplicates', () => {
  const id = 'U72200ZZ0001ABC123456';
  const rows = validateBulk(id+'\n'+id, 2026);
  assert.deepEqual(rows.map(r => r.status), ['invalid', 'invalid']);
  assert.equal(summarize(rows).invalid, 2);
  assert.equal(rows[1].duplicateOf, 1);
});
test('current-year boundary rolls forward when the clock year changes', () => {
  assert.equal(validateIdentifier('U72200TG2027PTC123456', 1, 2027).status, 'valid');
  assert.equal(validateIdentifier('U72200TG2028PTC123456', 1, 2027).issues[0].message, 'Positions 9–12: year 2028 is invalid. Use 1850–2027.');
});
test('CSV labels review status and unknown values explicitly', () => {
  const csv = resultsToCsv(validateBulk('U72200ZZ2024ABC123456\nAAA-1234', 2026));
  assert.ok(csv.includes('Format valid - review'));
  assert.ok(csv.includes('Unknown code'));
  assert.ok(csv.includes('"Passed"'));
});
test('CSV protects leading zeros and invisible formula prefixes without formulas', () => {
  assert.equal(csvCell('012345'), '"\'012345"');
  assert.equal(csvCell('\u200B=1+1'), '"\'\u200B=1+1"');
  assert.ok(resultsToCsv([check('L74140MH2001PLC012345')]).includes('"\'012345"'));
  assert.equal(csvCell('2024'), '"2024"');
});
