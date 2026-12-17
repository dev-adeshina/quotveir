import { WorkspacePlaceholder } from '@/layouts/AppLayout';
import ProjectTimeline from '@/pages/project-timeline';
import InvoiceWorkspace from '@/pages/prototype/invoices';
import QuotationWorkspace from '@/pages/prototype/quotations';
import ServiceRequests from '@/pages/prototype/service-requests';

interface WorkspacePageProps {
    eyebrow: string;
    title: string;
    description: string;
    items: { label: string; detail: string }[];
}

const workspacePages: Record<string, WorkspacePageProps> = {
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
    if (pageKey === 'client-requests') {
        return <ServiceRequests role="client" />;
    }

    if (pageKey === 'provider-requests') {
        return <ServiceRequests role="provider" />;
    }

    if (pageKey === 'client-quotations' || pageKey === 'provider-quotations') {
        return (
            <QuotationWorkspace
                role={pageKey === 'client-quotations' ? 'client' : 'provider'}
            />
        );
    }

    if (pageKey === 'client-invoices' || pageKey === 'provider-invoices') {
        return (
            <InvoiceWorkspace
                role={pageKey === 'client-invoices' ? 'client' : 'provider'}
            />
        );
    }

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
