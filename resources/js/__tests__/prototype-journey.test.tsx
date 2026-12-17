import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ServiceRequests from '@/pages/prototype/service-requests';
import QuotationWorkspace from '@/pages/prototype/quotations';
import InvoiceWorkspace from '@/pages/prototype/invoices';
import ProjectTimeline from '@/pages/project-timeline';
import ProjectCommunication from '@/pages/prototype/project-communication';
import {
    createMockInvoice,
    createMockQuote,
    getMockQuote,
    getMockServiceRequest,
    markMockInvoiceSent,
    markMockQuoteSent,
    resetMockInvoices,
    resetMockQuotes,
    resetMockServiceRequests,
    submitMockInvoicePaymentProof,
    verifyMockInvoicePayment,
} from '@/lib/mock/data';
import {
    acceptMockQuoteAndCreateProject,
    addMockWorkspaceNotification,
    approveMockMilestone,
    getMockProjectWorkspace,
    linkMockInvoiceToProject,
    mockProjectWorkspaces,
    publishMockMilestoneUpdate,
    resetMockProjectWorkspace,
    sendMockProjectMessage,
    updateMockProjectPaymentProofStatus,
} from '@/lib/mock/project-workspace';

const inertiaState = vi.hoisted(() => ({
    url: '/provider/requests',
    visit: vi.fn(),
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
        router: { visit: inertiaState.visit },
        usePage: () => ({ url: inertiaState.url }),
    };
});

beforeEach(() => {
    resetMockServiceRequests();
    resetMockQuotes();
    resetMockInvoices();
    resetMockProjectWorkspace();
    inertiaState.visit.mockReset();
});

afterEach(() => {
    resetMockServiceRequests();
    resetMockQuotes();
    resetMockInvoices();
    resetMockProjectWorkspace();
});

function createRequestQuotation(requestId: string) {
    const request = getMockServiceRequest(requestId);

    if (!request) {
        throw new Error(`Missing request fixture ${requestId}`);
    }

    const quote = createMockQuote({
        client: request.client,
        amount: '600.00',
        currency: 'USD',
        expiresAt: '2026-12-24',
        serviceDescription: request.title,
        scope: request.description,
        exclusions: '',
        assumptions: '',
        duration: 'One week',
        rates: [
            {
                id: 'rate-request-1',
                description: 'Service delivery',
                quantity: '1',
                unit: 'fixed',
                rate: '600.00',
            },
        ],
        expenses: [],
        taxAmount: '0.00',
        paymentTerms: 'Due on acceptance.',
        invoiceTriggers: ['On quotation acceptance'],
        paymentDependencies: ['No payment dependency'],
        requestId: request.id,
    });

    return { request, quote };
}

