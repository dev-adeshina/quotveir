import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ServiceRequests, {
    validateServiceRequest,
} from '@/pages/prototype/service-requests';
import {
    createMockServiceRequest,
    mockServiceRequests,
    mockUser,
    resetMockServiceRequests,
} from '@/lib/mock/data';
import ClientDashboard from '@/pages/client/dashboard';
import ProviderDashboard from '@/pages/provider/dashboard';

const inertiaState = vi.hoisted(() => ({
    url: '/client/requests',
    visit: vi.fn(),
}));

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
        router: { visit: inertiaState.visit },
        usePage: () => ({ url: inertiaState.url }),
    };
});

beforeEach(() => {
    resetMockServiceRequests();
    inertiaState.visit.mockReset();
});

afterEach(() => {
    resetMockServiceRequests();
});

describe('client and provider service requests', () => {
    it('surfaces service requests on both workspace dashboards', () => {
        inertiaState.url = '/client/dashboard';
        const clientMarkup = renderToStaticMarkup(<ClientDashboard />);

        expect(clientMarkup).toContain('Service requests');
        expect(clientMarkup).toContain('Brand identity refresh');

        inertiaState.url = '/provider/dashboard';
        const providerMarkup = renderToStaticMarkup(<ProviderDashboard />);

        expect(providerMarkup).toContain('Incoming service requests');
        expect(providerMarkup).toContain('Brand identity refresh');
    });

    it('renders populated client and provider request lists', () => {
        inertiaState.url = '/client/requests';
        const clientMarkup = renderToStaticMarkup(
            <ServiceRequests role="client" />,
        );

        expect(clientMarkup).toContain('Your service requests');
        expect(clientMarkup).toContain('Brand identity refresh');
        expect(clientMarkup).toContain('href="/client/requests?request=SR-77"');

        inertiaState.url = '/provider/requests';
        const providerMarkup = renderToStaticMarkup(
            <ServiceRequests role="provider" />,
        );

        expect(providerMarkup).toContain('New requests');
        expect(providerMarkup).toContain('Brand identity refresh');
        expect(providerMarkup).toContain(
            'href="/provider/requests?request=SR-77"',
        );
    });

    it('renders explicit empty states in both workspaces', () => {
        mockServiceRequests.splice(0, mockServiceRequests.length);

        inertiaState.url = '/client/requests';
        const clientMarkup = renderToStaticMarkup(
            <ServiceRequests role="client" />,
        );
        expect(clientMarkup).toContain('No service requests yet');
        expect(clientMarkup).toContain('Create a request');

        inertiaState.url = '/provider/requests';
        const providerMarkup = renderToStaticMarkup(
            <ServiceRequests role="provider" />,
        );
        expect(providerMarkup).toContain('No incoming service requests yet');
    });

    it('shows the request form with a local-only provider invitation preview', () => {
        inertiaState.url = '/client/requests?view=create';
        const markup = renderToStaticMarkup(<ServiceRequests role="client" />);

        expect(markup).toContain('name="providerEmail"');
        expect(markup).toContain('name="title"');
        expect(markup).toContain('name="requestedDocument"');
        expect(markup).toContain('name="description"');
        expect(markup).toContain('Provider invitation preview');
        expect(markup).toContain('no invitation is sent');
    });

    it('validates required request details and provider email format', () => {
        const invalidFields = {
            title: ' ',
            providerEmail: 'not-an-email',
            requestedDocument: 'Quotation' as const,
            description: '',
        };

        expect(validateServiceRequest(invalidFields)).toEqual({
            title: 'Enter a short title for the service request.',
            providerEmail: 'Enter a valid email address.',
            description: 'Describe the service you need.',
        });

        expect(
            validateServiceRequest({
                ...invalidFields,
                title: 'Design work',
                providerEmail: 'provider@example.test',
                description: 'Create a new brand identity.',
            }),
        ).toEqual({});
    });

    it('makes a client-created request visible in the provider workspace', () => {
        const request = createMockServiceRequest({
            title: 'Website redesign',
            client: mockUser.name,
            providerEmail: mockUser.email,
            requestedDocument: 'Quotation',
            description: 'Redesign the existing service website.',
        });

        inertiaState.url = '/provider/requests';
        const listMarkup = renderToStaticMarkup(
            <ServiceRequests role="provider" />,
        );

        expect(request.id).toBe('SR-78');
        expect(listMarkup).toContain('Website redesign');
        expect(listMarkup).toContain('From Avery Morgan');

        inertiaState.url = `/provider/requests?request=${request.id}`;
        const detailMarkup = renderToStaticMarkup(
            <ServiceRequests role="provider" />,
        );

        expect(detailMarkup).toContain('Incoming request');
        expect(detailMarkup).toContain(
            'Redesign the existing service website.',
        );
        expect(detailMarkup).not.toContain('Approve');
        expect(detailMarkup).not.toContain('Reject');
    });

    it('previews the client invitation and handles unknown request details', () => {
        inertiaState.url = '/client/requests?request=SR-77';
        const detailMarkup = renderToStaticMarkup(
            <ServiceRequests role="client" />,
        );

        expect(detailMarkup).toContain('Provider invitation preview');
        expect(detailMarkup).toContain(
            'href="/provider/requests?request=SR-77"',
        );
        expect(detailMarkup).toContain('Preview only');

        inertiaState.url = '/provider/requests?request=SR-404';
        const missingMarkup = renderToStaticMarkup(
            <ServiceRequests role="provider" />,
        );
        expect(missingMarkup).toContain('Request not found');
    });
});
