import { ArrowRight, ClipboardList, Eraser } from 'lucide-react';
import type { FormEvent } from 'react';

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
  const lineCount = input.split(/\r\n|\r|\n/).filter(line => line.trim()).length;
  const submit = (e: FormEvent) => { e.preventDefault(); onValidate(); };
  return <section className="panel input-panel" aria-labelledby="input-title">
    <div className="panel-heading">
      <div className="section-icon"><ClipboardList size={20}/></div>
      <div><h2 id="input-title">Check identifiers</h2><p>Paste one CIN or LLPIN per line, or check a single identifier.</p></div>
    </div>
    <form onSubmit={submit}>
      <div className="input-label"><label htmlFor="identifiers">Identifiers</label><button type="button" className="text-button" onClick={() => onChange(EXAMPLES)}>Load examples</button></div>
      <textarea id="identifiers" value={input} onChange={e => onChange(e.target.value)} placeholder={'U72200TG2024PTC123456\nAAA-1234'} aria-describedby="input-help" spellCheck={false} autoComplete="off" maxLength={250000} />
      <div className="input-meta" id="input-help"><span>One identifier per line · case-insensitive</span><span>{lineCount.toLocaleString()} {lineCount === 1 ? 'identifier' : 'identifiers'}</span></div>
      <div className="input-actions">
        <button type="submit" className="button primary" disabled={!lineCount || lineCount > 5000}>Validate identifiers <ArrowRight size={16}/></button>
        <button type="button" className="button secondary" onClick={onClear} disabled={!input}><Eraser size={16}/> Clear</button>
      </div>
      {lineCount > 5000 && <p className="error-text" role="alert">Please enter at most 5,000 identifiers per batch.</p>}
    </form>
  </section>;
}
