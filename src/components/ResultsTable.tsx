import { useMemo, useState } from 'react';
import { Search, Download, ChevronLeft, ChevronRight, ChevronDown, CheckCircle as CircleCheck, AlertCircle as CircleAlert, XCircle as CircleX, FileSearch } from 'lucide-react';
import type { Status, ValidationResult } from '../domain/types';
import { downloadCsv } from '../utils/exportCsv';

const PAGE_SIZE = 25;
const statusLabel: Record<Status, string> = { valid: 'Passed', warning: 'Format valid - review', invalid: 'Invalid format' };

function ResultRow({ result }: { result: ValidationResult }) {
  const [expanded, setExpanded] = useState(false);
  const r = result;
  const d = r.details;
  const llp = r.type === 'LLPIN' && r.status !== 'invalid';
  const invalidPositions = new Set(r.issues.flatMap(issue => issue.characters ?? [])
    .filter(character => character.actual !== null).map(character => character.position));
  // Group valid text instead of creating one DOM node for every character.
  const identifierContent = invalidPositions.size
    ? Array.from(r.identifier).reduce<{ text: string; invalid: boolean }[]>((parts, character, index) => {
      const invalid = invalidPositions.has(index + 1);
      const shown = invalid && /[\p{C}\p{Z}]/u.test(character)
        ? character === ' ' ? '␣' : character === '\t' ? '⇥' : `[U+${character.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')}]`
        : character;
      const previous = parts.at(-1);
      if (previous?.invalid === invalid) previous.text += shown;
      else parts.push({ text: shown, invalid });
      return parts;
    }, []).map((part, index) => part.invalid ? <mark className="invalid-character" key={index}>{part.text}</mark> : <span key={index}>{part.text}</span>)
    : r.identifier;
  const StatusIcon = r.status === 'valid' ? CircleCheck : r.status === 'warning' ? CircleAlert : CircleX;
  return <>
    <tr>
      <td className="line-number" data-label="Line">{r.line}</td>
      <td data-label="Identifier"><button className="identifier-button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)} aria-label={`Details for line ${r.line}: ${r.identifier}`}><ChevronDown size={15} className={expanded ? 'rotated' : ''}/><span className="identifier-characters">{identifierContent}</span></button></td>
      <td data-label="Entity"><span className="type-tag">{r.type}</span><div className="entity-label">{r.status === 'invalid' ? 'Unverified' : r.type === 'LLPIN' ? 'LLP' : 'Company'}</div></td>
      <td data-label="Status"><span className={'status-pill '+r.status}><StatusIcon size={14}/>{statusLabel[r.status]}</span></td>
      <td data-label="Company type">{llp ? 'LLP' : d?.companyType ?? (d ? 'Unknown code' : '—')}</td>
      <td data-label="Listing">{llp ? 'Not applicable' : d?.listingStatus ?? '—'}</td>
      <td data-label="State">{llp ? 'Not encoded' : d?.state ?? (d ? 'Unknown code' : '—')}</td>
      <td data-label="Year">{llp ? 'Not encoded' : d?.incorporationYear ?? '—'}</td>
      <td className="message-cell" data-label="Validation note">{r.issues.length ? r.issues.map(i => i.message).join(' ') : 'Format checks passed.'}</td>
    </tr>
    {expanded && <tr className="detail-row"><td colSpan={9}><div className="detail-grid">
      <div><span>Listing status</span><strong>{llp ? 'Not applicable' : d?.listingStatus ?? 'Unavailable'}</strong></div>
      <div><span>Industry code</span><strong>{llp ? 'Not encoded' : d?.industryCode ?? 'Unavailable'}</strong></div>
      <div><span>Registration number</span><strong>{llp ? 'Not encoded' : d?.registrationNumber ?? 'Unavailable'}</strong></div>
      <div><span>State / type codes</span><strong>{d ? d.stateCode+' / '+d.companyTypeCode : 'Not available'}</strong></div>
      {r.original !== r.identifier && <div><span>Original input</span><strong>{r.original}</strong></div>}
    </div>{r.issues.length > 0 && <ul className="detail-issues">{r.issues.map(i => <li key={i.code}><strong>{i.field}:</strong> {i.message}</li>)}</ul>}</td></tr>}
  </>;
}

export function ResultsTable({ results, stale }: { results: ValidationResult[]; stale: boolean }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Status | 'all'>('all');
  const [page, setPage] = useState(1);
  const filtered = useMemo(() => results.filter(r => (filter === 'all' || r.status === filter) && [r.identifier, r.type, r.details?.state, r.details?.companyType, r.details?.incorporationYear].join(' ').toLowerCase().includes(query.trim().toLowerCase())), [results, query, filter]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const activePage = Math.min(page, pages);
  const visible = filtered.slice((activePage - 1) * PAGE_SIZE, activePage * PAGE_SIZE);
  return <section className="panel results" aria-labelledby="results-title">
    <div className="results-heading"><div><h2 id="results-title">Validation results</h2><p>{results.length ? 'Inspect each identifier and expand a row for its decoded details.' : 'Your results will appear here after validation.'}</p></div><button className="button secondary" onClick={() => downloadCsv(results)} disabled={!results.length || stale}><Download size={16}/> Export CSV</button></div>
    {stale && <div className="stale-message" role="status">Input changed. Previous results and counts were cleared. Validate again to enable export.</div>}
    {results.length ? <>
      <div className="table-controls">
        <label className="search-box"><Search size={17}/><input aria-label="Search results" placeholder="Search identifiers, state or type" value={query} onChange={e => { setQuery(e.target.value); setPage(1); }}/></label>
        <label className="filter-label"><span>Filter</span><select aria-label="Filter by status" value={filter} onChange={e => { setFilter(e.target.value as Status | 'all'); setPage(1); }}><option value="all">All statuses</option><option value="valid">Passed (no warnings)</option><option value="warning">Format valid - review</option><option value="invalid">Invalid</option></select></label>
      </div>
      <div className="table-scroll" tabIndex={0} role="region" aria-label="Identifier results table"><table><thead><tr><th>Line</th><th>Identifier</th><th>Entity</th><th>Status</th><th>Company type</th><th>Listing</th><th>State</th><th>Year</th><th>Validation note</th></tr></thead><tbody>{visible.map(r => <ResultRow key={r.line} result={r}/>)}</tbody></table>{!visible.length && <p className="no-match">No results match the selected filters.</p>}</div>
      <div className="pagination"><span>{filtered.length ? (activePage-1)*PAGE_SIZE+1 : 0}–{Math.min(activePage*PAGE_SIZE, filtered.length)} of {filtered.length} results</span><div><button className="icon-button" aria-label="Previous page" disabled={activePage === 1} onClick={() => setPage(activePage-1)}><ChevronLeft size={18}/></button><span>Page {activePage} of {pages}</span><button className="icon-button" aria-label="Next page" disabled={activePage === pages} onClick={() => setPage(activePage+1)}><ChevronRight size={18}/></button></div></div>
    </> : <div className="empty-state"><span className="empty-icon"><FileSearch size={28}/></span><h3>No identifiers checked yet</h3><p>Enter identifiers above, or load examples to try the checker.</p></div>}
  </section>;
}
