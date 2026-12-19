import { Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { store as storeServiceRequest } from '@/actions/App/Http/Controllers/ServiceRequests/ServiceRequestController';
import { AppLayout } from '@/layouts/AppLayout';
import { requests as clientRequests } from '@/routes/client';
import { requests as providerRequests } from '@/routes/provider';
import type {
    RequestedDocumentValue,
    ServiceRequestData,
} from '@/types/service-requests';

type RequestRole = 'client' | 'provider';

interface ServiceRequestsProps {
    role: RequestRole;
    requests: ServiceRequestData[];
    serviceRequest: ServiceRequestData | null;
    view: 'list' | 'create' | 'detail';
}

function requestUrl(role: RequestRole, requestId?: number): string {
    const options = requestId ? { query: { request: requestId } } : undefined;

    return role === 'client'
        ? clientRequests.url(options)
        : providerRequests.url(options);
}

function formatInvitedAt(invitedAt: string | null): string {
    if (!invitedAt) {
        return 'Unknown';
    }

    return invitedAt.slice(0, 16).replace('T', ' ');
}

function RequestList({
    role,
    requests,
}: {
    role: RequestRole;
    requests: ServiceRequestData[];
}) {
    const isClient = role === 'client';

    return (
        <AppLayout
            title={isClient ? 'Service requests' : 'Incoming requests'}
            description={
                isClient
                    ? 'Requests and invitations sent to providers'
                    : 'Requests addressed to your provider profile'
            }
            actions={
                isClient ? (
                    <Link
                        href={clientRequests.url({ query: { view: 'create' } })}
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
                            ? 'Each request records the provider invitation.'
                            : 'Requests created by clients for this provider email.'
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
                                        ? 'Invite a provider by email to create your first request.'
                                        : 'Requests sent to your provider email will appear here.'}
                                </p>
                            </div>
                            {isClient && (
                                <Link
                                    href={clientRequests.url({
                                        query: { view: 'create' },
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
                                <li
                                    key={request.id}
                                    className="rounded-lg border border-border-default p-4 transition-colors hover:border-brand-cobalt-border"
                                >
                                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h3 className="font-semibold text-text-primary">
                                                    {request.title}
                                                </h3>
                                                <Badge>
                                                    {request.requestedDocument}
                                                </Badge>
                                            </div>
                                            <p className="mt-1 text-sm text-text-secondary">
                                                {isClient
                                                    ? `To ${request.providerEmail}`
                                                    : `From ${request.client}`}
                                            </p>
                                            <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-text-muted">
                                                {request.description}
                                            </p>
                                            <p className="mt-2 text-xs text-text-muted">
                                                {request.reference} · Invited{' '}
                                                {formatInvitedAt(
                                                    request.invitedAt,
                                                )}
                                            </p>
                                        </div>
                                        <Link
                                            href={requestUrl(role, request.id)}
                                            className="shrink-0 text-sm font-semibold text-brand-cobalt hover:underline"
                                        >
                                            View details
                                        </Link>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </CardBody>
            </Card>
        </AppLayout>
    );
}

function RequestDetails({
    role,
    serviceRequest,
}: {
    role: RequestRole;
    serviceRequest: ServiceRequestData | null;
}) {
    const isClient = role === 'client';
    const listHref = requestUrl(role);

    return (
        <AppLayout
            title={isClient ? 'Service request details' : 'Incoming request'}
            description={
                isClient
                    ? 'Review the invitation sent to the provider'
                    : 'Review the request sent by the client'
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

                {!serviceRequest ? (
                    <Card>
                        <CardBody className="grid justify-items-start gap-3">
                            <div>
                                <h2 className="text-lg font-semibold text-text-primary">
                                    Request not found
                                </h2>
                                <p className="mt-1 text-sm text-text-secondary">
                                    This request is not available in your
                                    workspace.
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
                                title={serviceRequest.title}
                                description={`${serviceRequest.reference} · Invited ${formatInvitedAt(serviceRequest.invitedAt)}`}
                                action={
                                    <Badge>
                                        {serviceRequest.requestedDocument}
                                    </Badge>
                                }
                            />
                            <CardBody>
                                <dl className="grid gap-5 sm:grid-cols-2">
                                    <Detail label="Requested document">
                                        {serviceRequest.requestedDocument}
                                    </Detail>
                                    <Detail
                                        label={
                                            isClient
                                                ? 'Provider email'
                                                : 'Client'
                                        }
                                    >
                                        {isClient
                                            ? serviceRequest.providerEmail
                                            : serviceRequest.client}
                                    </Detail>
                                    {!isClient && (
                                        <Detail label="Sent to provider email">
                                            {serviceRequest.providerEmail}
                                        </Detail>
                                    )}
                                    <div className="sm:col-span-2">
                                        <Detail label="Service description">
                                            {serviceRequest.description}
                                        </Detail>
                                    </div>
                                </dl>
                            </CardBody>
                        </Card>

                        <Card>
                            <CardHeader
                                title={
                                    isClient
                                        ? 'Provider invitation'
                                        : 'Client request'
                                }
                                description={
                                    isClient
                                        ? 'The invitation was sent to the provider email.'
                                        : 'This request was addressed to your provider profile.'
                                }
                            />
                            <CardBody className="space-y-3">
                                <p className="text-sm text-text-secondary">
                                    {isClient ? 'To' : 'From'}:{' '}
                                    <span className="font-medium text-text-primary">
                                        {isClient
                                            ? serviceRequest.providerEmail
                                            : serviceRequest.client}
                                    </span>
                                </p>
                                <p className="text-sm text-text-secondary">
                                    Document requested:{' '}
                                    <span className="font-medium text-text-primary">
                                        {serviceRequest.requestedDocument}
                                    </span>
                                </p>
                                <p className="rounded-md bg-accent-cognac-subtle p-3 text-sm leading-relaxed text-text-secondary">
                                    This request has no approval state. The
                                    provider can respond with a document from
                                    their workspace.
                                </p>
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
    const form = useForm({
        provider_email: '',
        title: '',
        requested_document: 'quotation' as RequestedDocumentValue,
        description: '',
    });

    function submitRequest(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        form.post(storeServiceRequest.url());
    }

    return (
        <AppLayout
            title="Invite a provider"
            description="Create a request and send an invitation by email"
        >
            <div className="space-y-4">
                <Link
                    href={clientRequests.url()}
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
                                        name="provider_email"
                                        type="email"
                                        autoComplete="email"
                                        required
                                        value={form.data.provider_email}
                                        onChange={(event) =>
                                            form.setData(
                                                'provider_email',
                                                event.target.value,
                                            )
                                        }
                                        aria-invalid={Boolean(
                                            form.errors.provider_email,
                                        )}
                                        className="w-full rounded-md border border-border-default bg-surface px-3 py-2.5 text-base text-text-primary placeholder:text-text-muted"
                                    />
                                    {form.errors.provider_email && (
                                        <p
                                            role="alert"
                                            className="text-sm text-status-danger"
                                        >
                                            {form.errors.provider_email}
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
                                        value={form.data.title}
                                        onChange={(event) =>
                                            form.setData(
                                                'title',
                                                event.target.value,
                                            )
                                        }
                                        aria-invalid={Boolean(
                                            form.errors.title,
                                        )}
                                        className="w-full rounded-md border border-border-default bg-surface px-3 py-2.5 text-base text-text-primary placeholder:text-text-muted"
                                    />
                                    {form.errors.title && (
                                        <p
                                            role="alert"
                                            className="text-sm text-status-danger"
                                        >
                                            {form.errors.title}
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
                                        name="requested_document"
                                        value={form.data.requested_document}
                                        onChange={(event) =>
                                            form.setData(
                                                'requested_document',
                                                event.target
                                                    .value as RequestedDocumentValue,
                                            )
                                        }
                                        className="w-full rounded-md border border-border-default bg-surface px-3 py-2.5 text-base text-text-primary"
                                    >
                                        <option value="quotation">
                                            A quotation
                                        </option>
                                        <option value="invoice">
                                            An invoice
                                        </option>
                                    </select>
                                    {form.errors.requested_document && (
                                        <p
                                            role="alert"
                                            className="text-sm text-status-danger"
                                        >
                                            {form.errors.requested_document}
                                        </p>
                                    )}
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
                                        value={form.data.description}
                                        onChange={(event) =>
                                            form.setData(
                                                'description',
                                                event.target.value,
                                            )
                                        }
                                        aria-invalid={Boolean(
                                            form.errors.description,
                                        )}
                                        className="w-full resize-y rounded-md border border-border-default bg-surface px-3 py-2.5 text-base text-text-primary placeholder:text-text-muted"
                                    />
                                    {form.errors.description && (
                                        <p
                                            role="alert"
                                            className="text-sm text-status-danger"
                                        >
                                            {form.errors.description}
                                        </p>
                                    )}
                                </div>

                                <p className="rounded-md bg-surface-subtle p-3 text-sm leading-relaxed text-text-secondary">
                                    The provider receives an email invitation
                                    and can open the request after signing in
                                    with this email address.
                                </p>
                                <button
                                    type="submit"
                                    disabled={form.processing}
                                    className="inline-flex min-h-11 items-center justify-center rounded-md bg-brand-cobalt px-4 py-2.5 text-base font-medium text-white transition-colors hover:bg-brand-cobalt-hover disabled:opacity-60"
                                >
                                    Send invitation
                                </button>
                            </form>
                        </CardBody>
                    </Card>

                    <Card>
                        <CardHeader
                            title="Provider invitation"
                            description="The request is saved before the invitation email is sent."
                        />
                        <CardBody>
                            <div aria-live="polite" className="grid gap-4">
                                <div className="grid gap-1">
                                    <span className="text-xs font-medium text-text-muted">
                                        To
                                    </span>
                                    <span className="text-sm font-medium break-all text-text-primary">
                                        {form.data.provider_email ||
                                            'provider@example.test'}
                                    </span>
                                </div>
                                <div className="grid gap-1">
                                    <span className="text-xs font-medium text-text-muted">
                                        Request
                                    </span>
                                    <span className="text-sm font-semibold text-text-primary">
                                        {form.data.requested_document}:{' '}
                                        {form.data.title ||
                                            'Your service request'}
                                    </span>
                                </div>
                                <div className="grid gap-1">
                                    <span className="text-xs font-medium text-text-muted">
                                        Service details
                                    </span>
                                    <p className="text-sm leading-relaxed text-text-secondary">
                                        {form.data.description ||
                                            'Your service description will appear here.'}
                                    </p>
                                </div>
                            </div>
                        </CardBody>
                    </Card>
                </div>
            </div>
        </AppLayout>
    );
}

export default function ServiceRequests({
    role,
    requests,
    serviceRequest,
    view,
}: ServiceRequestsProps) {
    if (role === 'client' && view === 'create') {
        return <CreateRequest />;
    }

    if (view === 'detail') {
        return <RequestDetails role={role} serviceRequest={serviceRequest} />;
    }

    return <RequestList role={role} requests={requests} />;
}
