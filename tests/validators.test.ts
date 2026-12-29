import { describe, expect, it } from 'vitest';
import { validateBulk, validateIdentifier, summarize } from '../src/domain/validators/bulk.validator';
import { validateCin } from '../src/domain/validators/cin.validator';
import { validateLlpin } from '../src/domain/validators/llpin.validator';
import { csvCell, resultsToCsv } from '../src/utils/exportCsv';

const cin = 'U72200TG2024PTC123456';
const check = (value: string) => validateIdentifier(value, 1, 2026);

describe('CIN', () => {
  it('decodes every segment', () => expect(check(cin).details).toEqual({ listingStatus:'Unlisted', industryCode:'72200', stateCode:'TG', state:'Telangana', incorporationYear:2024, companyTypeCode:'PTC', companyType:'Private Limited Company', registrationNumber:'123456' }));
  it('preserves leading zeroes in registration numbers', () => expect(check('L74140MH2001PLC012345').details?.registrationNumber).toBe('012345'));
  it.each([
    ['X72200TG2024PTC123456','CIN_LISTING'],
    ['U72A00TG2024PTC123456','CIN_INDUSTRY'],
    ['U72200T12024PTC123456','CIN_STATE'],
    ['U72200TG20A4PTC123456','CIN_YEAR_FORMAT'],
    ['U72200TG2027PTC123456','CIN_YEAR_RANGE'],
    ['U72200TG0000PTC123456','CIN_YEAR_RANGE'],
    ['U72200TG2024P1C123456','CIN_COMPANY_TYPE'],
    ['U72200TG2024PTC12345A','CIN_REGISTRATION'],
    [cin.slice(0,-1),'CIN_LENGTH'],
  ])('diagnoses %s', (value, code) => expect(check(value).issues.map(i=>i.code)).toContain(code));
  it('warns on unknown state and type rather than guessing', () => expect(check('U72200ZZ2024ABC123456')).toMatchObject({ status:'warning', details:{state:null,companyType:null} }));
  it('accepts documented historical year and code', () => expect(check('U40109UR2001SGC025867').status).toBe('valid'));
  it.each(['0000','0001','0100','1700','1849','2027','9999'])('rejects out-of-range year %s', year => {
    expect(check(`U72200TG${year}PTC123456`)).toMatchObject({
      status: 'invalid', details: null, issues: [{ code: 'CIN_YEAR_RANGE', severity: 'error', message: `Positions 9–12: year ${year} is invalid. Use 1850–2026.` }],
    });
  });
  it.each(['1850','1851','1885','2026'])('accepts in-range year %s', year => {
    expect(check(`U72200TG${year}PTC123456`)).toMatchObject({ status: 'valid', details: { incorporationYear: Number(year) } });
  });
  it('accumulates independent segment errors', () => expect(validateCin('X72A00T120A4P1C12345A',2026).issues).toHaveLength(6));
});
describe('LLPIN', () => {
  it('does not infer company details', () => expect(check('aaa-1234')).toMatchObject({ type:'LLPIN',status:'valid',details:null,identifier:'AAA-1234' }));
  it.each(['ABC1234','AB-1234','ABC-12A4','ABC–1234','ＡBC-1234','ABC-12345'])('rejects %s', value => expect(check(value).status).toBe('invalid'));
  it('reports one root cause for a missing separator', () => expect(validateLlpin('ABC1234').map(i=>i.code)).toEqual(['LLPIN_HYPHEN']));
});
describe('bulk and export', () => {
  it('preserves lines, skips blanks and detects normalized duplicates', () => {
    const rows = validateBulk(cin+'\r\n\nAAA-1234\n '+cin.toLowerCase()+' \rBAD',2026);
    expect(rows.map(r=>r.line)).toEqual([1,3,4,5]);
    expect(rows[2].duplicateOf).toBe(1);
    expect(summarize(rows)).toEqual({total:4,valid:2,warning:1,invalid:1,duplicates:1});
  });
  it('handles empty and invalid repeated input', () => {expect(validateBulk(' \n')).toEqual([]);expect(validateBulk('BAD\nBAD')[1].status).toBe('invalid');});
  it('quotes embedded quotes and protects spreadsheet formulas', () => {expect(csvCell('a,"b"')).toBe('"a,""b"""');expect(csvCell('=1+1')).toBe('"\'=1+1"');});
  it('exports LLPIN unavailable fields honestly', () => expect(resultsToCsv(validateBulk('AAA-1234'))).toContain('Not encoded'));
});

describe('character-level diagnostics', () => {
  it.each([[cin.slice(0,-1),20], ['ABC-12345',9], ['ABC1234',7], ['BAD',3]])('reports the character count for %s', (value, length) => {
    expect(check(value as string).issues[0].message).toContain(`received ${length} characters`);
  });
  it('reports exact positions for multiple wrong CIN digits', () => {
    const r = check('U7A2B0TG2024PTC123456');
    expect(r.issues[0].characters?.map(c=>[c.position,c.actual])).toEqual([[3,'A'],[5,'B']]);
  });
  it('reports an internal space at its actual position', () => {
    expect(check('U72200 TG2024PTC123456').issues[1].message).toContain('Position 7: found a space');
  });
  it('distinguishes a missing LLPIN separator from an incorrect character', () => {
    expect(check('ABC1234').issues[0].characters).toEqual([{position:4,actual:null,expected:'a hyphen (-)'}]);
  });
  it('counts supplementary Unicode characters once', () => {
    expect(check('U72200T😀2024PTC123456').issues[0].characters?.[0]).toMatchObject({position:8,actual:'😀'});
  });
});
