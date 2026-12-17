import { Link, router, usePage } from '@inertiajs/react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Badge, statusTone } from '@/components/ui/Badge';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { GuestDocumentShell } from '@/components/ui/GuestDocumentShell';
import { AppLayout } from '@/layouts/AppLayout';
import {
    calculateInvoiceTotal,
    formatMoneyAmount,
    minorUnitsToAmount,
    parseMoneyToMinorUnits,
} from '@/lib/mock/document-amounts';
import {
    createMockInvoice,
    getMockServiceRequest,
    getMockInvoice,
    markMockInvoiceSent,
    mockInvoices,
    submitMockInvoicePaymentProof,
    verifyMockInvoicePayment,
    type MockInvoice,
} from '@/lib/mock/data';
import {
    addMockWorkspaceNotification,
    getMockProjectWorkspace,
    linkMockInvoiceToProject,
    mockProjectWorkspaces,
    updateMockProjectPaymentProofStatus,
} from '@/lib/mock/project-workspace';
import { invoices as clientInvoices } from '@/routes/client';
import { projects as clientProjects } from '@/routes/client';
import { requests as clientRequests } from '@/routes/client';
import { invoices as providerInvoices } from '@/routes/provider';
import { projects as providerProjects } from '@/routes/provider';
import { requests as providerRequests } from '@/routes/provider';

type InvoiceRole = 'client' | 'provider';
type InvoiceQuery = {
    document?: string;
    project?: string;
    request?: string;
    view?: string;
};
type InvoiceView = 'list' | 'create' | 'detail' | 'guest';
type InvoiceFields = Omit<MockInvoice, 'id' | 'reference' | 'status'>;
type InvoiceErrorKey =
    | 'client'
    | 'currency'
    | 'serviceDescription'
    | 'subtotal'
    | 'taxAmount'
    | 'dueAt'
    | 'projectName';
type InvoiceErrors = Partial<Record<InvoiceErrorKey, string>>;
type InvoiceType = MockInvoice['invoiceType'];
type Currency = 'USD' | 'EUR' | 'GBP';

const currencies: Currency[] = ['USD', 'EUR', 'GBP'];

function getInvoiceUrl(role: InvoiceRole, query?: InvoiceQuery): string {
    const options = query ? { query } : undefined;

    return role === 'client'
        ? clientInvoices.url(options)
        : providerInvoices.url(options);
}

function getProjectUrl(role: InvoiceRole, projectId: string): string {
    const options = { query: { project: projectId } };

    return role === 'client'
        ? clientProjects.url(options)
        : providerProjects.url(options);
}

function getRequestUrl(role: InvoiceRole, requestId: string): string {
    const options = { query: { request: requestId } };

    return role === 'client'
        ? clientRequests.url(options)
        : providerRequests.url(options);
}

function getInvoiceQuery(url: string): {
    view: InvoiceView;
    documentId: string | null;
    projectId: string | null;
    requestId: string | null;
} {
    const search = new URLSearchParams(url.split('?')[1] ?? '');
    const documentId = search.get('document');
    const requestedView = search.get('view');
    let view: InvoiceView = documentId ? 'detail' : 'list';

    if (requestedView === 'create') {
        view = 'create';
    } else if (requestedView === 'guest' && documentId) {
        view = 'guest';
    }

    return {
        view,
        documentId,
        projectId: search.get('project'),
        requestId: search.get('request'),
    };
}

function emptyInvoiceFields(
    projectId?: string | null,
    requestId?: string | null,
): InvoiceFields {
    const project = projectId ? getMockProjectWorkspace(projectId) : undefined;
    const request = requestId ? getMockServiceRequest(requestId) : undefined;

    return {
        client: project?.client ?? request?.client ?? '',
        amount: '0.00',
        currency: 'USD',
        invoiceType: project ? 'Project' : 'Standalone',
        projectName: project?.name ?? null,
        projectId: project?.id,
        requestId:
            request?.requestedDocument === 'Invoice' ? request.id : undefined,
        serviceDescription: request?.description ?? project?.description ?? '',
        subtotal: '',
        taxAmount: '0.00',
        dueAt: '',
        paymentTerms: '',
        trigger: null,
    };
}

