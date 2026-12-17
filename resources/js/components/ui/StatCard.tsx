import type { ReactNode } from 'react';
import { Card } from '@/components/ui/Card';

export function StatCard({
    label,
    value,
    detail,
    icon,
}: {
    label: string;
    value: string | number;
    detail?: string;
    icon?: ReactNode;
}) {
    return (
        <Card className="p-5">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <p className="text-xs font-medium tracking-wide text-text-muted uppercase">
                        {label}
                    </p>
                    <p className="mt-2 text-2xl font-semibold text-text-primary tabular-nums">
                        {value}
                    </p>
                    {detail && <p className="mt-1 text-xs text-text-secondary">{detail}</p>}
                </div>
                {icon && (
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-brand-cobalt-subtle text-brand-cobalt">
                        {icon}
                    </span>
                )}
            </div>
        </Card>
    );
}
