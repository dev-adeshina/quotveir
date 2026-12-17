import { Link, router, usePage } from '@inertiajs/react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Badge, statusTone } from '@/components/ui/Badge';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { GuestDocumentShell } from '@/components/ui/GuestDocumentShell';
import { AppLayout } from '@/layouts/AppLayout';
import {
    calculateQuotationTotal,
    calculateRateAmount,
    formatMoneyAmount,
    minorUnitsToAmount,
    parseMoneyToMinorUnits,
    parseQuantityToHundredths,
} from '@/lib/mock/document-amounts';
import {
    createMockQuote,
    getMockQuote,
    getMockServiceRequest,
    markMockQuoteSent,
    mockQuotes,
    replaceMockQuote,
    updateMockQuoteDraft,
    type MockQuote,
    type MockQuoteExpense,
    type MockQuoteRate,
    type MockServiceRequest,
} from '@/lib/mock/data';
import {
    acceptMockQuoteAndCreateProject,
    addMockWorkspaceNotification,
} from '@/lib/mock/project-workspace';
import { quotations as clientQuotations } from '@/routes/client';
import { projects as clientProjects } from '@/routes/client';
import { quotations as providerQuotations } from '@/routes/provider';
import { requests as clientRequests } from '@/routes/client';
import { requests as providerRequests } from '@/routes/provider';

type QuotationRole = 'client' | 'provider';
type QuotationView =
    | 'list'
    | 'create'
    | 'edit'
    | 'preview'
    | 'detail'
    | 'guest';
type QuotationFields = Omit<
    MockQuote,
    'id' | 'status' | 'version' | 'sentAt' | 'previousVersionId' | 'replacedBy'
>;
type QuotationErrorKey =
    | 'client'
    | 'currency'
    | 'serviceDescription'
    | 'validity'
    | 'rates'
    | 'expenses'
    | 'taxAmount';
type QuotationErrors = Partial<Record<QuotationErrorKey, string>>;
type QuotationQuery = {
    document?: string;
    request?: string;
    view?: string;
};

const currencies = ['USD', 'EUR', 'GBP'] as const;
const invoiceTriggerOptions = [
    'On quotation acceptance',
    'At a named project milestone',
    'At project completion',
];
const paymentDependencyOptions = [
    'No payment dependency',
    'A milestone depends on the acceptance invoice being paid.',
    'A milestone depends on the completion invoice being paid.',
];

function getQuotationUrl(role: QuotationRole, query?: QuotationQuery): string {
    const options = query ? { query } : undefined;

    return role === 'client'
        ? clientQuotations.url(options)
        : providerQuotations.url(options);
}

function getRequestUrl(role: QuotationRole, requestId: string): string {
    const options = { query: { request: requestId } };

    return role === 'client'
        ? clientRequests.url(options)
        : providerRequests.url(options);
}

function getQuotationQuery(url: string): {
    view: QuotationView;
    documentId: string | null;
    requestId: string | null;
} {
    const search = new URLSearchParams(url.split('?')[1] ?? '');
    const documentId = search.get('document');
    const requestedView = search.get('view');
    const view: QuotationView =
        requestedView === 'create' ||
        requestedView === 'edit' ||
        requestedView === 'preview' ||
        requestedView === 'guest'
            ? requestedView
            : documentId
              ? 'detail'
              : 'list';

    return {
        view,
        documentId,
        requestId: search.get('request'),
    };
}

function emptyQuotationFields(request?: MockServiceRequest): QuotationFields {
    return {
        client: request?.client ?? '',
        amount: '0.00',
        currency: 'USD',
        expiresAt: '',
        serviceDescription: request?.description ?? '',
        scope: '',
        exclusions: '',
        assumptions: '',
        duration: '',
        rates: [
            {
                id: 'rate-1',
                description: '',
                quantity: '1',
                unit: 'fixed',
                rate: '',
            },
        ],
        expenses: [],
        taxAmount: '0.00',
        paymentTerms: '',
        invoiceTriggers: ['On quotation acceptance'],
        paymentDependencies: ['No payment dependency'],
        requestId:
            request?.requestedDocument === 'Quotation' ? request.id : undefined,
    };
}