export function validateInvoice(fields: InvoiceFields): InvoiceErrors {
    const errors: InvoiceErrors = {};

    if (!fields.client.trim()) {
        errors.client = 'Enter the client name.';
    }

    if (!fields.serviceDescription.trim()) {
        errors.serviceDescription = 'Describe the service being invoiced.';
    }

    if (!currencies.some((currency) => currency === fields.currency)) {
        errors.currency = 'Choose a supported document currency.';
    }

    const subtotal = parseMoneyToMinorUnits(fields.subtotal);

    if (subtotal === null || subtotal === 0n) {
        errors.subtotal = 'Enter a positive service amount.';
    }

    if (parseMoneyToMinorUnits(fields.taxAmount) === null) {
        errors.taxAmount = 'Enter a non-negative manual tax amount.';
    }

    if (!isValidCalendarDate(fields.dueAt)) {
        errors.dueAt = 'Choose a valid invoice due date.';
    }

    if (fields.invoiceType === 'Project' && !fields.projectName) {
        errors.projectName = 'Choose a project for this invoice.';
    }

    return errors;
}

function isValidCalendarDate(value: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const date = new Date(`${value}T00:00:00.000Z`);

    return (
        !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value
    );
}

function InvoiceList({ role }: { role: InvoiceRole }) {
    const isProvider = role === 'provider';
    const visibleInvoices = isProvider
        ? mockInvoices
        : mockInvoices.filter((invoice) => invoice.status !== 'Draft');

    return (
        <AppLayout
            title="Invoices"
            description={
                isProvider
                    ? 'Create service invoices and review mock records.'
                    : 'Review service invoices shared with your profile.'
            }
            actions={
                isProvider ? (
                    <Link
                        href={getInvoiceUrl('provider', { view: 'create' })}
                        className="rounded-md bg-brand-cobalt px-4 py-2 text-sm font-medium text-white hover:bg-brand-cobalt-hover"
                    >
                        Create invoice
                    </Link>
                ) : undefined
            }
        >
            <Card>
                <CardHeader
                    title={isProvider ? 'Your invoices' : 'Shared invoices'}
                    description="Invoices are service-only and use one currency each."
                />
                <CardBody>
                    {visibleInvoices.length === 0 ? (
                        <div
                            role="status"
                            className="rounded-lg border border-dashed border-border-strong bg-surface-subtle p-6"
                        >
                            <h2 className="font-semibold text-text-primary">
                                No invoices yet
                            </h2>
                            <p className="mt-1 text-sm text-text-secondary">
                                Service invoices will appear here.
                            </p>
                        </div>
                    ) : (
                        <ul aria-label="Invoice list" className="grid gap-3">
                            {visibleInvoices.map((invoice) => (
                                <li
                                    key={invoice.id}
                                    className="rounded-lg border border-border-default p-4"
                                >
                                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                        <div>
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h3 className="font-semibold text-text-primary">
                                                    {invoice.id} ·{' '}
                                                    {invoice.client}
                                                </h3>
                                                <Badge
                                                    tone={statusTone(
                                                        invoice.status,
                                                    )}
                                                >
                                                    {invoice.status}
                                                </Badge>
                                            </div>
                                            <p className="mt-1 text-sm text-text-secondary">
                                                {invoice.invoiceType} invoice
                                                {invoice.projectName
                                                    ? ` · ${invoice.projectName}`
                                                    : ' · No project required'}
                                            </p>
                                            <p className="mt-2 text-sm text-text-muted">
                                                {invoice.currency}{' '}
                                                {invoice.amount} · Due{' '}
                                                {invoice.dueAt}
                                            </p>
                                            <p className="mt-1 font-mono text-xs text-text-muted">
                                                Reference {invoice.reference}
                                            </p>
                                        </div>
                                        <Link
                                            href={getInvoiceUrl(role, {
                                                document: invoice.id,
                                            })}
                                            className="shrink-0 text-sm font-semibold text-brand-cobalt hover:underline"
                                        >
                                            View invoice
                                        </Link>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </CardBody>
            </Card>
            <PrototypeNotice>
                Payment actions below are local mock transitions only. No email,
                PDF, payment processing, or attachments are available.
            </PrototypeNotice>
        </AppLayout>
    );
}

function InvoiceEditor({
    projectId,
    requestId,
}: {
    projectId?: string | null;
    requestId?: string | null;
}) {
    const [fields, setFields] = useState<InvoiceFields>(() =>
        emptyInvoiceFields(projectId, requestId),
    );
    const [errors, setErrors] = useState<InvoiceErrors>({});

    function updateField<Key extends keyof InvoiceFields>(
        key: Key,
        value: InvoiceFields[Key],
    ) {
        setFields((currentFields) => ({ ...currentFields, [key]: value }));
    }

    function updateInvoiceType(type: InvoiceType) {
        setFields((currentFields) => ({
            ...currentFields,
            invoiceType: type,
            projectName: type === 'Project' ? currentFields.projectName : null,
            projectId: type === 'Project' ? currentFields.projectId : undefined,
            trigger: type === 'Project' ? currentFields.trigger : null,
        }));
    }

    function selectProject(projectName: string) {
        const project = mockProjectWorkspaces.find(
            (candidate) => candidate.name === projectName,
        );

        setFields((currentFields) => ({
            ...currentFields,
            projectName: project?.name ?? null,
            projectId: project?.id,
            client: project?.client ?? currentFields.client,
        }));
    }

    function submitInvoice(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const nextErrors = validateInvoice(fields);
        setErrors(nextErrors);

        if (Object.keys(nextErrors).length > 0) {
            return;
        }

        const total = calculateInvoiceTotal(fields.subtotal, fields.taxAmount);

        if (total === null) {
            setErrors({ subtotal: 'Check the service amount and manual tax.' });
            return;
        }

        const invoice = createMockInvoice({
            ...fields,
            amount: minorUnitsToAmount(total),
        });

        router.visit(getInvoiceUrl('provider', { document: invoice.id }));
    }

    const total = calculateInvoiceTotal(fields.subtotal, fields.taxAmount);

    return (
        <AppLayout
            title="Create invoice"
            description="Create a standalone or project-linked service invoice."
        >
            <div className="space-y-4">
                <Link
                    href={getInvoiceUrl('provider')}
                    className="inline-flex text-sm font-medium text-brand-cobalt hover:underline"
                >
                    ← Back to invoices
                </Link>
                <form
                    onSubmit={submitInvoice}
                    noValidate
                    className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(16rem,0.7fr)]"
                >
                    <Card>
                        <CardHeader
                            title="Invoice details"
                            description="Service invoices only; one currency per document."
                        />
                        <CardBody className="grid gap-4">
                            <TextField
                                id="invoice-client"
                                label="Client"
                                value={fields.client}
                                error={errors.client}
                                onChange={(value) =>
                                    updateField('client', value)
                                }
                            />
                            <div className="grid gap-2">
                                <span className="text-sm font-medium text-text-primary">
                                    Invoice type
                                </span>
                                <div className="grid gap-2 sm:grid-cols-2">
                                    {(['Standalone', 'Project'] as const).map(
                                        (type) => (
                                            <label
                                                key={type}
                                                className="flex items-start gap-2 rounded-md border border-border-default p-3 text-sm text-text-secondary"
                                            >
                                                <input
                                                    type="radio"
                                                    name="invoiceType"
                                                    value={type}
                                                    checked={
                                                        fields.invoiceType ===
                                                        type
                                                    }
                                                    onChange={() =>
                                                        updateInvoiceType(type)
                                                    }
                                                    className="mt-0.5 size-4 accent-brand-cobalt"
                                                />
                                                <span>
                                                    <span className="block font-medium text-text-primary">
                                                        {type}
                                                    </span>
                                                    <span className="mt-1 block text-xs leading-relaxed">
                                                        {type === 'Standalone'
                                                            ? 'No project timeline is required.'
                                                            : 'Link the invoice to an existing project.'}
                                                    </span>
                                                </span>
                                            </label>
                                        ),
                                    )}
                                </div>
                            </div>
                            {fields.invoiceType === 'Project' && (
                                <>
                                    <SelectField
                                        id="invoice-project"
                                        label="Project"
                                        value={fields.projectName ?? ''}
                                        error={errors.projectName}
                                        options={[
                                            ['', 'Choose a project'],
                                            ...mockProjectWorkspaces.map(
                                                (project) =>
                                                    [
                                                        project.name,
                                                        project.name,
                                                    ] as const,
                                            ),
                                        ]}
                                        onChange={selectProject}
                                    />
                                    <SelectField
                                        id="invoice-trigger"
                                        label="Invoice trigger"
                                        value={fields.trigger ?? ''}
                                        options={[
                                            ['', 'Choose a trigger'],
                                            [
                                                'On quotation acceptance',
                                                'On quotation acceptance',
                                            ],
                                            [
                                                'At a named project milestone',
                                                'At a named project milestone',
                                            ],
                                            [
                                                'At project completion',
                                                'At project completion',
                                            ],
                                        ]}
                                        onChange={(value) =>
                                            updateField(
                                                'trigger',
                                                value || null,
                                            )
                                        }
                                    />
                                </>
                            )}
                            <TextField
                                id="invoice-description"
                                label="Service description"
                                value={fields.serviceDescription}
                                error={errors.serviceDescription}
                                multiline
                                onChange={(value) =>
                                    updateField('serviceDescription', value)
                                }
                            />
                            <div className="grid gap-4 sm:grid-cols-2">
                                <SelectField
                                    id="invoice-currency"
                                    label="Document currency"
                                    value={fields.currency}
                                    error={errors.currency}
                                    options={currencies.map(
                                        (currency) =>
                                            [currency, currency] as const,
                                    )}
                                    onChange={(value) =>
                                        updateField('currency', value)
                                    }
                                />
                                <TextField
                                    id="invoice-due-date"
                                    label="Due date"
                                    type="date"
                                    value={fields.dueAt}
                                    error={errors.dueAt}
                                    onChange={(value) =>
                                        updateField('dueAt', value)
                                    }
                                />
                            </div>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <TextField
                                    id="invoice-subtotal"
                                    label={`Service amount (${fields.currency})`}
                                    value={fields.subtotal}
                                    error={errors.subtotal}
                                    inputMode="decimal"
                                    onChange={(value) =>
                                        updateField('subtotal', value)
                                    }
                                />
                                <TextField
                                    id="invoice-tax"
                                    label="Manual tax amount"
                                    value={fields.taxAmount}
                                    error={errors.taxAmount}
                                    inputMode="decimal"
                                    onChange={(value) =>
                                        updateField('taxAmount', value)
                                    }
                                />
                            </div>
                            <p className="text-xs leading-relaxed text-text-muted">
                                Tax is entered manually. The prototype does not
                                calculate tax or convert currencies.
                            </p>
                            <TextField
                                id="invoice-terms"
                                label="Payment terms"
                                value={fields.paymentTerms}
                                multiline
                                onChange={(value) =>
                                    updateField('paymentTerms', value)
                                }
                            />
                        </CardBody>
                    </Card>
                    <Card className="lg:sticky lg:top-24">
                        <CardHeader
                            title="Invoice preview"
                            description="A local draft; no payment processing."
                        />
                        <CardBody className="grid gap-4">
                            <Detail label="Invoice type">
                                {fields.invoiceType}
                            </Detail>
                            {fields.projectName && (
                                <Detail label="Project">
                                    {fields.projectName}
                                </Detail>
                            )}
                            <Detail label="Currency">{fields.currency}</Detail>
                            <Detail label="Service amount">
                                {formatAmount(fields.subtotal, fields.currency)}
                            </Detail>
                            <Detail label="Manual tax">
                                {formatAmount(
                                    fields.taxAmount,
                                    fields.currency,
                                )}
                            </Detail>
                            <div className="border-t border-border-default pt-3">
                                <p className="text-xs font-medium text-text-muted">
                                    Total
                                </p>
                                <p className="mt-1 text-xl font-semibold text-text-primary tabular-nums">
                                    {total === null
                                        ? 'Enter valid amounts'
                                        : formatMoneyAmount(
                                              total,
                                              fields.currency,
                                          )}
                                </p>
                            </div>
                            <p className="text-xs leading-relaxed text-text-muted">
                                Creating an invoice does not initiate a payment.
                                Payment proof submission and review are
                                simulated locally after the invoice is sent.
                            </p>
                            <button
                                type="submit"
                                className="rounded-md bg-brand-cobalt px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-cobalt-hover"
                            >
                                Create mock invoice
                            </button>
                        </CardBody>
                    </Card>
                </form>
            </div>
        </AppLayout>
    );
}

function InvoiceDocument({
    role,
    invoice,
    guest,
}: {
    role: InvoiceRole;
    invoice: MockInvoice;
    guest: boolean;
}) {
    const [externalReference, setExternalReference] = useState('');
    const [proofDescription, setProofDescription] = useState('');
    const [actionError, setActionError] = useState('');
    const [feedback, setFeedback] = useState('');
    const linkedProject =
        (invoice.projectId
            ? getMockProjectWorkspace(invoice.projectId)
            : undefined) ??
        mockProjectWorkspaces.find(
            (project) => project.name === invoice.projectName,
        );

    function markAsSent() {
        setActionError('');
        const sentInvoice = markMockInvoiceSent(invoice.id, role);

        if (!sentInvoice) {
            setActionError('Only a draft invoice can be marked as sent.');

            return;
        }

        if (sentInvoice.projectId) {
            linkMockInvoiceToProject(sentInvoice.projectId, sentInvoice.id);
        }

        addMockWorkspaceNotification({
            recipientRole: 'client',
            title: 'Invoice ready for review',
            body: `${sentInvoice.id} is ready for ${sentInvoice.client}.`,
            createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
            projectId: sentInvoice.projectId,
            invoiceId: sentInvoice.id,
            destination: 'invoice',
        });
        router.visit(getInvoiceUrl(role, { document: invoice.id }));
    }

    function submitPaymentProof(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setActionError('');

        const submittedAt = new Date()
            .toISOString()
            .slice(0, 16)
            .replace('T', ' ');
        const updatedInvoice = submitMockInvoicePaymentProof(
            invoice.id,
            role,
            externalReference,
            proofDescription,
            submittedAt,
        );

        if (!updatedInvoice) {
            setActionError(
                'Enter an external payment reference and description for a sent invoice.',
            );

            return;
        }

        updateMockProjectPaymentProofStatus(invoice.id, 'Proof submitted');
        addMockWorkspaceNotification({
            recipientRole: 'provider',
            title: 'Payment proof submitted',
            body: `${updatedInvoice.id} has proof awaiting manual review.`,
            createdAt: submittedAt,
            projectId: updatedInvoice.projectId,
            invoiceId: updatedInvoice.id,
            destination: 'invoice',
        });
        setFeedback('Payment proof submitted in this mock journey.');
        setExternalReference('');
        setProofDescription('');
    }

    function verifyPaymentProof() {
        setActionError('');
        const verifiedAt = new Date()
            .toISOString()
            .slice(0, 16)
            .replace('T', ' ');
        const updatedInvoice = verifyMockInvoicePayment(
            invoice.id,
            role,
            verifiedAt,
        );

        if (!updatedInvoice) {
            setActionError(
                'Only a submitted payment proof can be marked as verified by the provider.',
            );

            return;
        }

        updateMockProjectPaymentProofStatus(invoice.id, 'Verified');
        addMockWorkspaceNotification({
            recipientRole: 'client',
            title: 'Payment proof reviewed',
            body: `${updatedInvoice.id} was marked as verified in the prototype.`,
            createdAt: verifiedAt,
            projectId: updatedInvoice.projectId,
            invoiceId: updatedInvoice.id,
            destination: 'invoice',
        });
        setFeedback('Payment proof marked as verified in this mock journey.');
    }

    const content = (
        <Card>
            <CardHeader
                title={invoice.serviceDescription}
                description={`${invoice.id} · ${invoice.client}`}
                action={
                    <Badge tone={statusTone(invoice.status)}>
                        {invoice.status}
                    </Badge>
                }
            />
            <CardBody className="grid gap-6">
                <div className="grid gap-4 sm:grid-cols-2">
                    <Detail label="Document type">Service invoice</Detail>
                    <Detail label="Invoice type">{invoice.invoiceType}</Detail>
                    <Detail label="Client">{invoice.client}</Detail>
                    <Detail label="Currency">{invoice.currency}</Detail>
                    <Detail label="Due date">{invoice.dueAt}</Detail>
                    <Detail label="Payment reference">
                        <span className="font-mono">{invoice.reference}</span>
                    </Detail>
                    {invoice.projectName && (
                        <Detail label="Project">{invoice.projectName}</Detail>
                    )}
                    {invoice.paymentProof && (
                        <>
                            <Detail label="External payment reference">
                                {invoice.paymentProof.externalReference}
                            </Detail>
                            <Detail label="Proof submitted">
                                {invoice.paymentProof.submittedAt}
                            </Detail>
                            {invoice.paymentProof.verifiedAt && (
                                <Detail label="Proof reviewed">
                                    {invoice.paymentProof.verifiedAt}
                                </Detail>
                            )}
                        </>
                    )}
                    {invoice.trigger && (
                        <Detail label="Invoice trigger">
                            {invoice.trigger}
                        </Detail>
                    )}
                </div>
                <div className="grid gap-3 rounded-md bg-surface-subtle p-4">
                    <LineItem label="Service amount">
                        {formatAmount(invoice.subtotal, invoice.currency)}
                    </LineItem>
                    <LineItem label="Manual tax">
                        {formatAmount(invoice.taxAmount, invoice.currency)}
                    </LineItem>
                    <LineItem label="Total" strong>
                        {formatAmount(invoice.amount, invoice.currency)}
                    </LineItem>
                </div>
                <DocumentSection title="Payment terms">
                    {invoice.paymentTerms}
                </DocumentSection>
                <PrototypeNotice>
                    Payment is made externally; proof actions below only change
                    local mock state. No funds, files, or payment provider are
                    involved.
                </PrototypeNotice>
                {invoice.status === 'Payment submitted' &&
                    !invoice.paymentProof && (
                        <p className="text-sm text-text-muted">
                            This sample invoice has a submitted status but no
                            editable proof details.
                        </p>
                    )}
            </CardBody>
        </Card>
    );

    if (guest) {
        return (
            <GuestDocumentShell
                title="Invoice guest preview"
                description="Read-only mock view. No magic link, email, or PDF is generated."
            >
                {content}
                <PrototypeNotice>
                    Guest access verification and expiry are not implemented
                    here; this is a local presentation preview only.
                </PrototypeNotice>
            </GuestDocumentShell>
        );
    }

    return (
        <AppLayout
            title={`Invoice ${invoice.id}`}
            description="Review a service invoice and its external payment terms."
        >
            <div className="grid gap-4">
                <div className="flex flex-wrap items-center gap-3">
                    <Link
                        href={getInvoiceUrl(role)}
                        className="text-sm font-medium text-brand-cobalt hover:underline"
                    >
                        ← Back to invoices
                    </Link>
                    <Link
                        href={getInvoiceUrl(role, {
                            document: invoice.id,
                            view: 'guest',
                        })}
                        className="text-sm font-medium text-brand-cobalt hover:underline"
                    >
                        Guest view preview
                    </Link>
                    {linkedProject && (
                        <Link
                            href={getProjectUrl(role, linkedProject.id)}
                            className="text-sm font-medium text-brand-cobalt hover:underline"
                        >
                            Open project
                        </Link>
                    )}
                    {invoice.requestId && (
                        <Link
                            href={getRequestUrl(role, invoice.requestId)}
                            className="text-sm font-medium text-brand-cobalt hover:underline"
                        >
                            Open related request
                        </Link>
                    )}
                </div>
                {content}
                {!guest &&
                    role === 'provider' &&
                    invoice.status === 'Draft' && (
                        <button
                            type="button"
                            onClick={markAsSent}
                            className="justify-self-start rounded-md bg-brand-cobalt px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-cobalt-hover"
                        >
                            Mark invoice sent (prototype only)
                        </button>
                    )}
                {!guest && role === 'client' && invoice.status === 'Sent' && (
                    <Card>
                        <CardHeader
                            title="Submit payment proof"
                            description="Record an external reference and note for the provider to review."
                        />
                        <CardBody>
                            <form
                                onSubmit={submitPaymentProof}
                                className="grid gap-4"
                            >
                                <TextField
                                    id="payment-proof-reference"
                                    label="External payment reference"
                                    value={externalReference}
                                    onChange={setExternalReference}
                                />
                                <TextField
                                    id="payment-proof-description"
                                    label="Payment note"
                                    value={proofDescription}
                                    onChange={setProofDescription}
                                    multiline
                                />
                                <p className="rounded-md border border-dashed border-border-strong bg-surface-subtle p-3 text-sm text-text-muted">
                                    Attachment placeholder. File uploads are not
                                    available in this prototype.
                                </p>
                                {actionError && (
                                    <p
                                        role="alert"
                                        className="text-sm text-status-danger"
                                    >
                                        {actionError}
                                    </p>
                                )}
                                {feedback && (
                                    <p
                                        role="status"
                                        className="text-sm text-status-success"
                                    >
                                        {feedback}
                                    </p>
                                )}
                                <button
                                    type="submit"
                                    className="justify-self-start rounded-md bg-brand-cobalt px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-cobalt-hover"
                                >
                                    Submit mock proof
                                </button>
                            </form>
                        </CardBody>
                    </Card>
                )}
                {!guest &&
                    role === 'provider' &&
                    invoice.status === 'Payment submitted' &&
                    invoice.paymentProof && (
                        <div>
                            <button
                                type="button"
                                onClick={verifyPaymentProof}
                                className="rounded-md bg-brand-cobalt px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-cobalt-hover"
                            >
                                Mark proof verified (prototype only)
                            </button>
                        </div>
                    )}
                {feedback && (
                    <p role="status" className="text-sm text-status-success">
                        {feedback}
                    </p>
                )}
                {actionError && role === 'provider' && (
                    <p role="alert" className="text-sm text-status-danger">
                        {actionError}
                    </p>
                )}
            </div>
        </AppLayout>
    );
}

function InvoiceWorkspace({ role }: { role: InvoiceRole }) {
    const { url } = usePage();
    const { view, documentId, projectId, requestId } = getInvoiceQuery(url);
    const invoice = documentId ? getMockInvoice(documentId) : undefined;

    if (role === 'provider' && view === 'create') {
        return <InvoiceEditor projectId={projectId} requestId={requestId} />;
    }

    if (documentId) {
        if (!invoice || (role === 'client' && invoice.status === 'Draft')) {
            return <MissingInvoice role={role} guest={view === 'guest'} />;
        }

        return (
            <InvoiceDocument
                role={role}
                invoice={invoice}
                guest={view === 'guest'}
            />
        );
    }

    return <InvoiceList role={role} />;
}

function MissingInvoice({
    role,
    guest,
}: {
    role: InvoiceRole;
    guest: boolean;
}) {
    const message =
        'This invoice is not available in the current mock session.';

    if (guest) {
        return (
            <GuestDocumentShell
                title="Invoice unavailable"
                description="Guest preview"
            >
                <Card>
                    <CardBody>{message}</CardBody>
                </Card>
            </GuestDocumentShell>
        );
    }

    return (
        <AppLayout title="Invoice unavailable">
            <Card>
                <CardBody className="grid justify-items-start gap-3">
                    <p className="text-sm text-text-secondary">{message}</p>
                    <Link
                        href={getInvoiceUrl(role)}
                        className="text-sm font-semibold text-brand-cobalt hover:underline"
                    >
                        Return to invoices
                    </Link>
                </CardBody>
            </Card>
        </AppLayout>
    );
}

function TextField({
    id,
    label,
    value,
    onChange,
    error,
    type = 'text',
    inputMode,
    multiline = false,
}: {
    id: string;
    label: string;
    value: string;
    onChange: (value: string) => void;
    error?: string;
    type?: string;
    inputMode?: 'decimal' | 'email' | 'numeric' | 'text';
    multiline?: boolean;
}) {
    const className =
        'w-full rounded-md border border-border-default bg-surface px-3 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:border-focus-ring focus:outline-none focus:ring-2 focus:ring-focus-ring/20';

    return (
        <div className="grid gap-1.5">
            <label
                htmlFor={id}
                className="text-sm font-medium text-text-primary"
            >
                {label}
            </label>
            {multiline ? (
                <textarea
                    id={id}
                    value={value}
                    onChange={(event) => onChange(event.target.value)}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? `${id}-error` : undefined}
                    rows={3}
                    className={className}
                />
            ) : (
                <input
                    id={id}
                    type={type}
                    inputMode={inputMode}
                    value={value}
                    onChange={(event) => onChange(event.target.value)}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? `${id}-error` : undefined}
                    className={className}
                />
            )}
            {error && (
                <p
                    id={`${id}-error`}
                    role="alert"
                    className="text-sm text-status-danger"
                >
                    {error}
                </p>
            )}
        </div>
    );
}

function SelectField<Value extends string>({
    id,
    label,
    value,
    options,
    onChange,
    error,
}: {
    id: string;
    label: string;
    value: Value;
    options: readonly (readonly [Value, string])[];
    onChange: (value: Value) => void;
    error?: string;
}) {
    return (
        <div className="grid gap-1.5">
            <label
                htmlFor={id}
                className="text-sm font-medium text-text-primary"
            >
                {label}
            </label>
            <select
                id={id}
                value={value}
                onChange={(event) => {
                    const selectedOption = options.find(
                        ([optionValue]) => optionValue === event.target.value,
                    );

                    if (selectedOption) {
                        onChange(selectedOption[0]);
                    }
                }}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? `${id}-error` : undefined}
                className="w-full rounded-md border border-border-default bg-surface px-3 py-2.5 text-sm text-text-primary focus:border-focus-ring focus:ring-2 focus:ring-focus-ring/20 focus:outline-none"
            >
                {options.map(([optionValue, optionLabel]) => (
                    <option key={optionValue} value={optionValue}>
                        {optionLabel}
                    </option>
                ))}
            </select>
            {error && (
                <p
                    id={`${id}-error`}
                    role="alert"
                    className="text-sm text-status-danger"
                >
                    {error}
                </p>
            )}
        </div>
    );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div className="grid gap-1">
            <dt className="text-xs font-medium text-text-muted">{label}</dt>
            <dd className="text-sm leading-relaxed text-text-primary">
                {children}
            </dd>
        </div>
    );
}

