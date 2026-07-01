import type { ReactNode } from 'react';
import './SectionTitle.css';

interface Props {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}

export default function SectionTitle({ title, subtitle, action }: Props) {
  return (
    <div className="section-title-wrapper">
      <div className="section-title-content">
        <h2 className="section-title">{title}</h2>
        {subtitle && <p className="section-subtitle">{subtitle}</p>}
      </div>
      {action && <div className="section-action">{action}</div>}
    </div>
  );
}
