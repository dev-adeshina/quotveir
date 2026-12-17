import { Link } from '@inertiajs/react';
import type { ReactNode } from 'react';

type AuthLayoutProps = {
    children: ReactNode;
    variant?: 'standard' | 'editorial';
};

export function AuthLayout({
    children,
    variant = 'standard',
}: AuthLayoutProps) {
    if (variant === 'editorial') {
        return (
            <main className="min-h-screen bg-canvas lg:grid lg:grid-cols-2">
                <aside
                    aria-label="Account introduction"
                    className="relative isolate flex min-h-[430px] flex-col overflow-hidden bg-[#1d2027] px-5 py-6 text-white sm:px-8 sm:py-8 lg:min-h-screen lg:px-12 lg:py-10"
                >
                    <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-[radial-gradient(ellipse_at_15%_18%,rgba(168,91,42,0.42),transparent_38%),radial-gradient(ellipse_at_85%_72%,rgba(36,79,197,0.32),transparent_40%),linear-gradient(125deg,#302721_0%,#202128_52%,#171c24_100%)]"
                    />
                    <div
                        aria-hidden="true"
                        className="absolute top-24 -right-36 h-[34rem] w-[72%] rotate-[-15deg] rounded-[4rem] border border-white/10 bg-white/[0.035] shadow-2xl shadow-black/30"
                    />

                    <Link
                        href="/"
                        aria-label="Quotveir home"
                        className="relative z-10 flex w-fit items-center gap-2.5 text-lg font-semibold tracking-tight text-white"
                    >
                        <span className="flex size-9 items-center justify-center rounded-xl bg-white text-sm font-bold text-brand-cobalt">
                            Q
                        </span>
                        Quotveir
                    </Link>

                    <div className="relative z-10 mt-auto max-w-xl pt-12 pb-5 lg:pb-10">
                        <p
                            aria-hidden="true"
                            className="mb-8 text-[clamp(3.2rem,9vw,8rem)] leading-[0.82] font-semibold tracking-[-0.095em] whitespace-nowrap text-white select-none"
                        >
                            Quotveir
                        </p>
                        <p className="mb-3 text-xs font-semibold tracking-[0.2em] text-white/65 uppercase sm:text-sm">
                            QUOTATIONS · PROJECTS · MILESTONES
                        </p>
                        <h2 className="max-w-lg text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">
                            Clarity at every step.
                        </h2>
                        <p className="mt-4 max-w-lg text-sm leading-relaxed text-white/75 sm:text-base">
                            Bring service quotations, shared expectations, and
                            project milestones together in one calm workspace.
                        </p>
                        <ol
                            aria-label="Project workflow"
                            className="mt-7 flex flex-wrap items-center gap-2 text-xs text-white/80 sm:text-sm"
                        >
                            <li className="rounded-full border border-white/20 bg-white/10 px-3 py-2">
                                Quotations
                            </li>
                            <li aria-hidden="true" className="text-white/45">
                                →
                            </li>
                            <li className="rounded-full border border-white/20 bg-white/10 px-3 py-2">
                                Invoices
                            </li>
                            <li aria-hidden="true" className="text-white/45">
                                →
                            </li>
                            <li className="rounded-full border border-white/20 bg-white/10 px-3 py-2">
                                Milestones
                            </li>
                        </ol>
                    </div>
                </aside>

                <section className="relative flex min-h-screen items-center justify-center px-4 py-8 sm:px-8 lg:px-12">
                    <div className="w-full max-w-2xl">
                        <div className="mb-7 flex justify-end">
                            <Link
                                href="/"
                                className="rounded-md px-3 py-2 text-sm font-medium text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary"
                            >
                                Back to overview
                            </Link>
                        </div>
                        {children}
                    </div>
                </section>
            </main>
        );
    }

    return (
        <div className="min-h-screen bg-canvas">
            <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-6 sm:px-6 lg:px-8">
                <Link href="/" className="flex items-center gap-3">
                    <span className="flex size-9 items-center justify-center rounded-lg bg-brand-cobalt text-sm font-bold text-white">
                        QV
                    </span>
                    <span className="text-base font-semibold tracking-tight text-text-primary">
                        QuotVeir
                    </span>
                </Link>
                <Link
                    href="/"
                    className="rounded-md px-3 py-2 text-sm font-medium text-text-secondary hover:bg-surface-hover hover:text-text-primary"
                >
                    Back to overview
                </Link>
            </header>

            <main className="mx-auto grid min-h-[calc(100vh-5rem)] w-full max-w-6xl place-items-center px-4 pb-12 sm:px-6 lg:px-8">
                <div className="w-full max-w-2xl">{children}</div>
            </main>
        </div>
    );
}