function DocumentSection({
    title,
    children,
}: {
    title: string;
    children: ReactNode;
}) {
    return (
        <section className="grid content-start gap-2">
            <h2 className="text-xs font-semibold tracking-wide text-text-muted uppercase">
                {title}
            </h2>
            <div className="text-sm leading-relaxed whitespace-pre-wrap text-text-primary">
                {children}
            </div>
        </section>
    );
}

function LineItem({
    label,
    children,
    strong = false,
}: {
    label: string;
    children: ReactNode;
    strong?: boolean;
}) {
    return (
        <div className="flex flex-wrap justify-between gap-3">
            <span
                className={
                    strong
                        ? 'font-semibold text-text-primary'
                        : 'text-sm text-text-secondary'
                }
            >
                {label}
            </span>
            <span
                className={
                    strong
                        ? 'font-semibold text-text-primary tabular-nums'
                        : 'text-sm text-text-secondary tabular-nums'
                }
            >
                {children}
            </span>
        </div>
    );
}

function PrototypeNotice({ children }: { children: ReactNode }) {
    return (
        <p className="rounded-md border border-accent-cognac-border bg-accent-cognac-subtle p-3 text-sm leading-relaxed text-text-secondary">
            {children}
        </p>
    );
}

function formatAmount(amount: string, currency: string): string {
    const minorUnits = parseMoneyToMinorUnits(amount);

    return minorUnits === null
        ? `${currency} ${amount}`
        : formatMoneyAmount(minorUnits, currency);
}

export default InvoiceWorkspace;