describe('connected mock prototype journey', () => {
    it('links a request to a sent quotation and creates a project on valid acceptance', () => {
        inertiaState.url = '/provider/requests?request=SR-77';
        const requestMarkup = renderToStaticMarkup(
            <ServiceRequests role="provider" />,
        );

        expect(requestMarkup).toContain(
            'href="/provider/quotations?view=create&amp;request=SR-77"',
        );

        const { request, quote } = createRequestQuotation('SR-77');
        expect(markMockQuoteSent(quote.id, '2026-12-17')).toMatchObject({
            status: 'Sent',
        });
        expect(request).toMatchObject({
            status: 'Quoted',
            quotationId: quote.id,
        });

        inertiaState.url = `/client/requests?request=${request.id}`;
        const clientRequestMarkup = renderToStaticMarkup(
            <ServiceRequests role="client" />,
        );
        expect(clientRequestMarkup).toContain(`View quotation ${quote.id}`);
        expect(clientRequestMarkup).toContain(
            `href="/client/quotations?document=${quote.id}"`,
        );

        inertiaState.url = `/client/quotations?document=${quote.id}`;
        const clientQuoteMarkup = renderToStaticMarkup(
            <QuotationWorkspace role="client" />,
        );
        expect(clientQuoteMarkup).toContain(
            'Accept quotation and create project',
        );
        expect(
            acceptMockQuoteAndCreateProject('provider', quote.id, '2026-12-24'),
        ).toBeUndefined();
        expect(mockProjectWorkspaces).toHaveLength(2);

        const project = acceptMockQuoteAndCreateProject(
            'client',
            quote.id,
            '2026-12-24',
        );

        expect(project).toMatchObject({
            id: 'PRJ-19',
            sourceQuoteId: quote.id,
            client: request.client,
            milestones: [{ status: 'Planned' }],
        });
        if (!project) {
            throw new Error(
                'Expected quotation acceptance to create a project',
            );
        }

        expect(getMockQuote(quote.id)).toMatchObject({
            status: 'Accepted',
            projectId: project?.id,
            acceptedAt: '2026-12-24',
        });
        expect(
            acceptMockQuoteAndCreateProject('client', quote.id, '2026-12-24'),
        ).toBeUndefined();
        expect(mockProjectWorkspaces).toHaveLength(3);

        const { quote: expiredQuote } = createRequestQuotation('SR-77');
        markMockQuoteSent(expiredQuote.id, '2026-12-17');
        expect(
            acceptMockQuoteAndCreateProject(
                'client',
                expiredQuote.id,
                '2026-12-25',
            ),
        ).toBeUndefined();

        inertiaState.url = `/provider/projects?project=${project.id}`;
        const projectMarkup = renderToStaticMarkup(
            <ProjectTimeline workspace="provider" />,
        );
        expect(projectMarkup).toContain('Create project invoice');
        expect(projectMarkup).toContain(
            `href="/provider/invoices?view=create&amp;project=${project.id}"`,
        );
    });

    it('connects invoice send, proof submission, manual verification, and milestone review', () => {
        const { quote } = createRequestQuotation('SR-77');
        markMockQuoteSent(quote.id, '2026-12-17');
        const project = acceptMockQuoteAndCreateProject(
            'client',
            quote.id,
            '2026-12-18',
        );

        if (!project) {
            throw new Error(
                'Expected the accepted quotation to create a project',
            );
        }

        const invoice = createMockInvoice({
            client: project.client,
            amount: '600.00',
            currency: 'USD',
            invoiceType: 'Project',
            projectName: project.name,
            projectId: project.id,
            serviceDescription: 'Project kickoff payment',
            subtotal: '600.00',
            taxAmount: '0.00',
            dueAt: '2026-12-30',
            paymentTerms: 'Due externally.',
            trigger: 'On quotation acceptance',
        });

        expect(markMockInvoiceSent(invoice.id, 'client')).toBeUndefined();
        expect(markMockInvoiceSent(invoice.id, 'provider')).toMatchObject({
            status: 'Sent',
        });
        expect(markMockInvoiceSent(invoice.id, 'provider')).toBeUndefined();
        expect(linkMockInvoiceToProject(project.id, invoice.id)).toMatchObject({
            paymentDependency: {
                invoiceId: invoice.id,
                proofStatus: 'Not submitted',
            },
        });
        expect(
            publishMockMilestoneUpdate(
                project.milestones[0].id,
                'provider',
                'Publish before proof review',
                '2026-12-19',
            ),
        ).toBeUndefined();

        inertiaState.url = `/client/invoices?document=${invoice.id}`;
        const clientInvoiceMarkup = renderToStaticMarkup(
            <InvoiceWorkspace role="client" />,
        );
        expect(clientInvoiceMarkup).toContain('Submit payment proof');
        expect(clientInvoiceMarkup).toContain('Attachment placeholder');
        expect(clientInvoiceMarkup).not.toContain('type="file"');

        expect(
            submitMockInvoicePaymentProof(
                invoice.id,
                'client',
                ' ',
                'Payment made',
                '2026-12-20 10:00',
            ),
        ).toBeUndefined();
        expect(
            submitMockInvoicePaymentProof(
                invoice.id,
                'provider',
                'EXT-123',
                'Payment made',
                '2026-12-20 10:00',
            ),
        ).toBeUndefined();
        expect(
            submitMockInvoicePaymentProof(
                invoice.id,
                'client',
                ' EXT-123 ',
                ' Payment made by bank transfer. ',
                '2026-12-20 10:00',
            ),
        ).toMatchObject({
            status: 'Payment submitted',
            paymentProof: {
                externalReference: 'EXT-123',
                description: 'Payment made by bank transfer.',
            },
        });
        updateMockProjectPaymentProofStatus(invoice.id, 'Proof submitted');
        expect(getMockProjectWorkspace(project.id)?.milestones[0].status).toBe(
            'Planned',
        );
        expect(
            submitMockInvoicePaymentProof(
                invoice.id,
                'client',
                'EXT-123',
                'Duplicate submission',
                '2026-12-20 10:01',
            ),
        ).toBeUndefined();

        inertiaState.url = `/provider/invoices?document=${invoice.id}`;
        const providerInvoiceMarkup = renderToStaticMarkup(
            <InvoiceWorkspace role="provider" />,
        );
        expect(providerInvoiceMarkup).toContain(
            'Mark proof verified (prototype only)',
        );
        expect(
            verifyMockInvoicePayment(invoice.id, 'client', '2026-12-21'),
        ).toBe(undefined);
        expect(
            verifyMockInvoicePayment(invoice.id, 'provider', '2026-12-21'),
        ).toMatchObject({
            status: 'Verified',
            paymentProof: { verifiedAt: '2026-12-21' },
        });
        expect(
            verifyMockInvoicePayment(invoice.id, 'provider', '2026-12-22'),
        ).toBeUndefined();
        updateMockProjectPaymentProofStatus(invoice.id, 'Verified');
        expect(getMockProjectWorkspace(project.id)?.milestones[0].status).toBe(
            'Planned',
        );

        const milestoneId = project.milestones[0].id;
        expect(
            publishMockMilestoneUpdate(
                milestoneId,
                'provider',
                'The kickoff work is ready for review.',
                '2026-12-22',
            ),
        ).toMatchObject({ status: 'In review' });
        expect(approveMockMilestone(milestoneId, 'provider')).toBeUndefined();
        expect(approveMockMilestone(milestoneId, 'client')).toMatchObject({
            status: 'Completed',
        });
        expect(
            sendMockProjectMessage(
                project.id,
                'client',
                'Thanks for the update.',
                '2026-12-22 12:00',
            ),
        ).toMatchObject({ body: 'Thanks for the update.' });

        addMockWorkspaceNotification({
            recipientRole: 'provider',
            title: 'Payment proof submitted',
            body: `${invoice.id} has proof awaiting manual review.`,
            createdAt: '2026-12-20 10:00',
            projectId: project.id,
            invoiceId: invoice.id,
            destination: 'invoice',
        });
        inertiaState.url = '/provider/notifications';
        const notificationsMarkup = renderToStaticMarkup(
            <ProjectCommunication role="provider" section="notifications" />,
        );
        expect(notificationsMarkup).toContain(
            `href="/provider/invoices?document=${invoice.id}"`,
        );
        expect(notificationsMarkup).toContain('Open invoice');
        expect(notificationsMarkup).toContain('New project message');
    });

    it('links an invoice-request response to the client after sending', () => {
        inertiaState.url = '/provider/requests?request=SR-76';
        const requestMarkup = renderToStaticMarkup(
            <ServiceRequests role="provider" />,
        );
        expect(requestMarkup).toContain(
            'href="/provider/invoices?view=create&amp;request=SR-76"',
        );

        const invoice = createMockInvoice({
            client: 'Northstar Studio',
            amount: '320.00',
            currency: 'USD',
            invoiceType: 'Standalone',
            projectName: null,
            requestId: 'SR-76',
            serviceDescription: 'Landing page build',
            subtotal: '320.00',
            taxAmount: '0.00',
            dueAt: '2026-12-30',
            paymentTerms: 'Due on receipt.',
            trigger: null,
        });

        expect(markMockInvoiceSent(invoice.id, 'provider')).toMatchObject({
            status: 'Sent',
        });
        expect(getMockServiceRequest('SR-76')).toMatchObject({
            status: 'Invoiced',
            invoiceId: invoice.id,
        });

        inertiaState.url = '/client/requests?request=SR-76';
        const clientRequestMarkup = renderToStaticMarkup(
            <ServiceRequests role="client" />,
        );
        expect(clientRequestMarkup).toContain(`View invoice ${invoice.id}`);
        expect(clientRequestMarkup).toContain(
            `href="/client/invoices?document=${invoice.id}"`,
        );
    });

    it('keeps drafts private from client routes and exposes local-only actions', () => {
        inertiaState.url = '/client/quotations';
        const clientQuotes = renderToStaticMarkup(
            <QuotationWorkspace role="client" />,
        );
        expect(clientQuotes).not.toContain(
            'href="/client/quotations?document=Q-1044"',
        );

        inertiaState.url = '/client/quotations?document=Q-1044';
        expect(
            renderToStaticMarkup(<QuotationWorkspace role="client" />),
        ).toContain('Quotation unavailable');

        inertiaState.url = '/client/invoices';
        const clientInvoices = renderToStaticMarkup(
            <InvoiceWorkspace role="client" />,
        );
        expect(clientInvoices).not.toContain('INV-2109');

        inertiaState.url = '/client/invoices?document=INV-2109';
        expect(
            renderToStaticMarkup(<InvoiceWorkspace role="client" />),
        ).toContain('Invoice unavailable');

        const { quote } = createRequestQuotation('SR-77');
        expect(markMockQuoteSent(quote.id, '2026-12-17')).toBeDefined();
        expect(
            acceptMockQuoteAndCreateProject('client', quote.id, 'not-a-date'),
        ).toBeUndefined();
    });

    it('provides navigable empty states when no project workspace exists', () => {
        mockProjectWorkspaces.splice(0, mockProjectWorkspaces.length);

        inertiaState.url = '/client/projects';
        const projectsMarkup = renderToStaticMarkup(
            <ProjectTimeline workspace="client" />,
        );
        expect(projectsMarkup).toContain('No projects yet');
        expect(projectsMarkup).toContain('href="/client/quotations"');

        inertiaState.url = '/client/chat';
        const chatMarkup = renderToStaticMarkup(
            <ProjectCommunication role="client" section="chat" />,
        );
        expect(chatMarkup).toContain('No project conversations yet');
        expect(chatMarkup).toContain('href="/client/quotations"');
    });
});
