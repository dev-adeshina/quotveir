import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { Badge, statusTone } from '@/components/ui/Badge';
import { DataTable } from '@/components/ui/DataTable';
import { Timeline } from '@/components/ui/Timeline';
import { AppLayout } from '@/layouts/AppLayout';
import {
    clientNavigation,
    mockInvoices,
    mockNotifications,
    mockProjects,
    mockQuotes,
    mockServiceRequests,
    mockUser,
    providerNavigation,
} from '@/lib/mock/data';
import ProjectTimeline from '@/pages/project-timeline';
import Welcome from '@/pages/welcome';
import Workspace from '@/pages/workspace';

const inertiaState = vi.hoisted(() => ({ url: '/' }));
const inertiaAppState = vi.hoisted(() => ({ options: null as unknown }));
const createRootState = vi.hoisted(() => ({ calls: 0 }));

vi.mock('@inertiajs/react', async () => {
    const React = await import('react');

    return {
        Link: ({
            href,
            children,
            onClick: _onClick,
            ...props
        }: {
            href: string;
            children: React.ReactNode;
            onClick?: () => void;
            [key: string]: unknown;
        }) => React.createElement('a', { href, ...props }, children),
        usePage: () => ({ url: inertiaState.url }),
        createInertiaApp: (options: unknown) => {
            inertiaAppState.options = options;

            return Promise.resolve();
        },
    };
});

vi.mock('react-dom/client', () => ({
    createRoot: () => {
        createRootState.calls += 1;

        return { render: vi.fn() };
    },
}));

describe('prototype navigation frame', () => {
    it('renders the provider workspaces from the shared navigation data', () => {
        inertiaState.url = '/provider/dashboard';

        const markup = renderToStaticMarkup(
            <AppLayout title="Provider overview">
                <div>Overview content</div>
            </AppLayout>,
        );

        for (const item of providerNavigation) {
            expect(markup).toContain(`href="${item.href}"`);
            expect(markup).toContain(item.label);
        }
    });

    it('defines client workspace navigation without provider-only routes', () => {
        const hrefs = clientNavigation.map((item) => item.href);

        expect(hrefs).toContain('/client/dashboard');
        expect(hrefs).toContain('/client/requests');
        expect(hrefs).toContain('/client/quotations');
        expect(hrefs).toContain('/client/invoices');
        expect(hrefs).toContain('/client/projects');
        expect(hrefs).toContain('/client/chat');
        expect(hrefs).toContain('/client/notifications');
        expect(hrefs.some((href) => href.startsWith('/provider/'))).toBe(false);
    });

    it('renders responsive layout primitives for desktop and mobile', () => {
        inertiaState.url = '/provider/dashboard';

        const markup = renderToStaticMarkup(
            <AppLayout title="Provider overview">
                <div>Overview content</div>
            </AppLayout>,
        );

        expect(markup).toContain('fixed inset-y-0 left-0');
        expect(markup).toContain('md:flex');
        expect(markup).toContain('md:hidden');
        expect(markup).toContain('md:pl-64');
        expect(markup).toContain('sticky top-0');
        expect(markup).toContain('sm:px-6');
    });

    it('marks the active workspace role and keeps credentials out of the shell', () => {
        inertiaState.url = '/provider/dashboard';

        const markup = renderToStaticMarkup(
            <AppLayout title="Provider overview">
                <div>Overview content</div>
            </AppLayout>,
        );

        expect(markup).toContain('aria-current="page"');
        expect(markup).not.toContain('<form');
        expect(markup).not.toContain('password');
        expect(markup).not.toContain('token');
    });
});

describe('prototype workspace pages', () => {
    it('renders every defined workspace from its page key', () => {
        const pageKeys = [
            ...clientNavigation
                .slice(1)
                .map((item) => item.href.replace('/', '').replace('/', '-')),
            ...providerNavigation
                .slice(1)
                .map((item) => item.href.replace('/', '').replace('/', '-')),
        ];

        for (const pageKey of pageKeys) {
            inertiaState.url = `/${pageKey.replace('-', '/')}`;

            const markup = renderToStaticMarkup(
                <Workspace pageKey={pageKey} />,
            );

            expect(markup).not.toContain('Workspace unavailable');
        }
    });

    it('falls back safely when a workspace key is unknown', () => {
        inertiaState.url = '/prototype/does-not-exist';

        const markup = renderToStaticMarkup(
            <Workspace pageKey="does-not-exist" />,
        );

        expect(markup).toContain('Workspace unavailable');
    });

    it('renders identical markup when the same workspace is opened twice', () => {
        inertiaState.url = '/client/invoices';

        const first = renderToStaticMarkup(
            <Workspace pageKey="client-invoices" />,
        );
        const second = renderToStaticMarkup(
            <Workspace pageKey="client-invoices" />,
        );

        expect(first).toBe(second);
    });
});

