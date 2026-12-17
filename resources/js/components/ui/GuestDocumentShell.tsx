import type { ReactNode } from 'react';
import { Link } from '@inertiajs/react';

export function GuestDocumentShell({
    title,
    description,
    children,
}: {
    title: string;
    description: string;
    children: ReactNode;
}) {
    return (
        <div className="min-h-screen bg-canvas">
            <header className="border-b border-border-default bg-surface">
                <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
                    <Link href="/" className="flex items-center gap-3">
                        <span className="flex size-9 items-center justify-center rounded-lg bg-brand-cobalt text-sm font-bold text-white">
                            QV
                        </span>
                        <span className="font-semibold tracking-tight text-text-primary">
                            QuotVeir
                        </span>
                    </Link>
                    <span className="rounded-pill border border-brand-cobalt-border bg-brand-cobalt-soft px-3 py-1 text-xs font-medium text-brand-cobalt-active">
                        Guest preview · view only
                    </span>
                </div>
            </header>
            <main className="mx-auto grid w-full max-w-5xl gap-6 px-4 py-8 sm:px-6 lg:py-12">
                <div>
                    <p className="text-xs font-semibold tracking-[0.12em] text-brand-cobalt uppercase">
                        {title}
                    </p>
                    <p className="mt-2 max-w-2xl text-sm leading-relaxed text-text-secondary">
                        {description}
                    </p>
                </div>
                {children}
            </main>
        </div>
    );
}
