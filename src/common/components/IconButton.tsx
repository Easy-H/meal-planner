import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    label: string;
    tooltip?: string;
    children: ReactNode;
}

export default function IconButton({ label, tooltip = label, className = 'icon-btn', children, ...props }: IconButtonProps) {
    return (
        <button {...props} type="button" className={className} aria-label={label}>
            {children}
            <span className="icon-btn-tooltip" aria-hidden="true">{tooltip}</span>
        </button>
    );
}
