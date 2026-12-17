import { Link, router, usePage } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { AppLayout } from '@/layouts/AppLayout';
import { addMockWorkspaceNotification } from '@/lib/mock/project-workspace';
import { invoices as clientInvoices } from '@/routes/client';
import { invoices as providerInvoices } from '@/routes/provider';
import { quotations as clientQuotations } from '@/routes/client';
import { quotations as providerQuotations } from '@/routes/provider';
import { requests as clientRequests } from '@/routes/client';
import { requests as providerRequests } from '@/routes/provider';
import {
    createMockServiceRequest,
    getMockServiceRequest,
    mockServiceRequests,
    mockUser,
    type MockServiceRequest,
} from '@/lib/mock/data';

type RequestRole = 'client' | 'provider';
type RequestedDocument = MockServiceRequest['requestedDocument'];
type RequestQuery = { request?: string; view?: string };

type RequestFields = Pick<
    MockServiceRequest,
    'title' | 'providerEmail' | 'requestedDocument' | 'description'
>;
type RequestErrors = Partial<
    Record<'title' | 'providerEmail' | 'description', string>
>;

function getRequestUrl(role: RequestRole, query?: RequestQuery): string {
    const options = query ? { query } : undefined;

    return role === 'client'
        ? clientRequests.url(options)
        : providerRequests.url(options);
}

function getResponseUrl(
    role: RequestRole,
    document: RequestedDocument,
    documentId: string,
): string {
    const options = { query: { document: documentId } };

    if (document === 'Quotation') {
        return role === 'client'
            ? clientQuotations.url(options)
            : providerQuotations.url(options);
    }

    return role === 'client'
        ? clientInvoices.url(options)
        : providerInvoices.url(options);
}

function getCreateResponseUrl(request: MockServiceRequest): string {
    const options = { query: { view: 'create', request: request.id } };

    return request.requestedDocument === 'Quotation'
        ? providerQuotations.url(options)
        : providerInvoices.url(options);
}

export function validateServiceRequest(fields: RequestFields): RequestErrors {
    const errors: RequestErrors = {};

    if (!fields.title.trim()) {
        errors.title = 'Enter a short title for the service request.';
    }

    if (!fields.providerEmail.trim()) {
        errors.providerEmail = 'Enter the provider email address.';
    } else if (
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.providerEmail.trim())
    ) {
        errors.providerEmail = 'Enter a valid email address.';
    }

    if (!fields.description.trim()) {
        errors.description = 'Describe the service you need.';
    }

    return errors;
}

function RequestList({ role }: { role: RequestRole }) {
    const isClient = role === 'client';
    const requests = isClient
        ? mockServiceRequests
        : mockServiceRequests.filter(
              (request) =>
                  request.providerEmail.toLowerCase() ===
                  mockUser.email.toLowerCase(),
          );
    return (
        <AppLayout
            title={isClient ? 'Service requests' : 'Incoming requests'}
            description={
                isClient
                    ? 'Requests and provider invitation previews in this prototype'
                    : 'Client-created requests addressed to your provider profile'
            }
            actions={
                isClient ? (
                    <Link
                        href={getRequestUrl('client', { view: 'create' })}
                        className="rounded-md bg-brand-cobalt px-4 py-2 text-sm font-medium text-white hover:bg-brand-cobalt-hover"
                    >
                        Invite a provider
                    </Link>
                ) : undefined
            }
        >
            <Card>
                <CardHeader
                    title={isClient ? 'Your service requests' : 'New requests'}
                    description={
                        isClient
                            ? 'Create a mock request and preview the provider invitation.'
                            : 'Requests created from the client workspace appear here.'
                    }
                />
                <CardBody>
                    {requests.length === 0 ? (
                        <div
                            role="status"
                            className="grid justify-items-start gap-3 rounded-lg border border-dashed border-border-strong bg-surface-subtle p-6"
                        >
                            <div>
                                <h2 className="text-base font-semibold text-text-primary">
                                    No {isClient ? '' : 'incoming '}service
                                    requests yet
                                </h2>
                                <p className="mt-1 max-w-lg text-sm leading-relaxed text-text-secondary">
                                    {isClient
                                        ? 'Invite a provider to start a mock request. Nothing will be sent or saved.'
                                        : `Client-created requests addressed to ${mockUser.email} will appear here.`}
                                </p>
                            </div>
                            {isClient && (
                                <Link
                                    href={getRequestUrl('client', {
                                        view: 'create',
                                    })}
                                    className="text-sm font-semibold text-brand-cobalt hover:underline"
                                >
                                    Create a request
                                </Link>
                            )}
                        </div>
                    ) : (
                        <ul
                            aria-label="Service request list"
                            className="grid gap-3"
                        >
                            {requests.map((request) => (
                                <RequestListItem
                                    key={request.id}
                                    request={request}
                                    href={getRequestUrl(role, {
                                        request: request.id,
                                    })}
                                    role={role}
                                />
                            ))}
                        </ul>
                    )}
                </CardBody>
            </Card>
        </AppLayout>
    );
}

