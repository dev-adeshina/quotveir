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
                        title="Quotations to review"
                        description="Mock records; no server state is used."
                        action={
                            <Link
                                href="/client/quotations"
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
