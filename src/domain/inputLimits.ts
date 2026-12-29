export const MAX_BATCH_CHARACTERS = 250_000;
export const MAX_IDENTIFIERS = 5_000;
export const MAX_LINE_CHARACTERS = 256;

export function inspectInput(input: string): { lineCount: number | null; error: string | null } {
  if (input.length > MAX_BATCH_CHARACTERS) return {
    lineCount: null,
    error: 'Batch exceeds 250,000 characters. Split it into smaller batches; no input has been removed.',
  };
  const lines = input.split(/\r\n|\r|\n/);
  let lineCount = 0;
  let overlongLine = 0;
  for (const [index, line] of lines.entries()) {
    if (!line.trim()) continue;
    lineCount++;
    if (!overlongLine && line.trim().length > MAX_LINE_CHARACTERS) overlongLine = index + 1;
  }
  const error = lineCount > MAX_IDENTIFIERS
      ? 'Please enter at most 5,000 identifiers per batch.'
      : overlongLine
        ? `Line ${overlongLine} exceeds 256 characters. Shorten or remove that line before validating. No input has been removed.`
        : null;
  return { lineCount, error };
}
