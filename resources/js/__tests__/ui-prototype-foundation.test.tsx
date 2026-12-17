import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { Badge, statusTone } from '@/components/ui/Badge';
import { DataTable } from '@/components/ui/DataTable';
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
import Workspace from '@/pages/workspace';

const inertiaState = vi.hoisted(() => ({ url: '/' }));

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
    };
});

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

        expect(markup).toContain('md:flex');
        expect(markup).toContain('md:hidden');
        expect(markup).toContain('md:pl-64');
        expect(markup).toContain('sm:px-6');
    });

    it('keeps prototype role state local and does not render credential controls', () => {
        inertiaState.url = '/provider/dashboard';

        const markup = renderToStaticMarkup(
            <AppLayout title="Provider overview">
                <div>Overview content</div>
            </AppLayout>,
        );

        expect(markup).toContain('aria-pressed="true"');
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