function RequestListItem({
    request,
    href,
    role,
}: {
    request: MockServiceRequest;
    href: string;
    role: RequestRole;
}) {
    return (
        <li className="rounded-lg border border-border-default p-4 transition-colors hover:border-brand-cobalt-border">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-text-primary">
                            {request.title}
                        </h3>
                        <Badge
                            tone={
                                request.status === 'New' ? 'brand' : 'neutral'
                            }
                        >
                            {request.status}
                        </Badge>
                    </div>
                    <p className="mt-1 text-sm text-text-secondary">
                        {role === 'provider'
                            ? `From ${request.client}`
                            : `To ${request.providerEmail}`}
                    </p>
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-text-muted">
                        {request.description}
                    </p>
                    <p className="mt-2 text-xs text-text-muted">
                        {request.requestedDocument} requested · {request.id}
                    </p>
                </div>
                <Link
                    href={href}
                    className="shrink-0 text-sm font-semibold text-brand-cobalt hover:underline"
                >
                    View details
                </Link>
            </div>
        </li>
    );
}

function RequestDetails({
    role,
    requestId,
}: {
    role: RequestRole;
    requestId: string;
}) {
    const request = getMockServiceRequest(requestId);
    const isClient = role === 'client';
    const listHref = getRequestUrl(role);

    return (
        <AppLayout
            title={isClient ? 'Service request details' : 'Incoming request'}
            description={
                isClient
                    ? 'Review the request and its provider invitation preview'
                    : 'Review the client-created request details'
            }
        >
            <div className="space-y-4">
                <Link
                    href={listHref}
                    className="inline-flex text-sm font-medium text-brand-cobalt hover:underline"
                >
                    ←{' '}
                    {isClient
                        ? 'Back to service requests'
                        : 'Back to incoming requests'}
                </Link>

                {!request ? (
                    <Card>
                        <CardBody className="grid justify-items-start gap-3">
                            <div>
                                <h2 className="text-lg font-semibold text-text-primary">
                                    Request not found
                                </h2>
                                <p className="mt-1 text-sm text-text-secondary">
                                    This request is not available in the current
                                    mock session.
                                </p>
                            </div>
                            <Link
                                href={listHref}
                                className="text-sm font-semibold text-brand-cobalt hover:underline"
                            >
                                Return to requests
                            </Link>
                        </CardBody>
                    </Card>
                ) : (
                    <>
                        <Card>
                            <CardHeader
                                title={request.title}
                                description={`${request.id} · Created ${request.createdAt}`}
                                action={
                                    <Badge
                                        tone={
                                            request.status === 'New'
                                                ? 'brand'
                                                : 'neutral'
                                        }
                                    >
                                        {request.status}
                                    </Badge>
                                }
                            />
                            <CardBody>
                                <dl className="grid gap-5 sm:grid-cols-2">
                                    <Detail label="Requested document">
                                        {request.requestedDocument}
                                    </Detail>
                                    <Detail
                                        label={
                                            isClient
                                                ? 'Provider email'
                                                : 'Client'
                                        }
                                    >
                                        {isClient
                                            ? request.providerEmail
                                            : request.client}
                                    </Detail>
                                    {!isClient && (
                                        <Detail label="Sent to provider profile">
                                            {request.providerEmail}
                                        </Detail>
                                    )}
                                    <div className="sm:col-span-2">
                                        <Detail label="Service description">
                                            {request.description}
                                        </Detail>
                                    </div>
                                </dl>
                            </CardBody>
                        </Card>

                        <Card>
                            <CardHeader
                                title={
                                    isClient
                                        ? 'Provider invitation preview'
                                        : 'Client request'
                                }
                                description={
                                    isClient
                                        ? 'A local preview of the details a provider would receive.'
                                        : 'Request details from the client workspace.'
                                }
                            />
                            <CardBody className="space-y-3">
                                <p className="text-sm text-text-secondary">
                                    {isClient ? 'To' : 'From'}:{' '}
                                    <span className="font-medium text-text-primary">
                                        {isClient
                                            ? request.providerEmail
                                            : request.client}
                                    </span>
                                </p>
                                <p className="text-sm text-text-secondary">
                                    Document requested:{' '}
                                    <span className="font-medium text-text-primary">
                                        {request.requestedDocument}
                                    </span>
                                </p>
                                <p className="rounded-md bg-accent-cognac-subtle p-3 text-sm leading-relaxed text-text-secondary">
                                    Preview only. No invitation email was sent,
                                    and this request is not saved to a server.
                                </p>
                                {role === 'provider' &&
                                    request.status === 'New' && (
                                        <Link
                                            href={getCreateResponseUrl(request)}
                                            className="inline-flex rounded-md bg-brand-cobalt px-4 py-2 text-sm font-medium text-white hover:bg-brand-cobalt-hover"
                                        >
                                            Create{' '}
                                            {request.requestedDocument.toLowerCase()}
                                        </Link>
                                    )}
                                {isClient && request.quotationId && (
                                    <Link
                                        href={getResponseUrl(
                                            'client',
                                            'Quotation',
                                            request.quotationId,
                                        )}
                                        className="inline-flex text-sm font-semibold text-brand-cobalt hover:underline"
                                    >
                                        View quotation {request.quotationId}
                                    </Link>
                                )}
                                {isClient && request.invoiceId && (
                                    <Link
                                        href={getResponseUrl(
                                            'client',
                                            'Invoice',
                                            request.invoiceId,
                                        )}
                                        className="inline-flex text-sm font-semibold text-brand-cobalt hover:underline"
                                    >
                                        View invoice {request.invoiceId}
                                    </Link>
                                )}
                                {isClient &&
                                    !request.quotationId &&
                                    !request.invoiceId && (
                                        <p className="text-sm text-text-muted">
                                            No provider response has been shared
                                            yet.
                                        </p>
                                    )}
                                {isClient && (
                                    <Link
                                        href={getRequestUrl('provider', {
                                            request: request.id,
                                        })}
                                        className="inline-flex text-sm font-semibold text-brand-cobalt hover:underline"
                                    >
                                        Preview in provider workspace
                                    </Link>
                                )}
                            </CardBody>
                        </Card>
                    </>
                )}
            </div>
        </AppLayout>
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

function CreateRequest() {
    const [title, setTitle] = useState('');
    const [providerEmail, setProviderEmail] = useState(mockUser.email);
    const [requestedDocument, setRequestedDocument] =
        useState<RequestedDocument>('Quotation');
    const [description, setDescription] = useState('');
    const [errors, setErrors] = useState<RequestErrors>({});

    function submitRequest(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const fields = { title, providerEmail, requestedDocument, description };
        const nextErrors = validateServiceRequest(fields);
        setErrors(nextErrors);

        if (Object.values(nextErrors).some(Boolean)) {
            return;
        }

        const request = createMockServiceRequest({
            title: title.trim(),
            providerEmail: providerEmail.trim().toLowerCase(),
            requestedDocument,
            description: description.trim(),
            client: mockUser.name,
        });

        addMockWorkspaceNotification({
            recipientRole: 'provider',
            title: 'New service request',
            body: `${request.client} requested a ${request.requestedDocument.toLowerCase()}.`,
            createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
            requestId: request.id,
            destination: 'request',
        });

        router.visit(getRequestUrl('client', { request: request.id }));
    }

    return (
        <AppLayout
            title="Invite a provider"
            description="Create a local service request and preview its invitation"
        >
            <div className="space-y-4">
                <Link
                    href={getRequestUrl('client')}
                    className="inline-flex text-sm font-medium text-brand-cobalt hover:underline"
                >
                    ← Back to service requests
                </Link>
                <div className="grid items-start gap-4 lg:grid-cols-[1.1fr_0.9fr]">
                    <Card>
                        <CardHeader
                            title="Request a quotation or invoice"
                            description="Tell a provider what service you need."
                        />
                        <CardBody>
                            <form
                                onSubmit={submitRequest}
                                noValidate
                                className="grid gap-4"
                            >
                                <div className="grid gap-1.5">
                                    <label
                                        htmlFor="request-provider-email"
                                        className="text-sm font-medium text-text-primary"
                                    >
                                        Provider email
                                    </label>
                                    <input
                                        id="request-provider-email"
                                        name="providerEmail"
                                        type="email"
                                        autoComplete="email"
                                        required
                                        value={providerEmail}
                                        onChange={(event) =>
                                            setProviderEmail(event.target.value)
                                        }
                                        aria-invalid={Boolean(
                                            errors.providerEmail,
                                        )}
                                        aria-describedby={
                                            errors.providerEmail
                                                ? 'request-provider-email-error'
                                                : undefined
                                        }
                                        className="w-full rounded-md border border-border-default bg-surface px-3 py-2.5 text-base text-text-primary placeholder:text-text-muted"
                                    />
                                    {errors.providerEmail && (
                                        <p
                                            id="request-provider-email-error"
                                            role="alert"
                                            className="text-sm text-status-danger"
                                        >
                                            {errors.providerEmail}
                                        </p>
                                    )}
                                </div>

                                <div className="grid gap-1.5">
                                    <label
                                        htmlFor="request-title"
                                        className="text-sm font-medium text-text-primary"
                                    >
                                        Service request title
                                    </label>
                                    <input
                                        id="request-title"
                                        name="title"
                                        required
                                        value={title}
                                        onChange={(event) =>
                                            setTitle(event.target.value)
                                        }
                                        aria-invalid={Boolean(errors.title)}
                                        aria-describedby={
                                            errors.title
                                                ? 'request-title-error'
                                                : undefined
                                        }
                                        className="w-full rounded-md border border-border-default bg-surface px-3 py-2.5 text-base text-text-primary placeholder:text-text-muted"
                                    />
                                    {errors.title && (
                                        <p
                                            id="request-title-error"
                                            role="alert"
                                            className="text-sm text-status-danger"
                                        >
                                            {errors.title}
                                        </p>
                                    )}
                                </div>

                                <div className="grid gap-1.5">
                                    <label
                                        htmlFor="request-document"
                                        className="text-sm font-medium text-text-primary"
                                    >
                                        What do you need?
                                    </label>
                                    <select
                                        id="request-document"
                                        name="requestedDocument"
                                        value={requestedDocument}
                                        onChange={(event) =>
                                            setRequestedDocument(
                                                event.target.value === 'Invoice'
                                                    ? 'Invoice'
                                                    : 'Quotation',
                                            )
                                        }
                                        className="w-full rounded-md border border-border-default bg-surface px-3 py-2.5 text-base text-text-primary"
                                    >
                                        <option value="Quotation">
                                            A quotation
                                        </option>
                                        <option value="Invoice">
                                            An invoice
                                        </option>
                                    </select>
                                </div>

                                <div className="grid gap-1.5">
                                    <label
                                        htmlFor="request-description"
                                        className="text-sm font-medium text-text-primary"
                                    >
                                        Describe the service
                                    </label>
                                    <textarea
                                        id="request-description"
                                        name="description"
                                        rows={4}
                                        required
                                        value={description}
                                        onChange={(event) =>
                                            setDescription(event.target.value)
                                        }
                                        aria-invalid={Boolean(
                                            errors.description,
                                        )}
                                        aria-describedby={
                                            errors.description
                                                ? 'request-description-error'
                                                : undefined
                                        }
                                        className="w-full resize-y rounded-md border border-border-default bg-surface px-3 py-2.5 text-base text-text-primary placeholder:text-text-muted"
                                    />
                                    {errors.description && (
                                        <p
                                            id="request-description-error"
                                            role="alert"
                                            className="text-sm text-status-danger"
                                        >
                                            {errors.description}
                                        </p>
                                    )}
                                </div>

                                <p className="rounded-md bg-surface-subtle p-3 text-sm leading-relaxed text-text-secondary">
                                    Prototype only: no invitation is sent and
                                    this request is not persisted.
                                </p>
                                <button
                                    type="submit"
                                    className="inline-flex min-h-11 items-center justify-center rounded-md bg-brand-cobalt px-4 py-2.5 text-base font-medium text-white transition-colors hover:bg-brand-cobalt-hover"
                                >
                                    Create mock request
                                </button>
                            </form>
                        </CardBody>
                    </Card>

                    <Card>
                        <CardHeader
                            title="Provider invitation preview"
                            description="This is a local preview, not an email."
                        />
                        <CardBody>
                            <div aria-live="polite" className="grid gap-4">
                                <div className="grid gap-1">
                                    <span className="text-xs font-medium text-text-muted">
                                        To
                                    </span>
                                    <span className="text-sm font-medium break-all text-text-primary">
                                        {providerEmail ||
                                            'provider@example.test'}
                                    </span>
                                </div>
                                <div className="grid gap-1">
                                    <span className="text-xs font-medium text-text-muted">
                                        Request
                                    </span>
                                    <span className="text-sm font-semibold text-text-primary">
                                        {requestedDocument}:{' '}
                                        {title || 'Your service request'}
                                    </span>
                                </div>
                                <div className="grid gap-1">
                                    <span className="text-xs font-medium text-text-muted">
                                        Service details
                                    </span>
                                    <p className="text-sm leading-relaxed text-text-secondary">
                                        {description ||
                                            'Your service description will appear here.'}
                                    </p>
                                </div>
                                <div className="flex items-center gap-2 border-t border-border-default pt-4 text-xs text-text-muted">
                                    <span className="size-2 rounded-full bg-accent-cognac" />
                                    Preview only · nothing sent
                                </div>
                            </div>
                        </CardBody>
                    </Card>
                </div>
            </div>
        </AppLayout>
    );
}

export default function ServiceRequests({ role }: { role: RequestRole }) {
    const { url } = usePage();
    const currentUrl = new URL(url, 'http://quotveir.test');

    if (role === 'client' && currentUrl.searchParams.get('view') === 'create') {
        return <CreateRequest />;
    }

    const requestId = currentUrl.searchParams.get('request');

    if (requestId) {
        return <RequestDetails role={role} requestId={requestId} />;
    }

    return <RequestList role={role} />;
}
