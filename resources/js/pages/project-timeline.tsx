import { Badge, statusTone } from '@/components/ui/Badge';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/PageHeader';
import { Timeline } from '@/components/ui/Timeline';
import { AppLayout } from '@/layouts/AppLayout';
import { mockProjects, mockTimelineItems, type Role } from '@/lib/mock/data';

const milestones = mockTimelineItems;

export default function ProjectTimeline({ workspace }: { workspace: Role }) {
    const project = mockProjects[0];
    const roleLabel = workspace === 'client' ? 'Client' : 'Provider';

    return (
        <AppLayout
            title={`${roleLabel} projects`}
            description="Project milestones and delivery sequence"
        >
            <div className="space-y-6">
                <PageHeader
                    eyebrow={`${roleLabel} workspace`}
                    title="Project timeline"
                    description="A static preview of the delivery sequence. Milestone actions and state changes are not part of this prototype unit."
                />

                <Card>
                    <CardHeader
                        title={project.name}
                        description={`${project.id} · ${project.client} · ${milestones.length} milestones`}
                        action={
                            <Badge tone={statusTone(project.status)}>
                                {project.status}
                            </Badge>
                        }
                    />
                    <CardBody>
                        <Timeline
                            items={milestones}
                            label="Project milestones"
                        />
                    </CardBody>
                </Card>
            </div>
        </AppLayout>
    );
}
