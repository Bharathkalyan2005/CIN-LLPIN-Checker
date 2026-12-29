import { BookOpen, Info, ExternalLink } from 'lucide-react';
import { MIN_INCORPORATION_YEAR } from '../domain/validators/cin.validator';

const segments = [
  { example: 'U', label: 'Listing', description: 'L or U', color: 'blue' },
  { example: '72200', label: 'Industry', description: '5 digits', color: 'teal' },
  { example: 'TG', label: 'State', description: '2 letters', color: 'purple' },
  { example: '2024', label: 'Year', description: `${MIN_INCORPORATION_YEAR}-${new Date().getFullYear()}`, color: 'amber' },
  { example: 'PTC', label: 'Type', description: '3 letters', color: 'pink' },
  { example: '123456', label: 'Registration', description: '6 digits', color: 'slate' },
];
export function FormatGuide() {
  return <aside className="panel guide" aria-labelledby="guide-title">
    <div className="panel-heading"><div className="section-icon"><BookOpen size={20}/></div><div><h2 id="guide-title">Identifier guide</h2><p>Understand what each code contains.</p></div></div>
    <div className="guide-section">
      <div className="guide-title"><h3>CIN</h3><span className="length-tag">21 characters</span></div>
      <p>Corporate Identification Number</p>
      <div className="segments" aria-label="Example CIN breakdown">{segments.map(s => <span key={s.label} className={s.color}>{s.example}</span>)}</div>
      <dl className="legend">{segments.map(s => <div key={s.label}><dt><span className={'dot '+s.color}/>{s.label}</dt><dd>{s.description}</dd></div>)}</dl>
    </div>
    <div className="guide-section">
      <div className="guide-title"><h3>LLPIN</h3><span className="length-tag">8 characters</span></div>
      <p>Limited Liability Partnership Identification Number</p>
      <div className="segments"><span className="teal">AAA</span><span className="slate">-</span><span className="blue">1234</span></div>
      <p className="muted">Three letters, a hyphen and four digits. State, incorporation year and listing status are not encoded.</p>
    </div>
    <div className="guide-note"><Info size={17}/><p>Passed means format checks passed. Review means the format is valid but a warning needs attention. Neither verifies registration, current listing status or active company status.</p></div>
    <a className="source-link" href="https://www.mcacdm.nic.in/docs/metadata.pdf" target="_blank" rel="noreferrer">Official MCA format reference <ExternalLink size={13}/></a>
  </aside>;
}
