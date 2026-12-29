import { ShieldCheck, ExternalLink } from 'lucide-react';

export function Header() {
  return <header className="header">
    <div className="header-inner">
      <a className="brand" href="#main"><span className="brand-icon"><ShieldCheck size={23} /></span>Corporate<span className="brand-accent">ID</span></a>
      <a className="header-link" href="https://www.mca.gov.in/content/mca/global/en/mca/fo-llp-services/company-llp-name-search.html" target="_blank" rel="noreferrer">MCA registry <ExternalLink size={14} /></a>
    </div>
  </header>;
}
