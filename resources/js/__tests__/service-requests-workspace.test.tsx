import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { ServiceRequestData } from '@/types/service-requests';
import ServiceRequests from '@/pages/service-requests';

const formState = vi.hoisted(() => ({
    data: {
        provider_email: 'provider@example.test',
        title: 'Website redesign',
        requested_document: 'quotation' as 'quotation' | 'invoice',
        description: 'Redesign the marketing site.',
    },
    errors: {} as Record<string, string>,
    processing: false,
    post: vi.fn(),
    setData: vi.fn(),
}));

vi.mock('@inertiajs/react', async () => {
    const React = await import('react');

    return {
        Link: ({
            href,
            children,
            ...props
        }: {
            href: string;
            children: React.ReactNode;
            [key: string]: unknown;
        }) => React.createElement('a', { href, ...props }, children),
        useForm: () => formState,
        usePage: () => ({ url: '/client/requests', props: {} }),
    };
});

const request: ServiceRequestData = {
    id: 7,
    reference: 'SR-7',
    title: 'Website redesign',
    description: 'Redesign the marketing site.',
    requestedDocument: 'Quotation',
    providerEmail: 'provider@example.test',
    client: 'Harbor Client',
    invitedAt: '2026-12-19T09:00:00.000Z',
};

describe('server-backed service request workspace', () => {
    it('renders persisted client and provider request lists', () => {
        const clientMarkup = renderToStaticMarkup(
            <ServiceRequests
                role="client"
                view="list"
                requests={[request]}
                serviceRequest={null}
            />,
        );

        expect(clientMarkup).toContain('Your service requests');
        expect(clientMarkup).toContain('Website redesign');
        expect(clientMarkup).toContain('provider@example.test');
        expect(clientMarkup).toContain('SR-7 · Invited 2026-12-19 09:00');
        expect(clientMarkup).toContain('href="/client/requests?request=7"');

        const providerMarkup = renderToStaticMarkup(
            <ServiceRequests
                role="provider"
                view="list"
                requests={[request]}
                serviceRequest={null}
            />,
        );

        expect(providerMarkup).toContain('New requests');
        expect(providerMarkup).toContain('From Harbor Client');
        expect(providerMarkup).toContain('href="/provider/requests?request=7"');
    });

    it('shows persisted details without approval actions or mock wording', () => {
        const markup = renderToStaticMarkup(
            <ServiceRequests
                role="provider"
                view="detail"
                requests={[]}
                serviceRequest={request}
            />,
        );

        expect(markup).toContain('Incoming request');
        expect(markup).toContain('SR-7');
        expect(markup).toContain('Harbor Client');
        expect(markup).toContain('This request has no approval state.');
        expect(markup).not.toContain('Approve');
        expect(markup).not.toContain('Reject');
        expect(markup).not.toContain('local preview');
        expect(markup).not.toContain('nothing sent');
    });

    it('renders the invitation form with server field names', () => {
        const markup = renderToStaticMarkup(
            <ServiceRequests
                role="client"
                view="create"
                requests={[]}
                serviceRequest={null}
            />,
        );

        expect(markup).toContain('name="provider_email"');
        expect(markup).toContain('name="title"');
        expect(markup).toContain('name="requested_document"');
        expect(markup).toContain('name="description"');
        expect(markup).toContain('Send invitation');
        expect(markup).toContain('Website redesign');
        expect(markup).not.toContain('Prototype only');
        expect(markup).not.toContain('Create mock request');
    });

    it('renders an explicit not-found state when details are missing', () => {
        const markup = renderToStaticMarkup(
            <ServiceRequests
                role="client"
                view="detail"
                requests={[]}
                serviceRequest={null}
            />,
        );

        expect(markup).toContain('Request not found');
        expect(markup).toContain('href="/client/requests"');
    });
});
