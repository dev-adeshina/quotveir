import { Link } from '@inertiajs/react';
import { Badge, statusTone } from '@/components/ui/Badge';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { DataTable } from '@/components/ui/DataTable';
import { StatCard } from '@/components/ui/StatCard';
import { AppLayout } from '@/layouts/AppLayout';
import {
    mockInvoices,
    mockProjects,
    mockQuotes,
    mockServiceRequests,
    type MockInvoice,
    type MockProject,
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
    return (
        <AppLayout
            title="Provider overview"
            description="Activity across quotations, invoices, projects, and requests"
        >
            <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <StatCard
                        label="New requests"
                        value={
                            mockServiceRequests.filter(
                                (request) => request.status === 'New',
                            ).length
                        }
                        detail="No approval workflow in this unit"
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
                        value={mockProjects.length}
                    />
                </div>

                <Card>
                    <CardHeader
                        title="Invoices needing attention"
                        description="Rows use shared status patterns and mock data."
                        action={
                            <Link
                                href="/provider/invoices"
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
                        description="Milestone reviews and payment-dependent pauses appear in a later unit."
                    />
                    <CardBody>
                        <div className="grid gap-3 sm:grid-cols-2">
                            {mockProjects.map((project: MockProject) => (
                                <div
                                    key={project.id}
                                    className="rounded-md border border-border-default p-4"
                                >
                                    <div className="flex items-center justify-between gap-3">
                                        <span className="font-medium text-text-primary">
                                            {project.name}
                                        </span>
                                        <Badge
                                            tone={statusTone(project.status)}
                                        >
                                            {project.status}
                                        </Badge>
                                    </div>
                                    <p className="mt-2 text-xs text-text-muted">
                                        {project.id} · {project.client} ·{' '}
                                        {project.milestoneCount} milestones
                                    </p>
                                </div>
                            ))}
                        </div>
                    </CardBody>
                </Card>
            </div>
        </AppLayout>
    );
}