describe('prototype visual patterns', () => {
    it('maps the specified typography scale into Tailwind theme tokens', () => {
        const css = readFileSync(
            new URL('../../css/app.css', import.meta.url),
            'utf8',
        );

        expect(css).toContain('--text-xs: 12px');
        expect(css).toContain('--text-sm: 14px');
        expect(css).toContain('--text-base: 16px');
        expect(css).toContain('--text-lg: 20px');
        expect(css).toContain('--text-xl: 24px');
        expect(css).toContain('--text-2xl: 32px');
    });

    it('maps document and milestone statuses to the expected tones', () => {
        expect(statusTone('Accepted')).toBe('success');
        expect(statusTone('Payment submitted')).toBe('warning');
        expect(statusTone('Expired')).toBe('danger');
        expect(statusTone('draft')).toBe('brand');
        expect(statusTone('unknown')).toBe('neutral');
    });

    it('renders status badges with a text label', () => {
        const markup = renderToStaticMarkup(
            <Badge tone="success">Verified</Badge>,
        );

        expect(markup).toContain('Verified');
        expect(markup).toContain('rounded-pill');
    });

    it('renders explicit empty and populated table states', () => {
        const empty = renderToStaticMarkup(
            <DataTable
                columns={[]}
                rows={[]}
                emptyMessage="Nothing here yet."
            />,
        );
        const populated = renderToStaticMarkup(
            <DataTable
                columns={[
                    {
                        key: 'id',
                        label: 'Reference',
                        render: (row: { id: string }) => row.id,
                    },
                ]}
                rows={[{ id: 'QV-2108-USD' }]}
            />,
        );

        expect(empty).toContain('Nothing here yet.');
        expect(empty).not.toContain('<table');
        expect(populated).toContain('<table');
        expect(populated).toContain('QV-2108-USD');
    });
});

describe('project timeline visual pattern', () => {
    it('renders milestones as a connected, ordered timeline', () => {
        inertiaState.url = '/client/projects?project=PRJ-18';

        const markup = renderToStaticMarkup(
            <ProjectTimeline workspace="client" />,
        );

        expect(markup).toContain('Project timeline');
        expect(markup).toContain('aria-label="Project milestones"');
        expect(markup).toContain('absolute top-2 bottom-2 left-[7px]');
        expect(markup.indexOf('Discovery workshop')).toBeLessThan(
            markup.indexOf('Design system delivery'),
        );
        expect(markup.indexOf('Design system delivery')).toBeLessThan(
            markup.indexOf('Development handoff'),
        );
        expect(markup).toContain('Payment-dependent milestone');
    });

    it('shows landing page entry points for sign-in and registration', () => {
        inertiaState.url = '/';

        const markup = renderToStaticMarkup(<Welcome />);

        expect(markup).toContain('Good work starts with clarity.');
        expect(markup).toContain('href="/login"');
        expect(markup).toContain('href="/register"');
        expect(markup).toContain('aria-label="Main navigation"');
    });

    it('reuses the timeline pattern on the landing page', () => {
        inertiaState.url = '/';

        const markup = renderToStaticMarkup(<Welcome />);

        expect(markup).toContain('Timeline preview');
        expect(markup).toContain('aria-label="Prototype timeline preview"');
        expect(markup).toContain('absolute top-2 bottom-2 left-[7px]');
        expect(markup).toContain('Discovery workshop');
        expect(markup).toContain('Design system delivery');
        expect(markup).toContain('Development handoff');
    });

    it('renders a clear empty timeline state', () => {
        const markup = renderToStaticMarkup(
            <Timeline items={[]} label="Project milestones" />,
        );

        expect(markup).toContain('Nothing to show on the timeline yet.');
        expect(markup).not.toContain('<ol');
    });

    it('keeps the timeline presentation-only', () => {
        const markup = renderToStaticMarkup(
            <Timeline
                items={[
                    {
                        id: 'MS-1',
                        title: 'Discovery',
                        date: '2026-12-10',
                        status: 'Approved',
                    },
                ]}
                label="Project milestones"
            />,
        );

        expect(markup).not.toContain('<button');
        expect(markup).not.toContain('<form');
        expect(markup).not.toContain('<input');
    });
});

describe('prototype app bootstrap', () => {
    it('supports SSR setup without a DOM container', async () => {
        await import('@/app');

        const options = inertiaAppState.options as {
            setup: (setup: {
                el: HTMLElement | null;
                App: () => null;
                props: Record<string, unknown>;
            }) => unknown;
        };
        const props = {
            component: 'welcome',
            url: '/',
            props: {},
            version: null,
            clearHistory: false,
            encryptHistory: false,
        };

        createRootState.calls = 0;
        const serverElement = options.setup({
            el: null,
            App: () => null,
            props,
        });

        expect(serverElement).toBeTruthy();
        expect(createRootState.calls).toBe(0);

        options.setup({
            el: {} as HTMLElement,
            App: () => null,
            props,
        });

        expect(createRootState.calls).toBe(1);
    });
});

describe('isolated mock data', () => {
    it('uses only synthetic records', () => {
        const records = [
            ...mockQuotes,
            ...mockInvoices,
            ...mockServiceRequests,
            ...mockProjects,
            ...mockNotifications,
        ];
        const serialized = JSON.stringify(records);

        expect(mockUser.email).toMatch(/@example\.test$/);
        expect(serialized).not.toMatch(/password|secret|token|bearer/i);
    });

    it('keeps unique invoice references and document identifiers', () => {
        const references = mockInvoices.map((invoice) => invoice.reference);
        const quoteIds = mockQuotes.map((quote) => quote.id);

        expect(new Set(references).size).toBe(references.length);
        expect(new Set(quoteIds).size).toBe(quoteIds.length);
    });

    it('does not expose excluded prototype services in rendered screens', () => {
        inertiaState.url = '/provider/dashboard';

        const markup = renderToStaticMarkup(
            <AppLayout title="Provider overview">
                <Workspace pageKey="provider-invoices" />
            </AppLayout>,
        );

        expect(markup).not.toContain('/api/');
        expect(markup).not.toContain('WebSocket');
        expect(markup).not.toContain('upload');
        expect(markup).not.toContain('<input');
    });
});
