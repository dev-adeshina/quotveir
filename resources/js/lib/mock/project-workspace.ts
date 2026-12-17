import {
    attachMockQuotationToRequest,
    getMockQuote,
    markMockQuoteAccepted,
    type Role,
} from '@/lib/mock/data';

export type ProjectMilestoneStatus =
    | 'Planned'
    | 'In review'
    | 'Changes requested'
    | 'Paused'
    | 'Completed';

export type PaymentProofStatus =
    | 'Not submitted'
    | 'Proof submitted'
    | 'Verified';

export interface ProjectActivity {
    id: string;
    author: string;
    authorRole: Role;
    body: string;
    createdAt: string;
}

export interface ProjectAssetPlaceholder {
    id: string;
    name: string;
    kind: 'Photo' | 'File';
}

export interface ProjectMilestone {
    id: string;
    title: string;
    description: string;
    status: ProjectMilestoneStatus;
    dueAt: string;
    submittedAt?: string;
    reviewDueAt?: string;
    checklist: string[];
    links: { label: string; url: string }[];
    assets: ProjectAssetPlaceholder[];
    paymentDependency?: {
        invoiceId: string;
        description: string;
        proofStatus: PaymentProofStatus;
    };
    activities: ProjectActivity[];
}

export interface ProjectWorkspaceRecord {
    id: string;
    name: string;
    client: string;
    provider: string;
    status: 'Active' | 'Paused';
    description: string;
    sourceQuoteId?: string;
    milestones: ProjectMilestone[];
}

export interface ProjectChatMessage extends ProjectActivity {
    projectId: string;
}

export interface ProjectWorkspaceNotification {
    id: string;
    recipientRole: Role;
    title: string;
    body: string;
    createdAt: string;
    read: boolean;
    projectId?: string;
    requestId?: string;
    quoteId?: string;
    invoiceId?: string;
    destination: 'request' | 'quotation' | 'project' | 'invoice' | 'chat';
}

