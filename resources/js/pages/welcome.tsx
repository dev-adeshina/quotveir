import { Link } from '@inertiajs/react';
import { Badge } from '@/components/ui/Badge';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Timeline } from '@/components/ui/Timeline';
import { mockTimelineItems } from '@/lib/mock/data';

const prototypeAreas = [
    {
        title: 'Identity & profiles',
        description:
            'Sign-in, verification, and client/provider role presentation foundations.',
        href: '/prototype/identity',
    },
    {
        title: 'Workspaces',
        description:
            'Shared navigation frame for client and provider dashboard areas.',
        href: '/client/dashboard',
    },
    {
        title: 'Documents',
        description:
            'Quotation and invoice workspace entry points with isolated mock records.',
        href: '/provider/quotations',
    },
    {
        title: 'Projects',
        description:
            'Milestone, chat, and notification areas connected to project workspaces.',
        href: '/provider/projects',
    },
];

export default function Welcome() {
    return (
        <div className="min-h-screen bg-canvas px-4 py-10 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-5xl space-y-8">
                <header className="space-y-4">
                    <Badge tone="brand">UI prototype foundation</Badge>
                    <h1 className="text-xl font-semibold tracking-tight text-text-primary sm:text-2xl">
                        QuotVeir prototype shell
                    </h1>
                    <p className="max-w-2xl text-base leading-relaxed text-text-secondary">
                        A responsive React frame for the quotation and invoicing
                        product. Navigation, layouts, and visual patterns use
                        isolated mock data only.
                    </p>
                </header>

                <Card>
                    <CardHeader
                        title="Timeline preview"
                        description="The same milestone pattern used in the project workspaces."
                    />
                    <CardBody>
                        <Timeline
                            items={mockTimelineItems}
                            label="Prototype timeline preview"
                        />
                    </CardBody>
                </Card>

                <div className="grid gap-4 sm:grid-cols-2">
                    {prototypeAreas.map((area) => (
                        <Link
                            key={area.href}
                            href={area.href}
                            className="group"
                        >
                            <Card className="h-full transition-colors group-hover:border-brand-cobalt-border group-hover:bg-brand-cobalt-subtle">
                                <CardBody className="space-y-2">
                                    <h2 className="text-base font-semibold text-text-primary">
                                        {area.title}
                                    </h2>
                                    <p className="text-base leading-relaxed text-text-secondary">
                                        {area.description}
                                    </p>
                                    <span className="inline-block text-base font-medium text-brand-cobalt">
                                        Open →
                                    </span>
                                </CardBody>
                            </Card>
                        </Link>
                    ))}
                </div>
            </div>
        </div>
    );
}
