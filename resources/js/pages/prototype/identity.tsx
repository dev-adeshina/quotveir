import { WorkspacePlaceholder } from '@/layouts/AppLayout';

export default function IdentityPrototype() {
    return (
        <WorkspacePlaceholder
            eyebrow="Foundation route"
            title="Identity & profile screens"
            description="Reserved entry point for the next prototype unit. No credentials, verification, or account state are implemented in this unit."
            items={[
                {
                    label: 'One account per email',
                    detail: 'Presentation only in this unit; no account records are created.',
                },
                {
                    label: 'Role switching',
                    detail: 'The shared frame switches the prototype role in local view state.',
                },
                {
                    label: 'No team accounts',
                    detail: 'The navigation exposes only client and provider workspaces.',
                },
            ]}
        />
    );
}
