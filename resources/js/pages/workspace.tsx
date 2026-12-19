import { WorkspacePlaceholder } from '@/layouts/AppLayout';
import ProjectTimeline from '@/pages/project-timeline';
import InvoiceWorkspace from '@/pages/prototype/invoices';
import ProjectCommunication from '@/pages/prototype/project-communication';
import QuotationWorkspace from '@/pages/prototype/quotations';
import ServiceRequests from '@/pages/service-requests';
import type {
    ServiceRequestData,
    ServiceRequestView,
} from '@/types/service-requests';

interface WorkspaceProps {
    pageKey: string;
    view?: ServiceRequestView;
    requests?: ServiceRequestData[];
    serviceRequest?: ServiceRequestData | null;
}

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
};

export default function Workspace({
    pageKey,
    view = 'list',
    requests = [],
    serviceRequest = null,
}: WorkspaceProps) {
    if (pageKey === 'client-requests') {
        return (
            <ServiceRequests
                role="client"
                view={view}
                requests={requests}
                serviceRequest={serviceRequest}
            />
        );
    }

    if (pageKey === 'provider-requests') {
        return (
            <ServiceRequests
                role="provider"
                view={view}
                requests={requests}
                serviceRequest={serviceRequest}
            />
        );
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

    if (
        pageKey === 'client-chat' ||
        pageKey === 'provider-chat' ||
        pageKey === 'client-notifications' ||
        pageKey === 'provider-notifications'
    ) {
        return (
            <ProjectCommunication
                role={pageKey.startsWith('client-') ? 'client' : 'provider'}
                section={pageKey.endsWith('-chat') ? 'chat' : 'notifications'}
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
