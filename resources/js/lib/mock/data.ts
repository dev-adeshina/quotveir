import {
    invoices as clientInvoices,
    quotations as clientQuotations,
    requests as clientRequests,
} from '@/routes/client';
import {
    invoices as providerInvoices,
    quotations as providerQuotations,
    requests as providerRequests,
} from '@/routes/provider';

/**
 * Isolated mock data for the UI prototype. No backend, persistence, or auth.
 * State is intentionally local to the browser session and resets on reload.
 */

export type Role = 'client' | 'provider';

export interface NavigationItem {
    label: string;
    href: string;
    description: string;
}

export interface MockUser {
    name: string;
    email: string;
    activeRole: Role;
}

export interface MockQuote {
    id: string;
    client: string;
    amount: string;
    currency: string;
    status: 'Draft' | 'Sent' | 'Accepted' | 'Replaced' | 'Expired';
    version: number;
    expiresAt: string;
    serviceDescription: string;
    scope: string;
    exclusions: string;
    assumptions: string;
    duration: string;
    rates: MockQuoteRate[];
    expenses: MockQuoteExpense[];
    taxAmount: string;
    paymentTerms: string;
    invoiceTriggers: string[];
    paymentDependencies: string[];
    requestId?: string;
    acceptedAt?: string;
    projectId?: string;
    sentAt?: string;
    previousVersionId?: string;
    replacedBy?: string;
}

export interface MockQuoteRate {
    id: string;
    description: string;
    quantity: string;
    unit: 'hour' | 'day' | 'fixed';
    rate: string;
}

export interface MockQuoteExpense {
    id: string;
    description: string;
    amount: string;
}

export interface MockInvoice {
    id: string;
    client: string;
    amount: string;
    currency: string;
    status: 'Draft' | 'Sent' | 'Payment submitted' | 'Verified';
    reference: string;
    invoiceType: 'Standalone' | 'Project';
    projectName: string | null;
    serviceDescription: string;
    subtotal: string;
    taxAmount: string;
    dueAt: string;
    paymentTerms: string;
    trigger: string | null;
    projectId?: string;
    requestId?: string;
    paymentProof?: MockPaymentProof;
}

export interface MockPaymentProof {
    externalReference: string;
    description: string;
    submittedAt: string;
    verifiedAt?: string;
}

export interface MockServiceRequest {
    id: string;
    title: string;
    client: string;
    status: 'New' | 'Quoted' | 'Invoiced';
    createdAt: string;
    providerEmail: string;
    requestedDocument: 'Quotation' | 'Invoice';
    description: string;
    quotationId?: string;
    invoiceId?: string;
}

export interface MockProject {
    id: string;
    name: string;
    client: string;
    status: 'Active' | 'Paused';
    milestoneCount: number;
}

export interface MockMilestone {
    id: string;
    title: string;
    status: 'In review' | 'Approved' | 'Paused' | 'Completed';
    dueAt: string;
    paymentDependent: boolean;
}

export interface MockMessage {
    id: string;
    sender: string;
    body: string;
    sentAt: string;
}

export interface MockNotification {
    id: string;
    title: string;
    body: string;
    read: boolean;
    createdAt: string;
}

export const mockUser: MockUser = {
    name: 'Avery Morgan',
    email: 'avery@example.test',
    activeRole: 'provider',
};

