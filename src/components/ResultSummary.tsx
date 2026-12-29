import { ListChecks, CheckCircle as CircleCheck, AlertCircle as CircleAlert, XCircle as CircleX } from 'lucide-react';
import type { Summary } from '../domain/types';

export function ResultSummary({ summary }: { summary: Summary }) {
  const cards = [
    { label: 'Total checked', value: summary.total, icon: ListChecks, color: 'neutral' },
    { label: 'Passed (no warnings)', value: summary.valid, icon: CircleCheck, color: 'success' },
    { label: 'Format valid - review', value: summary.warning, icon: CircleAlert, color: 'warning' },
    { label: 'Invalid', value: summary.invalid, icon: CircleX, color: 'danger' },
  ];
  return <div className="summary-grid" aria-label="Validation summary" aria-live="polite">
    {cards.map(({ label, value, icon: Icon, color }) => <div className="summary-card" key={label}><div className="summary-top"><span>{label}</span><span className={'summary-icon '+color}><Icon size={19}/></span></div><strong>{value.toLocaleString()}</strong></div>)}
  </div>;
}
