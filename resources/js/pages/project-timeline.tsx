import { Link, usePage } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import { Badge, statusTone } from '@/components/ui/Badge';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/PageHeader';
import { AppLayout } from '@/layouts/AppLayout';
import type { Role } from '@/lib/mock/data';
import { chat as clientChat } from '@/routes/client';
import { chat as providerChat } from '@/routes/provider';
import {
    approveMockMilestone,
    getMockProjectWorkspace,
    mockProjectWorkspaces,
    publishMockMilestoneUpdate,
    requestMockMilestoneChanges,
    type ProjectMilestone,
    type ProjectWorkspaceRecord,
} from '@/lib/mock/project-workspace';
import { invoices as clientInvoices } from '@/routes/client';
import { quotations as clientQuotations } from '@/routes/client';
import { projects as clientProjects } from '@/routes/client';
import { invoices as providerInvoices } from '@/routes/provider';
import { projects as providerProjects } from '@/routes/provider';
import { requests as providerRequests } from '@/routes/provider';

function getProjectUrl(role: Role, projectId?: string): string {
    const options = projectId ? { query: { project: projectId } } : undefined;

    return role === 'client'
        ? clientProjects.url(options)
        : providerProjects.url(options);
}

function getChatUrl(role: Role, projectId: string): string {
    const options = { query: { project: projectId } };

    return role === 'client'
        ? clientChat.url(options)
        : providerChat.url(options);
}

function getInvoiceUrl(role: Role, invoiceId: string): string {
    const options = { query: { document: invoiceId } };

    return role === 'client'
        ? clientInvoices.url(options)
        : providerInvoices.url(options);
}

function getInvoiceCreateUrl(role: Role, projectId: string): string {
    const options = { query: { view: 'create', project: projectId } };

    return role === 'client'
        ? clientInvoices.url(options)
        : providerInvoices.url(options);
}

function getProjectStartUrl(role: Role): string {
    return role === 'client' ? clientQuotations.url() : providerRequests.url();
}

function ProjectList({ role }: { role: Role }) {
    const roleLabel = role === 'client' ? 'Client' : 'Provider';

    return (
        <AppLayout
            title={`${roleLabel} projects`}
            description="Project timelines, milestone updates, and review states"
        >
            <div className="space-y-6">
                <PageHeader
                    eyebrow={`${roleLabel} workspace`}
                    title="Projects"
                    description="Follow delivery milestones, review updates, and see any payment-dependent pauses."
                />

                {mockProjectWorkspaces.length === 0 ? (
                    <Card>
                        <CardBody className="grid justify-items-start gap-3">
                            <div>
                                <h2 className="font-semibold text-text-primary">
                                    No projects yet
                                </h2>
                                <p className="mt-1 text-sm text-text-secondary">
                                    {role === 'client'
                                        ? 'Accept a quotation to start a project workspace.'
                                        : 'A project workspace will appear after a client accepts a quotation.'}
                                </p>
                            </div>
                            <Link
                                href={getProjectStartUrl(role)}
                                className="text-sm font-semibold text-brand-cobalt hover:underline"
                            >
                                {role === 'client'
                                    ? 'Review quotations'
                                    : 'Review incoming requests'}
                            </Link>
                        </CardBody>
                    </Card>
                ) : (
                    <div className="grid gap-4 lg:grid-cols-2">
                        {mockProjectWorkspaces.map((project) => (
                            <Card key={project.id}>
                                <CardHeader
                                    title={project.name}
                                    description={`${project.id} · ${project.client}`}
                                    action={
                                        <Badge
                                            tone={statusTone(project.status)}
                                        >
                                            {project.status}
                                        </Badge>
                                    }
                                />
                                <CardBody className="grid gap-4">
                                    <p className="text-sm leading-relaxed text-text-secondary">
                                        {project.description}
                                    </p>
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <p className="text-sm text-text-muted">
                                            {project.milestones.length}{' '}
                                            milestones
                                        </p>
                                        <Link
                                            href={getProjectUrl(
                                                role,
                                                project.id,
                                            )}
                                            className="rounded-md bg-brand-cobalt px-4 py-2 text-sm font-medium text-white hover:bg-brand-cobalt-hover"
                                        >
                                            Open project
                                        </Link>
                                    </div>
                                </CardBody>
                            </Card>
                        ))}
                    </div>
                )}
            </div>
        </AppLayout>
    );
}

