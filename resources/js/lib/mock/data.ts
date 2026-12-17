import { requests as clientRequests } from '@/routes/client';
import { requests as providerRequests } from '@/routes/provider';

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
}

export interface MockInvoice {
    id: string;
    client: string;
    amount: string;
    currency: string;
    status: 'Draft' | 'Sent' | 'Payment submitted' | 'Verified';
    reference: string;
}

export interface MockServiceRequest {
    id: string;
    title: string;
    client: string;
    status: 'New' | 'Quoted';
    createdAt: string;
    providerEmail: string;
    requestedDocument: 'Quotation' | 'Invoice';
    description: string;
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

export const mockQuotes: MockQuote[] = [
    {
        id: 'Q-1042',
        client: 'Northstar Studio',
        amount: '4,800.00',
        currency: 'USD',
        status: 'Sent',
        version: 2,
        expiresAt: '2026-12-24',
    },
    {
        id: 'Q-1041',
        client: 'Harbor Labs',
        amount: '2,150.00',
        currency: 'USD',
        status: 'Accepted',
        version: 1,
        expiresAt: '2026-12-20',
    },
    {
        id: 'Q-1040',
        client: 'Mosaic Works',
        amount: '7,900.00',
        currency: 'EUR',
        status: 'Draft',
        version: 1,
        expiresAt: '2026-12-28',
    },
];

export const mockInvoices: MockInvoice[] = [
    {
        id: 'INV-2108',
        client: 'Northstar Studio',
        amount: '1,200.00',
        currency: 'USD',
        status: 'Payment submitted',
        reference: 'QV-2108-USD',
    },
    {
        id: 'INV-2107',
        client: 'Harbor Labs',
        amount: '2,150.00',
        currency: 'USD',
        status: 'Verified',
        reference: 'QV-2107-USD',
    },
];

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
        status: 'Quoted',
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
        href: '/client/quotations',
        description: 'Review, accept, or request changes.',
    },
    {
        label: 'Invoices',
        href: '/client/invoices',
        description: 'View invoices and submit payment proof.',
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
        href: '/provider/quotations',
        description: 'Draft, send, and track quotation versions.',
    },
    {
        label: 'Invoices',
        href: '/provider/invoices',
        description: 'Create invoices and verify payment proof.',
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