const initialProjectWorkspaces: ProjectWorkspaceRecord[] = [
    {
        id: 'PRJ-18',
        name: 'Harbor Labs redesign',
        client: 'Harbor Labs',
        provider: 'Avery Morgan',
        status: 'Active',
        description:
            'A refreshed brand system and responsive product experience for Harbor Labs.',
        milestones: [
            {
                id: 'MS-2',
                title: 'Discovery workshop',
                description:
                    'Align on the project goals, audience, and creative direction.',
                status: 'Completed',
                dueAt: '2026-12-10',
                checklist: [
                    'Review the current brand materials',
                    'Confirm the target audience',
                    'Share the discovery summary',
                ],
                links: [
                    {
                        label: 'Discovery summary',
                        url: 'https://example.test/harbor/discovery',
                    },
                ],
                assets: [
                    {
                        id: 'asset-ms2-photo',
                        name: 'Workshop photo placeholder',
                        kind: 'Photo',
                    },
                ],
                paymentDependency: {
                    invoiceId: 'INV-2106',
                    description:
                        'The kickoff payment proof was reviewed and verified by the provider.',
                    proofStatus: 'Verified',
                },
                activities: [
                    {
                        id: 'activity-ms2-1',
                        author: 'Avery Morgan',
                        authorRole: 'provider',
                        body: 'Discovery notes are ready for reference.',
                        createdAt: '2026-12-10',
                    },
                ],
            },
            {
                id: 'MS-4',
                title: 'Design system delivery',
                description:
                    'Deliver the core component library and usage guidance for review.',
                status: 'In review',
                dueAt: '2026-12-19',
                submittedAt: '2026-12-16',
                reviewDueAt: '2026-12-19',
                checklist: [
                    'Core components documented',
                    'Responsive variants included',
                    'Handoff guidance shared',
                ],
                links: [
                    {
                        label: 'Prototype link',
                        url: 'https://example.test/harbor/design-system',
                    },
                ],
                assets: [
                    {
                        id: 'asset-ms4-photo',
                        name: 'Component preview placeholder',
                        kind: 'Photo',
                    },
                    {
                        id: 'asset-ms4-file',
                        name: 'Handoff document placeholder',
                        kind: 'File',
                    },
                ],
                activities: [
                    {
                        id: 'activity-ms4-1',
                        author: 'Avery Morgan',
                        authorRole: 'provider',
                        body: 'The component library and handoff notes are ready for your review.',
                        createdAt: '2026-12-16',
                    },
                ],
            },
            {
                id: 'MS-3',
                title: 'Development handoff',
                description:
                    'Prepare the final implementation handoff after the linked payment condition is met.',
                status: 'Paused',
                dueAt: '2026-12-23',
                checklist: [
                    'Confirm the final payment condition',
                    'Prepare the implementation package',
                ],
                links: [],
                assets: [
                    {
                        id: 'asset-ms3-file',
                        name: 'Implementation package placeholder',
                        kind: 'File',
                    },
                ],
                paymentDependency: {
                    invoiceId: 'INV-2108',
                    description:
                        'This milestone can proceed after the submitted payment proof is reviewed and verified.',
                    proofStatus: 'Proof submitted',
                },
                activities: [],
            },
        ],
    },
    {
        id: 'PRJ-17',
        name: 'Northstar discovery',
        client: 'Northstar Studio',
        provider: 'Avery Morgan',
        status: 'Paused',
        description:
            'Discovery and planning for the next Northstar Studio service engagement.',
        milestones: [
            {
                id: 'MS-1',
                title: 'Research handoff',
                description:
                    'Share the research summary before planning the next project phase.',
                status: 'Paused',
                dueAt: '2026-12-22',
                checklist: [
                    'Review research findings',
                    'Confirm the next phase',
                ],
                links: [],
                assets: [],
                paymentDependency: {
                    invoiceId: 'INV-2110',
                    description:
                        'The required payment proof has not been submitted, so this milestone remains paused.',
                    proofStatus: 'Not submitted',
                },
                activities: [],
            },
            {
                id: 'MS-5',
                title: 'Planning session',
                description:
                    'Confirm the delivery sequence and responsibilities.',
                status: 'In review',
                dueAt: '2026-12-20',
                submittedAt: '2026-12-16',
                reviewDueAt: '2026-12-19',
                checklist: [
                    'Review the proposed sequence',
                    'Confirm the project assumptions',
                ],
                links: [],
                assets: [],
                activities: [
                    {
                        id: 'activity-ms5-1',
                        author: 'Avery Morgan',
                        authorRole: 'provider',
                        body: 'The proposed project sequence is ready for review.',
                        createdAt: '2026-12-16',
                    },
                ],
            },
        ],
    },
];

function cloneActivity(activity: ProjectActivity): ProjectActivity {
    return { ...activity };
}

function cloneProject(project: ProjectWorkspaceRecord): ProjectWorkspaceRecord {
    return {
        ...project,
        milestones: project.milestones.map((milestone) => ({
            ...milestone,
            checklist: [...milestone.checklist],
            links: milestone.links.map((link) => ({ ...link })),
            assets: milestone.assets.map((asset) => ({ ...asset })),
            paymentDependency: milestone.paymentDependency
                ? { ...milestone.paymentDependency }
                : undefined,
            activities: milestone.activities.map(cloneActivity),
        })),
    };
}

export const mockProjectWorkspaces = initialProjectWorkspaces.map(cloneProject);

const initialMessages: ProjectChatMessage[] = [
    {
        id: 'MSG-9',
        projectId: 'PRJ-18',
        author: 'Avery Morgan',
        authorRole: 'provider',
        body: 'The latest milestone is ready for review.',
        createdAt: '2026-12-16 09:42',
    },
    {
        id: 'MSG-8',
        projectId: 'PRJ-18',
        author: 'Harbor Labs',
        authorRole: 'client',
        body: 'Thanks — I will check it today.',
        createdAt: '2026-12-16 09:55',
    },
    {
        id: 'MSG-7',
        projectId: 'PRJ-17',
        author: 'Avery Morgan',
        authorRole: 'provider',
        body: 'The research handoff is waiting on the linked payment condition.',
        createdAt: '2026-12-15 14:20',
    },
];