const initialMockQuotes: MockQuote[] = [
    {
        id: 'Q-1042',
        client: 'Northstar Studio',
        amount: '4,800.00',
        currency: 'USD',
        status: 'Sent',
        version: 1,
        expiresAt: '2026-12-24',
        serviceDescription: 'Brand identity design and implementation support.',
        scope: 'Brand discovery, visual identity, and handoff guidelines.',
        exclusions: 'Printing, paid stock assets, and ongoing design support.',
        assumptions: 'Client supplies existing brand materials before kickoff.',
        duration: 'Three weeks from project start.',
        rates: [
            {
                id: 'rate-q1042-1',
                description: 'Brand discovery',
                quantity: '16',
                unit: 'hour',
                rate: '75.00',
            },
            {
                id: 'rate-q1042-2',
                description: 'Visual identity system',
                quantity: '40',
                unit: 'hour',
                rate: '90.00',
            },
        ],
        expenses: [],
        taxAmount: '0.00',
        paymentTerms: '50% on acceptance; balance on project completion.',
        invoiceTriggers: ['On quotation acceptance', 'At project completion'],
        paymentDependencies: [
            'Final delivery depends on the completion invoice.',
        ],
        sentAt: '2026-12-16',
    },
    {
        id: 'Q-1041',
        client: 'Harbor Labs',
        amount: '2,150.00',
        currency: 'USD',
        status: 'Accepted',
        version: 1,
        expiresAt: '2026-12-20',
        serviceDescription: 'Design system accessibility review.',
        scope: 'Review core components and provide prioritized recommendations.',
        exclusions: 'Implementation of recommendations is not included.',
        assumptions: 'Review is limited to the supplied component library.',
        duration: 'Five business days.',
        rates: [
            {
                id: 'rate-q1041-1',
                description: 'Accessibility review',
                quantity: '10',
                unit: 'hour',
                rate: '215.00',
            },
        ],
        expenses: [],
        taxAmount: '0.00',
        paymentTerms: 'Due at project completion.',
        invoiceTriggers: ['At project completion'],
        paymentDependencies: [],
        sentAt: '2026-12-15',
    },
    {
        id: 'Q-1044',
        client: 'Mosaic Works',
        amount: '7,900.00',
        currency: 'EUR',
        status: 'Draft',
        version: 2,
        expiresAt: '2026-12-28',
        serviceDescription: 'Website redesign and launch support.',
        scope: 'Content review, responsive design, and production handoff.',
        exclusions: 'Copywriting, hosting, and third-party subscription fees.',
        assumptions: 'Client provides approved copy and image assets.',
        duration: 'Four weeks.',
        rates: [
            {
                id: 'rate-q1044-1',
                description: 'Design and implementation',
                quantity: '1',
                unit: 'fixed',
                rate: '7600.00',
            },
        ],
        expenses: [
            {
                id: 'expense-q1044-1',
                description: 'Asset licensing allowance',
                amount: '300.00',
            },
        ],
        taxAmount: '0.00',
        paymentTerms: '50% on acceptance; balance at launch.',
        invoiceTriggers: ['On quotation acceptance', 'At project completion'],
        paymentDependencies: [
            'Launch depends on the final invoice being paid.',
        ],
        previousVersionId: 'Q-1040',
    },
    {
        id: 'Q-1040',
        client: 'Mosaic Works',
        amount: '7,500.00',
        currency: 'EUR',
        status: 'Replaced',
        version: 1,
        expiresAt: '2026-12-20',
        serviceDescription: 'Website redesign and launch support.',
        scope: 'Content review, responsive design, and production handoff.',
        exclusions: 'Copywriting, hosting, and third-party subscription fees.',
        assumptions: 'Client provides approved copy and image assets.',
        duration: 'Four weeks.',
        rates: [
            {
                id: 'rate-q1040-1',
                description: 'Design and implementation',
                quantity: '1',
                unit: 'fixed',
                rate: '7200.00',
            },
        ],
        expenses: [
            {
                id: 'expense-q1040-1',
                description: 'Asset licensing allowance',
                amount: '300.00',
            },
        ],
        taxAmount: '0.00',
        paymentTerms: '50% on acceptance; balance at launch.',
        invoiceTriggers: ['On quotation acceptance', 'At project completion'],
        paymentDependencies: [
            'Launch depends on the final invoice being paid.',
        ],
        sentAt: '2026-12-12',
        replacedBy: 'Q-1044',
    },
];

export const mockQuotes: MockQuote[] = initialMockQuotes.map((quote) => ({
    ...quote,
    rates: quote.rates.map((rate) => ({ ...rate })),
    expenses: quote.expenses.map((expense) => ({ ...expense })),
    invoiceTriggers: [...quote.invoiceTriggers],
    paymentDependencies: [...quote.paymentDependencies],
}));

export const mockInvoices: MockInvoice[] = [
    {
        id: 'INV-2108',
        client: 'Harbor Labs',
        amount: '1,200.00',
        currency: 'USD',
        status: 'Payment submitted',
        reference: 'QV-2108-USD',
        invoiceType: 'Project',
        projectName: 'Harbor Labs redesign',
        serviceDescription: 'Design system delivery milestone.',
        subtotal: '1,200.00',
        taxAmount: '0.00',
        dueAt: '2026-12-24',
        paymentTerms: 'Due within 14 days. Payment is made externally.',
        trigger: 'Design system delivery milestone',
    },
    {
        id: 'INV-2107',
        client: 'Harbor Labs',
        amount: '2,150.00',
        currency: 'USD',
        status: 'Verified',
        reference: 'QV-2107-USD',
        invoiceType: 'Standalone',
        projectName: null,
        serviceDescription:
            'Accessibility review for the supplied component library.',
        subtotal: '2,150.00',
        taxAmount: '0.00',
        dueAt: '2026-12-20',
        paymentTerms: 'Due on receipt. Payment is made externally.',
        trigger: null,
    },
    {
        id: 'INV-2109',
        client: 'Mosaic Works',
        amount: '750.00',
        currency: 'EUR',
        status: 'Draft',
        reference: 'QV-2109-EUR',
        invoiceType: 'Standalone',
        projectName: null,
        serviceDescription: 'Initial content and asset review.',
        subtotal: '700.00',
        taxAmount: '50.00',
        dueAt: '2026-12-28',
        paymentTerms: 'Due within 14 days. Payment is made externally.',
        trigger: null,
    },
];

