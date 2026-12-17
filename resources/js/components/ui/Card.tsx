import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function Card({
    children,
    className,
}: {
    children: ReactNode;
    className?: string;
}) {
    return (
        <div
            className={cn(
                'rounded-lg border border-border-default bg-surface shadow-[0_1px_2px_rgba(23,35,45,0.04)]',
                className,
            )}
        >
            {children}
        </div>
    );
}

export function CardHeader({
    title,
    description,
    action,
}: {
    title: string;
    description?: string;
    action?: ReactNode;
}) {
    return (
        <div className="flex flex-col gap-2 border-b border-border-default px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
                <h2 className="text-sm font-semibold text-text-primary">{title}</h2>
                {description && (
                    <p className="mt-1 text-xs text-text-muted">{description}</p>
                )}
            </div>
            {action}
        </div>
    );
}

export function CardBody({
    children,
    className,
}: {
    children: ReactNode;
    className?: string;
}) {
    return <div className={cn('p-5', className)}>{children}</div>;
}