export const mockProjectMessages = initialMessages.map((message) => ({
    ...message,
}));

const initialNotifications: ProjectWorkspaceNotification[] = [
    {
        id: 'NT-12',
        recipientRole: 'client',
        title: 'Milestone in review',
        body: 'Design system delivery is awaiting your review.',
        createdAt: '2026-12-16 09:43',
        read: false,
        projectId: 'PRJ-18',
        destination: 'project',
    },
    {
        id: 'NT-11',
        recipientRole: 'provider',
        title: 'Payment proof submitted',
        body: 'INV-2108 has proof awaiting manual review.',
        createdAt: '2026-12-16 10:12',
        read: false,
        projectId: 'PRJ-18',
        destination: 'project',
    },
    {
        id: 'NT-10',
        recipientRole: 'client',
        title: 'New project message',
        body: 'Avery Morgan sent a message in Northstar discovery.',
        createdAt: '2026-12-15 14:21',
        read: true,
        projectId: 'PRJ-17',
        destination: 'chat',
    },
];

export const mockProjectNotifications = initialNotifications.map(
    (notification) => ({ ...notification }),
);

export function addMockWorkspaceNotification(
    notification: Omit<ProjectWorkspaceNotification, 'id' | 'read'>,
): ProjectWorkspaceNotification {
    const highestId = mockProjectNotifications.reduce((highest, current) => {
        const numericId = Number(current.id.replace('NT-', ''));

        return Number.isNaN(numericId) ? highest : Math.max(highest, numericId);
    }, 0);
    const createdNotification: ProjectWorkspaceNotification = {
        ...notification,
        id: `NT-${highestId + 1}`,
        read: false,
    };

    mockProjectNotifications.unshift(createdNotification);

    return createdNotification;
}

function projectForMilestone(
    milestoneId: string,
): ProjectWorkspaceRecord | undefined {
    return mockProjectWorkspaces.find((project) =>
        project.milestones.some((milestone) => milestone.id === milestoneId),
    );
}

function nextProjectId(): string {
    const highestId = mockProjectWorkspaces.reduce((highest, project) => {
        const numericId = Number(project.id.replace('PRJ-', ''));

        return Number.isNaN(numericId) ? highest : Math.max(highest, numericId);
    }, 0);

    return `PRJ-${highestId + 1}`;
}

function getKickoffDueAt(acceptedAt: string): string {
    const dueAt = new Date(`${acceptedAt.slice(0, 10)}T00:00:00.000Z`);

    dueAt.setUTCDate(dueAt.getUTCDate() + 7);

    return dueAt.toISOString().slice(0, 10);
}

function isValidAcceptanceDate(acceptedAt: string, expiresAt: string): boolean {
    const acceptanceDate = acceptedAt.slice(0, 10);
    const parsedDate = new Date(`${acceptanceDate}T00:00:00.000Z`);

    return (
        /^\d{4}-\d{2}-\d{2}$/.test(acceptanceDate) &&
        !Number.isNaN(parsedDate.getTime()) &&
        parsedDate.toISOString().slice(0, 10) === acceptanceDate &&
        acceptanceDate <= expiresAt
    );
}