const initialMockInvoices: MockInvoice[] = mockInvoices.map((invoice) => ({
    ...invoice,
}));

export function resetMockQuotes(): void {
    mockQuotes.splice(
        0,
        mockQuotes.length,
        ...initialMockQuotes.map((quote) => ({
            ...quote,
            rates: quote.rates.map((rate) => ({ ...rate })),
            expenses: quote.expenses.map((expense) => ({ ...expense })),
            invoiceTriggers: [...quote.invoiceTriggers],
            paymentDependencies: [...quote.paymentDependencies],
        })),
    );
}

export function getMockQuote(quoteId: string): MockQuote | undefined {
    return mockQuotes.find((quote) => quote.id === quoteId);
}

export function createMockQuote(
    quote: Omit<
        MockQuote,
        | 'id'
        | 'status'
        | 'version'
        | 'sentAt'
        | 'previousVersionId'
        | 'replacedBy'
    >,
): MockQuote {
    const highestId = mockQuotes.reduce((highest, current) => {
        const numericId = Number(current.id.replace('Q-', ''));

        return Number.isNaN(numericId) ? highest : Math.max(highest, numericId);
    }, 0);
    const createdQuote: MockQuote = {
        ...quote,
        id: `Q-${highestId + 1}`,
        status: 'Draft',
        version: 1,
    };

    mockQuotes.unshift(createdQuote);

    return createdQuote;
}

export function updateMockQuoteDraft(
    quoteId: string,
    changes: Partial<
        Omit<
            MockQuote,
            | 'id'
            | 'status'
            | 'version'
            | 'sentAt'
            | 'previousVersionId'
            | 'replacedBy'
        >
    >,
): MockQuote | undefined {
    const quote = getMockQuote(quoteId);

    if (!quote || quote.status !== 'Draft') {
        return undefined;
    }

    Object.assign(quote, changes);

    return quote;
}

export function markMockQuoteSent(
    quoteId: string,
    sentAt: string,
): MockQuote | undefined {
    const quote = getMockQuote(quoteId);

    if (!quote || quote.status !== 'Draft') {
        return undefined;
    }

    quote.status = 'Sent';
    quote.sentAt = sentAt;

    if (quote.requestId) {
        attachMockQuotationToRequest(quote.requestId, quote.id);
    }

    return quote;
}

export function markMockQuoteAccepted(
    quoteId: string,
    projectId: string,
    acceptedAt: string,
): MockQuote | undefined {
    const quote = getMockQuote(quoteId);

    if (!quote || quote.status !== 'Sent') {
        return undefined;
    }

    quote.status = 'Accepted';
    quote.acceptedAt = acceptedAt;
    quote.projectId = projectId;

    return quote;
}

export function replaceMockQuote(quoteId: string): MockQuote | undefined {
    const quote = getMockQuote(quoteId);

    if (!quote || quote.status !== 'Sent') {
        return undefined;
    }

    const highestId = mockQuotes.reduce((highest, current) => {
        const numericId = Number(current.id.replace('Q-', ''));

        return Number.isNaN(numericId) ? highest : Math.max(highest, numericId);
    }, 0);
    const replacement: MockQuote = {
        ...quote,
        id: `Q-${highestId + 1}`,
        status: 'Draft',
        version: quote.version + 1,
        sentAt: undefined,
        previousVersionId: quote.id,
        replacedBy: undefined,
        rates: quote.rates.map((rate) => ({ ...rate })),
        expenses: quote.expenses.map((expense) => ({ ...expense })),
        invoiceTriggers: [...quote.invoiceTriggers],
        paymentDependencies: [...quote.paymentDependencies],
    };

    quote.status = 'Replaced';
    quote.replacedBy = replacement.id;
    mockQuotes.unshift(replacement);

    return replacement;
}

export function resetMockInvoices(): void {
    mockInvoices.splice(
        0,
        mockInvoices.length,
        ...initialMockInvoices.map((invoice) => ({
            ...invoice,
            paymentProof: invoice.paymentProof
                ? { ...invoice.paymentProof }
                : undefined,
        })),
    );
}

