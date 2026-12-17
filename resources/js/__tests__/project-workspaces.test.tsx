import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ProjectTimeline from '@/pages/project-timeline';
import ProjectCommunication from '@/pages/prototype/project-communication';
import {
    approveMockMilestone,
    getMockProjectWorkspace,
    getProjectReviewDeadline,
    mockProjectMessages,
    publishMockMilestoneUpdate,
    requestMockMilestoneChanges,
    resetMockProjectWorkspace,
    sendMockProjectMessage,
} from '@/lib/mock/project-workspace';

const inertiaState = vi.hoisted(() => ({ url: '/client/projects' }));

vi.mock('@inertiajs/react', async () => {
    const React = await import('react');

    return {
        Link: ({
            href,
            children,
            ...props
        }: {
            href: string;
            children: React.ReactNode;
            [key: string]: unknown;
        }) => React.createElement('a', { href, ...props }, children),
        usePage: () => ({ url: inertiaState.url }),
    };
});

beforeEach(() => {
    resetMockProjectWorkspace();
});

afterEach(() => {
    resetMockProjectWorkspace();
});

describe('project workspaces', () => {
    it('lists project records and links to role-specific project details', () => {
        inertiaState.url = '/client/projects';
        const clientMarkup = renderToStaticMarkup(
            <ProjectTimeline workspace="client" />,
        );

        expect(clientMarkup).toContain('Harbor Labs redesign');
        expect(clientMarkup).toContain('Northstar discovery');
        expect(clientMarkup).toContain(
            'href="/client/projects?project=PRJ-18"',
        );

        inertiaState.url = '/provider/projects';
        const providerMarkup = renderToStaticMarkup(
            <ProjectTimeline workspace="provider" />,
        );

        expect(providerMarkup).toContain(
            'href="/provider/projects?project=PRJ-18"',
        );
    });

    it('renders project milestone details, review deadlines, and payment pauses', () => {
        inertiaState.url = '/client/projects?project=PRJ-18';
        const markup = renderToStaticMarkup(
            <ProjectTimeline workspace="client" />,
        );

        expect(markup).toContain('Project timeline');
        expect(markup).toContain('aria-label="Project milestones"');
        expect(markup).toContain('Design system delivery');
        expect(markup).toContain('Core components documented');
        expect(markup).toContain('Prototype link');
        expect(markup).toContain('Photo placeholder');
        expect(markup).toContain('File placeholder');
        expect(markup).toContain('review due 2026-12-19');
        expect(markup).toContain(
            'Passing this date does not approve or complete the milestone.',
        );
        expect(markup).toContain('Payment-dependent milestone');
        expect(markup).toContain('Verified');
        expect(markup).toContain('Proof submitted');
        expect(markup).toContain('Invoice INV-2108');
        expect(markup).not.toContain('type="file"');
        expect(markup).not.toContain('Verify payment');
    });

    it('shows completion actions only for the client and update actions for the provider', () => {
        inertiaState.url = '/provider/projects?project=PRJ-18';
        const providerMarkup = renderToStaticMarkup(
            <ProjectTimeline workspace="provider" />,
        );

        expect(providerMarkup).toContain('Publish milestone update');
        expect(providerMarkup).not.toContain('Approve and complete milestone');

        inertiaState.url = '/client/projects?project=PRJ-18';
        const clientMarkup = renderToStaticMarkup(
            <ProjectTimeline workspace="client" />,
        );

        expect(clientMarkup).toContain('Approve and complete milestone');
        expect(clientMarkup).toContain('Request changes');
        expect(clientMarkup).not.toContain('Publish milestone update');
    });

    it('enforces mock milestone review actions and reopens requested changes', () => {
        expect(approveMockMilestone('MS-4', 'provider')).toBeUndefined();
        expect(
            publishMockMilestoneUpdate(
                'MS-4',
                'client',
                'Update',
                '2026-12-17',
            ),
        ).toBeUndefined();
        expect(
            publishMockMilestoneUpdate('MS-4', 'provider', ' ', '2026-12-17'),
        ).toBeUndefined();
        expect(
            requestMockMilestoneChanges(
                'MS-4',
                'provider',
                'Please revise this.',
                '2026-12-17',
            ),
        ).toBeUndefined();
        expect(
            requestMockMilestoneChanges('MS-4', 'client', '  ', '2026-12-17'),
        ).toBeUndefined();

        const requestedChanges = requestMockMilestoneChanges(
            'MS-4',
            'client',
            'Please include the mobile component states.',
            '2026-12-17',
        );

        expect(requestedChanges?.status).toBe('Changes requested');
        expect(requestedChanges?.activities.at(-1)?.body).toBe(
            'Please include the mobile component states.',
        );
        expect(approveMockMilestone('MS-4', 'client')).toBeUndefined();

        const resubmitted = publishMockMilestoneUpdate(
            'MS-4',
            'provider',
            'Mobile component states are now included.',
            '2026-12-18',
        );

        expect(resubmitted).toMatchObject({
            status: 'In review',
            submittedAt: '2026-12-18',
            reviewDueAt: '2026-12-21',
        });
        expect(approveMockMilestone('MS-4', 'client')?.status).toBe(
            'Completed',
        );
        expect(approveMockMilestone('MS-4', 'client')).toBeUndefined();
        expect(
            publishMockMilestoneUpdate(
                'MS-4',
                'provider',
                'Attempt to alter a completed milestone.',
                '2026-12-19',
            ),
        ).toBeUndefined();
        expect(
            publishMockMilestoneUpdate(
                'MS-3',
                'provider',
                'Trying to bypass the payment pause.',
                '2026-12-18',
            ),
        ).toBeUndefined();
    });

    it('calculates review deadlines across month and year boundaries', () => {
        expect(getProjectReviewDeadline('2026-12-29')).toBe('2027-01-01');
        expect(getProjectReviewDeadline('2028-02-27')).toBe('2028-03-01');
        expect(
            getMockProjectWorkspace('PRJ-18')?.milestones.find(
                (milestone) => milestone.id === 'MS-4',
            )?.status,
        ).toBe('In review');
    });

    it('keeps chat local and scoped to the selected project', () => {
        const message = sendMockProjectMessage(
            'PRJ-17',
            'client',
            '  Could you share the next planning date?  ',
            '2026-12-17 10:00',
        );

        expect(message).toMatchObject({
            projectId: 'PRJ-17',
            author: 'Northstar Studio',
            body: 'Could you share the next planning date?',
        });
        expect(
            sendMockProjectMessage('PRJ-17', 'client', ' ', '2026-12-17'),
        ).toBeUndefined();
        expect(
            sendMockProjectMessage(
                'PRJ-17',
                'client',
                'x'.repeat(1001),
                '2026-12-17',
            ),
        ).toBeUndefined();

        inertiaState.url = '/client/chat?project=PRJ-17';
        const markup = renderToStaticMarkup(
            <ProjectCommunication role="client" section="chat" />,
        );

        expect(markup).toContain('Project messages');
        expect(markup).toContain('Could you share the next planning date?');
        expect(markup).toContain('Send mock message');
        expect(markup).toContain('No persistence, external delivery');

        inertiaState.url = '/client/chat?project=PRJ-18';
        const otherProjectMarkup = renderToStaticMarkup(
            <ProjectCommunication role="client" section="chat" />,
        );

        expect(otherProjectMarkup).not.toContain(
            'Could you share the next planning date?',
        );
        expect(mockProjectMessages).toHaveLength(4);
    });

    it('does not reuse message identifiers after repeated submissions', () => {
        for (let index = 0; index < 4; index += 1) {
            sendMockProjectMessage(
                'PRJ-18',
                'provider',
                `Update ${index + 1}`,
                '2026-12-17 10:00',
            );
        }

        const ids = mockProjectMessages.map((message) => message.id);

        expect(new Set(ids).size).toBe(ids.length);
    });

    it('resets mock project changes when the prototype is reset', () => {
        requestMockMilestoneChanges(
            'MS-4',
            'client',
            'Please revise this section.',
            '2026-12-17',
        );
        sendMockProjectMessage(
            'PRJ-18',
            'client',
            'Temporary message',
            '2026-12-17 10:00',
        );

        resetMockProjectWorkspace();

        expect(
            getMockProjectWorkspace('PRJ-18')?.milestones.find(
                (milestone) => milestone.id === 'MS-4',
            )?.status,
        ).toBe('In review');
        expect(mockProjectMessages).toHaveLength(3);
        expect(
            mockProjectMessages.map((message) => message.body),
        ).not.toContain('Temporary message');
    });

    it('shows role-specific notifications linked to project workspaces', () => {
        inertiaState.url = '/client/notifications';
        const clientMarkup = renderToStaticMarkup(
            <ProjectCommunication role="client" section="notifications" />,
        );

        expect(clientMarkup).toContain('Milestone in review');
        expect(clientMarkup).toContain('New project message');
        expect(clientMarkup).not.toContain('Payment proof submitted');
        expect(clientMarkup).toContain(
            'href="/client/projects?project=PRJ-18"',
        );

        inertiaState.url = '/provider/notifications';
        const providerMarkup = renderToStaticMarkup(
            <ProjectCommunication role="provider" section="notifications" />,
        );

        expect(providerMarkup).toContain('Payment proof submitted');
        expect(providerMarkup).not.toContain('Milestone in review');
    });

    it('handles unknown projects without exposing project data', () => {
        inertiaState.url = '/client/projects?project=PRJ-999';
        const markup = renderToStaticMarkup(
            <ProjectTimeline workspace="client" />,
        );

        expect(markup).toContain('Project unavailable');
        expect(markup).not.toContain('Harbor Labs redesign');
        expect(markup).toContain('href="/client/projects"');
        expect(getMockProjectWorkspace('PRJ-999')).toBeUndefined();
    });
});
