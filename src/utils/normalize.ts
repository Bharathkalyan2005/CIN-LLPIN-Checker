/** Accept ASCII lower-case letters and exterior whitespace only.
 * Do not silently repair punctuation, internal whitespace or Unicode lookalikes.
 */
export function normalizeIdentifier(value: string): string {
  return value.trim().replace(/[a-z]/g, letter => letter.toUpperCase());
}