export function getMockInvoice(invoiceId: string): MockInvoice | undefined {
    return mockInvoices.find((invoice) => invoice.id === invoiceId);
}

export function createMockInvoice(
    invoice: Omit<MockInvoice, 'id' | 'reference' | 'status'>,
): MockInvoice {
    const highestId = mockInvoices.reduce((highest, current) => {
        const numericId = Number(current.id.replace('INV-', ''));

        return Number.isNaN(numericId) ? highest : Math.max(highest, numericId);
    }, 0);
    const invoiceNumber = highestId + 1;
    const createdInvoice: MockInvoice = {
        ...invoice,
        id: `INV-${invoiceNumber}`,
        reference: `QV-${invoiceNumber}-${invoice.currency}`,
        status: 'Draft',
    };

    mockInvoices.unshift(createdInvoice);

    return createdInvoice;
}

export function markMockInvoiceSent(
    invoiceId: string,
    role: Role,
): MockInvoice | undefined {
    const invoice = getMockInvoice(invoiceId);

    if (role !== 'provider' || !invoice || invoice.status !== 'Draft') {
        return undefined;
    }

    invoice.status = 'Sent';

    if (invoice.requestId) {
        attachMockInvoiceToRequest(invoice.requestId, invoice.id);
    }

    return invoice;
}

export function submitMockInvoicePaymentProof(
    invoiceId: string,
    role: Role,
    externalReference: string,
    description: string,
    submittedAt: string,
): MockInvoice | undefined {
    const invoice = getMockInvoice(invoiceId);
    const normalizedReference = externalReference.trim();
    const normalizedDescription = description.trim();

    if (
        role !== 'client' ||
        !invoice ||
        invoice.status !== 'Sent' ||
        !normalizedReference ||
        !normalizedDescription
    ) {
        return undefined;
    }

    invoice.paymentProof = {
        externalReference: normalizedReference,
        description: normalizedDescription,
        submittedAt,
    };
    invoice.status = 'Payment submitted';

    return invoice;
}

export function verifyMockInvoicePayment(
    invoiceId: string,
    role: Role,
    verifiedAt: string,
): MockInvoice | undefined {
    const invoice = getMockInvoice(invoiceId);

    if (
        role !== 'provider' ||
        !invoice ||
        invoice.status !== 'Payment submitted' ||
        !invoice.paymentProof
    ) {
        return undefined;
    }

    invoice.paymentProof.verifiedAt = verifiedAt;
    invoice.status = 'Verified';

    return invoice;
}

const initialMockServiceRequests: MockServiceRequest[] = [
    {
        id: 'SR-77',
        title: 'Brand identity refresh',
        client: 'Mosaic Works',
        status: 'New',
        createdAt: '2026-12-16',
        providerEmail: 'avery@example.test',
        requestedDocument: 'Quotation',
        description:
            'Refresh the existing brand identity and prepare usage guidelines.',
    },
    {
        id: 'SR-76',
        title: 'Landing page build',
        client: 'Northstar Studio',
        status: 'New',
        createdAt: '2026-12-14',
        providerEmail: 'avery@example.test',
        requestedDocument: 'Invoice',
        description:
            'Build a responsive landing page for the service business.',
    },
];

export const mockServiceRequests: MockServiceRequest[] = [
    ...initialMockServiceRequests,
];

export function createMockServiceRequest(
    request: Omit<MockServiceRequest, 'id' | 'status' | 'createdAt'>,
): MockServiceRequest {
    const highestId = mockServiceRequests.reduce((highest, current) => {
        const numericId = Number(current.id.replace('SR-', ''));

        return Number.isNaN(numericId) ? highest : Math.max(highest, numericId);
    }, 0);
    const createdRequest: MockServiceRequest = {
        ...request,
        id: `SR-${highestId + 1}`,
        status: 'New',
        createdAt: new Date().toISOString().slice(0, 10),
    };

    mockServiceRequests.unshift(createdRequest);

    return createdRequest;
}

export function getMockServiceRequest(
    requestId: string,
): MockServiceRequest | undefined {
    return mockServiceRequests.find((request) => request.id === requestId);
}

export function attachMockQuotationToRequest(
    requestId: string,
    quoteId: string,
): MockServiceRequest | undefined {
    const request = getMockServiceRequest(requestId);

    if (!request || request.requestedDocument !== 'Quotation') {
        return undefined;
    }

    request.status = 'Quoted';
    request.quotationId = quoteId;

    return request;
}

