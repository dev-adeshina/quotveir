import { WorkspacePlaceholder } from '@/layouts/AppLayout';
import ProjectTimeline from '@/pages/project-timeline';

interface WorkspacePageProps {
    eyebrow: string;
    title: string;
    description: string;
    items: { label: string; detail: string }[];
}

const workspacePages: Record<string, WorkspacePageProps> = {
    'client-requests': {
        eyebrow: 'Client workspace',
        title: 'Service requests',
        description:
            'Reserved for the client invitation journey in a later unit.',
        items: [
            {
                label: 'Invite a provider',
                detail: 'Empty and populated states arrive with Unit 03.',
            },
            {
                label: 'One request at a time',
                detail: 'Each request targets a quote or invoice.',
            },
        ],
    },
    'client-quotations': {
        eyebrow: 'Client workspace',
        title: 'Quotations',
        description:
            'Reserved for review, acceptance, and revision presentation.',
        items: [
            {
                label: 'Linked revisions',
                detail: 'Sent versions remain preserved for review.',
            },
            {
                label: 'Client actions',
                detail: 'Accept, reject, and request changes appear later.',
            },
        ],
    },
    'client-invoices': {
        eyebrow: 'Client workspace',
        title: 'Invoices',
        description:
            'Reserved for invoice viewing and payment-proof submission screens.',
        items: [
            {
                label: 'External payment',
                detail: 'Payment proof is recorded, not processed.',
            },
            {
                label: 'Unique reference',
                detail: 'Each invoice has one generated payment reference.',
            },
        ],
    },
    'client-chat': {
        eyebrow: 'Client workspace',
        title: 'Project chat',
        description: 'Reserved for project-scoped conversation presentation.',
        items: [
            {
                label: 'Scoped conversations',
                detail: 'Messages belong to one authorized project.',
            },
            {
                label: 'No transport',
                detail: 'No WebSocket or persistence is used in this unit.',
            },
        ],
    },
    'client-notifications': {
        eyebrow: 'Client workspace',
        title: 'Notifications',
        description: 'Reserved for the in-app notification feed.',
        items: [
            {
                label: 'Informational only',
                detail: 'Notifications link back to application actions.',
            },
            {
                label: 'No delivery services',
                detail: 'Email and WebSocket delivery arrive later.',
            },
        ],
    },
    'provider-requests': {
        eyebrow: 'Provider workspace',
        title: 'Incoming service requests',
        description: 'Reserved for client-to-provider request presentation.',
        items: [
            {
                label: 'No approval workflow',
                detail: 'Requests are listed only in later UI work.',
            },
            {
                label: 'Client-created',
                detail: 'A mock request can appear in the provider view.',
            },
        ],
    },
    'provider-quotations': {
        eyebrow: 'Provider workspace',
        title: 'Quotations',
        description:
            'Reserved for draft, sent, accepted, and replacement screens.',
        items: [
            {
                label: 'All service-document fields',
                detail: 'Currency, tax, terms, and dependencies appear later.',
            },
            {
                label: 'Sent records',
                detail: 'A sent quotation is immutable from its delivery point.',
            },
        ],
    },
    'provider-invoices': {
        eyebrow: 'Provider workspace',
        title: 'Invoices',
        description:
            'Reserved for standalone and project-generated invoice screens.',
        items: [
            {
                label: 'Standalone invoices',
                detail: 'No project timeline is required.',
            },
            {
                label: 'Manual verification',
                detail: 'Uploaded proof is not treated as a verified payment.',
            },
        ],
    },
    'provider-chat': {
        eyebrow: 'Provider workspace',
        title: 'Project chat',
        description: 'Reserved for provider-side project conversations.',
        items: [
            {
                label: 'Project-scoped',
                detail: 'No cross-project message surface is shown.',
            },
            {
                label: 'Persistence later',
                detail: 'Messages are mock-only in the UI prototype.',
            },
        ],
    },
    'provider-notifications': {
        eyebrow: 'Provider workspace',
        title: 'Notifications',
        description: 'Reserved for provider-side in-app activity.',
        items: [
            {
                label: 'No reply by email',
                detail: 'Notifications link back into the application.',
            },
            {
                label: 'No WebSocket',
                detail: 'Live delivery is explicitly out of scope here.',
            },
        ],
    },
};

export default function Workspace({ pageKey }: { pageKey: string }) {
    if (pageKey === 'client-projects' || pageKey === 'provider-projects') {
        return (
            <ProjectTimeline
                workspace={
                    pageKey === 'client-projects' ? 'client' : 'provider'
                }
            />
        );
    }

    const page = workspacePages[pageKey];

    if (!page) {
        return (
            <WorkspacePlaceholder
                eyebrow="Prototype"
                title="Workspace unavailable"
                description="This workspace has no prototype definition."
                items={[]}
            />
        );
    }

    return <WorkspacePlaceholder {...page} />;
}
