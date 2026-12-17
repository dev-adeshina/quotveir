import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type BadgeTone =
    | 'neutral'
    | 'brand'
    | 'accent'
    | 'success'
    | 'warning'
    | 'danger';

const toneClasses: Record<BadgeTone, string> = {
    neutral: 'bg-surface-subtle text-text-secondary border-border-default',
    brand: 'bg-brand-cobalt-soft text-brand-cobalt-hover border-brand-cobalt-border',
    accent: 'bg-accent-cognac-soft text-accent-cognac-strong border-accent-cognac-border',
    success: 'bg-status-success-soft text-status-success border-status-success/30',
    warning: 'bg-status-warning-soft text-status-warning border-status-warning/30',
    danger: 'bg-status-danger-soft text-status-danger border-status-danger/30',
};

export function Badge({
    children,
    tone = 'neutral',
    className,
}: {
    children: ReactNode;
    tone?: BadgeTone;
    className?: string;
}) {
    return (
        <span
            className={cn(
                'inline-flex items-center rounded-pill border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
                toneClasses[tone],
                className,
            )}
        >
            {children}
        </span>
    );
}

export function statusTone(status: string): BadgeTone {
    const normalized = status.toLowerCase();

    if (['approved', 'verified', 'accepted'].includes(normalized)) {
        return 'success';
    }

    if (['sent', 'in review', 'new', 'payment submitted'].includes(normalized)) {
        return 'warning';
    }

    if (['replaced', 'expired', 'paused', 'rejected'].includes(normalized)) {
        return 'danger';
    }

    if (['draft', 'completed'].includes(normalized)) {
        return 'brand';
    }

    return 'neutral';
}