export function attachMockInvoiceToRequest(
    requestId: string,
    invoiceId: string,
): MockServiceRequest | undefined {
    const request = getMockServiceRequest(requestId);

    if (!request || request.requestedDocument !== 'Invoice') {
        return undefined;
    }

    request.status = 'Invoiced';
    request.invoiceId = invoiceId;

    return request;
}

export function resetMockServiceRequests(): void {
    mockServiceRequests.splice(
        0,
        mockServiceRequests.length,
        ...initialMockServiceRequests.map((request) => ({ ...request })),
    );
}

export const mockProjects: MockProject[] = [
    {
        id: 'PRJ-18',
        name: 'Harbor Labs redesign',
        client: 'Harbor Labs',
        status: 'Active',
        milestoneCount: 3,
    },
    {
        id: 'PRJ-17',
        name: 'Northstar discovery',
        client: 'Northstar Studio',
        status: 'Paused',
        milestoneCount: 2,
    },
];

export const mockMilestones: MockMilestone[] = [
    {
        id: 'MS-4',
        title: 'Design system delivery',
        status: 'In review',
        dueAt: '2026-12-19',
        paymentDependent: false,
    },
    {
        id: 'MS-3',
        title: 'Development handoff',
        status: 'Paused',
        dueAt: '2026-12-23',
        paymentDependent: true,
    },
    {
        id: 'MS-2',
        title: 'Discovery workshop',
        status: 'Approved',
        dueAt: '2026-12-10',
        paymentDependent: false,
    },
];

export const mockTimelineItems = [...mockMilestones]
    .sort((first, second) => first.dueAt.localeCompare(second.dueAt))
    .map((milestone) => ({
        id: milestone.id,
        title: milestone.title,
        date: milestone.dueAt,
        status: milestone.status,
        detail: milestone.paymentDependent
            ? 'Payment-dependent milestone'
            : undefined,
    }));

export const mockMessages: MockMessage[] = [
    {
        id: 'MSG-9',
        sender: 'Avery Morgan',
        body: 'The latest milestone is ready for review.',
        sentAt: '09:42',
    },
    {
        id: 'MSG-8',
        sender: 'Client',
        body: 'Thanks — I will check it today.',
        sentAt: '09:55',
    },
];

export const mockNotifications: MockNotification[] = [
    {
        id: 'NT-12',
        title: 'Payment proof submitted',
        body: 'INV-2108 has a new proof upload.',
        read: false,
        createdAt: '10:12',
    },
    {
        id: 'NT-11',
        title: 'Milestone in review',
        body: 'Design system delivery is awaiting review.',
        read: false,
        createdAt: '09:43',
    },
    {
        id: 'NT-10',
        title: 'Quotation accepted',
        body: 'Q-1041 was accepted by Harbor Labs.',
        read: true,
        createdAt: 'Yesterday',
    },
];

export const clientNavigation: NavigationItem[] = [
    {
        label: 'Overview',
        href: '/client/dashboard',
        description: 'Your service requests, documents, and projects.',
    },
    {
        label: 'Service requests',
        href: clientRequests.url(),
        description: 'Invite a provider and review your requests.',
    },
    {
        label: 'Quotations',
        href: clientQuotations.url(),
        description: 'Review service quotations and their versions.',
    },
    {
        label: 'Invoices',
        href: clientInvoices.url(),
        description: 'View service invoices and external payment terms.',
    },
    {
        label: 'Projects',
        href: '/client/projects',
        description: 'Follow milestones and project updates.',
    },
    {
        label: 'Chat',
        href: '/client/chat',
        description: 'Project-scoped conversations.',
    },
    {
        label: 'Notifications',
        href: '/client/notifications',
        description: 'In-app activity from your projects.',
    },
];

export const providerNavigation: NavigationItem[] = [
    {
        label: 'Overview',
        href: '/provider/dashboard',
        description: 'Activity across your service business.',
    },
    {
        label: 'Incoming requests',
        href: providerRequests.url(),
        description: 'Service requests from clients.',
    },
    {
        label: 'Quotations',
        href: providerQuotations.url(),
        description: 'Create drafts and review quotation versions.',
    },
    {
        label: 'Invoices',
        href: providerInvoices.url(),
        description: 'Create service invoices with external payment terms.',
    },
    {
        label: 'Projects',
        href: '/provider/projects',
        description: 'Publish milestones and manage timelines.',
    },
    {
        label: 'Chat',
        href: '/provider/chat',
        description: 'Project-scoped conversations.',
    },
    {
        label: 'Notifications',
        href: '/provider/notifications',
        description: 'In-app activity from your projects.',
    },
];