function MilestoneCard({
    milestone,
    role,
}: {
    milestone: ProjectMilestone;
    role: Role;
}) {
    const [updateText, setUpdateText] = useState('');
    const [changeRequest, setChangeRequest] = useState('');
    const [feedback, setFeedback] = useState('');
    const [error, setError] = useState('');
    const [activities, setActivities] = useState(milestone.activities);
    const isClient = role === 'client';

    function publishUpdate(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError('');

        const updatedMilestone = publishMockMilestoneUpdate(
            milestone.id,
            role,
            updateText,
            new Date().toISOString().slice(0, 10),
        );

        if (!updatedMilestone) {
            setError(
                milestone.paymentDependency &&
                    milestone.paymentDependency.proofStatus !== 'Verified'
                    ? 'Review and verify the linked invoice proof before publishing this milestone.'
                    : 'Enter an update before publishing it for review.',
            );

            return;
        }

        setActivities([...updatedMilestone.activities]);
        setUpdateText('');
        setFeedback(
            'Update published locally and submitted for client review.',
        );
    }

    function approveMilestone() {
        const completedMilestone = approveMockMilestone(milestone.id, role);

        if (!completedMilestone) {
            setError('Only the client can complete a milestone in review.');

            return;
        }

        setFeedback('Milestone completed by the client in this prototype.');
    }

    function submitChangeRequest(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError('');

        const updatedMilestone = requestMockMilestoneChanges(
            milestone.id,
            role,
            changeRequest,
            new Date().toISOString().slice(0, 10),
        );

        if (!updatedMilestone) {
            setError('Describe the changes you are requesting.');

            return;
        }

        setActivities([...updatedMilestone.activities]);
        setChangeRequest('');
        setFeedback(
            'Changes requested. The provider can submit an updated milestone.',
        );
    }

    return (
        <li className="relative pl-8">
            <span
                aria-hidden="true"
                className="absolute top-2 left-0 size-4 rounded-full border-2 border-brand-cobalt bg-brand-cobalt-soft"
            />
            <Card>
                <CardHeader
                    title={milestone.title}
                    description={`Due ${milestone.dueAt}`}
                    action={
                        <Badge tone={statusTone(milestone.status)}>
                            {milestone.status}
                        </Badge>
                    }
                />
                <CardBody className="grid gap-5">
                    <p className="text-sm leading-relaxed text-text-secondary">
                        {milestone.description}
                    </p>

                    {milestone.reviewDueAt && (
                        <div className="rounded-md border border-status-warning/30 bg-status-warning-soft p-3 text-sm text-status-warning">
                            Submitted {milestone.submittedAt}; review due{' '}
                            {milestone.reviewDueAt}. Passing this date does not
                            approve or complete the milestone.
                        </div>
                    )}

                    {milestone.paymentDependency && (
                        <div className="grid gap-2 rounded-md border border-status-warning/30 bg-status-warning-soft p-4">
                            <div className="flex flex-wrap items-center gap-2">
                                <p className="font-medium text-text-primary">
                                    Payment-dependent milestone
                                </p>
                                <Badge
                                    tone={statusTone(
                                        milestone.paymentDependency.proofStatus,
                                    )}
                                >
                                    {milestone.paymentDependency.proofStatus}
                                </Badge>
                            </div>
                            <p className="text-sm text-text-secondary">
                                {milestone.paymentDependency.description}
                            </p>
                            <p className="font-mono text-xs text-text-muted">
                                Invoice {milestone.paymentDependency.invoiceId}
                            </p>
                            <Link
                                href={getInvoiceUrl(
                                    role,
                                    milestone.paymentDependency.invoiceId,
                                )}
                                className="text-sm font-medium text-brand-cobalt hover:underline"
                            >
                                Open related invoice
                            </Link>
                            <p className="text-xs text-text-muted">
                                Payment is external. Proof actions are local
                                mock transitions, and verification does not
                                automatically advance the milestone.
                            </p>
                        </div>
                    )}

                    <section aria-label={`${milestone.title} checklist`}>
                        <h3 className="text-sm font-semibold text-text-primary">
                            Checklist
                        </h3>
                        <ul className="mt-2 grid gap-2">
                            {milestone.checklist.map((item) => (
                                <li
                                    key={item}
                                    className="flex items-start gap-2 text-sm text-text-secondary"
                                >
                                    <span
                                        aria-hidden="true"
                                        className="mt-1 size-3 rounded-sm border border-border-strong"
                                    />
                                    {item}
                                </li>
                            ))}
                        </ul>
                    </section>

                    {(milestone.links.length > 0 ||
                        milestone.assets.length > 0) && (
                        <section className="grid gap-3">
                            <h3 className="text-sm font-semibold text-text-primary">
                                Links and attachments
                            </h3>
                            {milestone.links.map((link) => (
                                <a
                                    key={link.url}
                                    href={link.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-sm font-medium text-brand-cobalt hover:underline"
                                >
                                    {link.label} ↗
                                </a>
                            ))}
                            <ul className="grid gap-2 sm:grid-cols-2">
                                {milestone.assets.map((asset) => (
                                    <li
                                        key={asset.id}
                                        className="rounded-md border border-dashed border-border-strong bg-surface-subtle p-3"
                                    >
                                        <p className="text-sm font-medium text-text-primary">
                                            {asset.name}
                                        </p>
                                        <p className="mt-1 text-xs text-text-muted">
                                            {asset.kind} placeholder · no file
                                            is uploaded
                                        </p>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}

                    <section>
                        <h3 className="text-sm font-semibold text-text-primary">
                            Published updates
                        </h3>
                        {activities.length === 0 ? (
                            <p className="mt-2 text-sm text-text-muted">
                                No updates have been published for this
                                milestone.
                            </p>
                        ) : (
                            <ol className="mt-2 grid gap-3">
                                {activities.map((activity) => (
                                    <li
                                        key={activity.id}
                                        className="border-l-2 border-border-default pl-3"
                                    >
                                        <p className="text-xs text-text-muted">
                                            {activity.author} ·{' '}
                                            {activity.createdAt}
                                        </p>
                                        <p className="mt-1 text-sm leading-relaxed text-text-secondary">
                                            {activity.body}
                                        </p>
                                    </li>
                                ))}
                            </ol>
                        )}
                    </section>

                    {(milestone.status === 'In review' ||
                        (milestone.status === 'Planned' && !isClient)) && (
                        <div className="grid gap-4 border-t border-border-default pt-4">
                            {isClient ? (
                                <>
                                    <div className="flex flex-wrap gap-2">
                                        <button
                                            type="button"
                                            onClick={approveMilestone}
                                            className="rounded-md bg-brand-cobalt px-4 py-2 text-sm font-medium text-white hover:bg-brand-cobalt-hover"
                                        >
                                            Approve and complete milestone
                                        </button>
                                    </div>
                                    <form
                                        onSubmit={submitChangeRequest}
                                        className="grid gap-2"
                                    >
                                        <label
                                            htmlFor={`changes-${milestone.id}`}
                                            className="text-sm font-medium text-text-primary"
                                        >
                                            Request changes
                                        </label>
                                        <textarea
                                            id={`changes-${milestone.id}`}
                                            value={changeRequest}
                                            onChange={(event) =>
                                                setChangeRequest(
                                                    event.target.value,
                                                )
                                            }
                                            rows={3}
                                            className="w-full rounded-md border border-border-default bg-surface px-3 py-2 text-sm text-text-primary outline-none focus:border-focus-ring focus:ring-2 focus:ring-focus-ring/20"
                                            placeholder="Describe what needs to change."
                                        />
                                        <button
                                            type="submit"
                                            className="justify-self-start rounded-md border border-border-strong px-4 py-2 text-sm font-medium text-text-primary hover:bg-surface-hover"
                                        >
                                            Send change request
                                        </button>
                                    </form>
                                </>
                            ) : (
                                <form
                                    onSubmit={publishUpdate}
                                    className="grid gap-2"
                                >
                                    <label
                                        htmlFor={`update-${milestone.id}`}
                                        className="text-sm font-medium text-text-primary"
                                    >
                                        Publish milestone update
                                    </label>
                                    <textarea
                                        id={`update-${milestone.id}`}
                                        value={updateText}
                                        onChange={(event) =>
                                            setUpdateText(event.target.value)
                                        }
                                        rows={3}
                                        maxLength={2000}
                                        className="w-full rounded-md border border-border-default bg-surface px-3 py-2 text-sm text-text-primary outline-none focus:border-focus-ring focus:ring-2 focus:ring-focus-ring/20"
                                        placeholder="Describe the work submitted for review."
                                    />
                                    <button
                                        type="submit"
                                        className="justify-self-start rounded-md bg-brand-cobalt px-4 py-2 text-sm font-medium text-white hover:bg-brand-cobalt-hover"
                                    >
                                        Publish for review
                                    </button>
                                </form>
                            )}
                        </div>
                    )}

                    {milestone.status === 'Changes requested' && !isClient && (
                        <form
                            onSubmit={publishUpdate}
                            className="grid gap-2 border-t border-border-default pt-4"
                        >
                            <label
                                htmlFor={`update-${milestone.id}`}
                                className="text-sm font-medium text-text-primary"
                            >
                                Publish updated milestone
                            </label>
                            <textarea
                                id={`update-${milestone.id}`}
                                value={updateText}
                                onChange={(event) =>
                                    setUpdateText(event.target.value)
                                }
                                rows={3}
                                maxLength={2000}
                                className="w-full rounded-md border border-border-default bg-surface px-3 py-2 text-sm text-text-primary outline-none focus:border-focus-ring focus:ring-2 focus:ring-focus-ring/20"
                                placeholder="Describe the updated work for review."
                            />
                            <button
                                type="submit"
                                className="justify-self-start rounded-md bg-brand-cobalt px-4 py-2 text-sm font-medium text-white hover:bg-brand-cobalt-hover"
                            >
                                Publish for review
                            </button>
                        </form>
                    )}

                    {error && (
                        <p role="alert" className="text-sm text-status-danger">
                            {error}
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
                </CardBody>
            </Card>
        </li>
    );
}

function ProjectDetail({
    project,
    role,
}: {
    project: ProjectWorkspaceRecord;
    role: Role;
}) {
    const roleLabel = role === 'client' ? 'Client' : 'Provider';

    return (
        <AppLayout
            title={project.name}
            description={`${project.id} · ${roleLabel} project workspace`}
        >
            <div className="space-y-6">
                <Link
                    href={getProjectUrl(role)}
                    className="inline-flex text-sm font-medium text-brand-cobalt hover:underline"
                >
                    ← All projects
                </Link>
                <PageHeader
                    eyebrow={`${roleLabel} workspace · ${project.id}`}
                    title={project.name}
                    description={project.description}
                    actions={
                        <div className="flex flex-wrap items-center gap-3">
                            <Badge tone={statusTone(project.status)}>
                                {project.status}
                            </Badge>
                            {role === 'provider' && (
                                <Link
                                    href={getInvoiceCreateUrl(role, project.id)}
                                    className="rounded-md bg-brand-cobalt px-4 py-2 text-sm font-medium text-white hover:bg-brand-cobalt-hover"
                                >
                                    Create project invoice
                                </Link>
                            )}
                        </div>
                    }
                />

                <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
                    <Card>
                        <CardHeader
                            title="Project overview"
                            description="Project parties and current delivery state"
                        />
                        <CardBody className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <p className="text-xs text-text-muted">
                                    Client
                                </p>
                                <p className="mt-1 text-sm font-medium text-text-primary">
                                    {project.client}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs text-text-muted">
                                    Provider
                                </p>
                                <p className="mt-1 text-sm font-medium text-text-primary">
                                    {project.provider}
                                </p>
                            </div>
                        </CardBody>
                    </Card>
                    <Card>
                        <CardHeader
                            title="Project communication"
                            description="Messages stay in this project workspace."
                        />
                        <CardBody>
                            <Link
                                href={getChatUrl(role, project.id)}
                                className="text-sm font-semibold text-brand-cobalt hover:underline"
                            >
                                Open project chat
                            </Link>
                        </CardBody>
                    </Card>
                </div>

                <Card>
                    <CardHeader
                        title="Project timeline"
                        description="Updates, review actions, checklist items, links, and attachment placeholders."
                    />
                    <CardBody>
                        <p className="mb-5 rounded-md border border-border-default bg-surface-subtle p-3 text-sm text-text-secondary">
                            A review deadline passing does not count as
                            approval. The milestone remains in review until the
                            client responds.
                        </p>
                        <div className="relative">
                            <div
                                aria-hidden="true"
                                className="absolute top-2 bottom-2 left-[7px] w-px bg-border-strong"
                            />
                            <ol
                                aria-label="Project milestones"
                                className="grid gap-6"
                            >
                                {project.milestones.map((milestone) => (
                                    <MilestoneCard
                                        key={milestone.id}
                                        milestone={milestone}
                                        role={role}
                                    />
                                ))}
                            </ol>
                        </div>
                    </CardBody>
                </Card>

                <p className="text-xs leading-relaxed text-text-muted">
                    Prototype only. Project changes are held in memory and reset
                    on reload. Payment and milestone actions are local mock
                    transitions only; no uploads, automatic milestone
                    transitions, or live transport are performed.
                </p>
            </div>
        </AppLayout>
    );
}

export default function ProjectTimeline({ workspace }: { workspace: Role }) {
    const { url } = usePage();
    const projectId = new URL(url, 'http://quotveir.test').searchParams.get(
        'project',
    );
    const project = projectId ? getMockProjectWorkspace(projectId) : undefined;

    if (!projectId) {
        return <ProjectList role={workspace} />;
    }

    if (!project) {
        return (
            <AppLayout title="Project unavailable">
                <div className="grid justify-items-start gap-3">
                    <PageHeader
                        eyebrow={`${workspace} workspace`}
                        title="Project unavailable"
                        description="This project is not part of the current prototype data."
                    />
                    <Link
                        href={getProjectUrl(workspace)}
                        className="text-sm font-medium text-brand-cobalt hover:underline"
                    >
                        Return to projects
                    </Link>
                </div>
            </AppLayout>
        );
    }

    return <ProjectDetail project={project} role={workspace} />;
}