export function acceptMockQuoteAndCreateProject(
    role: Role,
    quoteId: string,
    acceptedAt: string,
): ProjectWorkspaceRecord | undefined {
    const quote = getMockQuote(quoteId);

    if (
        role !== 'client' ||
        !quote ||
        quote.status !== 'Sent' ||
        !isValidAcceptanceDate(acceptedAt, quote.expiresAt) ||
        mockProjectWorkspaces.some(
            (project) => project.sourceQuoteId === quote.id,
        )
    ) {
        return undefined;
    }

    const projectId = nextProjectId();
    const project: ProjectWorkspaceRecord = {
        id: projectId,
        name: quote.serviceDescription,
        client: quote.client,
        provider: 'Avery Morgan',
        status: 'Active',
        description: quote.scope || quote.serviceDescription,
        sourceQuoteId: quote.id,
        milestones: [
            {
                id: `MS-${projectId.replace('PRJ-', '')}-1`,
                title: 'Project kickoff',
                description:
                    'Review the accepted quotation and agree on the first delivery checkpoint.',
                status: 'Planned',
                dueAt: getKickoffDueAt(acceptedAt),
                checklist: [
                    'Confirm the project goals',
                    'Agree on the first milestone',
                ],
                links: [],
                assets: [],
                activities: [],
            },
        ],
    };
    const acceptedQuote = markMockQuoteAccepted(
        quote.id,
        project.id,
        acceptedAt,
    );

    if (!acceptedQuote) {
        return undefined;
    }

    mockProjectWorkspaces.unshift(project);

    if (quote.requestId) {
        attachMockQuotationToRequest(quote.requestId, quote.id);
    }

    addMockWorkspaceNotification({
        recipientRole: 'provider',
        title: 'Quotation accepted',
        body: `${quote.client} accepted quotation ${quote.id}.`,
        createdAt: acceptedAt,
        projectId: project.id,
        quoteId: quote.id,
        destination: 'project',
    });
    addMockWorkspaceNotification({
        recipientRole: 'client',
        title: 'Project workspace created',
        body: `${project.name} is ready in your project workspace.`,
        createdAt: acceptedAt,
        projectId: project.id,
        quoteId: quote.id,
        destination: 'project',
    });

    return project;
}

export function updateMockProjectPaymentProofStatus(
    invoiceId: string,
    proofStatus: PaymentProofStatus,
): void {
    for (const project of mockProjectWorkspaces) {
        for (const milestone of project.milestones) {
            if (milestone.paymentDependency?.invoiceId === invoiceId) {
                milestone.paymentDependency.proofStatus = proofStatus;
                milestone.paymentDependency.description =
                    proofStatus === 'Verified'
                        ? `Payment proof for ${invoiceId} was verified manually. The milestone will not advance automatically.`
                        : proofStatus === 'Proof submitted'
                          ? `Payment proof for ${invoiceId} is awaiting manual provider review.`
                          : `Payment proof for ${invoiceId} has not been submitted.`;
            }
        }
    }
}

export function linkMockInvoiceToProject(
    projectId: string,
    invoiceId: string,
): ProjectMilestone | undefined {
    const project = getMockProjectWorkspace(projectId);
    const milestone = project?.milestones.find(
        (candidate) => !candidate.paymentDependency,
    );

    if (!milestone) {
        return undefined;
    }

    milestone.paymentDependency = {
        invoiceId,
        description:
            `Payment proof for ${invoiceId} must be reviewed manually. ` +
            'Verification does not automatically advance this milestone.',
        proofStatus: 'Not submitted',
    };

    return milestone;
}

export function getMockProjectWorkspace(
    projectId: string,
): ProjectWorkspaceRecord | undefined {
    return mockProjectWorkspaces.find((project) => project.id === projectId);
}

export function getProjectReviewDeadline(submittedAt: string): string {
    const deadline = new Date(`${submittedAt}T00:00:00.000Z`);

    deadline.setUTCDate(deadline.getUTCDate() + 3);

    return deadline.toISOString().slice(0, 10);
}

function getMockMilestone(milestoneId: string): ProjectMilestone | undefined {
    return mockProjectWorkspaces
        .flatMap((project) => project.milestones)
        .find((milestone) => milestone.id === milestoneId);
}

function nextActivityId(milestone: ProjectMilestone): string {
    return `activity-${milestone.id}-${milestone.activities.length + 1}`;
}

