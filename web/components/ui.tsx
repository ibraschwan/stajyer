'use client';

// macOS-style controls shared by the Settings window and the menu bar panel.

export function Toggle({ on, onChange, label, small }: { on: boolean; onChange: (v: boolean) => void; label: string; small?: boolean }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} className={`mac-switch${on ? ' on' : ''}${small ? ' sm' : ''}`} onClick={() => onChange(!on)}>
      <i />
    </button>
  );
}

export function Segmented({ value, options, onChange, label }: { value: number; options: string[]; onChange: (i: number) => void; label: string }) {
  return (
    <div className="mac-seg" role="radiogroup" aria-label={label}>
      {options.map((o, i) => (
        <button key={o} role="radio" aria-checked={value === i} className={value === i ? 'sel' : ''} onClick={() => onChange(i)}>
          {o}
        </button>
      ))}
    </div>
  );
}

export function Popup({ value, options, onChange, label }: { value: string; options: [string, string][]; onChange: (v: string) => void; label: string }) {
  return (
    <span className="mac-popup">
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
      <svg width="8" height="12" viewBox="0 0 8 12" aria-hidden>
        <path d="M1 4.5 4 1.5l3 3M1 7.5l3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export function Row({
  icon,
  color,
  title,
  desc,
  children,
  badge,
  target,
  onClick,
}: {
  icon?: React.ReactNode;
  color?: string;
  title: string;
  desc?: string;
  children?: React.ReactNode;
  badge?: string;
  target?: string;
  onClick?: () => void;
}) {
  return (
    <div className={`sys-row${onClick ? ' click' : ''}`} data-target={target} onClick={onClick}>
      {icon && (
        <span className="sys-row-ic" style={{ background: color }}>
          {icon}
        </span>
      )}
      <div className="sys-row-text">
        <b>
          {title}
          {badge && <em className="sys-badge">{badge}</em>}
        </b>
        {desc && <span>{desc}</span>}
      </div>
      {children && <div className="sys-row-ctl">{children}</div>}
    </div>
  );
}

export const Card = ({ children, className = '', target }: { children: React.ReactNode; className?: string; target?: string }) => (
  <div className={`sys-card ${className}`} data-target={target}>
    {children}
  </div>
);
