import type { ReactNode } from 'react';

export function PageHeader({
    eyebrow,
    title,
    description,
    actions,
}: {
    eyebrow?: string;
    title: string;
    description?: string;
    actions?: ReactNode;
}) {
    return (
        <header className="flex flex-col gap-4 border-b border-border-default pb-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl space-y-2">
                {eyebrow && (
                    <p className="text-xs font-semibold tracking-[0.12em] text-brand-cobalt uppercase">
                        {eyebrow}
                    </p>
                )}
                <h1 className="text-2xl font-semibold tracking-tight text-text-primary sm:text-[28px]">
                    {title}
                </h1>
                {description && (
                    <p className="text-sm leading-relaxed text-text-secondary">
                        {description}
                    </p>
                )}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
    );
}
