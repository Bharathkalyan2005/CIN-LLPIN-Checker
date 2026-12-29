import { ArrowRight, ClipboardList, Eraser } from 'lucide-react';
import type { FormEvent } from 'react';
import { inspectInput } from '../domain/inputLimits';

export const EXAMPLES = [
  'U72200TG2024PTC123456',
  'L17110MH1973PLC019786',
  'AAA-1234',
  'X12345DL2020PTC123456',
  'ABC1234',
  'U74140ZZ2020PTC123456',
].join('\n');

interface Props {
  input: string;
  onChange: (input: string) => void;
  onValidate: () => void;
  onClear: () => void;
}

export function IdentifierInput({ input, onChange, onValidate, onClear }: Props) {
  const { lineCount, error } = inspectInput(input);
  const submit = (e: FormEvent) => { e.preventDefault(); onValidate(); };
  return <section className="panel input-panel" aria-labelledby="input-title">
    <div className="panel-heading">
      <div className="section-icon"><ClipboardList size={20}/></div>
      <div><h2 id="input-title">Check identifiers</h2><p>Paste one CIN or LLPIN per line, or check a single identifier.</p></div>
    </div>
    <form onSubmit={submit}>
      <div className="input-label"><label htmlFor="identifiers">Identifiers</label><button type="button" className="text-button" onClick={() => onChange(EXAMPLES)}>Load examples</button></div>
      <textarea id="identifiers" value={input} onChange={e => onChange(e.target.value)} placeholder={'U72200TG2024PTC123456\nAAA-1234'} aria-describedby={error ? 'input-help input-error' : 'input-help'} aria-invalid={!!error} spellCheck={false} autoComplete="off" autoCapitalize="off" />
      <div className="input-meta" id="input-help"><span>One identifier per line · case-insensitive</span><span>{lineCount === null ? 'Batch too large to count' : `${lineCount.toLocaleString()} ${lineCount === 1 ? 'identifier' : 'identifiers'}`}</span></div>
      <div className="input-actions">
        <button type="submit" className="button primary" disabled={!lineCount || !!error}>Validate identifiers <ArrowRight size={16}/></button>
        <button type="button" className="button secondary" onClick={onClear} disabled={!input}><Eraser size={16}/> Clear</button>
      </div>
      <p className="input-limits">Up to 5,000 identifiers, 250,000 characters per batch, and 256 characters per line.</p>
      {error && <p className="error-text" id="input-error" role="alert">{error}</p>}
    </form>
  </section>;
}