export function validateQuotation(fields: QuotationFields): QuotationErrors {
    const errors: QuotationErrors = {};

    if (!fields.client.trim()) {
        errors.client = 'Enter the client name.';
    }

    if (!fields.serviceDescription.trim()) {
        errors.serviceDescription = 'Describe the service being quoted.';
    }

    if (!currencies.some((currency) => currency === fields.currency)) {
        errors.currency = 'Choose a supported document currency.';
    }

    if (!isValidCalendarDate(fields.expiresAt)) {
        errors.validity = 'Choose a valid quotation validity date.';
    }

    if (
        fields.rates.length === 0 ||
        fields.rates.some(
            (rate) =>
                !rate.description.trim() ||
                !isValidPositiveQuantity(rate.quantity) ||
                !isValidMoneyAmount(rate.rate),
        )
    ) {
        errors.rates =
            'Add a rate description, a positive quantity, and a valid rate.';
    }

    if (
        fields.expenses.some(
            (expense) =>
                !expense.description.trim() ||
                !isValidMoneyAmount(expense.amount),
        )
    ) {
        errors.expenses =
            'Each expense needs a description and a non-negative amount.';
    }

    if (!isValidMoneyAmount(fields.taxAmount)) {
        errors.taxAmount = 'Enter a non-negative manual tax amount.';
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

function isValidMoneyAmount(value: string): boolean {
    const amount = parseMoneyToMinorUnits(value);

    return amount !== null;
}

function isValidPositiveQuantity(value: string): boolean {
    const quantity = parseQuantityToHundredths(value);

    return quantity !== null && quantity > 0n;
}

function createRowId<T extends { id: string }>(
    prefix: string,
    rows: T[],
): string {
    const nextNumber = rows.reduce((highest, row) => {
        const number = Number(row.id.split('-').at(-1));

        return Number.isNaN(number) ? highest : Math.max(highest, number);
    }, 0);

    return `${prefix}-${nextNumber + 1}`;
}

function QuotationList({ role }: { role: QuotationRole }) {
    const isProvider = role === 'provider';
    const visibleQuotes = isProvider
        ? mockQuotes
        : mockQuotes.filter((quote) => quote.status !== 'Draft');

    return (
        <AppLayout
            title="Quotations"
            description={
                isProvider
                    ? 'Create and review service quotation versions.'
                    : 'Review service quotations shared with your profile.'
            }
            actions={
                isProvider ? (
                    <Link
                        href={getQuotationUrl('provider', { view: 'create' })}
                        className="rounded-md bg-brand-cobalt px-4 py-2 text-sm font-medium text-white hover:bg-brand-cobalt-hover"
                    >
                        Create quotation
                    </Link>
                ) : undefined
            }
        >
            <Card>
                <CardHeader
                    title={isProvider ? 'Your quotations' : 'Shared quotations'}
                    description="Service-only documents. Each quotation uses one currency."
                />
                <CardBody>
                    {visibleQuotes.length === 0 ? (
                        <div
                            role="status"
                            className="rounded-lg border border-dashed border-border-strong bg-surface-subtle p-6"
                        >
                            <h2 className="font-semibold text-text-primary">
                                No quotations yet
                            </h2>
                            <p className="mt-1 text-sm text-text-secondary">
                                Draft service quotations will appear here.
                            </p>
                        </div>
                    ) : (
                        <ul aria-label="Quotation list" className="grid gap-3">
                            {visibleQuotes.map((quote) => (
                                <li
                                    key={quote.id}
                                    className="rounded-lg border border-border-default p-4"
                                >
                                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h3 className="font-semibold text-text-primary">
                                                    {quote.client}
                                                </h3>
                                                <Badge
                                                    tone={statusTone(
                                                        quote.status,
                                                    )}
                                                >
                                                    {quote.status}
                                                </Badge>
                                            </div>
                                            <p className="mt-1 text-sm text-text-secondary">
                                                {quote.id} · Version{' '}
                                                {quote.version} ·{' '}
                                                {quote.currency} {quote.amount}
                                            </p>
                                            <p className="mt-2 line-clamp-2 text-sm text-text-muted">
                                                {quote.serviceDescription}
                                            </p>
                                            {quote.previousVersionId && (
                                                <p className="mt-2 text-xs text-text-muted">
                                                    Replaces{' '}
                                                    {quote.previousVersionId}
                                                </p>
                                            )}
                                            {quote.replacedBy && (
                                                <p className="mt-2 text-xs text-text-muted">
                                                    Replaced by{' '}
                                                    {quote.replacedBy}
                                                </p>
                                            )}
                                        </div>
                                        <Link
                                            href={getQuotationUrl(role, {
                                                document: quote.id,
                                            })}
                                            className="shrink-0 text-sm font-semibold text-brand-cobalt hover:underline"
                                        >
                                            View quotation
                                        </Link>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </CardBody>
            </Card>
            <PrototypeNotice>
                This prototype does not send emails or create PDFs. Mock changes
                reset when the page is reloaded.
            </PrototypeNotice>
        </AppLayout>
    );
}

function QuotationEditor({
    quote,
    requestId,
}: {
    quote?: MockQuote;
    requestId?: string | null;
}) {
    const request = requestId ? getMockServiceRequest(requestId) : undefined;
    const [fields, setFields] = useState<QuotationFields>(() =>
        quote ? quotationToFields(quote) : emptyQuotationFields(request),
    );
    const [errors, setErrors] = useState<QuotationErrors>({});

    function updateField<Key extends keyof QuotationFields>(
        key: Key,
        value: QuotationFields[Key],
    ) {
        setFields((currentFields) => ({ ...currentFields, [key]: value }));
    }

    function updateRate(
        rateId: string,
        key: keyof MockQuoteRate,
        value: string,
    ) {
        updateField(
            'rates',
            fields.rates.map((rate) =>
                rate.id === rateId ? { ...rate, [key]: value } : rate,
            ),
        );
    }

    function updateExpense(
        expenseId: string,
        key: keyof MockQuoteExpense,
        value: string,
    ) {
        updateField(
            'expenses',
            fields.expenses.map((expense) =>
                expense.id === expenseId
                    ? { ...expense, [key]: value }
                    : expense,
            ),
        );
    }

    function updatePaymentDependencies(nextValues: string[]) {
        const addedValue = nextValues.find(
            (value) => !fields.paymentDependencies.includes(value),
        );
        const normalizedValues =
            addedValue === 'No payment dependency'
                ? ['No payment dependency']
                : nextValues.filter(
                      (value) => value !== 'No payment dependency',
                  );

        updateField('paymentDependencies', normalizedValues);
    }

    function submitDraft(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const nextErrors = validateQuotation(fields);
        setErrors(nextErrors);

        if (Object.keys(nextErrors).length > 0) {
            return;
        }

        const total = calculateQuotationTotal({
            ...fields,
            id: quote?.id ?? '',
            status: 'Draft',
            version: quote?.version ?? 1,
        });

        if (total === null) {
            setErrors({
                rates: 'Check the rate, quantity, expense, and tax amounts.',
            });
            return;
        }

        const quoteFields = {
            ...fields,
            amount: minorUnitsToAmount(total),
        };
        const savedQuote = quote
            ? updateMockQuoteDraft(quote.id, quoteFields)
            : createMockQuote(quoteFields);

        if (!savedQuote) {
            setErrors({
                rates: 'Only a draft quotation can be edited.',
            });
            return;
        }

        router.visit(getQuotationUrl('provider', { document: savedQuote.id }));
    }

    const total = calculateQuotationTotal({
        ...fields,
        id: quote?.id ?? '',
        status: 'Draft',
        version: quote?.version ?? 1,
    });

    return (
        <AppLayout
            title={quote ? 'Edit quotation draft' : 'Create quotation'}
            description="Prepare a service-only quotation in one currency."
        >
            <div className="space-y-4">
                <Link
                    href={getQuotationUrl('provider')}
                    className="inline-flex text-sm font-medium text-brand-cobalt hover:underline"
                >
                    ← Back to quotations
                </Link>
                {request && (
                    <Link
                        href={getRequestUrl('provider', request.id)}
                        className="inline-flex text-sm font-medium text-brand-cobalt hover:underline"
                    >
                        ← Back to request {request.id}
                    </Link>
                )}
                <form
                    onSubmit={submitDraft}
                    noValidate
                    className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(16rem,0.6fr)]"
                >
                    <div className="grid gap-4">
                        <Card>
                            <CardHeader
                                title="Service and scope"
                                description="Describe only the service being quoted."
                            />
                            <CardBody className="grid gap-4">
                                <TextField
                                    id="quotation-client"
                                    label="Client"
                                    value={fields.client}
                                    error={errors.client}
                                    onChange={(value) =>
                                        updateField('client', value)
                                    }
                                />
                                <TextField
                                    id="quotation-service"
                                    label="Service description"
                                    value={fields.serviceDescription}
                                    error={errors.serviceDescription}
                                    onChange={(value) =>
                                        updateField('serviceDescription', value)
                                    }
                                />
                                <TextField
                                    id="quotation-scope"
                                    label="Scope"
                                    value={fields.scope}
                                    multiline
                                    onChange={(value) =>
                                        updateField('scope', value)
                                    }
                                />
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <TextField
                                        id="quotation-exclusions"
                                        label="Exclusions"
                                        value={fields.exclusions}
                                        multiline
                                        onChange={(value) =>
                                            updateField('exclusions', value)
                                        }
                                    />
                                    <TextField
                                        id="quotation-assumptions"
                                        label="Assumptions"
                                        value={fields.assumptions}
                                        multiline
                                        onChange={(value) =>
                                            updateField('assumptions', value)
                                        }
                                    />
                                </div>
                                <TextField
                                    id="quotation-duration"
                                    label="Estimated duration"
                                    value={fields.duration}
                                    onChange={(value) =>
                                        updateField('duration', value)
                                    }
                                />
                            </CardBody>
                        </Card>

                        <Card>
                            <CardHeader
                                title="Rates and expenses"
                                description="Amounts are entered in the selected document currency."
                                action={
                                    <button
                                        type="button"
                                        onClick={() =>
                                            updateField('rates', [
                                                ...fields.rates,
                                                {
                                                    id: createRowId(
                                                        'rate',
                                                        fields.rates,
                                                    ),
                                                    description: '',
                                                    quantity: '1',
                                                    unit: 'fixed',
                                                    rate: '',
                                                },
                                            ])
                                        }
                                        className="text-sm font-semibold text-brand-cobalt hover:underline"
                                    >
                                        Add rate
                                    </button>
                                }
                            />
                            <CardBody className="grid gap-4">
                                {fields.rates.map((rate) => (
                                    <fieldset
                                        key={rate.id}
                                        className="grid gap-3 rounded-md border border-border-default p-4"
                                    >
                                        <legend className="px-1 text-sm font-medium text-text-primary">
                                            Rate item
                                        </legend>
                                        <TextField
                                            id={`rate-description-${rate.id}`}
                                            label="Description"
                                            value={rate.description}
                                            onChange={(value) =>
                                                updateRate(
                                                    rate.id,
                                                    'description',
                                                    value,
                                                )
                                            }
                                        />
                                        <div className="grid gap-3 sm:grid-cols-3">
                                            <TextField
                                                id={`rate-quantity-${rate.id}`}
                                                label="Quantity"
                                                value={rate.quantity}
                                                inputMode="decimal"
                                                onChange={(value) =>
                                                    updateRate(
                                                        rate.id,
                                                        'quantity',
                                                        value,
                                                    )
                                                }
                                            />
                                            <SelectField
                                                id={`rate-unit-${rate.id}`}
                                                label="Rate unit"
                                                value={rate.unit}
                                                options={
                                                    [
                                                        ['hour', 'Per hour'],
                                                        ['day', 'Per day'],
                                                        ['fixed', 'Fixed fee'],
                                                    ] as const
                                                }
                                                onChange={(value) =>
                                                    updateRate(
                                                        rate.id,
                                                        'unit',
                                                        value,
                                                    )
                                                }
                                            />
                                            <TextField
                                                id={`rate-amount-${rate.id}`}
                                                label={`Rate (${fields.currency})`}
                                                value={rate.rate}
                                                inputMode="decimal"
                                                onChange={(value) =>
                                                    updateRate(
                                                        rate.id,
                                                        'rate',
                                                        value,
                                                    )
                                                }
                                            />
                                        </div>
                                        {fields.rates.length > 1 && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    updateField(
                                                        'rates',
                                                        fields.rates.filter(
                                                            (item) =>
                                                                item.id !==
                                                                rate.id,
                                                        ),
                                                    )
                                                }
                                                className="justify-self-start text-sm text-status-danger hover:underline"
                                            >
                                                Remove rate
                                            </button>
                                        )}
                                    </fieldset>
                                ))}
                                {errors.rates && (
                                    <p
                                        role="alert"
                                        className="text-sm text-status-danger"
                                    >
                                        {errors.rates}
                                    </p>
                                )}
                                <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                                    <TextField
                                        id="quotation-tax"
                                        label="Manual tax amount"
                                        value={fields.taxAmount}
                                        inputMode="decimal"
                                        error={errors.taxAmount}
                                        onChange={(value) =>
                                            updateField('taxAmount', value)
                                        }
                                    />
                                    <p className="pb-2 text-xs text-text-muted">
                                        Tax is entered manually; no tax is
                                        calculated.
                                    </p>
                                </div>
                                <div className="grid gap-3">
                                    <h3 className="text-sm font-semibold text-text-primary">
                                        Expenses
                                    </h3>
                                    {fields.expenses.map((expense) => (
                                        <div
                                            key={expense.id}
                                            className="grid gap-3 rounded-md border border-border-default p-4 sm:grid-cols-[1fr_12rem_auto]"
                                        >
                                            <TextField
                                                id={`expense-description-${expense.id}`}
                                                label="Expense description"
                                                value={expense.description}
                                                onChange={(value) =>
                                                    updateExpense(
                                                        expense.id,
                                                        'description',
                                                        value,
                                                    )
                                                }
                                            />
                                            <TextField
                                                id={`expense-amount-${expense.id}`}
                                                label={`Amount (${fields.currency})`}
                                                value={expense.amount}
                                                inputMode="decimal"
                                                onChange={(value) =>
                                                    updateExpense(
                                                        expense.id,
                                                        'amount',
                                                        value,
                                                    )
                                                }
                                            />
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    updateField(
                                                        'expenses',
                                                        fields.expenses.filter(
                                                            (item) =>
                                                                item.id !==
                                                                expense.id,
                                                        ),
                                                    )
                                                }
                                                className="self-end pb-2 text-sm text-status-danger hover:underline"
                                            >
                                                Remove
                                            </button>
                                        </div>
                                    ))}
                                    {errors.expenses && (
                                        <p
                                            role="alert"
                                            className="text-sm text-status-danger"
                                        >
                                            {errors.expenses}
                                        </p>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() =>
                                            updateField('expenses', [
                                                ...fields.expenses,
                                                {
                                                    id: createRowId(
                                                        'expense',
                                                        fields.expenses,
                                                    ),
                                                    description: '',
                                                    amount: '',
                                                },
                                            ])
                                        }
                                        className="justify-self-start text-sm font-semibold text-brand-cobalt hover:underline"
                                    >
                                        Add expense
                                    </button>
                                </div>
                            </CardBody>
                        </Card>

                        <Card>
                            <CardHeader
                                title="Validity and terms"
                                description="Set the validity date, payment terms, and billing conditions."
                            />
                            <CardBody className="grid gap-4">
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <SelectField
                                        id="quotation-currency"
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
                                        id="quotation-validity"
                                        label="Valid until"
                                        type="date"
                                        value={fields.expiresAt}
                                        error={errors.validity}
                                        onChange={(value) =>
                                            updateField('expiresAt', value)
                                        }
                                    />
                                </div>
                                <TextField
                                    id="quotation-terms"
                                    label="Payment terms"
                                    value={fields.paymentTerms}
                                    multiline
                                    onChange={(value) =>
                                        updateField('paymentTerms', value)
                                    }
                                />
                                <CheckboxGroup
                                    title="Invoice triggers"
                                    options={invoiceTriggerOptions}
                                    values={fields.invoiceTriggers}
                                    onChange={(values) =>
                                        updateField('invoiceTriggers', values)
                                    }
                                />
                                <CheckboxGroup
                                    title="Payment dependencies"
                                    options={paymentDependencyOptions}
                                    values={fields.paymentDependencies}
                                    onChange={updatePaymentDependencies}
                                />
                            </CardBody>
                        </Card>
                    </div>

                    <div className="grid gap-4 lg:sticky lg:top-24">
                        <Card>
                            <CardHeader
                                title="Quotation estimate"
                                description="One currency per service document."
                            />
                            <CardBody className="grid gap-3">
                                <Detail label="Currency">
                                    {fields.currency}
                                </Detail>
                                <Detail label="Rates">
                                    {formatSummaryAmount(
                                        sumRateAmounts(fields.rates),
                                        fields.currency,
                                    )}
                                </Detail>
                                <Detail label="Expenses">
                                    {formatSummaryAmount(
                                        sumExpenseAmounts(fields.expenses),
                                        fields.currency,
                                    )}
                                </Detail>
                                <Detail label="Manual tax">
                                    {formatAmount(
                                        fields.taxAmount,
                                        fields.currency,
                                    )}
                                </Detail>
                                <div className="border-t border-border-default pt-3">
                                    <p className="text-xs font-medium text-text-muted">
                                        Estimated total
                                    </p>
                                    <p className="mt-1 text-xl font-semibold text-text-primary tabular-nums">
                                        {total === null
                                            ? 'Complete valid amounts to calculate'
                                            : formatMoneyAmount(
                                                  total,
                                                  fields.currency,
                                              )}
                                    </p>
                                </div>
                                <p className="text-xs leading-relaxed text-text-muted">
                                    This is a local draft preview. No tax
                                    engine, email, PDF, or server record is
                                    involved.
                                </p>
                                <button
                                    type="submit"
                                    className="rounded-md bg-brand-cobalt px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-cobalt-hover"
                                >
                                    Save draft
                                </button>
                            </CardBody>
                        </Card>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}

function QuotationDocument({
    role,
    quote,
    view,
}: {
    role: QuotationRole;
    quote: MockQuote;
    view: Exclude<QuotationView, 'list' | 'create' | 'edit'>;
}) {
    const [actionError, setActionError] = useState('');
    const isGuest = view === 'guest';
    const isProvider = role === 'provider' && !isGuest;
    const isPreview = view === 'preview';
    const total = calculateQuotationTotal(quote);

    function markAsSent() {
        const sentAt = new Date().toISOString().slice(0, 10);
        const sentQuote = markMockQuoteSent(quote.id, sentAt);

        if (!sentQuote) {
            setActionError('Only a draft quotation can be marked as sent.');

            return;
        }

        addMockWorkspaceNotification({
            recipientRole: 'client',
            title: 'Quotation ready for review',
            body: `${sentQuote.client} has a new quotation to review.`,
            createdAt: sentAt,
            quoteId: sentQuote.id,
            requestId: sentQuote.requestId,
            destination: 'quotation',
        });
        router.visit(getQuotationUrl(role, { document: quote.id }));
    }

    function acceptQuotation() {
        setActionError('');

        const project = acceptMockQuoteAndCreateProject(
            role,
            quote.id,
            new Date().toISOString().slice(0, 10),
        );

        if (!project) {
            setActionError(
                'This quotation can no longer be accepted in the current mock session.',
            );

            return;
        }

        router.visit(clientProjects.url({ query: { project: project.id } }));
    }

    function createReplacement() {
        const replacement = replaceMockQuote(quote.id);

        if (!replacement) {
            setActionError('This quotation can no longer be replaced.');

            return;
        }

        router.visit(
            getQuotationUrl('provider', {
                document: replacement.id,
                view: 'edit',
            }),
        );
    }

    const content = (
        <Card>
            <CardHeader
                title={quote.serviceDescription}
                description={`${quote.id} · Version ${quote.version} · ${quote.client}`}
                action={
                    <Badge tone={statusTone(quote.status)}>
                        {quote.status}
                    </Badge>
                }
            />
            <CardBody className="grid gap-6">
                <div className="grid gap-4 sm:grid-cols-2">
                    <Detail label="Document type">Service quotation</Detail>
                    <Detail label="Currency">{quote.currency}</Detail>
                    <Detail label="Valid until">{quote.expiresAt}</Detail>
                    {quote.sentAt && (
                        <Detail label="Sent date">{quote.sentAt}</Detail>
                    )}
                    {quote.acceptedAt && (
                        <Detail label="Accepted date">
                            {quote.acceptedAt}
                        </Detail>
                    )}
                    <Detail label="Estimated duration">{quote.duration}</Detail>
                </div>
                {quote.requestId && (
                    <Link
                        href={getRequestUrl(role, quote.requestId)}
                        className="text-sm font-medium text-brand-cobalt hover:underline"
                    >
                        Related request {quote.requestId}
                    </Link>
                )}
                {quote.projectId && (
                    <Link
                        href={clientProjects.url({
                            query: { project: quote.projectId },
                        })}
                        className="text-sm font-medium text-brand-cobalt hover:underline"
                    >
                        Open created project
                    </Link>
                )}
                <DocumentSection title="Scope">
                    {quote.scope || 'No scope details provided.'}
                </DocumentSection>
                <div className="grid gap-4 sm:grid-cols-2">
                    <DocumentSection title="Exclusions">
                        {quote.exclusions || 'No exclusions listed.'}
                    </DocumentSection>
                    <DocumentSection title="Assumptions">
                        {quote.assumptions || 'No assumptions listed.'}
                    </DocumentSection>
                </div>
                <DocumentSection title="Rates">
                    <div className="grid gap-2">
                        {quote.rates.map((rate) => {
                            const lineAmount = calculateRateAmount(
                                rate.quantity,
                                rate.rate,
                            );

                            return (
                                <div
                                    key={rate.id}
                                    className="flex flex-wrap items-center justify-between gap-2 border-b border-border-default pb-2 last:border-0"
                                >
                                    <span>
                                        {rate.description} · {rate.quantity}{' '}
                                        {rate.unit === 'fixed'
                                            ? 'fixed fee'
                                            : rate.unit}
                                    </span>
                                    <span className="tabular-nums">
                                        {lineAmount === null
                                            ? 'Amount unavailable'
                                            : formatMoneyAmount(
                                                  lineAmount,
                                                  quote.currency,
                                              )}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </DocumentSection>
                <DocumentSection title="Expenses">
                    {quote.expenses.length > 0 ? (
                        <div className="grid gap-2">
                            {quote.expenses.map((expense) => (
                                <div
                                    key={expense.id}
                                    className="flex flex-wrap justify-between gap-2"
                                >
                                    <span>{expense.description}</span>
                                    <span className="tabular-nums">
                                        {formatAmount(
                                            expense.amount,
                                            quote.currency,
                                        )}
                                    </span>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p>No expenses included.</p>
                    )}
                </DocumentSection>
                <div className="grid gap-4 sm:grid-cols-2">
                    <DocumentSection title="Manual tax">
                        {formatAmount(quote.taxAmount, quote.currency)}
                        <p className="mt-1 text-xs text-text-muted">
                            Entered manually; no automatic tax calculation.
                        </p>
                    </DocumentSection>
                    <DocumentSection title="Payment terms">
                        {quote.paymentTerms || 'No payment terms provided.'}
                    </DocumentSection>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                    <DocumentSection title="Invoice triggers">
                        {quote.invoiceTriggers.length > 0 ? (
                            <ul className="list-disc space-y-1 pl-5">
                                {quote.invoiceTriggers.map((trigger) => (
                                    <li key={trigger}>{trigger}</li>
                                ))}
                            </ul>
                        ) : (
                            <p>No invoice triggers specified.</p>
                        )}
                    </DocumentSection>
                    <DocumentSection title="Payment dependencies">
                        {quote.paymentDependencies.length > 0 ? (
                            <ul className="list-disc space-y-1 pl-5">
                                {quote.paymentDependencies.map((dependency) => (
                                    <li key={dependency}>{dependency}</li>
                                ))}
                            </ul>
                        ) : (
                            <p>No payment dependencies specified.</p>
                        )}
                    </DocumentSection>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-default pt-4">
                    <p className="text-sm font-semibold text-text-primary">
                        Total ·{' '}
                        {total === null
                            ? `${quote.currency} ${quote.amount}`
                            : formatMoneyAmount(total, quote.currency)}
                    </p>
                    {quote.previousVersionId &&
                        (isProvider ? (
                            <Link
                                href={getQuotationUrl('provider', {
                                    document: quote.previousVersionId,
                                })}
                                className="text-xs text-brand-cobalt hover:underline"
                            >
                                View previous version {quote.previousVersionId}
                            </Link>
                        ) : (
                            <p className="text-xs text-text-muted">
                                Replaces {quote.previousVersionId}
                            </p>
                        ))}
                    {quote.replacedBy &&
                        (isProvider ? (
                            <Link
                                href={getQuotationUrl('provider', {
                                    document: quote.replacedBy,
                                })}
                                className="text-xs text-brand-cobalt hover:underline"
                            >
                                View replacement {quote.replacedBy}
                            </Link>
                        ) : (
                            <p className="text-xs text-text-muted">
                                Replaced by {quote.replacedBy}
                            </p>
                        ))}
                </div>
            </CardBody>
        </Card>
    );

    if (isGuest) {
        return (
            <GuestDocumentShell
                title="Quotation guest preview"
                description="Read-only mock view. No magic link, email, or PDF is generated."
            >
                {content}
                <PrototypeNotice>
                    This guest preview is for presentation only. Guest access
                    verification and expiry are not implemented in this unit.
                </PrototypeNotice>
            </GuestDocumentShell>
        );
    }

    return (
        <AppLayout
            title={isPreview ? 'Quotation preview' : `Quotation ${quote.id}`}
            description={
                isPreview
                    ? 'Review the service document before its mock send state.'
                    : 'Review the document version and its current status.'
            }
        >
            <div className="grid gap-4">
                <div className="flex flex-wrap items-center gap-3">
                    <Link
                        href={getQuotationUrl(role)}
                        className="text-sm font-medium text-brand-cobalt hover:underline"
                    >
                        ← Back to quotations
                    </Link>
                    <Link
                        href={getQuotationUrl(role, {
                            document: quote.id,
                            view: 'guest',
                        })}
                        className="text-sm font-medium text-brand-cobalt hover:underline"
                    >
                        Guest view preview
                    </Link>
                    <Link
                        href={getQuotationUrl(role, {
                            document: quote.id,
                            view: 'preview',
                        })}
                        className="text-sm font-medium text-brand-cobalt hover:underline"
                    >
                        Preview quotation
                    </Link>
                    {isProvider && quote.status === 'Draft' && (
                        <Link
                            href={getQuotationUrl('provider', {
                                document: quote.id,
                                view: 'edit',
                            })}
                            className="text-sm font-medium text-brand-cobalt hover:underline"
                        >
                            Edit draft
                        </Link>
                    )}
                </div>
                {isPreview && (
                    <PrototypeNotice>
                        Preview only. No PDF is generated and no email is sent.
                    </PrototypeNotice>
                )}
                {quote.status === 'Sent' && (
                    <PrototypeNotice>
                        This sent version is read-only. A replacement draft is
                        eligible only before the quotation is accepted.
                    </PrototypeNotice>
                )}
                {quote.status === 'Accepted' && (
                    <PrototypeNotice>
                        This accepted version is preserved and cannot be
                        replaced.
                    </PrototypeNotice>
                )}
                {quote.status === 'Replaced' && quote.replacedBy && (
                    <PrototypeNotice>
                        This version is preserved as replaced. Its linked
                        replacement is {quote.replacedBy}.
                    </PrototypeNotice>
                )}
                {content}
                {actionError && (
                    <p role="alert" className="text-sm text-status-danger">
                        {actionError}
                    </p>
                )}
                {isProvider && quote.status === 'Draft' && isPreview && (
                    <button
                        type="button"
                        onClick={markAsSent}
                        className="justify-self-start rounded-md bg-brand-cobalt px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-cobalt-hover"
                    >
                        Mark sent (prototype only)
                    </button>
                )}
                {isProvider && quote.status === 'Sent' && (
                    <button
                        type="button"
                        onClick={createReplacement}
                        className="justify-self-start rounded-md border border-brand-cobalt-border bg-brand-cobalt-soft px-4 py-2.5 text-sm font-semibold text-brand-cobalt-active hover:bg-brand-cobalt-subtle"
                    >
                        Create linked replacement draft
                    </button>
                )}
                {role === 'client' &&
                    !isGuest &&
                    !isPreview &&
                    quote.status === 'Sent' && (
                        <button
                            type="button"
                            onClick={acceptQuotation}
                            className="justify-self-start rounded-md bg-brand-cobalt px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-cobalt-hover"
                        >
                            Accept quotation and create project
                        </button>
                    )}
            </div>
        </AppLayout>
    );
}

function QuotationWorkspace({ role }: { role: QuotationRole }) {
    const { url } = usePage();
    const { view, documentId, requestId } = getQuotationQuery(url);
    const quote = documentId ? getMockQuote(documentId) : undefined;

    if (role === 'provider' && view === 'create') {
        return <QuotationEditor requestId={requestId} />;
    }

    if (role === 'provider' && view === 'edit' && quote?.status === 'Draft') {
        return <QuotationEditor key={quote.id} quote={quote} />;
    }

    if (documentId) {
        if (!quote || (role === 'client' && quote.status === 'Draft')) {
            return <MissingQuotation role={role} view={view} />;
        }

        return (
            <QuotationDocument
                role={role}
                quote={quote}
                view={view === 'guest' || view === 'preview' ? view : 'detail'}
            />
        );
    }

    return <QuotationList role={role} />;
}

function MissingQuotation({
    role,
    view,
}: {
    role: QuotationRole;
    view: QuotationView;
}) {
    const message =
        'This quotation is not available in the current mock session.';

    if (view === 'guest') {
        return (
            <GuestDocumentShell
                title="Quotation unavailable"
                description="Guest preview"
            >
                <Card>
                    <CardBody>{message}</CardBody>
                </Card>
            </GuestDocumentShell>
        );
    }

    return (
        <AppLayout title="Quotation unavailable">
            <Card>
                <CardBody className="grid justify-items-start gap-3">
                    <p className="text-sm text-text-secondary">{message}</p>
                    <Link
                        href={getQuotationUrl(role)}
                        className="text-sm font-semibold text-brand-cobalt hover:underline"
                    >
                        Return to quotations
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

function CheckboxGroup({
    title,
    options,
    values,
    onChange,
}: {
    title: string;
    options: string[];
    values: string[];
    onChange: (values: string[]) => void;
}) {
    return (
        <fieldset className="grid gap-2">
            <legend className="text-sm font-semibold text-text-primary">
                {title}
            </legend>
            {options.map((option) => (
                <label
                    key={option}
                    className="flex items-start gap-2 text-sm text-text-secondary"
                >
                    <input
                        type="checkbox"
                        checked={values.includes(option)}
                        onChange={(event) =>
                            onChange(
                                event.target.checked
                                    ? [...values, option]
                                    : values.filter(
                                          (value) => value !== option,
                                      ),
                            )
                        }
                        className="mt-0.5 size-4 rounded border-border-default accent-brand-cobalt"
                    />
                    <span>{option}</span>
                </label>
            ))}
        </fieldset>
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

function Detail({ label, children }: { label: string; children: string }) {
    return (
        <div className="grid gap-1">
            <dt className="text-xs font-medium text-text-muted">{label}</dt>
            <dd className="text-sm leading-relaxed text-text-primary">
                {children}
            </dd>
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

function quotationToFields(quote: MockQuote): QuotationFields {
    return {
        client: quote.client,
        amount: quote.amount,
        currency: quote.currency,
        expiresAt: quote.expiresAt,
        serviceDescription: quote.serviceDescription,
        scope: quote.scope,
        exclusions: quote.exclusions,
        assumptions: quote.assumptions,
        duration: quote.duration,
        rates: quote.rates.map((rate) => ({ ...rate })),
        expenses: quote.expenses.map((expense) => ({ ...expense })),
        taxAmount: quote.taxAmount,
        paymentTerms: quote.paymentTerms,
        invoiceTriggers: [...quote.invoiceTriggers],
        paymentDependencies: [...quote.paymentDependencies],
        requestId: quote.requestId,
    };
}

function sumRateAmounts(rates: MockQuoteRate[]): bigint | null {
    const amounts = rates.map((rate) =>
        calculateRateAmount(rate.quantity, rate.rate),
    );

    if (amounts.some((amount) => amount === null)) {
        return null;
    }

    const validAmounts = amounts.filter(
        (amount): amount is bigint => amount !== null,
    );

    return validAmounts.reduce((total, amount) => total + amount, 0n);
}

function sumExpenseAmounts(expenses: MockQuoteExpense[]): bigint | null {
    const amounts = expenses.map((expense) =>
        parseMoneyToMinorUnits(expense.amount),
    );

    if (amounts.some((amount) => amount === null)) {
        return null;
    }

    const validAmounts = amounts.filter(
        (amount): amount is bigint => amount !== null,
    );

    return validAmounts.reduce((total, amount) => total + amount, 0n);
}

function formatAmount(amount: string, currency: string): string {
    const minorUnits = parseMoneyToMinorUnits(amount);

    return minorUnits === null
        ? `${currency} ${amount}`
        : formatMoneyAmount(minorUnits, currency);
}

function formatSummaryAmount(amount: bigint | null, currency: string): string {
    return amount === null
        ? 'Check the entered amounts'
        : formatMoneyAmount(amount, currency);
}

export default QuotationWorkspace;
