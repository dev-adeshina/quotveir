import { createInertiaApp } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import type { ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import { getEchoClient } from '@/lib/echo-client';

const appName = import.meta.env.VITE_APP_NAME || 'QuotVeir';

void createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    resolve: async (name) => {
        const page = await resolvePageComponent<{ default: ComponentType }>(
            `./pages/${name}.tsx`,
            import.meta.glob<{ default: ComponentType }>('./pages/**/*.tsx'),
        );

        return page.default;
    },
    setup({ el, App, props }) {
        if (!el) {
            return <App {...props} />;
        }

        getEchoClient();
        createRoot(el).render(<App {...props} />);
    },
    progress: {
        color: '#244FC5',
    },
});
