import { Link } from '@inertiajs/react';
import { Badge } from '@/components/ui/Badge';
import { BackendHealthStatus } from '@/components/BackendHealthStatus';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Timeline } from '@/components/ui/Timeline';
import { mockTimelineItems } from '@/lib/mock/data';
import { quotations as providerQuotations } from '@/routes/provider';

const prototypeAreas = [
    {
        title: 'Identity & profiles',
        description:
            'Sign-in, verification, and client/provider role presentation foundations.',
        href: '/login',
    },
    {
        title: 'Workspaces',
        description:
            'Shared navigation frame for client and provider dashboard areas.',
        href: '/client/dashboard',
    },
    {
        title: 'Documents',
        description:
            'Quotation and invoice workspace entry points with isolated mock records.',
        href: providerQuotations.url(),
    },
    {
        title: 'Projects',
        description:
            'Milestone, chat, and notification areas connected to project workspaces.',
        href: '/provider/projects',
    },
];

export default function Welcome() {
    return (
        <main className="min-h-screen bg-canvas">
            <section
                id="overview"
                className="relative isolate min-h-[720px] overflow-hidden bg-[#1d2027] text-white sm:min-h-[760px] lg:min-h-[min(860px,100svh)]"
            >
                <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-[radial-gradient(ellipse_at_15%_18%,rgba(168,91,42,0.42),transparent_38%),radial-gradient(ellipse_at_85%_72%,rgba(36,79,197,0.32),transparent_40%),linear-gradient(125deg,#302721_0%,#202128_52%,#171c24_100%)]"
                />
                <div
                    aria-hidden="true"
                    className="absolute top-24 -right-36 h-[34rem] w-[72%] rotate-[-15deg] rounded-[4rem] border border-white/10 bg-white/[0.035] shadow-2xl shadow-black/30"
                />
                <div
                    aria-hidden="true"
                    className="absolute -bottom-48 -left-20 h-[28rem] w-[44rem] rotate-[18deg] rounded-[4rem] border border-white/10 bg-black/10"
                />

                <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 sm:px-8 sm:py-7 lg:px-12">
                    <Link
                        href="/"
                        aria-label="Quotveir home"
                        className="flex shrink-0 items-center gap-2.5 text-lg font-semibold tracking-tight text-white"
                    >
                        <span className="flex size-9 items-center justify-center rounded-xl bg-white text-sm font-bold text-brand-cobalt">
                            Q
                        </span>
                        Quotveir
                    </Link>

                    <nav
                        aria-label="Main navigation"
                        className="hidden items-center gap-8 text-sm font-medium text-white/75 md:flex"
                    >
                        <a
                            href="#overview"
                            className="transition-colors hover:text-white"
                        >
                            Overview
                        </a>
                        <a
                            href="#timeline-preview"
                            className="transition-colors hover:text-white"
                        >
                            Milestones
                        </a>
                        <a
                            href="#prototype-areas"
                            className="transition-colors hover:text-white"
                        >
                            Explore
                        </a>
                    </nav>

                    <div className="flex shrink-0 items-center gap-3 sm:gap-5">
                        <Link
                            href="/login"
                            className="text-sm font-medium text-white/90 transition-colors hover:text-white"
                        >
                            Sign in
                        </Link>
                        <Link
                            href="/register"
                            className="rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-text-primary transition-colors hover:bg-white/85 sm:px-5"
                        >
                            Register
                        </Link>
                    </div>
                </header>

                <div className="relative z-10 mx-auto max-w-7xl px-5 pt-8 pb-12 sm:px-8 sm:pt-12 lg:px-12 lg:pt-10">
                    <p
                        aria-hidden="true"
                        className="text-[clamp(4.2rem,18vw,16rem)] leading-[0.82] font-semibold tracking-[-0.095em] whitespace-nowrap text-white select-none"
                    >
                        Quotveir
                    </p>

                    <div className="mt-10 grid items-end gap-12 sm:mt-14 lg:mt-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
                        <div className="max-w-2xl">
                            <p className="mb-4 text-xs font-semibold tracking-[0.22em] text-white/65 uppercase sm:text-sm">
                                QUOTATIONS · PROJECTS · MILESTONES
                            </p>
                            <h1 className="max-w-xl text-4xl leading-[1.08] font-semibold tracking-tight text-white sm:text-5xl lg:text-6xl">
                                Good work starts with clarity.
                            </h1>
                            <p className="mt-5 max-w-lg text-base leading-relaxed text-white/75 sm:text-lg">
                                Create clear service quotations, keep project
                                conversations together, and follow every
                                milestone in one shared workspace.
                            </p>

                            <div className="mt-8 flex flex-wrap items-center gap-3">
                                <Link
                                    href="/register"
                                    className="rounded-full bg-brand-cobalt px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-black/20 transition-colors hover:bg-brand-cobalt-hover"
                                >
                                    Create an account
                                </Link>
                                <Link
                                    href="/login"
                                    className="rounded-full border border-white/30 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
                                >
                                    Sign in
                                </Link>
                            </div>

                            <ol
                                aria-label="Project workflow"
                                className="mt-10 flex flex-wrap items-center gap-2 text-sm text-white/80"
                            >
                                <li className="rounded-full border border-white/20 bg-white/10 px-4 py-2">
                                    Quotations
                                </li>
                                <li
                                    aria-hidden="true"
                                    className="text-white/45"
                                >
                                    →
                                </li>
                                <li className="rounded-full border border-white/20 bg-white/10 px-4 py-2">
                                    Invoices
                                </li>
                                <li
                                    aria-hidden="true"
                                    className="text-white/45"
                                >
                                    →
                                </li>
                                <li className="rounded-full border border-white/20 bg-white/10 px-4 py-2">
                                    Milestones
                                </li>
                            </ol>
                        </div>

                        <div
                            aria-hidden="true"
                            className="relative mx-auto w-full max-w-lg pb-4 sm:pb-8 lg:pb-2"
                        >
                            <div className="absolute top-7 -right-2 h-full w-[94%] rotate-3 rounded-3xl border border-white/15 bg-white/10" />
                            <div className="relative rounded-3xl border border-white/70 bg-[#f7f5f0] p-5 text-text-primary shadow-2xl shadow-black/35 sm:p-7">
                                <div className="flex items-start justify-between gap-4 border-b border-border-default pb-5">
                                    <div className="flex items-center gap-3">
                                        <span className="flex size-10 items-center justify-center rounded-xl bg-brand-cobalt text-sm font-bold text-white">
                                            Q
                                        </span>
                                        <div>
                                            <p className="text-xs font-semibold tracking-[0.14em] text-text-muted uppercase">
                                                Service quotation
                                            </p>
                                            <p className="mt-1 text-sm font-semibold">
                                                A clear place to begin
                                            </p>
                                        </div>
                                    </div>
                                    <span className="rounded-full bg-brand-cobalt-soft px-3 py-1 text-xs font-medium text-brand-cobalt">
                                        Shared
                                    </span>
                                </div>

                                <div className="space-y-4 py-5">
                                    <div className="h-2 w-2/5 rounded-full bg-text-primary/80" />
                                    <div className="h-2 w-full rounded-full bg-border-default" />
                                    <div className="h-2 w-4/5 rounded-full bg-border-default" />
                                    <div className="grid grid-cols-3 gap-3 pt-2">
                                        {['Scope', 'Terms', 'Next steps'].map(
                                            (item) => (
                                                <div
                                                    key={item}
                                                    className="rounded-xl border border-border-default bg-white px-3 py-3"
                                                >
                                                    <span className="block size-2 rounded-full bg-accent-cognac" />
                                                    <span className="mt-3 block text-xs font-medium text-text-secondary">
                                                        {item}
                                                    </span>
                                                </div>
                                            ),
                                        )}
                                    </div>
                                </div>

                                <div className="flex items-center justify-between border-t border-border-default pt-4 text-xs text-text-secondary">
                                    <span>
                                        From first quote to final milestone
                                    </span>
                                    <span className="flex gap-1">
                                        <i className="size-1.5 rounded-full bg-brand-cobalt" />
                                        <i className="size-1.5 rounded-full bg-brand-cobalt/35" />
                                        <i className="size-1.5 rounded-full bg-brand-cobalt/20" />
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <section className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-8 sm:py-16 lg:grid-cols-[0.9fr_1.1fr] lg:px-12">
                <div id="timeline-preview">
                    <Card className="h-full">
                        <CardHeader
                            title="Timeline preview"
                            description="A shared view of the work, from discovery to delivery."
                        />
                        <CardBody>
                            <Timeline
                                items={mockTimelineItems}
                                label="Prototype timeline preview"
                            />
                        </CardBody>
                    </Card>
                </div>

                <div id="prototype-areas" className="space-y-4">
                    <div className="space-y-2">
                        <Badge tone="brand">UI prototype foundation</Badge>
                        <h2 className="text-xl font-semibold tracking-tight text-text-primary sm:text-2xl">
                            Explore the prototype
                        </h2>
                        <p className="max-w-2xl text-sm leading-relaxed text-text-secondary sm:text-base">
                            Preview the client and provider flows. These
                            experiences use isolated mock data.
                        </p>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                        {prototypeAreas.map((area) => (
                            <Link
                                key={area.href}
                                href={area.href}
                                className="group"
                            >
                                <Card className="h-full transition-colors group-hover:border-brand-cobalt-border group-hover:bg-brand-cobalt-subtle">
                                    <CardBody className="space-y-2">
                                        <h3 className="text-base font-semibold text-text-primary">
                                            {area.title}
                                        </h3>
                                        <p className="text-sm leading-relaxed text-text-secondary">
                                            {area.description}
                                        </p>
                                        <span className="inline-block text-sm font-medium text-brand-cobalt">
                                            Explore →
                                        </span>
                                    </CardBody>
                                </Card>
                            </Link>
                        ))}
                    </div>
                    <div className="rounded-lg border border-border-default bg-surface px-4 py-3">
                        <BackendHealthStatus />
                    </div>
                </div>
            </section>
        </main>
    );
}
