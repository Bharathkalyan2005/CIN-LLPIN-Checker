import { useEffect, useMemo, useRef, useState } from 'react';
import { LockKeyhole, ShieldCheck } from 'lucide-react';
import { Header } from './components/Header';
import { IdentifierInput } from './components/IdentifierInput';
import { FormatGuide } from './components/FormatGuide';
import { ResultSummary } from './components/ResultSummary';
import { ResultsTable } from './components/ResultsTable';
import { summarize, validateBulk } from './domain/validators/bulk.validator';
import type { ValidationResult } from './domain/types';
import { inspectInput } from './domain/inputLimits';

export default function App() {
  const [input, setInput] = useState('');
  const [stale, setStale] = useState(false);
  const [results, setResults] = useState<ValidationResult[]>([]);
  const [run, setRun] = useState(0);
  const summaryRef = useRef<HTMLDivElement>(null);
  const summary = useMemo(() => summarize(results), [results]);
  useEffect(() => {
    if (results.length) {
      summaryRef.current?.scrollIntoView?.({ block: 'start', behavior: 'auto' });
      summaryRef.current?.focus({ preventScroll: true });
    }
  }, [results, run]);
  const validate = () => {
    const { lineCount, error } = inspectInput(input);
    if (!lineCount || error) return;
    setResults(validateBulk(input));
    setStale(false);
    setRun(r => r+1);
  };
  const changeInput = (value: string) => {
    if (value === input) return;
    setInput(value);
    if (results.length) {
      setStale(true);
      setResults([]);
      setRun(r => r+1);
    }
  };
  const clear = () => { setInput(''); setResults([]); setStale(false); setRun(r => r+1); };
  return <>
    <Header/>
    <main id="main" className="container">
      <div className="hero">
        <div><div className="eyebrow"><ShieldCheck size={15}/> Indian corporate identifiers</div><h1>CIN & LLPIN Checker</h1><p>Validate corporate identification numbers, decode CIN details, and export results in seconds.</p></div>
        <div className="privacy"><LockKeyhole size={16}/><span>Private by design<br/><small>Processed in your browser</small></span></div>
      </div>
      <div className="workspace-grid"><IdentifierInput input={input} onChange={changeInput} onValidate={validate} onClear={clear}/><FormatGuide/></div>
      <div ref={summaryRef} className="summary-anchor" tabIndex={-1} aria-label="Validation summary">{!stale && <ResultSummary summary={summary}/>}</div>
      <ResultsTable key={run} results={results} stale={stale}/>
      {summary.duplicates > 0 && <p className="duplicate-note">{summary.duplicates} duplicate {summary.duplicates === 1 ? 'entry' : 'entries'} found. Duplicate rows remain in the results and export.</p>}
      <footer><span>FileSure internship assignment · Format validation only</span><a href="https://www.mca.gov.in/" target="_blank" rel="noreferrer">Verify registration on MCA</a></footer>
    </main>
  </>;
}
