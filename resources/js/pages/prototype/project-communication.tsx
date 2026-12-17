import { Link, usePage } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/PageHeader';
import { AppLayout } from '@/layouts/AppLayout';
import type { Role } from '@/lib/mock/data';
import {
    getMockProjectWorkspace,
    mockProjectMessages,
    mockProjectNotifications,
    mockProjectWorkspaces,
    sendMockProjectMessage,
} from '@/lib/mock/project-workspace';
import {
    chat as clientChat,
    projects as clientProjects,
} from '@/routes/client';
import {
    chat as providerChat,
    projects as providerProjects,
} from '@/routes/provider';

type CommunicationSection = 'chat' | 'notifications';

function getChatUrl(role: Role, projectId?: string): string {
    const options = projectId ? { query: { project: projectId } } : undefined;

    return role === 'client'
        ? clientChat.url(options)
        : providerChat.url(options);
}

function getProjectUrl(role: Role, projectId: string): string {
    const options = { query: { project: projectId } };

    return role === 'client'
        ? clientProjects.url(options)
        : providerProjects.url(options);
}

function ProjectChat({ role }: { role: Role }) {
    const { url } = usePage();
    const requestedProjectId = new URL(
        url,
        'http://quotveir.test',
    ).searchParams.get('project');
    const selectedProject =
        mockProjectWorkspaces.find(
            (project) => project.id === requestedProjectId,
        ) ?? mockProjectWorkspaces[0];
    const [messageText, setMessageText] = useState('');
    const [feedback, setFeedback] = useState('');
    const [error, setError] = useState('');
    const messages = mockProjectMessages.filter(
        (message) => message.projectId === selectedProject.id,
    );

    function submitMessage(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError('');

        const message = sendMockProjectMessage(
            selectedProject.id,
            role,
            messageText,
            new Date().toISOString().slice(0, 16).replace('T', ' '),
        );

        if (!message) {
            setError('Enter a message of 1,000 characters or fewer.');

            return;
        }

        setMessageText('');
        setFeedback('Mock message added to this project conversation.');
    }

    return (
        <AppLayout
            title="Project chat"
            description="Project-scoped mock conversation"
        >
            <div className="space-y-6">
                <PageHeader
                    eyebrow={`${role === 'client' ? 'Client' : 'Provider'} workspace`}
                    title="Project chat"
                    description="Keep messages connected to the project. This prototype does not use a chat transport."
                />

                <div className="grid gap-4 lg:grid-cols-[minmax(14rem,1fr)_minmax(0,2fr)]">
                    <Card>
                        <CardHeader
                            title="Projects"
                            description="Choose a project conversation."
                        />
                        <CardBody>
                            <nav
                                aria-label="Project conversations"
                                className="grid gap-2"
                            >
                                {mockProjectWorkspaces.map((project) => (
                                    <Link
                                        key={project.id}
                                        href={getChatUrl(role, project.id)}
                                        aria-current={
                                            selectedProject.id === project.id
                                                ? 'page'
                                                : undefined
                                        }
                                        className={`rounded-md border p-3 text-sm transition-colors ${
                                            selectedProject.id === project.id
                                                ? 'border-brand-cobalt-border bg-brand-cobalt-soft text-brand-cobalt-active'
                                                : 'border-border-default text-text-secondary hover:bg-surface-hover'
                                        }`}
                                    >
                                        <span className="block font-medium">
                                            {project.name}
                                        </span>
                                        <span className="mt-1 block text-xs text-text-muted">
                                            {project.client}
                                        </span>
                                    </Link>
                                ))}
                            </nav>
                        </CardBody>
                    </Card>

                    <Card>
                        <CardHeader
                            title={selectedProject.name}
                            description={`${selectedProject.id} · ${selectedProject.client}`}
                            action={
                                <Link
                                    href={getProjectUrl(
                                        role,
                                        selectedProject.id,
                                    )}
                                    className="text-sm font-medium text-brand-cobalt hover:underline"
                                >
                                    View project
                                </Link>
                            }
                        />
                        <CardBody className="grid gap-4">
                            <ol
                                aria-label="Project messages"
                                className="grid max-h-[28rem] gap-3 overflow-y-auto"
                            >
                                {messages.map((message) => (
                                    <li
                                        key={message.id}
                                        className={`max-w-[90%] rounded-lg border p-3 ${
                                            message.authorRole === role
                                                ? 'justify-self-end border-brand-cobalt-border bg-brand-cobalt-subtle'
                                                : 'justify-self-start border-border-default bg-surface'
                                        }`}
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <p className="text-sm font-medium text-text-primary">
                                                {message.author}
                                            </p>
                                            <p className="text-xs text-text-muted">
                                                {message.createdAt}
                                            </p>
                                        </div>
                                        <p className="mt-2 text-sm leading-relaxed text-text-secondary">
                                            {message.body}
                                        </p>
                                    </li>
                                ))}
                            </ol>

                            <form
                                onSubmit={submitMessage}
                                className="grid gap-2 border-t border-border-default pt-4"
                            >
                                <label
                                    htmlFor="project-message"
                                    className="text-sm font-medium text-text-primary"
                                >
                                    Message
                                </label>
                                <textarea
                                    id="project-message"
                                    value={messageText}
                                    onChange={(event) =>
                                        setMessageText(event.target.value)
                                    }
                                    rows={3}
                                    maxLength={1000}
                                    className="w-full rounded-md border border-border-default bg-surface px-3 py-2 text-sm text-text-primary outline-none focus:border-focus-ring focus:ring-2 focus:ring-focus-ring/20"
                                    placeholder="Write a project-scoped message."
                                />
                                <button
                                    type="submit"
                                    className="justify-self-start rounded-md bg-brand-cobalt px-4 py-2 text-sm font-medium text-white hover:bg-brand-cobalt-hover"
                                >
                                    Send mock message
                                </button>
                                {error && (
                                    <p
                                        role="alert"
                                        className="text-sm text-status-danger"
                                    >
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
                            </form>
                        </CardBody>
                    </Card>
                </div>

                <p className="text-xs leading-relaxed text-text-muted">
                    Messages are local mock data and reset on reload. No
                    persistence, external delivery, or WebSocket connection is
                    used.
                </p>
            </div>
        </AppLayout>
    );
}

function ProjectNotifications({ role }: { role: Role }) {
    const notifications = mockProjectNotifications.filter(
        (notification) => notification.recipientRole === role,
    );

    return (
        <AppLayout title="Notifications" description="In-app project activity">
            <div className="space-y-6">
                <PageHeader
                    eyebrow={`${role === 'client' ? 'Client' : 'Provider'} workspace`}
                    title="Notifications"
                    description="Informational project updates link back to the relevant workspace."
                />

                <Card>
                    <CardHeader
                        title="Recent activity"
                        description={`${notifications.filter((notification) => !notification.read).length} unread`}
                    />
                    <CardBody>
                        {notifications.length === 0 ? (
                            <p className="text-sm text-text-muted">
                                No project notifications yet.
                            </p>
                        ) : (
                            <ol
                                aria-label="Project notification feed"
                                className="grid gap-3"
                            >
                                {notifications.map((notification) => (
                                    <li
                                        key={notification.id}
                                        className="flex flex-col gap-3 rounded-lg border border-border-default p-4 sm:flex-row sm:items-start sm:justify-between"
                                    >
                                        <div className="grid gap-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h2 className="font-medium text-text-primary">
                                                    {notification.title}
                                                </h2>
                                                <Badge
                                                    tone={
                                                        notification.read
                                                            ? 'neutral'
                                                            : 'brand'
                                                    }
                                                >
                                                    {notification.read
                                                        ? 'Read'
                                                        : 'Unread'}
                                                </Badge>
                                            </div>
                                            <p className="text-sm text-text-secondary">
                                                {notification.body}
                                            </p>
                                            <p className="text-xs text-text-muted">
                                                {notification.createdAt}
                                            </p>
                                        </div>
                                        <Link
                                            href={
                                                notification.destination ===
                                                'chat'
                                                    ? getChatUrl(
                                                          role,
                                                          notification.projectId,
                                                      )
                                                    : getProjectUrl(
                                                          role,
                                                          notification.projectId,
                                                      )
                                            }
                                            className="shrink-0 text-sm font-medium text-brand-cobalt hover:underline"
                                        >
                                            Open project
                                        </Link>
                                    </li>
                                ))}
                            </ol>
                        )}
                    </CardBody>
                </Card>

                <p className="text-xs leading-relaxed text-text-muted">
                    This feed is a local preview only. Notifications are not
                    persisted or delivered by email or WebSocket.
                </p>
            </div>
        </AppLayout>
    );
}

export default function ProjectCommunication({
    role,
    section,
}: {
    role: Role;
    section: CommunicationSection;
}) {
    const { url } = usePage();
    const projectId = new URL(url, 'http://quotveir.test').searchParams.get(
        'project',
    );

    if (section === 'chat') {
        if (projectId && !getMockProjectWorkspace(projectId)) {
            return (
                <AppLayout title="Project chat unavailable">
                    <div className="grid justify-items-start gap-3">
                        <PageHeader
                            eyebrow={`${role} workspace`}
                            title="Project chat unavailable"
                            description="This project is not part of the current prototype data."
                        />
                        <Link
                            href={getChatUrl(role)}
                            className="text-sm font-medium text-brand-cobalt hover:underline"
                        >
                            Return to project conversations
                        </Link>
                    </div>
                </AppLayout>
            );
        }

        return <ProjectChat role={role} />;
    }

    return <ProjectNotifications role={role} />;
}
