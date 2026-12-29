import type { CharacterDiagnostic } from '../types';

export function invalidCharacters(
  characters: string[], offset: number, allowed: RegExp, expected: string,
): CharacterDiagnostic[] {
  return characters.flatMap((actual, index) => allowed.test(actual)
    ? []
    : [{ position: offset + index + 1, actual, expected }]);
}

function describeCharacter(actual: string): string {
  if (actual === ' ') return 'a space';
  if (actual === '\t') return 'a tab';
  if (actual === '\n') return 'a line break';
  if (actual === '\r') return 'a carriage return';
  const point = actual.codePointAt(0)!;
  if (point < 32 || point >= 127) {
    const code = 'U+' + point.toString(16).toUpperCase().padStart(4, '0');
    // Do not emit invisible/control characters directly into the message.
    return /[\p{C}\p{Z}]/u.test(actual) ? `Unicode character ${code}` : `${JSON.stringify(actual)} (${code})`;
  }
  return JSON.stringify(actual);
}

export function describeDiagnostics(diagnostics: CharacterDiagnostic[]): string {
  return diagnostics.map(({ position, actual, expected }) => actual === null
    ? `Position ${position}: missing ${expected}.`
    : `Position ${position}: found ${describeCharacter(actual)}; expected ${expected}.`
  ).join(' ');
}

export function countProblem(actual: number, expected: number): string {
  const difference = Math.abs(actual - expected);
  return `${difference} character${difference === 1 ? '' : 's'} ${actual < expected ? 'missing' : 'extra'}.`;
}
