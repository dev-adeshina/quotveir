import { Link } from '@inertiajs/react';
import { Badge, statusTone } from '@/components/ui/Badge';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { DataTable } from '@/components/ui/DataTable';
import { StatCard } from '@/components/ui/StatCard';
import { AppLayout } from '@/layouts/AppLayout';
import {
    invoices as clientInvoices,
    quotations as clientQuotations,
    requests,
} from '@/routes/client';
import {
    mockInvoices,
    mockProjects,
    mockQuotes,
    mockServiceRequests,
    type MockServiceRequest,
    type MockInvoice,
    type MockQuote,
} from '@/lib/mock/data';

const quoteColumns = [
    {
        key: 'id',
        label: 'Quotation',
        render: (quote: MockQuote) => (
            <span className="font-medium text-text-primary">{quote.id}</span>
        ),
    },
    {
        key: 'client',
        label: 'Provider',
        render: (quote: MockQuote) => quote.client,
    },
    {
        key: 'amount',
        label: 'Amount',
        render: (quote: MockQuote) => `${quote.currency} ${quote.amount}`,
    },
    {
        key: 'status',
        label: 'Status',
        render: (quote: MockQuote) => (
            <Badge tone={statusTone(quote.status)}>{quote.status}</Badge>
        ),
    },
];

const invoiceColumns = [
    {
        key: 'id',
        label: 'Invoice',
        render: (invoice: MockInvoice) => (
            <span className="font-medium text-text-primary">{invoice.id}</span>
        ),
    },
    {
        key: 'reference',
        label: 'Reference',
        render: (invoice: MockInvoice) => (
            <span className="font-mono text-xs">{invoice.reference}</span>
        ),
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

export default function ClientDashboard() {
    return (
        <AppLayout
            title="Client overview"
            description="Your requests, documents, and projects"
        >
            <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <StatCard
                        label="Open requests"
                        value={mockServiceRequests.length}
                    />
                    <StatCard label="Quotations" value={mockQuotes.length} />
                    <StatCard label="Invoices" value={mockInvoices.length} />
                    <StatCard label="Projects" value={mockProjects.length} />
                </div>

                <Card>
                    <CardHeader
                        title="Service requests"
                        description="Mock requests and provider invitation previews."
                        action={
                            <Link
                                href={requests.url({
                                    query: { view: 'create' },
                                })}
                                className="text-sm font-medium text-brand-cobalt"
                            >
                                Invite a provider
                            </Link>
                        }
                    />
                    <CardBody>
                        {mockServiceRequests.length === 0 ? (
                            <div className="grid justify-items-start gap-2">
                                <p className="text-sm text-text-secondary">
                                    No service requests yet.
                                </p>
                                <Link
                                    href={requests.url({
                                        query: { view: 'create' },
                                    })}
                                    className="text-sm font-medium text-brand-cobalt hover:underline"
                                >
                                    Create a request
                                </Link>
                            </div>
                        ) : (
                            <div className="grid gap-3">
                                {mockServiceRequests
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
                                                    {request.requestedDocument}{' '}
                                                    · {request.providerEmail}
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
                        title="Quotations to review"
                        description="Mock records; no server state is used."
                        action={
                            <Link
                                href={clientQuotations.url()}
                                className="text-base font-medium text-brand-cobalt"
                            >
                                View all
                            </Link>
                        }
                    />
                    <CardBody>
                        <DataTable columns={quoteColumns} rows={mockQuotes} />
                    </CardBody>
                </Card>

                <Card>
                    <CardHeader
                        title="Invoices"
                        description="Payment proof is submitted externally."
                        action={
                            <Link
                                href={clientInvoices.url()}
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
            </div>
        </AppLayout>
    );
}
