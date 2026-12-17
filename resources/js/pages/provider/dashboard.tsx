import { Link } from '@inertiajs/react';
import { Badge, statusTone } from '@/components/ui/Badge';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { DataTable } from '@/components/ui/DataTable';
import { StatCard } from '@/components/ui/StatCard';
import { AppLayout } from '@/layouts/AppLayout';
import { mockProjectWorkspaces } from '@/lib/mock/project-workspace';
import {
    invoices as providerInvoices,
    projects as providerProjects,
    requests,
} from '@/routes/provider';
import {
    mockInvoices,
    mockQuotes,
    mockServiceRequests,
    mockUser,
    type MockInvoice,
    type MockServiceRequest,
} from '@/lib/mock/data';

const invoiceColumns = [
    {
        key: 'id',
        label: 'Invoice',
        render: (invoice: MockInvoice) => (
            <span className="font-medium text-text-primary">{invoice.id}</span>
        ),
    },
    {
        key: 'client',
        label: 'Client',
        render: (invoice: MockInvoice) => invoice.client,
    },
    {
        key: 'amount',
        label: 'Amount',
        render: (invoice: MockInvoice) =>
            `${invoice.currency} ${invoice.amount}`,
    },
    {
        key: 'status',
        label: 'Status',
        render: (invoice: MockInvoice) => (
            <Badge tone={statusTone(invoice.status)}>{invoice.status}</Badge>
        ),
    },
];

export default function ProviderDashboard() {
    const incomingRequests = mockServiceRequests.filter(
        (request) =>
            request.providerEmail.toLowerCase() ===
            mockUser.email.toLowerCase(),
    );
    const requestsToReview = incomingRequests.filter(
        (request) => request.status === 'New',
    );

    return (
        <AppLayout
            title="Provider overview"
            description="Activity across quotations, invoices, projects, and requests"
        >
            <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <StatCard
                        label="New requests"
                        value={requestsToReview.length}
                        detail="Client-created mock requests"
                    />
                    <StatCard label="Quotations" value={mockQuotes.length} />
                    <StatCard
                        label="Payment submitted"
                        value={
                            mockInvoices.filter(
                                (invoice) =>
                                    invoice.status === 'Payment submitted',
                            ).length
                        }
                    />
                    <StatCard
                        label="Active projects"
                        value={
                            mockProjectWorkspaces.filter(
                                (project) => project.status === 'Active',
                            ).length
                        }
                    />
                </div>

                <Card>
                    <CardHeader
                        title="Incoming service requests"
                        description="Client-created requests addressed to your provider profile."
                        action={
                            <Link
                                href={requests.url()}
                                className="text-base font-medium text-brand-cobalt"
                            >
                                View all
                            </Link>
                        }
                    />
                    <CardBody>
                        {requestsToReview.length === 0 ? (
                            <p className="text-sm text-text-secondary">
                                No incoming service requests yet.
                            </p>
                        ) : (
                            <div className="grid gap-3">
                                {requestsToReview
                                    .slice(0, 3)
                                    .map((request: MockServiceRequest) => (
                                        <div
                                            key={request.id}
                                            className="flex flex-col gap-2 rounded-md border border-border-default p-4 sm:flex-row sm:items-center sm:justify-between"
                                        >
                                            <div>
                                                <p className="font-medium text-text-primary">
                                                    {request.title}
                                                </p>
                                                <p className="mt-1 text-xs text-text-muted">
                                                    From {request.client} ·{' '}
                                                    {request.requestedDocument}{' '}
                                                    requested
                                                </p>
                                            </div>
                                            <Link
                                                href={requests.url({
                                                    query: {
                                                        request: request.id,
                                                    },
                                                })}
                                                className="text-sm font-medium text-brand-cobalt hover:underline"
                                            >
                                                View request
                                            </Link>
                                        </div>
                                    ))}
                            </div>
                        )}
                    </CardBody>
                </Card>

                <Card>
                    <CardHeader
                        title="Invoices needing attention"
                        description="Rows use shared status patterns and mock data."
                        action={
                            <Link
                                href={providerInvoices.url()}
                                className="text-base font-medium text-brand-cobalt"
                            >
                                View all
                            </Link>
                        }
                    />
                    <CardBody>
                        <DataTable
                            columns={invoiceColumns}
                            rows={mockInvoices}
                        />
                    </CardBody>
                </Card>

                <Card>
                    <CardHeader
                        title="Projects"
                        description="Milestone reviews and payment-dependent pauses in active project timelines."
                        action={
                            <Link
                                href={providerProjects.url()}
                                className="text-sm font-medium text-brand-cobalt"
                            >
                                View all
                            </Link>
                        }
                    />
                    <CardBody>
                        {mockProjectWorkspaces.length === 0 ? (
                            <p className="text-sm text-text-secondary">
                                No project workspaces yet.
                            </p>
                        ) : (
                            <div className="grid gap-3 sm:grid-cols-2">
                                {mockProjectWorkspaces.map((project) => (
                                    <Link
                                        key={project.id}
                                        href={providerProjects.url({
                                            query: { project: project.id },
                                        })}
                                        className="rounded-md border border-border-default p-4 hover:border-brand-cobalt-border"
                                    >
                                        <div className="flex items-center justify-between gap-3">
                                            <span className="font-medium text-text-primary">
                                                {project.name}
                                            </span>
                                            <Badge
                                                tone={statusTone(
                                                    project.status,
                                                )}
                                            >
                                                {project.status}
                                            </Badge>
                                        </div>
                                        <p className="mt-2 text-xs text-text-muted">
                                            {project.id} · {project.client} ·{' '}
                                            {project.milestones.length}{' '}
                                            milestones
                                        </p>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </CardBody>
                </Card>
            </div>
        </AppLayout>
    );
}