export function publishMockMilestoneUpdate(
    milestoneId: string,
    role: Role,
    body: string,
    submittedAt: string,
): ProjectMilestone | undefined {
    const milestone = getMockMilestone(milestoneId);
    const message = body.trim();

    if (
        role !== 'provider' ||
        !milestone ||
        !['Planned', 'In review', 'Changes requested'].includes(
            milestone.status,
        ) ||
        (milestone.paymentDependency &&
            milestone.paymentDependency.proofStatus !== 'Verified') ||
        message.length === 0 ||
        message.length > 2000
    ) {
        return undefined;
    }

    milestone.activities.push({
        id: nextActivityId(milestone),
        author: 'Avery Morgan',
        authorRole: 'provider',
        body: message,
        createdAt: submittedAt,
    });
    milestone.status = 'In review';
    milestone.submittedAt = submittedAt;
    milestone.reviewDueAt = getProjectReviewDeadline(submittedAt);

    const project = projectForMilestone(milestone.id);

    if (project) {
        addMockWorkspaceNotification({
            recipientRole: 'client',
            title: 'Milestone in review',
            body: `${milestone.title} is awaiting your review.`,
            createdAt: submittedAt,
            projectId: project.id,
            destination: 'project',
        });
    }

    return milestone;
}

export function approveMockMilestone(
    milestoneId: string,
    role: Role,
): ProjectMilestone | undefined {
    const milestone = getMockMilestone(milestoneId);

    if (role !== 'client' || !milestone || milestone.status !== 'In review') {
        return undefined;
    }

    milestone.status = 'Completed';

    const project = projectForMilestone(milestone.id);

    if (project) {
        addMockWorkspaceNotification({
            recipientRole: 'provider',
            title: 'Milestone approved',
            body: `${milestone.title} was approved by ${project.client}.`,
            createdAt: new Date().toISOString(),
            projectId: project.id,
            destination: 'project',
        });
    }

    return milestone;
}

export function requestMockMilestoneChanges(
    milestoneId: string,
    role: Role,
    body: string,
    requestedAt: string,
): ProjectMilestone | undefined {
    const milestone = getMockMilestone(milestoneId);
    const note = body.trim();

    if (
        role !== 'client' ||
        !milestone ||
        milestone.status !== 'In review' ||
        note.length === 0 ||
        note.length > 1000
    ) {
        return undefined;
    }

    milestone.activities.push({
        id: nextActivityId(milestone),
        author: 'Harbor Labs',
        authorRole: 'client',
        body: note,
        createdAt: requestedAt,
    });
    milestone.status = 'Changes requested';

    const project = projectForMilestone(milestone.id);

    if (project) {
        addMockWorkspaceNotification({
            recipientRole: 'provider',
            title: 'Milestone changes requested',
            body: `${project.client} requested changes to ${milestone.title}.`,
            createdAt: requestedAt,
            projectId: project.id,
            destination: 'project',
        });
    }

    return milestone;
}

export function sendMockProjectMessage(
    projectId: string,
    role: Role,
    body: string,
    sentAt: string,
): ProjectChatMessage | undefined {
    const project = getMockProjectWorkspace(projectId);
    const message = body.trim();

    if (!project || message.length === 0 || message.length > 1000) {
        return undefined;
    }

    const highestMessageNumber = mockProjectMessages.reduce(
        (highest, existing) => {
            const number = Number(existing.id.replace('MSG-', ''));

            return Number.isNaN(number) ? highest : Math.max(highest, number);
        },
        0,
    );
    const createdMessage: ProjectChatMessage = {
        id: `MSG-${highestMessageNumber + 1}`,
        projectId,
        author: role === 'provider' ? project.provider : project.client,
        authorRole: role,
        body: message,
        createdAt: sentAt,
    };

    mockProjectMessages.push(createdMessage);

    addMockWorkspaceNotification({
        recipientRole: role === 'provider' ? 'client' : 'provider',
        title: 'New project message',
        body: `${createdMessage.author} sent a message in ${project.name}.`,
        createdAt: sentAt,
        projectId: project.id,
        destination: 'chat',
    });

    return createdMessage;
}

export function resetMockProjectWorkspace(): void {
    mockProjectWorkspaces.splice(
        0,
        mockProjectWorkspaces.length,
        ...initialProjectWorkspaces.map(cloneProject),
    );
    mockProjectMessages.splice(
        0,
        mockProjectMessages.length,
        ...initialMessages.map((message) => ({ ...message })),
    );
    mockProjectNotifications.splice(
        0,
        mockProjectNotifications.length,
        ...initialNotifications.map((notification) => ({ ...notification })),
    );
}
