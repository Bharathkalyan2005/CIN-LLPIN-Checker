import { useMemo, useRef, useState } from 'react';
import { LockKeyhole, ShieldCheck } from 'lucide-react';
import { Header } from './components/Header';
import { IdentifierInput } from './components/IdentifierInput';
import { FormatGuide } from './components/FormatGuide';
import { ResultSummary } from './components/ResultSummary';
import { ResultsTable } from './components/ResultsTable';
import { summarize, validateBulk } from './domain/validators/bulk.validator';
import type { ValidationResult } from './domain/types';

export default function App() {
  const [input, setInput] = useState('');
  const [validatedInput, setValidatedInput] = useState('');
  const [results, setResults] = useState<ValidationResult[]>([]);
  const [run, setRun] = useState(0);
  const summaryRef = useRef<HTMLDivElement>(null);
  const summary = useMemo(() => summarize(results), [results]);
  const validate = () => {
    if (!input.trim() || input.split(/\r\n|\r|\n/).filter(l => l.trim()).length > 5000) return;
    setResults(validateBulk(input));
    setValidatedInput(input);
    setRun(r => r+1);
    summaryRef.current?.scrollIntoView?.({ block: 'start', behavior: 'auto' });
  };
  const clear = () => { setInput(''); setResults([]); setValidatedInput(''); setRun(r => r+1); };
  return <>
    <Header/>
    <main id="main" className="container">
      <div className="hero">
        <div><div className="eyebrow"><ShieldCheck size={15}/> Indian corporate identifiers</div><h1>CIN & LLPIN Checker</h1><p>Validate corporate identification numbers, decode CIN details, and export results in seconds.</p></div>
        <div className="privacy"><LockKeyhole size={16}/><span>Private by design<br/><small>Processed in your browser</small></span></div>
      </div>
      <div className="workspace-grid"><IdentifierInput input={input} onChange={setInput} onValidate={validate} onClear={clear}/><FormatGuide/></div>
      <div ref={summaryRef} className="summary-anchor"><ResultSummary summary={summary}/></div>
      <ResultsTable key={run} results={results} stale={results.length > 0 && input !== validatedInput}/>
      {summary.duplicates > 0 && <p className="duplicate-note">{summary.duplicates} duplicate {summary.duplicates === 1 ? 'entry' : 'entries'} found. Duplicate rows remain in the results and export.</p>}
      <footer><span>FileSure internship assignment · Format validation only</span><a href="https://www.mca.gov.in/" target="_blank" rel="noreferrer">Verify registration on MCA</a></footer>
    </main>
  </>;
}
